// Repository Tokens
export const SECURITY_RULE_REPOSITORY_TOKEN = Symbol("SecurityRuleRepository");
export const THREAT_DETECTION_REPOSITORY_TOKEN = Symbol(
  "ThreatDetectionRepository"
);
export const BLOCKED_IP_REPOSITORY_TOKEN = Symbol("BlockedIPRepository");

// Service Tokens
export const THREAT_ANALYZER_SERVICE_TOKEN = Symbol("ThreatAnalyzerService");
export const IP_BLOCKLIST_SERVICE_TOKEN = Symbol("IpBlocklistService");
export const SECURITY_LOGGER_SERVICE_TOKEN = Symbol("SecurityLoggerService");
export const NOTIFICATION_SERVICE_TOKEN = Symbol("NotificationService");
