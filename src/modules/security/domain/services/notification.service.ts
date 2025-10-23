export interface NotificationChannel {
  type: "email" | "webhook" | "slack" | "discord" | "console";
  enabled: boolean;
  config: any;
}

export interface SecurityAlert {
  id: string;
  timestamp: Date;
  severity: "low" | "medium" | "high" | "critical";
  threatType: string;
  ip: string;
  userAgent: string;
  message: string;
  details?: any;
}

export interface NotificationService {
  sendAlert(alert: SecurityAlert): Promise<void>;
  addChannel(channel: NotificationChannel): void;
  removeChannel(type: string): void;
  getChannels(): NotificationChannel[];
}
