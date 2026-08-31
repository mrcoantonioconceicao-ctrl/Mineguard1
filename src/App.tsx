import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { TelemetryMonitor } from './components/TelemetryMonitor';
import { WatchdogFaultSimulator } from './components/WatchdogFaultSimulator';
import { BpmnViewer } from './components/BpmnViewer';
import { DddArchitectureViewer } from './components/DddArchitectureViewer';
import { CodeReviewAudit } from './components/CodeReviewAudit';
import { ConfigManager } from './components/ConfigManager';

import { WorkerState, TelemetrySummary, LogEntry, SystemConfig } from './types/mining';
import { bpmnWorkflows } from './data/bpmnWorkflows';
import { pythonBlueprints } from './data/pythonBlueprints';
import { auditCriteria } from './data/auditRules';
import { initialWorkers, initialLogs, initialConfig, calculateSummary } from './data/initialWorkers';

// Safe JSON Fetch helper preventing unexpected '<' HTML errors
async function safeFetchJson<T>(url: string, options?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, options);
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return null;
    }
    const data = await res.json();
    return data as T;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('telemetry');
  const [workers, setWorkers] = useState<WorkerState[]>(initialWorkers);
  const [summary, setSummary] = useState<TelemetrySummary | null>(calculateSummary(initialWorkers));
  const [logs, setLogs] = useState<LogEntry[]>(initialLogs);
  const [config, setConfig] = useState<SystemConfig>(initialConfig);

  // Fetch Telemetry & Logs from Express Server
  const fetchState = async () => {
    const dataTel = await safeFetchJson<{ workers?: WorkerState[]; summary?: TelemetrySummary }>('/api/telemetry');
    if (dataTel) {
      if (Array.isArray(dataTel.workers) && dataTel.workers.length > 0) {
        setWorkers(dataTel.workers);
      }
      if (dataTel.summary) {
        setSummary(dataTel.summary);
      }
    }

    const dataLogs = await safeFetchJson<{ logs?: LogEntry[] }>('/api/logs');
    if (dataLogs && Array.isArray(dataLogs.logs)) {
      setLogs(dataLogs.logs);
    }

    const dataCfg = await safeFetchJson<{ config?: SystemConfig }>('/api/config');
    if (dataCfg && dataCfg.config) {
      setConfig(dataCfg.config);
    }
  };

  useEffect(() => {
    fetchState();
    const timer = setInterval(fetchState, 2500);
    return () => clearInterval(timer);
  }, []);

  const handleInjectFault = async (workerId: string, faultType: string) => {
    const res = await safeFetchJson<{ status: string; worker: WorkerState }>('/api/watchdog/fault-injection', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workerId, faultType }),
    });

    if (res && res.worker) {
      fetchState();
    } else {
      // Local fallback update if offline or starting up
      setWorkers((prev) =>
        prev.map((w) => {
          if (w.id !== workerId) return w;
          if (faultType === 'OVERHEAT_CRITICAL') {
            return { ...w, tempChip: 94, tempPcb: 78, lastFault: 'FAULT_INJECT_TEMP_94C', status: 'WARNING' };
          }
          if (faultType === 'ZERO_HASHRATE') {
            return { ...w, hashrate: 0, lastFault: 'FAULT_INJECT_ZERO_HASHRATE', status: 'WARNING' };
          }
          if (faultType === 'FAN_FAILURE') {
            return { ...w, fanRpm: 0, fanSpeedPct: 0, tempChip: 87, lastFault: 'FAULT_INJECT_FAN_0_RPM', status: 'WARNING' };
          }
          if (faultType === 'STRATUM_DISCONNECT') {
            return { ...w, pool: 'DISCONNECTED (Reconnecting...)', lastFault: 'FAULT_INJECT_STRATUM_TIMEOUT', status: 'WARNING' };
          }
          return w;
        })
      );
    }
  };

  const handleTriggerHealing = async (workerId: string) => {
    const res = await safeFetchJson<{ status: string; worker: WorkerState }>('/api/watchdog/trigger-healing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workerId }),
    });

    if (res && res.worker) {
      fetchState();
    } else {
      // Local fallback
      setWorkers((prev) =>
        prev.map((w) => (w.id === workerId ? { ...w, status: 'REBOOTING', lastAction: 'BPMN_AUTO_HEAL_REBOOT_TRIGGERED' } : w))
      );
    }
  };

  const handleResetWorker = async (workerId: string) => {
    const res = await safeFetchJson<{ status: string; worker: WorkerState }>('/api/watchdog/reset-worker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workerId }),
    });

    if (res && res.worker) {
      fetchState();
    } else {
      // Local fallback reset
      setWorkers((prev) =>
        prev.map((w) =>
          w.id === workerId
            ? {
                ...w,
                status: 'ONLINE',
                tempChip: w.type === 'ASIC' ? 68 : 58,
                hashrate: w.targetHashrate,
                powerW: w.type === 'ASIC' ? 3250 : 1200,
                fanSpeedPct: 70,
                pool: config.primaryPool,
                lastFault: undefined,
                lastAction: 'MANUAL_RESET_NORMALIZED',
              }
            : w
        )
      );
    }
  };

  const handleSaveConfig = async (newConfig: Partial<SystemConfig>) => {
    const data = await safeFetchJson<{ status: string; config: SystemConfig }>('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newConfig),
    });

    if (data && data.config) {
      setConfig(data.config);
    } else {
      setConfig((prev) => ({ ...prev, ...newConfig }));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} summary={summary} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'telemetry' && (
          <TelemetryMonitor
            workers={workers}
            summary={summary}
            onInjectFault={handleInjectFault}
            onTriggerHealing={handleTriggerHealing}
            onResetWorker={handleResetWorker}
          />
        )}

        {activeTab === 'watchdog' && (
          <WatchdogFaultSimulator
            workers={workers}
            logs={logs}
            onInjectFault={handleInjectFault}
            onTriggerHealing={handleTriggerHealing}
            onResetWorker={handleResetWorker}
          />
        )}

        {activeTab === 'bpmn' && <BpmnViewer workflows={bpmnWorkflows} />}

        {activeTab === 'ddd' && <DddArchitectureViewer snippets={pythonBlueprints} />}

        {activeTab === 'audit' && <CodeReviewAudit criteria={auditCriteria} />}

        {activeTab === 'config' && <ConfigManager config={config} onSaveConfig={handleSaveConfig} />}
      </main>

      <footer className="border-t border-slate-900 bg-slate-950 py-4 text-center text-xs text-slate-500 font-mono">
        MineGuard 24/7 · Plataforma Autônoma de Orquestração & Control Center · Clean Architecture & DDD
      </footer>
    </div>
  );
}
