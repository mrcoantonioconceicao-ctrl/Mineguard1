export type WorkerType = 'ASIC' | 'GPU';
export type WorkerStatus = 'ONLINE' | 'WARNING' | 'THROTTLED' | 'OFFLINE' | 'REBOOTING';

export interface WorkerState {
  id: string;
  name: string;
  type: WorkerType;
  model: string;
  ip: string;
  status: WorkerStatus;
  hashrate: number;
  targetHashrate: number;
  tempChip: number;
  tempPcb: number;
  fanRpm: number;
  fanSpeedPct: number;
  powerW: number;
  powerCapW: number;
  acceptedShares: number;
  rejectedShares: number;
  pool: string;
  uptimeSeconds: number;
  lastFault?: string;
  lastAction?: string;
}

export interface TelemetrySummary {
  totalPowerW: number;
  totalAsicHashrateTh: number;
  totalGpuHashrateMh: number;
  onlineWorkers: number;
  warningWorkers: number;
  offlineWorkers: number;
  totalWorkers: number;
  systemHealthPct: number;
}

export interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';
  context: 'TELEMETRY' | 'WATCHDOG' | 'CIRCUIT_BREAKER' | 'BPMN' | 'NOTIFICATION' | 'UNMINEABLE';
  message: string;
  workerId?: string;
  details?: Record<string, any>;
}

export interface SystemConfig {
  tempWarningThreshold: number;
  tempThrottleThreshold: number;
  tempEmergencyCutoff: number;
  hashrateDropThresholdPct: number;
  primaryPool: string;
  backupPool: string;
  telegramNotificationsEnabled: boolean;
  autoRebootMaxAttempts: number;
  circuitBreakerFailureThreshold: number;
  circuitBreakerResetTimeoutMs: number;
}

// BPMN Types
export interface BpmnStep {
  id: string;
  type: 'StartEvent' | 'ServiceTask' | 'UserTask' | 'ExclusiveGateway' | 'ParallelGateway' | 'TimerEvent' | 'EndEvent';
  label: string;
  description: string;
  condition?: string;
  actionScript?: string;
}

export interface BpmnWorkflow {
  id: string;
  title: string;
  category: string;
  summary: string;
  steps: BpmnStep[];
  bpmnXml: string;
}

// DDD Types
export interface DddDomainEntity {
  name: string;
  boundedContext: string;
  layer: 'Entity' | 'ValueObject' | 'Aggregate' | 'DomainService' | 'Port' | 'Adapter';
  description: string;
  pythonSnippet: string;
}

export interface BoundedContextInfo {
  id: string;
  name: string;
  description: string;
  responsibilities: string[];
  entities: string[];
  adapters: string[];
}

// Code Review Checklist
export interface AuditCriterion {
  id: string;
  title: string;
  category: '24/7 Resilience' | 'Performance' | 'Security' | 'Decoupling' | 'Clean Code';
  description: string;
  passed: boolean;
  verdictDetail: string;
  pythonVerificationCode: string;
}
