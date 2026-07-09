import {
  BaseResponseDto,
  CreateUserDto,
  ForgotPasswordDto,
  ForgotPasswordResponseDto,
  LoginResponseDto,
  MicroserviceClient,
  RegisterDto,
  ResendVerificationEmailDto,
  ResetPasswordDto,
  ResetPasswordResponseDto,
  SessionResponseDto,
  SessionStatsDto,
  UserResponseDto,
  UserStatus,
  VerifyEmailDto,
  VerifyEmailResponseDto,
} from '@app/common';
import { MICROSERVICE_TOKENS, USER_PATTERNS } from '@app/microservices';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { randomBytes } from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { AuthUsersService } from '../auth-users/auth-users.service';
import { BlacklistedTokensService } from '../blacklisted-tokens/blacklisted-tokens.service';
import { PrismaService } from '../database/prisma.service';
import { EmailService } from '../email/email.service';
import { TokenType, type UserSession } from '../generated/prisma';
import { RefreshTokensService } from '../refresh-tokens/refresh-tokens.service';
import { SessionsService } from '../sessions/sessions.service';
import { LoginDto } from './dto/login.dto';
import { JwtTokenService } from './jwt/jwt.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly microserviceClient = new MicroserviceClient();

  // Token refresh locks to prevent race conditions
  private readonly refreshLocks = new Map<string, Promise<LoginResponseDto>>();

  constructor(
    private readonly jwtService: JwtTokenService,
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
    private readonly refreshTokensService: RefreshTokensService,
    private readonly blacklistedTokensService: BlacklistedTokensService,
    private readonly sessionsService: SessionsService,
    private readonly authUsersService: AuthUsersService,
    private readonly emailService: EmailService,
    private readonly prisma: PrismaService,
  ) {}

  async login(loginDto: LoginDto): Promise<LoginResponseDto> {
    // Validate credentials against auth database
    const authUser = await this.authUsersService.validateCredentials(
      loginDto.email,
      loginDto.password,
    );

    if (!authUser) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Fetch user profile from user microservice for JWT payload
    const userProfileResult: BaseResponseDto<UserResponseDto> =
      await this.microserviceClient.sendSafe(
        this.userService,
        USER_PATTERNS.USER_FIND_BY_ID,
        authUser.id,
        { operation: 'fetch user profile for login' },
      );

    if (!userProfileResult.success || !userProfileResult.data) {
      throw new InternalServerErrorException('Failed to fetch user profile');
    }

    // 🆕 Check user status - allow ACTIVE and PENDING users to login
    const userStatus = userProfileResult.data.status;
    if (userStatus === UserStatus.BLOCKED) {
      throw new ForbiddenException(
        'Your account has been blocked. Please contact support for assistance.',
      );
    }
    if (userStatus === UserStatus.SUSPENDED) {
      throw new ForbiddenException(
        'Your account has been suspended. Please contact support for assistance.',
      );
    }
    if (userStatus === UserStatus.DELETED) {
      throw new ForbiddenException(
        'Your account has been deleted. Please contact support for assistance.',
      );
    }

    // Allow both ACTIVE and PENDING users to login
    if (userStatus !== UserStatus.ACTIVE && userStatus !== UserStatus.PENDING) {
      throw new ForbiddenException(
        'Your account is not active. Please contact support for assistance.',
      );
    }

    // 🆕 Check if user is blocked
    if (userProfileResult.data.isBlocked) {
      throw new ForbiddenException(
        'Your account has been blocked. Please contact support for assistance.',
      );
    }

    const tokens = await this.jwtService.generateTokenPair({
      sub: authUser.id,
      email: authUser.email,
      roles: userProfileResult.data.roles,
      identityVerified: userProfileResult.data.identityVerified,
    });

    const sessionToken = uuidv4();
    const sessionExpiresAt = new Date();
    sessionExpiresAt.setHours(sessionExpiresAt.getHours() + 24);

    await this.sessionsService.createSession({
      userId: authUser.id,
      sessionToken,
      deviceId: loginDto.deviceId,
      ipAddress: loginDto.ipAddress,
      userAgent: loginDto.userAgent,
      expiresAt: sessionExpiresAt,
    });

    const refreshTokenExpiresAt = new Date();
    refreshTokenExpiresAt.setDate(refreshTokenExpiresAt.getDate() + 7);

    await this.refreshTokensService.create({
      token: tokens.refreshToken,
      userId: authUser.id,
      deviceId: loginDto.deviceId,
      ipAddress: loginDto.ipAddress,
      userAgent: loginDto.userAgent,
      expiresAt: refreshTokenExpiresAt,
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      sessionToken,
      expiresIn: 3600,
    };
  }

  async register(
    registerDto: Omit<RegisterDto, 'slug'>,
  ): Promise<UserResponseDto> {
    // Check if auth user already exists
    const existingAuthUser = await this.authUsersService.findByEmail(
      registerDto.email,
    );
    if (existingAuthUser) {
      throw new ConflictException('User with this email already exists');
    }

    if (registerDto.password !== registerDto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    // Create auth user in auth database
    const authUser = await this.authUsersService.create({
      email: registerDto.email,
      password: registerDto.password,
      isActive: true,
    });

    const userData: Omit<CreateUserDto, 'slug'> = {
      id: authUser.id,
      email: authUser.email,
      fullName: registerDto.fullName,
      nickname: registerDto.nickname,
      roles: registerDto.roles,
      dateOfBirth: registerDto.dateOfBirth,
      phoneNumber: registerDto.phoneNumber,
    };

    // Create user profile in user microservice
    const userProfileResult = await this.microserviceClient.sendSafe(
      this.userService,
      USER_PATTERNS.USER_CREATE,
      userData,
      { operation: 'create user profile' },
    );

    if (!userProfileResult.success || !userProfileResult.data) {
      await this.authUsersService.deleteUser(authUser.id);
      this.logger.error(
        'Failed to create user profile, auth user created but orphaned',
      );
      throw new InternalServerErrorException('User registration failed');
    }

    // Generate email verification token
    const verificationToken = randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15);

    await this.prisma.emailVerificationToken.create({
      data: {
        userId: authUser.id,
        token: verificationToken,
        expiresAt,
      },
    });

    // Send verification email
    try {
      await this.emailService.sendVerificationEmail(
        registerDto.email,
        verificationToken,
        registerDto.nickname,
      );
      this.logger.log(
        `Verification email sent to ${registerDto.email} for user ${authUser.id}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send verification email to ${registerDto.email}`,
        error,
      );
    }

    return userProfileResult.data as UserResponseDto;
  }

  async refreshToken(
    refreshToken: string,
    deviceInfo: { ip: string; userAgent: string; deviceId: string },
  ): Promise<LoginResponseDto> {
    // Create a unique lock key based on the refresh token
    const lockKey = `refresh:${refreshToken}`;

    // Checkiiing if there's already a refresh operation in progress for this token
    const existingRefresh = this.refreshLocks.get(lockKey);
    if (existingRefresh) {
      this.logger.warn(
        `🔄 Concurrent refresh detected for token ${refreshToken.substring(0, 10)}...`,
      );

      try {
        const result = await existingRefresh;
        this.logger.log(
          `✅ Returning result from concurrent refresh for token ${refreshToken.substring(0, 10)}...`,
        );
        return result;
      } catch {
        // If the concurrent refresh failed, allow this one to proceed
        this.logger.warn(
          `⚠️ Concurrent refresh failed, proceeding with new refresh attempt`,
        );
        this.refreshLocks.delete(lockKey);
      }
    }

    const refreshOperation = this.performTokenRefresh(
      refreshToken,
      deviceInfo,
      lockKey,
    );

    this.refreshLocks.set(lockKey, refreshOperation);

    try {
      const result = await refreshOperation;
      return result;
    } finally {
      // Always cleanup the lock when operation completes (success or failure)
      this.refreshLocks.delete(lockKey);
    }
  }

  private async performTokenRefresh(
    refreshToken: string,
    deviceInfo: { ip: string; userAgent: string; deviceId: string },
    _lockKey: string,
  ): Promise<LoginResponseDto> {
    this.logger.log(
      `🔄 Starting token refresh for ${refreshToken.substring(0, 10)}...`,
    );

    let payload;
    try {
      payload = await this.jwtService.validateToken(refreshToken, 'refresh');
    } catch (error) {
      this.logger.error(`❌ Invalid refresh token: ${error}`);
      throw new UnauthorizedException('Invalid refresh token');
    }

    // CRITICAL: Blacklist the old refresh token FIRST to prevent replay attacks
    if (payload.jti) {
      this.logger.log(
        `🚫 Pre-blacklisting old refresh token JTI: ${payload.jti}`,
      );

      const refreshTokenExpiry = new Date();
      refreshTokenExpiry.setDate(refreshTokenExpiry.getDate() + 7);

      try {
        await this.jwtService.blacklistToken(
          payload.jti,
          TokenType.REFRESH,
          refreshTokenExpiry,
          'Token rotation - pre-blacklist',
        );
      } catch (error) {
        this.logger.error(
          `⚠️ Failed to pre-blacklist token, continuing: ${error}`,
        );
      }
    }

    // Check if refresh token exists and is valid in database
    const tokenResult =
      await this.refreshTokensService.findValidToken(refreshToken);
    if (!tokenResult) {
      this.logger.error('💥 Refresh token not found or expired in database');
      throw new UnauthorizedException('Refresh token not found or expired');
    }
    // Double-check that the token hasn't been revoked (race condition protection)
    if (tokenResult.isRevoked) {
      this.logger.error('💥 Refresh token has been revoked');
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    this.logger.log(
      `✅ Refresh token validated, generating new tokens for user: ${payload.sub}`,
    );

    // Fetch updated user profile to get latest identityVerified status
    const userProfileResult: BaseResponseDto<UserResponseDto> =
      await this.microserviceClient.sendSafe(
        this.userService,
        USER_PATTERNS.USER_FIND_BY_ID,
        payload.sub,
        { operation: 'fetch user profile for token refresh' },
      );

    // Generate new token pair with updated verification status
    const newTokens = await this.jwtService.generateTokenPair({
      sub: payload.sub,
      email: payload.email,
      roles: userProfileResult.success && userProfileResult.data ? userProfileResult.data.roles : payload.roles,
      identityVerified: userProfileResult.success && userProfileResult.data ? userProfileResult.data.identityVerified : false,
    });

    // Update session activity
    const sessionToken = uuidv4();
    try {
      await this.sessionsService.updateSessionActivity({
        sessionToken,
        location: await this.getLocationFromIP(deviceInfo.ip),
      });
    } catch (error) {
      this.logger.warn(`⚠️ Failed to update session activity: ${error}`);
      // Don't fail the entire refresh for session update issues
    }

    try {
      await this.refreshTokensService.revokeToken(tokenResult.id);
      this.logger.log(`🔒 Revoked old refresh token ID: ${tokenResult.id}`);
    } catch (error) {
      this.logger.error(`💥 Failed to revoke old refresh token: ${error}`);

      // If we can't revoke the old token, we should not proceed with creating a new one
      // This prevents token proliferation
      throw new InternalServerErrorException(
        'Failed to complete token rotation',
      );
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    try {
      await this.refreshTokensService.create({
        token: newTokens.refreshToken,
        userId: payload.sub,
        deviceId: deviceInfo.deviceId,
        ipAddress: deviceInfo.ip,
        userAgent: deviceInfo.userAgent,
        expiresAt,
      });
      this.logger.log(
        `✅ Token refresh completed successfully for user: ${payload.sub}`,
      );
    } catch (error) {
      this.logger.error(`💥 Failed to create new refresh token: ${error}`);
      throw new InternalServerErrorException(
        'Failed to complete token rotation',
      );
    }

    return {
      accessToken: newTokens.accessToken,
      refreshToken: newTokens.refreshToken,
      sessionToken,
      expiresIn: 3600,
    };
  }

  async logout(refreshToken: string, userId: string, sessionToken?: string) {
    let payload;
    try {
      payload = await this.jwtService.validateToken(refreshToken, 'refresh');
    } catch (error) {
      this.logger.error(`Invalid refresh token: ${error}`);
      // Token might be invalid, but still try to revoke if it exists
    }

    const tokenResult =
      await this.refreshTokensService.findValidToken(refreshToken);
    if (tokenResult && tokenResult.userId === userId) {
      await this.refreshTokensService.revokeToken(tokenResult.id);
    }

    if (sessionToken) {
      await this.sessionsService.terminateSessionByToken(sessionToken);
    }

    // Blacklist the refresh token
    if (payload?.jti) {
      const refreshTokenExpiry = new Date();
      refreshTokenExpiry.setDate(refreshTokenExpiry.getDate() + 7);

      await this.jwtService.blacklistToken(
        payload.jti,
        TokenType.REFRESH,
        refreshTokenExpiry,
        'Manual logout',
      );
    }

    return { message: 'Logged out successfully' };
  }

  async logoutAll(userId: string) {
    await this.sessionsService.terminateAllUserSessions(userId);

    await this.refreshTokensService.revokeAllUserTokens(userId);

    await this.blacklistedTokensService.blacklistAllUserTokens(
      userId,
      'Logout all devices',
    );

    return { message: 'Logged out from all devices successfully' };
  }

  async emergencyRevokeUser(userId: string, reason: string) {
    await this.sessionsService.terminateAllUserSessions(userId);

    await this.refreshTokensService.revokeAllUserTokens(userId);

    await this.blacklistedTokensService.blacklistAllUserTokens(
      userId,
      `Emergency revocation: ${reason}`,
    );

    return { message: `Emergency revocation completed for user ${userId}` };
  }

  async getUserSessions(userId: string): Promise<SessionResponseDto[]> {
    const result = await this.sessionsService.getUserActiveSessions(userId);

    return result;
  }

  async getSessionStats(userId: string): Promise<SessionStatsDto> {
    const result = await this.sessionsService.getSessionStats(userId);

    return result;
  }

  async terminateSession(sessionId: string): Promise<UserSession> {
    const result = await this.sessionsService.terminateSession(sessionId);

    return result;
  }

  async getUserPassword(userId: string): Promise<{ password: string }> {
    const authUser = await this.authUsersService.findById(userId);

    if (!authUser) {
      throw new UnauthorizedException('User not found');
    }

    return { password: authUser.password };
  }

  async cleanupUserData(
    userId: string,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const authUser = await this.authUsersService.findById(userId);

      if (!authUser) {
        return {
          success: true,
          message: 'User already deleted from auth service',
        };
      }

      await this.authUsersService.deleteUser(userId);

      this.logger.log(`Successfully cleaned up auth data for user ${userId}`);
      return { success: true, message: 'Auth data cleaned up successfully' };
    } catch (error) {
      this.logger.error(
        `Failed to cleanup auth data for user ${userId}: ${error.message}`,
      );
      throw new InternalServerErrorException('Failed to cleanup auth data');
    }
  }

  async verifyEmail(
    verifyEmailDto: VerifyEmailDto,
  ): Promise<VerifyEmailResponseDto> {
    const tokenRecord = await this.prisma.emailVerificationToken.findUnique({
      where: { token: verifyEmailDto.token },
      include: { user: true },
    });

    if (!tokenRecord) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    if (tokenRecord.expiresAt < new Date()) {
      await this.prisma.emailVerificationToken.delete({
        where: { id: tokenRecord.id },
      });
      throw new BadRequestException(
        'Verification token has expired. Please request a new one.',
      );
    }

    // Mark email as verified in user-service
    const updateResult = await this.microserviceClient.sendSafe(
      this.userService,
      { cmd: 'update_email_verified' },
      { userId: tokenRecord.userId, emailVerified: true },
      { operation: 'update email verified status' },
    );

    if (!updateResult.success) {
      throw new InternalServerErrorException('Failed to verify email');
    }

    // Delete the used token
    await this.prisma.emailVerificationToken.delete({
      where: { id: tokenRecord.id },
    });

    this.logger.log(
      `Email verified successfully for user ${tokenRecord.userId}`,
    );

    return {
      success: true,
      message: 'Email verified successfully',
      redirectUrl: '/profile-setup',
    };
  }

  async resendVerificationEmail(
    resendDto: ResendVerificationEmailDto,
  ): Promise<{ message: string }> {
    const authUser = await this.authUsersService.findByEmail(resendDto.email);

    if (!authUser) {
      throw new NotFoundException('User not found');
    }

    // Check if user already verified
    const userResult = await this.microserviceClient.sendSafe<UserResponseDto>(
      this.userService,
      USER_PATTERNS.USER_FIND_BY_ID,
      authUser.id,
      { operation: 'check email verification status' },
    );

    if (userResult.success && userResult.data?.emailVerified) {
      throw new BadRequestException('Email already verified');
    }

    // Delete any existing tokens for this user
    await this.prisma.emailVerificationToken.deleteMany({
      where: { userId: authUser.id },
    });

    // Generate new token
    const verificationToken = randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15);

    await this.prisma.emailVerificationToken.create({
      data: {
        userId: authUser.id,
        token: verificationToken,
        expiresAt,
      },
    });

    // Get user nickname
    const nickname = userResult.success ? userResult.data?.nickname ?? 'User' : 'User';

    // Send verification email
    await this.emailService.sendVerificationEmail(
      resendDto.email,
      verificationToken,
      nickname,
    );

    this.logger.log(`Verification email resent to ${resendDto.email}`);

    return { message: 'Verification email sent successfully' };
  }

  async forgotPassword(
    forgotPasswordDto: ForgotPasswordDto,
  ): Promise<ForgotPasswordResponseDto> {
    const authUser = await this.authUsersService.findByEmail(
      forgotPasswordDto.email,
    );

    if (!authUser) {
      this.logger.warn(
        `Password reset requested for non-existent email: ${forgotPasswordDto.email}`,
      );
      return {
        success: true,
        message:
          'Si cette adresse e-mail existe dans notre système, vous recevrez un lien de réinitialisation.',
      };
    }

    await this.prisma.passwordResetToken.deleteMany({
      where: { userId: authUser.id },
    });

    const resetToken = randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1);

    await this.prisma.passwordResetToken.create({
      data: {
        userId: authUser.id,
        token: resetToken,
        expiresAt,
        isUsed: false,
      },
    });

    const userResult = await this.microserviceClient.sendSafe<UserResponseDto>(
      this.userService,
      USER_PATTERNS.USER_FIND_BY_ID,
      authUser.id,
      { operation: 'get user profile for password reset' },
    );

    const nickname = userResult.success
      ? userResult.data?.nickname ?? 'User'
      : 'User';

    try {
      await this.emailService.sendPasswordResetEmail(
        forgotPasswordDto.email,
        resetToken,
        nickname,
      );
      this.logger.log(
        `Password reset email sent to ${forgotPasswordDto.email}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send password reset email to ${forgotPasswordDto.email}`,
        error,
      );
    }

    return {
      success: true,
      message:
        'Si cette adresse e-mail existe dans notre système, vous recevrez un lien de réinitialisation.',
    };
  }

  async resetPassword(
    resetPasswordDto: ResetPasswordDto,
  ): Promise<ResetPasswordResponseDto> {
    if (resetPasswordDto.newPassword !== resetPasswordDto.confirmPassword) {
      throw new BadRequestException('Les mots de passe ne correspondent pas');
    }

    const tokenRecord = await this.prisma.passwordResetToken.findUnique({
      where: { token: resetPasswordDto.token },
      include: { user: true },
    });

    if (!tokenRecord) {
      throw new BadRequestException(
        'Le lien de réinitialisation est invalide ou a expiré',
      );
    }

    if (tokenRecord.expiresAt < new Date()) {
      await this.prisma.passwordResetToken.delete({
        where: { id: tokenRecord.id },
      });
      throw new BadRequestException(
        'Le lien de réinitialisation a expiré. Veuillez demander un nouveau lien.',
      );
    }

    if (tokenRecord.isUsed) {
      throw new BadRequestException(
        'Ce lien de réinitialisation a déjà été utilisé. Veuillez demander un nouveau lien.',
      );
    }

    await this.authUsersService.updatePassword(
      tokenRecord.userId,
      resetPasswordDto.newPassword,
    );

    await this.prisma.passwordResetToken.update({
      where: { id: tokenRecord.id },
      data: { isUsed: true },
    });

    await this.logoutAll(tokenRecord.userId);

    this.logger.log(
      `Password successfully reset for user ${tokenRecord.userId}`,
    );

    return {
      success: true,
      message:
        'Votre mot de passe a été réinitialisé avec succès. Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.',
    };
  }

  private getLocationFromIP(ip: string): Promise<string> {
    // TODO: Implement real IP geolocation service
    // Mock implementation - integrate with real IP geolocation service
    return Promise.resolve(`Location for ${ip}`);
  }
}
