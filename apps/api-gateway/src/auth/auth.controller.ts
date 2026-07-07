import {
  BaseResponseDto,
  EmergencyRevokeDto,
  ForgotPasswordDto,
  ForgotPasswordResponseDto,
  LoginDto,
  LoginResponseDto,
  MicroserviceClient,
  RegisterDto,
  ResendVerificationEmailDto,
  ResetPasswordDto,
  ResetPasswordResponseDto,
  SessionResponseDto,
  SessionStatsDto,
  UserResponseDto,
  VerifyEmailDto,
  VerifyEmailResponseDto,
} from '@app/common';
import {
  AUTH_PATTERNS,
  MICROSERVICE_TOKENS,
  USER_PATTERNS,
} from '@app/microservices';
import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Ip,
  Param,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Request, Response } from 'express';
import { CurrentUser } from './decorators/current-user.decorator';
import { RequiresAuth } from './decorators/requiresAuth.decorator';
import { JwtGuard } from './guards/jwt/jwt.guard';

// Cookie configuration for refresh tokens
const REFRESH_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production', // HTTPS in production
  sameSite: 'strict' as const,
  path: '/auth', // Limit cookie scope to auth endpoints
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
};

/**
 * Auth Controller for API Gateway
 *
 * This controller provides HTTP endpoints that forward requests to the Auth microservice.
 * All responses are in the standardized BaseResponseDto format.
 *
 * Endpoints:
 * - POST /auth/login - User login
 * - POST /auth/register - User registration
 * - POST /auth/refresh - Refresh access token
 * - POST /auth/logout - User logout
 * - POST /auth/logout-all - Logout from all devices
 * - GET /auth/me - Get current user information
 * - GET /auth/sessions - Get user sessions
 * - DELETE /auth/sessions/:sessionId - Terminate session
 * - POST /auth/emergency-revoke - Emergency token revocation
 */
