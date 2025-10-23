export class DeviceTokenEntity {
  userId: string;
  fcmToken: string;
  platform: 'ios' | 'android' | 'web';
  createdAt: Date;

  constructor(partial: Partial<DeviceTokenEntity>) {
    Object.assign(this, partial);
  }
}

export interface CreateDeviceTokenData {
  userId: string;
  fcmToken: string;
  platform: 'ios' | 'android' | 'web';
}