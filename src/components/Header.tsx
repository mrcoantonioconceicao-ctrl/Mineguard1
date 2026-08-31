import React from 'react';
import { Activity, ShieldCheck, GitFork, Cpu, CheckSquare, Settings, Flame, Zap } from 'lucide-react';
import { TelemetrySummary } from '../types/mining';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  summary: TelemetrySummary | null;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, summary }) => {
  return (
    <header className="bg-slate-900/90 backdrop-blur border-b border-slate-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Logo & Platform Name */}
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-tr from-amber-500 to-orange-600 rounded-xl shadow-lg shadow-amber-500/20 text-slate-950 font-bold">
              <Zap className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold tracking-tight text-white">MineGuard 24/7</h1>
                <span className="px-2 py-0.5 text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Self-Healing 24/7
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Orquestrador Autônomo & Monitoramento de Mineração (DDD · SOA · BPMN)
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          {summary && (
            <div className="flex items-center space-x-4 bg-slate-950/80 px-4 py-2 rounded-xl border border-slate-800 text-xs">
              <div className="flex items-center space-x-2">
                <span className="text-slate-400">ASIC Hash:</span>
                <span className="font-mono font-bold text-amber-400">{summary.totalAsicHashrateTh} TH/s</span>
              </div>
              <div className="h-4 w-px bg-slate-800" />
              <div className="flex items-center space-x-2">
                <span className="text-slate-400">GPU Hash:</span>
                <span className="font-mono font-bold text-cyan-400">{summary.totalGpuHashrateMh} MH/s</span>
              </div>
              <div className="h-4 w-px bg-slate-800" />
              <div className="flex items-center space-x-2">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                <span className="text-slate-400">Consumo:</span>
                <span className="font-mono font-bold text-slate-200">{summary.totalPowerW} W</span>
              </div>
              <div className="h-4 w-px bg-slate-800" />
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-slate-400">Saúde:</span>
                <span className="font-mono font-bold text-emerald-400">{summary.systemHealthPct}%</span>
              </div>
            </div>
          )}

        </div>

        {/* Navigation Tabs */}
        <nav className="flex space-x-1 mt-4 overflow-x-auto pb-1 scrollbar-none border-t border-slate-800/80 pt-3">
          {[
            { id: 'telemetry', label: 'Telemetria 24/7', icon: Activity },
            { id: 'watchdog', label: 'Watchdog & Auto-Healing', icon: ShieldCheck },
            { id: 'bpmn', label: 'Fluxos BPMN 2.0', icon: GitFork },
            { id: 'ddd', label: 'Arquitetura DDD & Python 3.11', icon: Cpu },
            { id: 'audit', label: 'Code Review Checklist', icon: CheckSquare },
            { id: 'config', label: 'Configuração & .env', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
