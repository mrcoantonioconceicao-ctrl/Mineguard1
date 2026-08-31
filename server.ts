import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

interface WorkerState {
  id: string;
  name: string;
  type: 'ASIC' | 'GPU';
  model: string;
  ip: string;
  status: 'ONLINE' | 'WARNING' | 'THROTTLED' | 'OFFLINE' | 'REBOOTING';
  hashrate: number; // TH/s for ASIC, MH/s for GPU
  targetHashrate: number;
  tempChip: number; // °C
  tempPcb: number; // °C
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

// In-memory initial workers
const workers: WorkerState[] = [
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

interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';
  context: 'TELEMETRY' | 'WATCHDOG' | 'CIRCUIT_BREAKER' | 'BPMN' | 'NOTIFICATION' | 'UNMINEABLE';
  message: string;
  workerId?: string;
  details?: Record<string, any>;
}

const logs: LogEntry[] = [];

function addLog(level: LogEntry['level'], context: LogEntry['context'], message: string, workerId?: string, details?: Record<string, any>) {
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    context,
    message,
    workerId,
    details,
  };
  logs.unshift(entry);
  if (logs.length > 200) logs.pop();
}

addLog('INFO', 'WATCHDOG', '24/7 MineGuard Orchestrator core event loop initialized.');
addLog('INFO', 'TELEMETRY', 'Connected to 4 active workers (2x ASIC, 2x GPU Rigs).');

