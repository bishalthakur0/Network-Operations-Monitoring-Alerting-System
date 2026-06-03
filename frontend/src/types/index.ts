export interface User {
  username: string;
  role: string;
}

export interface Host {
  id: number;
  name: string;
  ipAddress: string;
  environment: 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT';
  status: 'ONLINE' | 'OFFLINE';
  checkIntervalSeconds: number;
  monitorPing: boolean;
  monitorHttp: boolean;
  httpPath?: string;
  monitorSsh: boolean;
  monitorDatabase: boolean;
  databasePort?: number;
  uptimeMinutes: number;
  downtimeMinutes: number;
  lastLatency?: number;
  lastLoss?: number;
}

export interface NetworkMetric {
  id: number;
  host: Host;
  timestamp: string;
  latencyMs: number;
  packetLossPercent: number;
}

export interface ServiceCheck {
  id: number;
  host: Host;
  serviceName: 'HTTP' | 'SSH' | 'DATABASE' | 'TCP';
  isUp: boolean;
  responseTimeMs: number;
  timestamp: string;
}

export interface Alert {
  id: number;
  host: Host;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  message: string;
  timestamp: string;
  isResolved: boolean;
  resolvedAt?: string;
}

export interface Incident {
  id: number;
  host: Host;
  alert?: Alert;
  status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'CLOSED';
  rootCause?: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AutomationLog {
  id: number;
  host: Host;
  actionTaken: string;
  status: 'TRIGGERED' | 'SUCCESS' | 'FAILED';
  output: string;
  timestamp: string;
}
