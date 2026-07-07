import {
  ForgotPasswordDto,
  RegisterDto,
  ResendVerificationEmailDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from '@app/common';
import { AUTH_PATTERNS } from '@app/microservices';
import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import {
  EmergencyRevokeDto,
  LogoutAllRequestDto,
  LogoutRequestDto,
  RefreshTokenRequestDto,
} from './dto/refresh-token.dto';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);
  constructor(private readonly authService: AuthService) {}

  @MessagePattern(AUTH_PATTERNS.AUTH_LOGIN)
  async login(@Payload() loginDto: LoginDto) {
    this.logger.log('loginDto', loginDto);
    return await this.authService.login(loginDto);
  }

  @MessagePattern(AUTH_PATTERNS.AUTH_REGISTER)
  async register(@Payload() registerDto: RegisterDto) {
    return await this.authService.register(registerDto);
  }
  @MessagePattern(AUTH_PATTERNS.AUTH_REFRESH_TOKEN)
  async refreshToken(@Payload() data: RefreshTokenRequestDto) {
    return await this.authService.refreshToken(data.refreshToken, {
      deviceId: data.deviceId,
      ip: data.ipAddress,
      userAgent: data.userAgent,
    });
  }

  @MessagePattern(AUTH_PATTERNS.AUTH_LOGOUT)
  async logout(@Payload() data: LogoutRequestDto) {
    this.logger.log('logout', data);
    return await this.authService.logout(
      data.refreshToken,
      data.userId,
      data.sessionToken,
    );
  }

  @MessagePattern(AUTH_PATTERNS.AUTH_LOGOUT_ALL)
  async logoutAll(@Payload() data: LogoutAllRequestDto) {
    return await this.authService.logoutAll(data.userId);
  }

  @MessagePattern(AUTH_PATTERNS.AUTH_EMERGENCY_REVOKE)
  async emergencyRevokeUser(@Payload() data: EmergencyRevokeDto) {
    return await this.authService.emergencyRevokeUser(data.userId, data.reason);
  }

  @MessagePattern(AUTH_PATTERNS.AUTH_GET_USER_SESSIONS)
  async getUserSessions(@Payload() userId: string) {
    return await this.authService.getUserSessions(userId);
  }

  @MessagePattern(AUTH_PATTERNS.AUTH_GET_SESSION_STATS)
  async getSessionStats(@Payload() userId: string) {
    return await this.authService.getSessionStats(userId);
  }

  @MessagePattern(AUTH_PATTERNS.AUTH_TERMINATE_SESSION)
  async terminateSession(@Payload() sessionId: string) {
    return await this.authService.terminateSession(sessionId);
  }

  @MessagePattern(AUTH_PATTERNS.AUTH_GET_USER_PASSWORD)
  async getUserPassword(@Payload() payload: { userId: string }) {
    return await this.authService.getUserPassword(payload.userId);
  }

  @MessagePattern(AUTH_PATTERNS.AUTH_CLEANUP_USER_DATA)
  async cleanupUserData(@Payload() payload: { userId: string }) {
    return await this.authService.cleanupUserData(payload.userId);
  }

  @MessagePattern({ cmd: 'verify_email' })
  async verifyEmail(@Payload() verifyEmailDto: VerifyEmailDto) {
    return await this.authService.verifyEmail(verifyEmailDto);
  }

  @MessagePattern({ cmd: 'resend_verification_email' })
  async resendVerificationEmail(@Payload() resendDto: ResendVerificationEmailDto) {
    return await this.authService.resendVerificationEmail(resendDto);
  }

  @MessagePattern(AUTH_PATTERNS.AUTH_FORGOT_PASSWORD)
  async forgotPassword(@Payload() forgotPasswordDto: ForgotPasswordDto) {
    return await this.authService.forgotPassword(forgotPasswordDto);
  }

  @MessagePattern(AUTH_PATTERNS.AUTH_RESET_PASSWORD)
  async resetPassword(@Payload() resetPasswordDto: ResetPasswordDto) {
    return await this.authService.resetPassword(resetPasswordDto);
  }
}
