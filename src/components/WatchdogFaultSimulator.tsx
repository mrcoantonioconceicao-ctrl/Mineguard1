import React, { useState } from 'react';
import { WorkerState, LogEntry } from '../types/mining';
import { ShieldCheck, AlertOctagon, Terminal, Flame, Zap, Play, RotateCcw, Copy, Check } from 'lucide-react';

interface WatchdogFaultSimulatorProps {
  workers: WorkerState[];
  logs: LogEntry[];
  onInjectFault: (workerId: string, faultType: string) => void;
  onTriggerHealing: (workerId: string) => void;
  onResetWorker: (workerId: string) => void;
}

export const WatchdogFaultSimulator: React.FC<WatchdogFaultSimulatorProps> = ({
  workers,
  logs,
  onInjectFault,
  onTriggerHealing,
  onResetWorker,
}) => {
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(workers[0]?.id || 'miner-asic-01');
  const [activeLogLevel, setActiveLogLevel] = useState<string>('ALL');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const selectedWorker = workers.find((w) => w.id === selectedWorkerId) || workers[0];

  const filteredLogs = logs.filter((log) => {
    if (activeLogLevel === 'ALL') return true;
    return log.level === activeLogLevel;
  });

  const handleCopyLog = (log: LogEntry, index: number) => {
    navigator.clipboard.writeText(JSON.stringify(log, null, 2));
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="space-y-6">
      
      {/* Overview Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg font-bold text-white">Watchdog 24/7 & Laboratório de Injeção de Falhas</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Valide o ciclo de auto-recuperação (self-healing), tolerância a falhas e comportamento do Circuit Breaker em ambiente isolado.
            </p>
          </div>

          <div className="flex items-center space-x-3 bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800 text-xs">
            <span className="text-slate-400">Circuit Breaker Telegram:</span>
            <span className="px-2 py-0.5 rounded font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              CLOSED (Operacional)
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Fault Injector Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-2">
                1. Selecionar Equipamento Alvo
              </label>
              <select
                value={selectedWorkerId}
                onChange={(e) => setSelectedWorkerId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
              >
                {workers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.type} · {w.ip}) - Status: {w.status}
                  </option>
                ))}
              </select>
            </div>

            {/* Target Status Summary */}
            {selectedWorker && (
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs space-y-2">
                <div className="flex justify-between items-center text-slate-300 font-mono">
                  <span>Equipamento: <strong>{selectedWorker.name}</strong></span>
                  <span className="text-amber-400 font-bold">{selectedWorker.status}</span>
                </div>
                <div className="flex justify-between items-center text-slate-400 text-[11px]">
                  <span>Temp: {selectedWorker.tempChip}°C</span>
                  <span>Hashrate: {selectedWorker.hashrate} {selectedWorker.type === 'ASIC' ? 'TH/s' : 'MH/s'}</span>
                  <span>Fan: {selectedWorker.fanSpeedPct}%</span>
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-2">
                2. Injetar Cenário de Falha em Tempo Real
              </label>
              
              <div className="space-y-2">
                
                <button
                  onClick={() => onInjectFault(selectedWorkerId, 'OVERHEAT_CRITICAL')}
                  className="w-full p-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-left transition flex items-start space-x-3 group"
                >
                  <Flame className="w-5 h-5 text-rose-400 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                  <div>
                    <p className="text-xs font-bold text-rose-200">Superaquecimento Crítico (&gt;90°C)</p>
                    <p className="text-[11px] text-rose-300/80 mt-0.5">
                      Simula elevação brusca para 94°C. Deve disparar o Corte Térmico via Relé PDU.
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => onInjectFault(selectedWorkerId, 'ZERO_HASHRATE')}
                  className="w-full p-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-left transition flex items-start space-x-3 group"
                >
                  <AlertOctagon className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                  <div>
                    <p className="text-xs font-bold text-amber-200">Queda de Hashrate para Zero (Socket Hang)</p>
                    <p className="text-[11px] text-amber-300/80 mt-0.5">
                      Simula travamento da daemon CGMiner. O Watchdog iniciará o Soft Reset.
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => onInjectFault(selectedWorkerId, 'FAN_FAILURE')}
                  className="w-full p-3 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 text-orange-300 text-left transition flex items-start space-x-3 group"
                >
                  <Zap className="w-5 h-5 text-orange-400 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                  <div>
                    <p className="text-xs font-bold text-orange-200">Falha de Ventoinha / Cooler (0 RPM)</p>
                    <p className="text-[11px] text-orange-300/80 mt-0.5">
                      Simula parada mecânica das ventoinhas e aciona a proteção contra queima de PCB.
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => onInjectFault(selectedWorkerId, 'STRATUM_DISCONNECT')}
                  className="w-full p-3 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-300 text-left transition flex items-start space-x-3 group"
                >
                  <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                  <div>
                    <p className="text-xs font-bold text-sky-200">Timeout na Pool Stratum Primária</p>
                    <p className="text-[11px] text-sky-300/80 mt-0.5">
                      Testa a alternância automática para a Pool Secundária (Failover).
                    </p>
                  </div>
                </button>

              </div>
            </div>

            {/* Direct Auto-Heal Trigger */}
            <div className="pt-3 border-t border-slate-800 flex items-center space-x-2">
              <button
                onClick={() => onTriggerHealing(selectedWorkerId)}
                className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/10"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>Executar Orquestração Auto-Heal</span>
              </button>
              <button
                onClick={() => onResetWorker(selectedWorkerId)}
                className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs transition flex items-center space-x-1"
                title="Resetar estado do equipamento para normal"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>

          </div>
        </div>

        {/* Right Column: Structured JSON Log Stream (loguru / structlog format) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col h-[520px]">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-3">
              <div className="flex items-center space-x-2">
                <Terminal className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">Stream de Logs Estruturados JSON (Loguru)</h3>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center space-x-1 text-[11px]">
                {['ALL', 'INFO', 'WARNING', 'ERROR', 'SUCCESS'].map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setActiveLogLevel(lvl)}
                    className={`px-2.5 py-1 rounded-md font-mono transition ${
                      activeLogLevel === lvl
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'bg-slate-950 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Log Stream Area */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-2 font-mono text-xs scrollbar-thin scrollbar-thumb-slate-800">
              {filteredLogs.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                  Nenhum log capturado nesta categoria.
                </div>
              ) : (
                filteredLogs.map((log, idx) => {
                  const getLevelBadge = (level: LogEntry['level']) => {
                    switch (level) {
                      case 'INFO':
                        return 'text-sky-400 bg-sky-500/10 border-sky-500/30';
                      case 'WARNING':
                        return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
                      case 'ERROR':
                        return 'text-rose-400 bg-rose-500/10 border-rose-500/30';
                      case 'SUCCESS':
                        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
                    }
                  };

                  return (
                    <div
                      key={idx}
                      className="bg-slate-950 border border-slate-800/80 p-3 rounded-xl hover:border-slate-700 transition group relative"
                    >
                      <div className="flex items-center justify-between text-[11px] mb-1.5 text-slate-400">
                        <div className="flex items-center space-x-2">
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${getLevelBadge(log.level)}`}>
                            {log.level}
                          </span>
                          <span className="text-slate-500">[{log.context}]</span>
                          <span className="text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</span>
                        </div>
                        
                        <button
                          onClick={() => handleCopyLog(log, idx)}
                          className="opacity-0 group-hover:opacity-100 transition p-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-300"
                          title="Copiar Payload JSON"
                        >
                          {copiedIndex === idx ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>

                      <p className="text-slate-200 text-xs">{log.message}</p>

                      {log.details && (
                        <pre className="mt-2 text-[10px] bg-slate-900/90 p-2 rounded border border-slate-800 text-slate-400 overflow-x-auto">
                          {JSON.stringify(log.details, null, 2)}
                        </pre>
                      )}
                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>

      </div>

    </div>
  );
};
