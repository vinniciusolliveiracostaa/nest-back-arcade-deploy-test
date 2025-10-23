export interface PushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
  imageUrl?: string;
}

export interface IFirebaseMessagingService {
  sendToDevice(fcmToken: string, payload: PushNotificationPayload): Promise<void>;
  sendToMultipleDevices(fcmTokens: string[], payload: PushNotificationPayload): Promise<void>;
  sendToTopic(topic: string, payload: PushNotificationPayload): Promise<void>;
  subscribeToTopic(fcmToken: string, topic: string): Promise<void>;
  unsubscribeFromTopic(fcmToken: string, topic: string): Promise<void>;
}