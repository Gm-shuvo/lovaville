import { IJwtPayload } from '@app/common';
import { MICROSERVICE_TOKENS } from '@app/microservices';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  // private readonly microserviceClient = new MicroserviceClient();

  constructor(
    private readonly configService: ConfigService,
    @Inject(MICROSERVICE_TOKENS.AUTH_SERVICE)
    private readonly authService: ClientProxy,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get('jwt.secret') ?? '',
    });
  }

  validate(payload: IJwtPayload): IJwtPayload {
    // console.log('validating following token', payload);
    return payload;
  }
}
