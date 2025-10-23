import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import { IDeviceTokenRepository } from '../../domain/repositories/device-token.repository';
import { CreateDeviceTokenData, DeviceTokenEntity } from '../../domain/entities/device-token.entity';

@Injectable()
export class DeviceTokenRepositoryImpl implements IDeviceTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateDeviceTokenData): Promise<DeviceTokenEntity> {
    const token = await this.prisma.deviceToken.upsert({
      where: { fcmToken: data.fcmToken },
      update: {
        userId: data.userId,
        platform: data.platform,
      },
      create: {
        userId: data.userId,
        fcmToken: data.fcmToken,
        platform: data.platform,
      },
    });

    return new DeviceTokenEntity({
      userId: token.userId,
      fcmToken: token.fcmToken,
      platform: token.platform as 'ios' | 'android' | 'web',
      createdAt: token.createdAt,
    });
  }

  async findByUserId(userId: string): Promise<DeviceTokenEntity[]> {
    const tokens = await this.prisma.deviceToken.findMany({
      where: { userId },
    });

    return tokens.map(t => new DeviceTokenEntity({
      userId: t.userId,
      fcmToken: t.fcmToken,
      platform: t.platform as 'ios' | 'android' | 'web',
      createdAt: t.createdAt,
    }));
  }

  async findByToken(fcmToken: string): Promise<DeviceTokenEntity | null> {
    const token = await this.prisma.deviceToken.findFirst({
      where: { fcmToken }
    });
   
    if (!token) return null;
   
    return new DeviceTokenEntity({
      userId: token.userId,
      fcmToken: token.fcmToken,
      platform: token.platform as 'ios' | 'android' | 'web',
      createdAt: token.createdAt,
    });
  }

  async updateLastUsed(fcmToken: string): Promise<DeviceTokenEntity> {
    const token = await this.prisma.deviceToken.update({
      where: { fcmToken },
      data: {
        // Se você tiver o campo lastUsedAt no schema, descomente a linha abaixo:
        // lastUsedAt: new Date(),
      },
    });

    return new DeviceTokenEntity({
      userId: token.userId,
      fcmToken: token.fcmToken,
      platform: token.platform as 'ios' | 'android' | 'web',
      createdAt: token.createdAt,
    });
  }

  async delete(fcmToken: string): Promise<void> {
    await this.prisma.deviceToken.delete({
      where: { fcmToken },
    });
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.prisma.deviceToken.deleteMany({
      where: { userId },
    });
  }
}