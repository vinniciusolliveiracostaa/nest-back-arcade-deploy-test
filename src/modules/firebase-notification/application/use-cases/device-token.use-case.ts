import { Injectable } from '@nestjs/common';
import { IDeviceTokenRepository } from '../../domain/repositories/device-token.repository';
import { CreateDeviceTokenData, DeviceTokenEntity } from '../../domain/entities/device-token.entity';

@Injectable()
export class RegisterDeviceTokenUseCase {
  constructor(private readonly deviceTokenRepository: IDeviceTokenRepository) {}

  async execute(data: CreateDeviceTokenData): Promise<DeviceTokenEntity> {
    const existing = await this.deviceTokenRepository.findByToken(data.fcmToken);
    
    if (existing) {
      return this.deviceTokenRepository.updateLastUsed(data.fcmToken);
    }

    return this.deviceTokenRepository.create(data);
  }
}

@Injectable()
export class RemoveDeviceTokenUseCase {
  constructor(private readonly deviceTokenRepository: IDeviceTokenRepository) {}

  async execute(fcmToken: string): Promise<void> {
    return this.deviceTokenRepository.delete(fcmToken);
  }
}

@Injectable()
export class GetUserDeviceTokensUseCase {
  constructor(private readonly deviceTokenRepository: IDeviceTokenRepository) {}

  async execute(userId: string): Promise<DeviceTokenEntity[]> {
    return this.deviceTokenRepository.findByUserId(userId);
  }
}