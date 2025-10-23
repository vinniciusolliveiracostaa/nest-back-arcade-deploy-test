import { CreateDeviceTokenData, DeviceTokenEntity } from '../entities/device-token.entity';

export interface IDeviceTokenRepository {
  create(data: CreateDeviceTokenData): Promise<DeviceTokenEntity>;
  findByUserId(userId: string): Promise<DeviceTokenEntity[]>;
  findByToken(fcmToken: string): Promise<DeviceTokenEntity | null>;
  updateLastUsed(fcmToken: string): Promise<DeviceTokenEntity>;
  delete(fcmToken: string): Promise<void>;
  deleteByUserId(userId: string): Promise<void>;
}