// System config state
let systemConfig = {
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

// Simulated 24/7 Background loop
setInterval(() => {
  workers.forEach((w) => {
    w.uptimeSeconds += 3;
    if (w.status === 'ONLINE') {
      // Natural slight fluctuations
      const jitter = (Math.random() - 0.5) * 0.4;
      w.tempChip = Math.max(45, Math.min(88, Math.round(w.tempChip + (Math.random() - 0.5) * 0.8)));
      if (w.type === 'ASIC') {
        w.hashrate = Math.max(0, +(w.targetHashrate + jitter).toFixed(1));
      } else {
        w.hashrate = Math.max(0, +(w.targetHashrate + jitter * 5).toFixed(1));
      }
      if (Math.random() > 0.3) {
        w.acceptedShares += Math.floor(Math.random() * 3) + 1;
      }

      // Check thermal safety
      if (w.tempChip >= systemConfig.tempEmergencyCutoff) {
        w.status = 'OFFLINE';
        w.hashrate = 0;
        w.powerW = 0;
        w.lastFault = `EMERGENCY_OVERHEAT_${w.tempChip}C`;
        w.lastAction = 'PDU_RELAY_CUTOFF';
        addLog('ERROR', 'WATCHDOG', `EMERGENCY CUTOFF TRIGGERED for ${w.name}: Temp ${w.tempChip}°C exceeds cutoff threshold ${systemConfig.tempEmergencyCutoff}°C! Cutoff power applied.`, w.id, { temp: w.tempChip });
      } else if (w.tempChip >= systemConfig.tempThrottleThreshold) {
        w.status = 'THROTTLED';
        w.powerW = Math.round(w.powerCapW * 0.7);
        w.fanSpeedPct = 100;
        w.fanRpm = 6800;
        w.hashrate = +(w.targetHashrate * 0.65).toFixed(1);
        w.lastFault = `HIGH_TEMP_${w.tempChip}C`;
        w.lastAction = 'THERMAL_THROTTLE_FAN_100%';
        addLog('WARNING', 'WATCHDOG', `Thermal throttling activated for ${w.name}: Temp ${w.tempChip}°C. Fan boosted to 100%, Power cap reduced to 70%.`, w.id, { temp: w.tempChip });
      }
    } else if (w.status === 'THROTTLED') {
      // Cool down simulation
      w.tempChip = Math.max(55, w.tempChip - 1.5);
      if (w.tempChip < systemConfig.tempWarningThreshold) {
        w.status = 'ONLINE';
        w.powerW = w.powerCapW;
        w.fanSpeedPct = 75;
        w.fanRpm = 5400;
        w.hashrate = w.targetHashrate;
        w.lastAction = 'AUTO_HEALED_THERMAL_NORMALIZED';
        addLog('SUCCESS', 'WATCHDOG', `Auto-healed ${w.name}: Temp normalized to ${w.tempChip.toFixed(1)}°C. Restored full operating power.`, w.id);
      }
    } else if (w.status === 'REBOOTING') {
      // Simulate reboot progression
      w.tempChip = Math.max(40, w.tempChip - 3);
      if (Math.random() > 0.6) {
        w.status = 'ONLINE';
        w.hashrate = w.targetHashrate;
        w.powerW = w.powerCapW;
        w.fanSpeedPct = 70;
        w.fanRpm = 5200;
        w.lastAction = 'REBOOT_COMPLETE_SELF_HEALED';
        addLog('SUCCESS', 'WATCHDOG', `Worker ${w.name} successfully rebooted and restored to full target hashrate (${w.targetHashrate}).`, w.id);
      }
    }
  });
}, 3000);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Allow CORS
  app.use((_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With,content-type');
    next();
  });

  // API Endpoints
  app.get('/api/telemetry', (_req, res) => {
    const totalPower = workers.reduce((acc, w) => acc + w.powerW, 0);
    const totalAsicHash = workers.filter((w) => w.type === 'ASIC').reduce((acc, w) => acc + w.hashrate, 0);
    const totalGpuHash = workers.filter((w) => w.type === 'GPU').reduce((acc, w) => acc + w.hashrate, 0);
    const onlineWorkers = workers.filter((w) => w.status === 'ONLINE').length;
    const warningWorkers = workers.filter((w) => w.status === 'WARNING' || w.status === 'THROTTLED').length;
    const offlineWorkers = workers.filter((w) => w.status === 'OFFLINE').length;

    res.json({
      workers,
      summary: {
        totalPowerW: totalPower,
        totalAsicHashrateTh: +totalAsicHash.toFixed(1),
        totalGpuHashrateMh: +totalGpuHash.toFixed(1),
        onlineWorkers,
        warningWorkers,
        offlineWorkers,
        totalWorkers: workers.length,
        systemHealthPct: Math.round(((onlineWorkers + warningWorkers * 0.7) / workers.length) * 100),
      },
    });
  });

  app.get('/api/logs', (_req, res) => {
    res.json({ logs });
  });

  app.get('/api/config', (_req, res) => {
    res.json({ config: systemConfig });
  });

  app.post('/api/config', (req, res) => {
    systemConfig = { ...systemConfig, ...req.body };
    addLog('INFO', 'TELEMETRY', 'System configuration updated successfully.');
    res.json({ status: 'ok', config: systemConfig });
  });

  // Fault Injection Simulator Endpoint
  app.post('/api/watchdog/fault-injection', (req, res) => {
    const { workerId, faultType } = req.body;
    const worker = workers.find((w) => w.id === workerId);
    if (!worker) {
      res.status(404).json({ error: 'Worker not found' });
      return;
    }

    if (faultType === 'OVERHEAT_CRITICAL') {
      worker.tempChip = 94;
      worker.tempPcb = 78;
      worker.lastFault = 'FAULT_INJECT_TEMP_94C';
      addLog('ERROR', 'TELEMETRY', `[SIMULATED FAULT] Critical Thermal Incident injected on ${worker.name} (94°C)!`, worker.id);
    } else if (faultType === 'ZERO_HASHRATE') {
      worker.hashrate = 0;
      worker.lastFault = 'FAULT_INJECT_ZERO_HASHRATE';
      worker.status = 'WARNING';
      addLog('WARNING', 'TELEMETRY', `[SIMULATED FAULT] Zero Hashrate drop detected on ${worker.name}!`, worker.id);
    } else if (faultType === 'FAN_FAILURE') {
      worker.fanRpm = 0;
      worker.fanSpeedPct = 0;
      worker.tempChip = 87;
      worker.lastFault = 'FAULT_INJECT_FAN_0_RPM';
      worker.status = 'WARNING';
      addLog('ERROR', 'TELEMETRY', `[SIMULATED FAULT] Fan Motor Failure (0 RPM) on ${worker.name}!`, worker.id);
    } else if (faultType === 'STRATUM_DISCONNECT') {
      worker.lastFault = 'FAULT_INJECT_STRATUM_TIMEOUT';
      worker.status = 'WARNING';
      worker.pool = 'DISCONNECTED (Reconnecting...)';
      addLog('WARNING', 'CIRCUIT_BREAKER', `[SIMULATED FAULT] Primary Stratum Pool connection timed out for ${worker.name}!`, worker.id);
    }

    res.json({ status: 'injected', worker });
  });

  // Manual Trigger Auto-Healing
  app.post('/api/watchdog/trigger-healing', (req, res) => {
    const { workerId } = req.body;
    const worker = workers.find((w) => w.id === workerId);
    if (!worker) {
      res.status(404).json({ error: 'Worker not found' });
      return;
    }

    worker.status = 'REBOOTING';
    worker.lastAction = 'BPMN_AUTO_HEAL_REBOOT_TRIGGERED';
    addLog('INFO', 'BPMN', `Executing BPMN Auto-Healing Workflow for ${worker.name}: Issuing soft reboot & clearing thermal lock.`, worker.id);

    res.json({ status: 'healing_started', worker });
  });

  // Reset Worker
  app.post('/api/watchdog/reset-worker', (req, res) => {
    const { workerId } = req.body;
    const worker = workers.find((w) => w.id === workerId);
    if (!worker) {
      res.status(404).json({ error: 'Worker not found' });
      return;
    }

    worker.status = 'ONLINE';
    worker.tempChip = worker.type === 'ASIC' ? 68 : 58;
    worker.tempPcb = 55;
    worker.hashrate = worker.targetHashrate;
    worker.fanSpeedPct = 70;
    worker.fanRpm = worker.type === 'ASIC' ? 5400 : 2200;
    worker.powerW = worker.type === 'ASIC' ? 3250 : 1200;
    worker.pool = systemConfig.primaryPool;
    worker.lastFault = undefined;
    worker.lastAction = 'MANUAL_RESET_NORMALIZED';
    addLog('SUCCESS', 'WATCHDOG', `Worker ${worker.name} manually reset and healthy.`, worker.id);

    res.json({ status: 'reset', worker });
  });

  // 404 for unhandled API routes so they never fall through to HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  // Vite middleware for development (attached before server listens)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[MineGuard 24/7] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
