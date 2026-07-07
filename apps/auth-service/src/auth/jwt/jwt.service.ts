import { IJwtPayload } from '@app/common';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { v4 as uuidv4 } from 'uuid';
import { BlacklistedTokensService } from '../../blacklisted-tokens/blacklisted-tokens.service';
import { TokenType } from '../../generated/prisma';

@Injectable()
export class JwtTokenService {
  private readonly logger = new Logger(JwtTokenService.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly blacklistedTokensService: BlacklistedTokensService,
  ) {}

  async generateAccessToken(payload: IJwtPayload): Promise<string> {
    const tokenPayload = {
      ...payload,
      jti: uuidv4(),
    };
    return this.jwtService.signAsync(tokenPayload, {
      secret: this.configService.get('auth.jwtSecret'),
      expiresIn: this.configService.get('auth.jwtExpiresIn'),
    });
  }

  async generateRefreshToken(payload: IJwtPayload): Promise<string> {
    const tokenPayload = {
      ...payload,
      jti: uuidv4(),
    };
    return this.jwtService.signAsync(tokenPayload, {
      secret: this.configService.get('auth.jwtRefreshSecret'),
      expiresIn: this.configService.get('auth.refreshTokenExpiresIn'),
    });
  }

  async generateTokenPair(
    payload: IJwtPayload,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const [accessToken, refreshToken] = await Promise.all([
      this.generateAccessToken(payload),
      this.generateRefreshToken(payload),
    ]);

    return { accessToken, refreshToken };
  }

  async validateToken(
    token: string,
    type: 'access' | 'refresh',
  ): Promise<IJwtPayload> {
    let decodedToken: IJwtPayload;

    try {
      if (type === 'access') {
        decodedToken = await this.jwtService.verifyAsync(token, {
          secret: this.configService.get('auth.jwtSecret'),
        });
      } else {
        decodedToken = await this.jwtService.verifyAsync(token, {
          secret: this.configService.get('auth.jwtRefreshSecret'),
        });
      }
    } catch (error) {
      this.logger.error(`Invalid token: ${error}`);
      throw new UnauthorizedException('Invalid token');
    }

    if (decodedToken.jti) {
      const isBlacklisted = await this.checkTokenBlacklist(decodedToken.jti);

      if (isBlacklisted) {
        throw new UnauthorizedException('Token is blacklisted');
      }
    }

    return decodedToken;
  }

  private async checkTokenBlacklist(jti: string): Promise<boolean> {
    try {
      const result =
        await this.blacklistedTokensService.isTokenBlacklisted(jti);
      return result;
    } catch (error) {
      this.logger.error(`Error checking token blacklist: ${error}`);
      return false;
    }
  }

  async blacklistToken(
    jti: string,
    tokenType: TokenType,
    expiresAt: Date,
    reason?: string,
  ) {
    return await this.blacklistedTokensService.blacklistToken({
      jti,
      tokenType,
      expiresAt,
      reason,
    });
  }
}
