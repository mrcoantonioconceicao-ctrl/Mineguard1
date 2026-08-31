import React from 'react';
import { WorkerState, TelemetrySummary } from '../types/mining';
import { Flame, Cpu, Fan, Zap, RefreshCw, AlertTriangle, CheckCircle, ShieldAlert, Wifi } from 'lucide-react';

interface TelemetryMonitorProps {
  workers: WorkerState[];
  summary: TelemetrySummary | null;
  onInjectFault: (workerId: string, faultType: string) => void;
  onTriggerHealing: (workerId: string) => void;
  onResetWorker: (workerId: string) => void;
}

export const TelemetryMonitor: React.FC<TelemetryMonitorProps> = ({
  workers,
  summary,
  onInjectFault,
  onTriggerHealing,
  onResetWorker,
}) => {
  const getStatusBadge = (status: WorkerState['status']) => {
    switch (status) {
      case 'ONLINE':
        return (
          <span className="px-2.5 py-1 text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            ONLINE
          </span>
        );
      case 'THROTTLED':
        return (
          <span className="px-2.5 py-1 text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-full flex items-center gap-1.5">
            <AlertTriangle className="w-3 h-3" />
            THROTTLED
          </span>
        );
      case 'WARNING':
        return (
          <span className="px-2.5 py-1 text-xs font-semibold bg-orange-500/10 text-orange-400 border border-orange-500/30 rounded-full flex items-center gap-1.5">
            <AlertTriangle className="w-3 h-3" />
            ATENÇÃO
          </span>
        );
      case 'OFFLINE':
        return (
          <span className="px-2.5 py-1 text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30 rounded-full flex items-center gap-1.5">
            <ShieldAlert className="w-3 h-3" />
            DESLIGADO (CUTOFF)
          </span>
        );
      case 'REBOOTING':
        return (
          <span className="px-2.5 py-1 text-xs font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/30 rounded-full flex items-center gap-1.5">
            <RefreshCw className="w-3 h-3 animate-spin" />
            REINICIANDO
          </span>
        );
    }
  };

  const getTempColor = (temp: number) => {
    if (temp >= 90) return 'text-rose-400 font-bold bg-rose-500/10 border-rose-500/30';
    if (temp >= 83) return 'text-amber-400 font-bold bg-amber-500/10 border-amber-500/30';
    if (temp >= 75) return 'text-yellow-400 font-medium bg-yellow-500/10 border-yellow-500/30';
    return 'text-emerald-400 font-medium bg-emerald-500/10 border-emerald-500/30';
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center space-x-4 shadow-sm">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Equipamentos Ativos</p>
            <div className="flex items-baseline space-x-2 mt-0.5">
              <span className="text-2xl font-extrabold text-white font-mono">
                {summary?.onlineWorkers || 0}/{summary?.totalWorkers || 0}
              </span>
              <span className="text-xs text-slate-400">rigs</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center space-x-4 shadow-sm">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Hashrate Total ASIC</p>
            <div className="flex items-baseline space-x-2 mt-0.5">
              <span className="text-2xl font-extrabold text-amber-400 font-mono">
                {summary?.totalAsicHashrateTh || 0}
              </span>
              <span className="text-xs text-amber-500/80 font-mono">TH/s</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center space-x-4 shadow-sm">
          <div className="p-3 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/20">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Hashrate Total GPU</p>
            <div className="flex items-baseline space-x-2 mt-0.5">
              <span className="text-2xl font-extrabold text-cyan-400 font-mono">
                {summary?.totalGpuHashrateMh || 0}
              </span>
              <span className="text-xs text-cyan-500/80 font-mono">MH/s</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center space-x-4 shadow-sm">
          <div className="p-3 bg-orange-500/10 text-orange-400 rounded-xl border border-orange-500/20">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Consumo Energético</p>
            <div className="flex items-baseline space-x-2 mt-0.5">
              <span className="text-2xl font-extrabold text-white font-mono">
                {summary?.totalPowerW || 0}
              </span>
              <span className="text-xs text-slate-400 font-mono">Watts</span>
            </div>
          </div>
        </div>

      </div>

      {/* Worker List Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Telemetria de Mineradores em Tempo Real (24/7)</h2>
            <p className="text-xs text-slate-400">Conectores de infraestrutura monitorando via socket TCP / HTTP REST</p>
          </div>
          <span className="text-xs text-slate-500 font-mono">Atualização automática a cada 3s</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {workers.map((worker) => {
            const hashPct = Math.min(100, Math.round((worker.hashrate / worker.targetHashrate) * 100));
            const rejectRatePct = worker.acceptedShares > 0
              ? ((worker.rejectedShares / (worker.acceptedShares + worker.rejectedShares)) * 100).toFixed(2)
              : '0.00';

            return (
              <div
                key={worker.id}
                className={`bg-slate-900/90 border rounded-2xl p-5 shadow-lg transition-all duration-300 relative overflow-hidden ${
                  worker.status === 'OFFLINE'
                    ? 'border-rose-500/40 bg-rose-950/10'
                    : worker.status === 'THROTTLED' || worker.status === 'WARNING'
                    ? 'border-amber-500/40 bg-amber-950/10'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 text-[10px] font-bold tracking-wider rounded bg-slate-800 text-slate-300 border border-slate-700 uppercase">
                        {worker.type}
                      </span>
                      <h3 className="font-bold text-white text-sm">{worker.name}</h3>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 font-mono">IP: {worker.ip} · Model: {worker.model}</p>
                  </div>
                  {getStatusBadge(worker.status)}
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 gap-4 my-4">
                  
                  {/* Hashrate Progress */}
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                    <div className="flex justify-between items-center text-xs mb-1">
                      <span className="text-slate-400 font-medium">Hashrate</span>
                      <span className="font-mono font-bold text-amber-400">
                        {worker.hashrate} / {worker.targetHashrate} {worker.type === 'ASIC' ? 'TH/s' : 'MH/s'}
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 rounded-full ${
                          hashPct < 70 ? 'bg-rose-500' : hashPct < 90 ? 'bg-amber-500' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${hashPct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                      <span>Desempenho: {hashPct}%</span>
                      <span>Target: 100%</span>
                    </div>
                  </div>

                  {/* Temperature & Thermal Zone */}
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                    <div className="flex justify-between items-center text-xs mb-1">
                      <span className="text-slate-400 font-medium flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-orange-400" />
                        Temp Chips
                      </span>
                      <span className={`px-2 py-0.5 rounded text-xs border font-mono ${getTempColor(worker.tempChip)}`}>
                        {worker.tempChip}°C
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 font-mono">
                      Temp PCB: <span className="text-slate-200">{worker.tempPcb}°C</span>
                    </p>
                  </div>

                  {/* Fan Speed & Power */}
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span className="flex items-center gap-1">
                        <Fan className={`w-3.5 h-3.5 text-sky-400 ${worker.fanSpeedPct > 0 ? 'animate-spin' : ''}`} />
                        Ventoinhas
                      </span>
                      <span className="font-mono text-slate-200 font-bold">{worker.fanSpeedPct}%</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono">{worker.fanRpm} RPM</p>
                  </div>

                  {/* Power Usage */}
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span className="flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 text-amber-400" />
                        Potência W
                      </span>
                      <span className="font-mono text-white font-bold">{worker.powerW} W</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono">Cap Max: {worker.powerCapW} W</p>
                  </div>

                </div>

                {/* Pool & Shares Info */}
                <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800/80 text-xs font-mono space-y-1 mb-4">
                  <div className="flex justify-between items-center text-slate-400">
                    <span className="flex items-center gap-1 text-[11px]">
                      <Wifi className="w-3 h-3 text-cyan-400" />
                      Stratum Pool:
                    </span>
                    <span className="text-slate-300 truncate max-w-[200px]" title={worker.pool}>
                      {worker.pool}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
                    <span>Shares Aceitos: <strong className="text-emerald-400">{worker.acceptedShares}</strong></span>
                    <span>Rejeitados: <strong className="text-rose-400">{worker.rejectedShares} ({rejectRatePct}%)</strong></span>
                  </div>
                </div>

                {/* Fault or Action Message */}
                {worker.lastFault && (
                  <div className="bg-rose-500/10 border border-rose-500/30 p-2 rounded-lg text-xs text-rose-300 mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>Última Falha: {worker.lastFault}</span>
                  </div>
                )}

                {/* Interactive Controls */}
                <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => onInjectFault(worker.id, 'OVERHEAT_CRITICAL')}
                      className="px-2.5 py-1 text-[11px] bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-lg transition"
                      title="Injetar falha de superaquecimento (94°C)"
                    >
                      Injetar 94°C
                    </button>
                    <button
                      onClick={() => onInjectFault(worker.id, 'ZERO_HASHRATE')}
                      className="px-2.5 py-1 text-[11px] bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg transition"
                      title="Injetar queda de Hashrate para 0"
                    >
                      Hash Zero
                    </button>
                    <button
                      onClick={() => onInjectFault(worker.id, 'STRATUM_DISCONNECT')}
                      className="px-2.5 py-1 text-[11px] bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/30 rounded-lg transition"
                      title="Simular queda da pool Stratum"
                    >
                      Queda Pool
                    </button>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => onTriggerHealing(worker.id)}
                      className="px-3 py-1 text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg transition flex items-center gap-1 shadow-sm"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Auto-Heal
                    </button>
                    <button
                      onClick={() => onResetWorker(worker.id)}
                      className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition"
                    >
                      Reset
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
