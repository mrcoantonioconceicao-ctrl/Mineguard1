import { WorkerState, TelemetrySummary, LogEntry, SystemConfig } from '../types/mining';

export const initialWorkers: WorkerState[] = [
  {
    id: 'miner-asic-01',
    name: 'ASIC-Antminer-S19Pro-01',
    type: 'ASIC',
    model: 'Bitmain Antminer S19 Pro',
    ip: '192.168.1.101',
    status: 'ONLINE',
    hashrate: 110.2,
    targetHashrate: 110.0,
    tempChip: 68,
    tempPcb: 54,
    fanRpm: 5400,
    fanSpeedPct: 72,
    powerW: 3250,
    powerCapW: 3250,
    acceptedShares: 14820,
    rejectedShares: 12,
    pool: 'rx.unmineable.com:3333 (XLM:GAIRXK5H4C...#53vy-45p3)',
    uptimeSeconds: 846200,
  },
  {
    id: 'miner-asic-02',
    name: 'ASIC-Whatsminer-M30S-02',
    type: 'ASIC',
    model: 'MicroBT Whatsminer M30S++',
    ip: '192.168.1.102',
    status: 'ONLINE',
    hashrate: 112.5,
    targetHashrate: 112.0,
    tempChip: 71,
    tempPcb: 58,
    fanRpm: 5800,
    fanSpeedPct: 78,
    powerW: 3400,
    powerCapW: 3400,
    acceptedShares: 15110,
    rejectedShares: 18,
    pool: 'rx.unmineable.com:3333 (XLM:GAIRXK5H4C...#53vy-45p3)',
    uptimeSeconds: 432100,
  },
  {
    id: 'miner-gpu-01',
    name: 'GPU-Rig-RTX3080-6x',
    type: 'GPU',
    model: '6x NVIDIA RTX 3080 10GB',
    ip: '192.168.1.105',
    status: 'ONLINE',
    hashrate: 598.4,
    targetHashrate: 600.0,
    tempChip: 58,
    tempPcb: 64,
    fanRpm: 2400,
    fanSpeedPct: 65,
    powerW: 1350,
    powerCapW: 1400,
    acceptedShares: 28400,
    rejectedShares: 45,
    pool: 'ethash.unmineable.com:3333 (XLM:GAIRXK5H4C...#53vy-45p3)',
    uptimeSeconds: 1204500,
  },
  {
    id: 'miner-gpu-02',
    name: 'GPU-Rig-RX6800-8x',
    type: 'GPU',
    model: '8x AMD Radeon RX 6800 XT',
    ip: '192.168.1.106',
    status: 'ONLINE',
    hashrate: 495.0,
    targetHashrate: 500.0,
    tempChip: 62,
    tempPcb: 61,
    fanRpm: 2100,
    fanSpeedPct: 60,
    powerW: 1120,
    powerCapW: 1200,
    acceptedShares: 22100,
    rejectedShares: 31,
    pool: 'etchash.unmineable.com:3333 (XLM:GAIRXK5H4C...#53vy-45p3)',
    uptimeSeconds: 980100,
  },
];

export const initialLogs: LogEntry[] = [
  {
    timestamp: new Date().toISOString(),
    level: 'INFO',
    context: 'WATCHDOG',
    message: '24/7 MineGuard Orchestrator core event loop initialized.',
  },
  {
    timestamp: new Date().toISOString(),
    level: 'INFO',
    context: 'UNMINEABLE',
    message: 'Stellar (XLM) LOBSTR Wallet GAIRXK5H4CXLIVEK6XNUNK4X22WF2PHZU45ZPJAMWKCFJHJWYXWKVZ42 validated with Referral 53vy-45p3 (0.75% fee).',
  },
  {
    timestamp: new Date().toISOString(),
    level: 'INFO',
    context: 'TELEMETRY',
    message: 'Connected to 4 active workers (2x ASIC, 2x GPU Rigs).',
  },
];

export const initialConfig: SystemConfig = {
  tempWarningThreshold: 75,
  tempThrottleThreshold: 83,
  tempEmergencyCutoff: 90,
  hashrateDropThresholdPct: 20,
  primaryPool: 'stratum+tcp://rx.unmineable.com:3333 (XLM:GAIRXK5H4CXLIVEK6XNUNK4X22WF2PHZU45ZPJAMWKCFJHJWYXWKVZ42#53vy-45p3)',
  backupPool: 'stratum+tcp://ethash.unmineable.com:3333 (XLM:GAIRXK5H4CXLIVEK6XNUNK4X22WF2PHZU45ZPJAMWKCFJHJWYXWKVZ42#53vy-45p3)',
  telegramNotificationsEnabled: true,
  autoRebootMaxAttempts: 3,
  circuitBreakerFailureThreshold: 5,
  circuitBreakerResetTimeoutMs: 30000,
};

export function calculateSummary(workersList: WorkerState[]): TelemetrySummary {
  const totalPower = workersList.reduce((acc, w) => acc + w.powerW, 0);
  const totalAsicHash = workersList.filter((w) => w.type === 'ASIC').reduce((acc, w) => acc + w.hashrate, 0);
  const totalGpuHash = workersList.filter((w) => w.type === 'GPU').reduce((acc, w) => acc + w.hashrate, 0);
  const onlineWorkers = workersList.filter((w) => w.status === 'ONLINE').length;
  const warningWorkers = workersList.filter((w) => w.status === 'WARNING' || w.status === 'THROTTLED').length;
  const offlineWorkers = workersList.filter((w) => w.status === 'OFFLINE').length;

  return {
    totalPowerW: totalPower,
    totalAsicHashrateTh: +totalAsicHash.toFixed(1),
    totalGpuHashrateMh: +totalGpuHash.toFixed(1),
    onlineWorkers,
    warningWorkers,
    offlineWorkers,
    totalWorkers: workersList.length,
    systemHealthPct: workersList.length > 0 ? Math.round(((onlineWorkers + warningWorkers * 0.7) / workersList.length) * 100) : 100,
  };
}
