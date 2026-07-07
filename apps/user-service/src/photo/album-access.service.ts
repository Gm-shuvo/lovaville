import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  AccessDuration,
  CheckAlbumAccessResponseDto,
  CreateNotificationDto,
  MicroserviceClient,
  NotificationType,
  PrivateAlbumAccessRequestResponseDto,
  PrivateAlbumAccessResponseDto,
  PrivateAlbumAccessStatus,
} from '@app/common';
import { MICROSERVICE_TOKENS, NOTIFICATION_PATTERNS } from '@app/microservices';
import { ClientProxy } from '@nestjs/microservices';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AlbumAccessService {
  private readonly logger = new Logger(AlbumAccessService.name);
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(MICROSERVICE_TOKENS.NOTIFICATION_SERVICE)
    private readonly notificationService: ClientProxy,
  ) {}

  private calculateExpirationDate(duration: AccessDuration): Date | null {
    if (duration === AccessDuration.PERMANENT) {
      return null;
    }

    const now = new Date();
    switch (duration) {
      case AccessDuration.HOURS_24:
        return new Date(now.getTime() + 24 * 60 * 60 * 1000);
      case AccessDuration.HOURS_48:
        return new Date(now.getTime() + 48 * 60 * 60 * 1000);
      case AccessDuration.WEEK_1:
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      case AccessDuration.MONTH_1:
        return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      default:
        return null;
    }
  }

  async requestPrivateAlbumAccess(
    requesterId: string,
    ownerId: string,
    message?: string,
  ): Promise<PrivateAlbumAccessRequestResponseDto> {
    if (requesterId === ownerId) {
      this.logger.warn(`User ${requesterId} tried to request access to own album`);
      throw new BadRequestException('Cannot request access to your own album');
    }

    const owner = await this.prisma.user.findUnique({ where: { id: ownerId } });
    if (!owner) {
      throw new NotFoundException('Album owner not found');
    }

    const requester = await this.prisma.user.findUnique({ where: { id: requesterId } });
    if (!requester) {
      throw new NotFoundException('Requester not found');
    }

    const existingAccess = await this.prisma.privateAlbumAccess.findUnique({
      where: { grantedTo_ownerId: { grantedTo: requesterId, ownerId } },
    });

    if (existingAccess) {
      this.logger.warn(`User ${requesterId} already has access to ${ownerId}'s album`);
      throw new BadRequestException('You already have access to this album');
    }

    const existingRequest = await this.prisma.privateAlbumAccessRequest.findUnique({
      where: { requesterId_ownerId: { requesterId, ownerId } },
    });

    if (existingRequest) {
      if (existingRequest.status === 'PENDING') {
        this.logger.warn(`User ${requesterId} has pending request for ${ownerId}'s album`);
        throw new BadRequestException('You already have a pending request');
      }

      this.logger.log(`Updating existing request from ${requesterId} to ${ownerId}`);
      const updated = await this.prisma.privateAlbumAccessRequest.update({
        where: { id: existingRequest.id },
        data: {
          status: 'PENDING',
          message,
          createdAt: new Date(),
          respondedAt: null,
        },
      });

      return {
        ...updated,
        message: updated.message ?? undefined,
        respondedAt: updated.respondedAt ?? undefined,
        status: PrivateAlbumAccessStatus.PENDING,
      };
    }

    this.logger.log(`Creating new access request from ${requesterId} to ${ownerId}`);
    const request = await this.prisma.privateAlbumAccessRequest.create({
      data: {
        requesterId,
        ownerId,
        message,
        status: 'PENDING',
      },
    });

    const notificationDto: CreateNotificationDto = {
      userId: ownerId,
      type: NotificationType.PRIVATE_ALBUM_ACCESS_REQUESTED,
      title: 'Private Album Access Request',
      message: `Someone requested access to your private album`,
      sourceUserId: requesterId,
      sourceType: 'private_album_access_request',
      sourceId: request.id,
    };

    void this.microserviceClient.sendSafe(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
      notificationDto,
      { operation: 'create notification for album access request' },
    );

    return {
      ...request,
      message: request.message ?? undefined,
      respondedAt: request.respondedAt ?? undefined,
      status: PrivateAlbumAccessStatus[request.status as keyof typeof PrivateAlbumAccessStatus],
    };
  }

  async respondToAccessRequest(
    requestId: string,
    ownerId: string,
    approved: boolean,
    duration: AccessDuration = AccessDuration.PERMANENT,
  ): Promise<PrivateAlbumAccessRequestResponseDto> {
    const request = await this.prisma.privateAlbumAccessRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new NotFoundException('Access request not found');
    }

    if (request.ownerId !== ownerId) {
      this.logger.warn(`User ${ownerId} tried to respond to request ${requestId} owned by ${request.ownerId}`);
      throw new BadRequestException('You can only respond to your own requests');
    }

    if (request.status !== 'PENDING') {
      this.logger.warn(`Request ${requestId} already responded with status ${request.status}`);
      throw new BadRequestException('Request has already been responded to');
    }

    this.logger.log(`User ${ownerId} ${approved ? 'approved' : 'rejected'} request ${requestId} from ${request.requesterId}`);

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedRequest = await tx.privateAlbumAccessRequest.update({
        where: { id: requestId },
        data: {
          status: approved ? 'APPROVED' : 'REJECTED',
          respondedAt: new Date(),
        },
      });

      if (approved) {
        const expiresAt = this.calculateExpirationDate(duration);
        await tx.privateAlbumAccess.upsert({
          where: {
            grantedTo_ownerId: {
              grantedTo: request.requesterId,
              ownerId: request.ownerId,
            },
          },
          create: {
            grantedTo: request.requesterId,
            ownerId: request.ownerId,
            duration,
            expiresAt,
          },
          update: {
            grantedAt: new Date(),
            duration,
            expiresAt,
          },
        });
      }

      return {
        ...updatedRequest,
        message: updatedRequest.message ?? undefined,
        respondedAt: updatedRequest.respondedAt ?? undefined,
        status: PrivateAlbumAccessStatus[updatedRequest.status as keyof typeof PrivateAlbumAccessStatus],
      };
    });

    const notificationDto: CreateNotificationDto = {
      userId: request.requesterId,
      type: approved
        ? NotificationType.PRIVATE_ALBUM_ACCESS_GRANTED
        : NotificationType.PRIVATE_ALBUM_ACCESS_REJECTED,
      title: approved ? 'Album Access Granted' : 'Album Access Rejected',
      message: approved
        ? 'Your request to access private album was approved'
        : 'Your request to access private album was rejected',
      sourceUserId: ownerId,
      sourceType: 'private_album_access_response',
      sourceId: request.id,
    };

    void this.microserviceClient.sendSafe(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
      notificationDto,
      { operation: 'create notification for album access response' },
    );

    return result;
  }

  async getAccessRequests(ownerId: string): Promise<PrivateAlbumAccessRequestResponseDto[]> {
    const requests = await this.prisma.privateAlbumAccessRequest.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      include: {
        requester: {
          select: {
            id: true,
            nickname: true,
            slug: true,
            profile: {
              select: {
                profilePictureUrl: true,
              },
            },
          },
        },
      },
    });

    return requests.map((r) => ({
      ...r,
      message: r.message ?? undefined,
      respondedAt: r.respondedAt ?? undefined,
      status: PrivateAlbumAccessStatus[r.status as keyof typeof PrivateAlbumAccessStatus],
      requester: {
        id: r.requester.id,
        nickname: r.requester.nickname,
        slug: r.requester.slug,
        profilePictureUrl: r.requester.profile?.profilePictureUrl ?? undefined,
      },
    }));
  }

  async getGrantedAccesses(ownerId: string): Promise<PrivateAlbumAccessResponseDto[]> {
    const accesses = await this.prisma.privateAlbumAccess.findMany({
      where: { ownerId },
      orderBy: { grantedAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            slug: true,
            profile: {
              select: {
                profilePictureUrl: true,
              },
            },
          },
        },
      },
    });

    return accesses.map((a) => ({
      id: a.id,
      grantedTo: a.grantedTo,
      ownerId: a.ownerId,
      grantedAt: a.grantedAt,
      duration: a.duration as AccessDuration,
      expiresAt: a.expiresAt ?? undefined,
      user: {
        id: a.user.id,
        nickname: a.user.nickname,
        slug: a.user.slug,
        profilePictureUrl: a.user.profile?.profilePictureUrl ?? undefined,
      },
    }));
  }

  async revokeAccess(accessId: string, ownerId: string): Promise<void> {
    const access = await this.prisma.privateAlbumAccess.findUnique({
      where: { id: accessId },
    });

    if (!access) {
      throw new NotFoundException('Access grant not found');
    }

    if (access.ownerId !== ownerId) {
      this.logger.warn(`User ${ownerId} tried to revoke access ${accessId} owned by ${access.ownerId}`);
      throw new BadRequestException('You can only revoke your own grants');
    }

    this.logger.log(`User ${ownerId} revoked access for user ${access.grantedTo}`);
    await this.prisma.privateAlbumAccess.delete({
      where: { id: accessId },
    });

    const notificationDto: CreateNotificationDto = {
      userId: access.grantedTo,
      type: NotificationType.PRIVATE_ALBUM_ACCESS_REVOKED,
      title: 'Album Access Revoked',
      message: 'Your access to a private album has been revoked',
      sourceUserId: ownerId,
      sourceType: 'private_album_access_revoke',
      sourceId: accessId,
    };

    void this.microserviceClient.sendSafe(
      this.notificationService,
      NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
      notificationDto,
      { operation: 'create notification for album access revoke' },
    );
  }

  async checkAlbumAccess(
    viewerId: string,
    ownerId: string,
  ): Promise<CheckAlbumAccessResponseDto> {
    if (viewerId === ownerId) {
      return {
        canViewPublic: true,
        canViewPrivate: true,
        hasAccess: true,
        reason: 'Own album',
      };
    }

    const access = await this.prisma.privateAlbumAccess.findUnique({
      where: {
        grantedTo_ownerId: {
          grantedTo: viewerId,
          ownerId,
        },
      },
    });

    if (!access) {
      return {
        canViewPublic: true,
        canViewPrivate: false,
        hasAccess: false,
        reason: 'No access',
      };
    }

    const isExpired = access.expiresAt && access.expiresAt < new Date();
    if (isExpired) {
      return {
        canViewPublic: true,
        canViewPrivate: false,
        hasAccess: false,
        reason: 'Access expired',
      };
    }

    return {
      canViewPublic: true,
      canViewPrivate: true,
      hasAccess: true,
      reason: 'Access granted',
      duration: access.duration as AccessDuration,
      expiresAt: access.expiresAt ?? undefined,
    };
  }

  async getMyAccessRequestStatus(
    requesterId: string,
    ownerId: string,
  ): Promise<PrivateAlbumAccessRequestResponseDto | null> {
    const request = await this.prisma.privateAlbumAccessRequest.findUnique({
      where: {
        requesterId_ownerId: { requesterId, ownerId },
      },
    });

    if (!request) {
      return null;
    }

    return {
      ...request,
      message: request.message ?? undefined,
      respondedAt: request.respondedAt ?? undefined,
      status: PrivateAlbumAccessStatus[request.status as keyof typeof PrivateAlbumAccessStatus],
    };
  }

  async removeExpiredAccesses(): Promise<number> {
    const now = new Date();
    const expiredAccesses = await this.prisma.privateAlbumAccess.findMany({
      where: {
        expiresAt: {
          not: null,
          lt: now,
        },
      },
    });

    if (expiredAccesses.length === 0) {
      this.logger.log('No expired accesses to remove');
      return 0;
    }

    this.logger.log(`Removing ${expiredAccesses.length} expired access(es)`);

    for (const access of expiredAccesses) {
      await this.prisma.privateAlbumAccess.delete({
        where: { id: access.id },
      });

      const notificationDto: CreateNotificationDto = {
        userId: access.grantedTo,
        type: NotificationType.PRIVATE_ALBUM_ACCESS_REVOKED,
        title: 'Album Access Expired',
        message: 'Your temporary access to a private album has expired',
        sourceUserId: access.ownerId,
        sourceType: 'private_album_access_expired',
        sourceId: access.id,
      };

      void this.microserviceClient.sendSafe(
        this.notificationService,
        NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
        notificationDto,
        { operation: 'create notification for expired album access' },
      );
    }

    return expiredAccesses.length;
  }
}
