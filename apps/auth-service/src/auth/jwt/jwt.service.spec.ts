import { IJwtPayload, UserRole } from '@app/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtTokenService } from './jwt.service';

describe('JwtService', () => {
  let service: JwtTokenService;
  let jwtService: JwtService;
  let configService: ConfigService;

  const payload: IJwtPayload = {
    sub: '123',
    email: 'test@test.com',
    roles: [UserRole.ADMIN],
    identityVerified: false,
  };

  const mockToken = 'mock-access-token';
  const mockRefreshToken = 'mock-refresh-token';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtTokenService,
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn(),
            verifyAsync: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<JwtTokenService>(JwtTokenService);
    jwtService = module.get<JwtService>(JwtService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('it should generate access token', async () => {
    (configService.get as jest.Mock)
      .mockReturnValueOnce('mock-secret')
      .mockReturnValueOnce('1h');

    (jwtService.signAsync as jest.Mock).mockResolvedValue(mockToken);

    const token = await service.generateAccessToken(payload);

    expect(token).toBe(mockToken);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    expect((jwtService.signAsync as jest.Mock).mock.calls[0][0]).toEqual(
      payload,
    );
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    expect((jwtService.signAsync as jest.Mock).mock.calls[0][1]).toEqual({
      secret: 'mock-secret',
      expiresIn: '1h',
    });
  });

  it('it should generate refresh token', async () => {
    (configService.get as jest.Mock)
      .mockReturnValueOnce('mock-refresh-secret')
      .mockReturnValueOnce('1h');

    (jwtService.signAsync as jest.Mock).mockResolvedValue(mockRefreshToken);

    const token = await service.generateRefreshToken(payload);

    expect(token).toBe(mockRefreshToken);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    expect((jwtService.signAsync as jest.Mock).mock.calls[0][0]).toEqual(
      payload,
    );
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    expect((jwtService.signAsync as jest.Mock).mock.calls[0][1]).toEqual({
      secret: 'mock-refresh-secret',
      expiresIn: '1h',
    });
  });
  it('should generate both tokens', async () => {
    (configService.get as jest.Mock)
      .mockReturnValueOnce('mock-secret')
      .mockReturnValueOnce('1h')
      .mockReturnValueOnce('mock-refresh-secret')
      .mockReturnValueOnce('7d');

    (jwtService.signAsync as jest.Mock)
      .mockResolvedValueOnce(mockToken)
      .mockResolvedValueOnce(mockRefreshToken);

    const tokenPair = await service.generateTokenPair(payload);

    expect(tokenPair.accessToken).toBe(mockToken);
    expect(tokenPair.refreshToken).toBe(mockRefreshToken);

    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    expect((jwtService.signAsync as jest.Mock).mock.calls[0][0]).toEqual(
      payload,
    );
  });

  it('should not validate access Token', async () => {
    (configService.get as jest.Mock)
      .mockReturnValueOnce('mock-secret')
      .mockReturnValueOnce('1h');

    (jwtService.verifyAsync as jest.Mock).mockResolvedValueOnce(false);
    const token = 'Access-token-is-here';

    const validated = await service.validateToken(token, 'access');
    expect(validated).toBeFalsy();
  });

  it('should validate access Token', async () => {
    (configService.get as jest.Mock)
      .mockReturnValueOnce('mock-secret')
      .mockReturnValueOnce('1h');

    (jwtService.signAsync as jest.Mock).mockResolvedValue(mockToken);

    const token = await service.generateAccessToken(payload);

    (configService.get as jest.Mock)
      .mockReturnValueOnce('mock-secret')
      .mockReturnValueOnce('1h');

    (jwtService.verifyAsync as jest.Mock).mockResolvedValueOnce(true);

    const validated = await service.validateToken(token, 'access');
    expect(validated).toBeTruthy();
  });
  it('should not validate access Token', async () => {
    (configService.get as jest.Mock)
      .mockReturnValueOnce('mock-refresh-secret')
      .mockReturnValueOnce('1h');

    (jwtService.verifyAsync as jest.Mock).mockResolvedValueOnce(false);
    const token = 'refresh-token-is-here';

    const validated = await service.validateToken(token, 'refresh');
    expect(validated).toBeFalsy();
  });

  it('should validate access Token', async () => {
    (configService.get as jest.Mock)
      .mockReturnValueOnce('mock-refresh-secret')
      .mockReturnValueOnce('1h');

    (jwtService.signAsync as jest.Mock).mockResolvedValue(mockToken);

    const token = await service.generateAccessToken(payload);

    (configService.get as jest.Mock)
      .mockReturnValueOnce('mock-refresh-secret')
      .mockReturnValueOnce('1h');

    (jwtService.verifyAsync as jest.Mock).mockResolvedValueOnce(true);

    const validated = await service.validateToken(token, 'refresh');
    expect(validated).toBeTruthy();
  });
});
