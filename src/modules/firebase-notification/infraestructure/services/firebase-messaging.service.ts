import { Injectable, Logger } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { IFirebaseMessagingService, PushNotificationPayload } from '../../domain/services/firebase-messagging.interface';

@Injectable()
export class FirebaseMessagingService implements IFirebaseMessagingService {
  private readonly logger = new Logger(FirebaseMessagingService.name);
  private isFirebaseInitialized = false;

  constructor() {
    if (!admin.apps.length) {
      try {
        const serviceAccountPath = join(__dirname, 'firebase-service-account.json');
        this.logger.log(`🔍 Attempting to read Firebase service account from: ${serviceAccountPath}`);

        // Verificar se o arquivo existe
        if (!existsSync(serviceAccountPath)) {
          this.logger.warn('⚠️ Firebase service account file not found. Running without Firebase (notifications disabled).');
          this.logger.warn('💡 This is OK for development. To enable notifications, add the firebase-service-account.json file.');
          this.isFirebaseInitialized = false;
          return;
        }

        const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));

        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });

        this.isFirebaseInitialized = true;
        this.logger.log('✅ Firebase initialized successfully with service account file');
      } catch (error) {
        this.logger.error('❌ Failed to initialize Firebase:', error.message);
        this.logger.warn('⚠️ Continuing without Firebase (notifications disabled)');
        this.isFirebaseInitialized = false;
      }
    } else {
      this.logger.log('ℹ️ Firebase already initialized, skipping initialization.');
      this.isFirebaseInitialized = true;
    }
  }

  // ... resto dos métodos (sendToDevice, sendToMultipleDevices, etc.)

  async sendToDevice(fcmToken: string, payload: PushNotificationPayload): Promise<void> {
    if (!this.isFirebaseInitialized) {
      this.logger.debug(`[DEV MODE] Would send notification to device: ${payload.title} - ${payload.body}`);
      return;
    }

    try {
      const message: admin.messaging.Message = {
        token: fcmToken,
        notification: {
          title: payload.title,
          body: payload.body,
          imageUrl: payload.imageUrl,
        },
        data: payload.data,
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            priority: 'high',
          },
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

      await admin.messaging().send(message);
      this.logger.log(`Notification sent to device: ${fcmToken.substring(0, 10)}...`);
    } catch (error) {
      this.logger.error(`Failed to send notification to device: ${error.message}`);
      throw error;
    }
  }

  async sendToMultipleDevices(fcmTokens: string[], payload: PushNotificationPayload): Promise<void> {
    if (fcmTokens.length === 0) return;

    if (!this.isFirebaseInitialized) {
      this.logger.debug(`[DEV MODE] Would send notification to ${fcmTokens.length} devices: ${payload.title} - ${payload.body}`);
      return;
    }

    try {
      const message: admin.messaging.MulticastMessage = {
        tokens: fcmTokens,
        notification: {
          title: payload.title,
          body: payload.body,
          imageUrl: payload.imageUrl,
        },
        data: payload.data,
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            priority: 'high',
          },
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

      const response = await admin.messaging().sendEachForMulticast(message);
      this.logger.log(`Sent ${response.successCount} notifications to ${fcmTokens.length} devices`);
      
      if (response.failureCount > 0) {
        this.logger.warn(`Failed to send ${response.failureCount} notifications`);
      }
    } catch (error) {
      this.logger.error(`Failed to send multicast notification: ${error.message}`);
      throw error;
    }
  }

  async sendToTopic(topic: string, payload: PushNotificationPayload): Promise<void> {
    if (!this.isFirebaseInitialized) {
      this.logger.debug(`[DEV MODE] Would send notification to topic ${topic}: ${payload.title} - ${payload.body}`);
      return;
    }

    try {
      const message: admin.messaging.Message = {
        topic,
        notification: {
          title: payload.title,
          body: payload.body,
          imageUrl: payload.imageUrl,
        },
        data: payload.data,
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            priority: 'high',
          },
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

      await admin.messaging().send(message);
      this.logger.log(`Notification sent to topic: ${topic}`);
    } catch (error) {
      this.logger.error(`Failed to send notification to topic: ${error.message}`);
      throw error;
    }
  }

  async subscribeToTopic(fcmToken: string, topic: string): Promise<void> {
    if (!this.isFirebaseInitialized) {
      this.logger.debug(`[DEV MODE] Would subscribe device to topic: ${topic}`);
      return;
    }

    try {
      await admin.messaging().subscribeToTopic(fcmToken, topic);
      this.logger.log(`Device subscribed to topic: ${topic}`);
    } catch (error) {
      this.logger.error(`Failed to subscribe to topic: ${error.message}`);
      throw error;
    }
  }

  async unsubscribeFromTopic(fcmToken: string, topic: string): Promise<void> {
    if (!this.isFirebaseInitialized) {
      this.logger.debug(`[DEV MODE] Would unsubscribe device from topic: ${topic}`);
      return;
    }

    try {
      await admin.messaging().unsubscribeFromTopic(fcmToken, topic);
      this.logger.log(`Device unsubscribed from topic: ${topic}`);
    } catch (error) {
      this.logger.error(`Failed to unsubscribe from topic: ${error.message}`);
      throw error;
    }
  }
}