@Controller('auth')
export class AuthController {
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    @Inject(MICROSERVICE_TOKENS.AUTH_SERVICE)
    private readonly authServices: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
  ) {}

  @Get('health')
  @HttpCode(HttpStatus.OK)
  healthCheck() {
    return 'healthy';
  }

  /**
   * Get current user information
   * GET /auth/me
   */
  @RequiresAuth()
  @Get('me')
  @HttpCode(HttpStatus.OK)
  async getCurrentUser(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<UserResponseDto>> {
    return await this.microserviceClient.sendAndWrap<UserResponseDto>(
      this.userService,
      USER_PATTERNS.USER_FIND_BY_ID,
      { id: userId, requestingUserId: userId },
      { operation: 'get current user' },
    );
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Headers('user-agent') userAgent?: string,
    @Ip() ip?: string,
  ): Promise<BaseResponseDto<Omit<LoginResponseDto, 'refreshToken'>>> {
    const deviceInfo = this.extractDeviceInfo(req, userAgent, ip);

    // Get full response from auth service
    const authResponse =
      await this.microserviceClient.sendAndWrap<LoginResponseDto>(
        this.authServices,
        AUTH_PATTERNS.AUTH_LOGIN,
        { ...loginDto, ...deviceInfo },
        { operation: 'login User' },
      );

    // Set refresh token in HTTP-only cookie
    if (authResponse.success && authResponse.data?.refreshToken) {
      res.cookie(
        'refreshToken',
        authResponse.data.refreshToken,
        REFRESH_TOKEN_COOKIE_OPTIONS,
      );
    }

    // Return response without refresh token in body
    return {
      success: authResponse.success,
      message: authResponse.message,
      error: authResponse.error,
      data: authResponse.data
        ? {
            accessToken: authResponse.data.accessToken,
            sessionToken: authResponse.data.sessionToken,
            expiresIn: authResponse.data.expiresIn,
          }
        : undefined,
    };
  }

  @Post('register')
  @HttpCode(HttpStatus.OK)
  async register(
    @Body() registerDto: Omit<RegisterDto, 'slug'>,
  ): Promise<BaseResponseDto<Omit<UserResponseDto, 'password'>>> {
    return await this.microserviceClient.sendAndWrap(
      this.authServices,
      AUTH_PATTERNS.AUTH_REGISTER,
      registerDto,
      { operation: 'register User' },
    );
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshToken(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Headers('user-agent') userAgent?: string,
    @Ip() ip?: string,
  ): Promise<BaseResponseDto<Omit<LoginResponseDto, 'refreshToken'>>> {
    // Extract refresh token from HTTP-only cookie
    const refreshToken = req.cookies.refreshToken as string | undefined;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token not found');
    }

    const deviceInfo = this.extractDeviceInfo(req, userAgent, ip);

    // Call auth service with refresh token
    const authResponse =
      await this.microserviceClient.sendAndWrap<LoginResponseDto>(
        this.authServices,
        AUTH_PATTERNS.AUTH_REFRESH_TOKEN,
        { refreshToken, ...deviceInfo },
        { operation: 'refresh token' },
      );

    // Set new refresh token in HTTP-only cookie
    if (authResponse.success && authResponse.data?.refreshToken) {
      res.cookie(
        'refreshToken',
        authResponse.data.refreshToken,
        REFRESH_TOKEN_COOKIE_OPTIONS,
      );
    } else {
      // Clear cookie if refresh failed
      res.clearCookie('refreshToken', { path: '/auth' });
      throw new UnauthorizedException('Refresh token is invalid or expired');
    }

    // Return response without refresh token in body
    return {
      success: authResponse.success,
      message: authResponse.message,
      error: authResponse.error,
      data: {
        accessToken: authResponse.data.accessToken,
        sessionToken: authResponse.data.sessionToken,
        expiresIn: authResponse.data.expiresIn,
      },
    };
  }

  @Post('logout')
  @UseGuards(JwtGuard)
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto> {
    // Extract refresh token from HTTP-only cookie
    const refreshToken = req.cookies.refreshToken as string | undefined;

    // Clear refresh token cookie immediately
    res.clearCookie('refreshToken', { path: '/auth' });

    if (!refreshToken) {
      // If no refresh token, just return success (user was already logged out)
      return {
        success: true,
        message: 'Logged out successfully',
      };
    }

    // Call logout service with refresh token and user ID
    return await this.microserviceClient.sendAndWrap(
      this.authServices,
      AUTH_PATTERNS.AUTH_LOGOUT,
      { refreshToken, userId },
      { operation: 'logout user' },
    );
  }

  @Post('logout-all')
  @UseGuards(JwtGuard)
  @HttpCode(HttpStatus.OK)
  async logoutAll(
    @CurrentUser('sub') userId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<BaseResponseDto> {
    // Clear refresh token cookie
    res.clearCookie('refreshToken', { path: '/auth' });

    return await this.microserviceClient.sendAndWrap(
      this.authServices,
      AUTH_PATTERNS.AUTH_LOGOUT_ALL,
      { userId },
      { operation: 'logout all devices' },
    );
  }

  @Post('emergency-revoke')
  @UseGuards(JwtGuard)
  @HttpCode(HttpStatus.OK)
  async emergencyRevoke(
    @Body() emergencyRevokeDto: EmergencyRevokeDto,
  ): Promise<BaseResponseDto> {
    return await this.microserviceClient.sendAndWrap(
      this.authServices,
      AUTH_PATTERNS.AUTH_EMERGENCY_REVOKE,
      emergencyRevokeDto,
      { operation: 'emergency revoke user' },
    );
  }

  @Get('sessions/:userId')
  @HttpCode(HttpStatus.OK)
  async getUserSessions(
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<SessionResponseDto[]>> {
    return await this.microserviceClient.sendAndWrap(
      this.authServices,
      AUTH_PATTERNS.AUTH_GET_USER_SESSIONS,
      userId,
      { operation: 'get user sessions' },
    );
  }

  @Get('sessions/:userId/stats')
  @HttpCode(HttpStatus.OK)
  async getSessionStats(
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<SessionStatsDto>> {
    return await this.microserviceClient.sendAndWrap(
      this.authServices,
      AUTH_PATTERNS.AUTH_GET_SESSION_STATS,
      userId,
      { operation: 'get session stats' },
    );
  }

  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  async terminateSession(@Param('sessionId') sessionId: string) {
    return await this.microserviceClient.sendAndWrap(
      this.authServices,
      AUTH_PATTERNS.AUTH_TERMINATE_SESSION,
      sessionId,
      { operation: 'terminate session' },
    );
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(
    @Body() verifyEmailDto: VerifyEmailDto,
  ): Promise<BaseResponseDto<VerifyEmailResponseDto>> {
    return await this.microserviceClient.sendAndWrap<VerifyEmailResponseDto>(
      this.authServices,
      { cmd: 'verify_email' },
      verifyEmailDto,
      { operation: 'verify email' },
    );
  }

  @Post('resend-verification-email')
  @HttpCode(HttpStatus.OK)
  async resendVerificationEmail(
    @Body() resendDto: ResendVerificationEmailDto,
  ): Promise<BaseResponseDto<{ message: string }>> {
    return await this.microserviceClient.sendAndWrap<{ message: string }>(
      this.authServices,
      { cmd: 'resend_verification_email' },
      resendDto,
      { operation: 'resend verification email' },
    );
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(
    @Body() forgotPasswordDto: ForgotPasswordDto,
  ): Promise<BaseResponseDto<ForgotPasswordResponseDto>> {
    return await this.microserviceClient.sendAndWrap<ForgotPasswordResponseDto>(
      this.authServices,
      AUTH_PATTERNS.AUTH_FORGOT_PASSWORD,
      forgotPasswordDto,
      { operation: 'forgot password' },
    );
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(
    @Body() resetPasswordDto: ResetPasswordDto,
  ): Promise<BaseResponseDto<ResetPasswordResponseDto>> {
    return await this.microserviceClient.sendAndWrap<ResetPasswordResponseDto>(
      this.authServices,
      AUTH_PATTERNS.AUTH_RESET_PASSWORD,
      resetPasswordDto,
      { operation: 'reset password' },
    );
  }

  private extractDeviceInfo(req: Request, userAgent?: string, ip?: string) {
    const deviceId = this.generateDeviceId(userAgent, ip);

    return {
      deviceId,
      ipAddress: ip ?? req.ip ?? req.socket.remoteAddress ?? 'unknown',
      userAgent: userAgent ?? req.headers['user-agent'] ?? 'unknown',
    };
  }

  private generateDeviceId(userAgent?: string, ip?: string): string {
    const ua = userAgent ?? 'unknown';
    const ipAddr = ip ?? 'unknown';

    const combined = `${ua}-${ipAddr}`;
    return Buffer.from(combined).toString('base64').substring(0, 16);
  }
}
