import React, { useState } from 'react';
import { SystemConfig } from '../types/mining';
import { Settings, Key, Copy, Check, Save, Shield, Flame, Wifi } from 'lucide-react';

interface ConfigManagerProps {
  config: SystemConfig;
  onSaveConfig: (newConfig: Partial<SystemConfig>) => void;
}

export const ConfigManager: React.FC<ConfigManagerProps> = ({ config, onSaveConfig }) => {
  const [formData, setFormData] = useState<SystemConfig>(config);
  const [saved, setSaved] = useState<boolean>(false);
  const [copiedEnv, setCopiedEnv] = useState<boolean>(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(formData);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const generateEnvFileContent = () => {
    return `# =================================================================
# MINEGUARD 24/7 - CONFIGURAÇÃO DE AMBIENTE (.env)
# ISOLAMENTO ABSOLUTO DE CREDENCIAIS & THRESHOLDS DE SEGURANÇA
# =================================================================

# TELEMETRIA E THRESHOLDS TÉRMICOS (°C)
TEMP_WARNING_THRESHOLD=${formData.tempWarningThreshold}
TEMP_THROTTLE_THRESHOLD=${formData.tempThrottleThreshold}
TEMP_EMERGENCY_CUTOFF=${formData.tempEmergencyCutoff}
HASHRATE_DROP_THRESHOLD_PCT=${formData.hashrateDropThresholdPct}

# POOLS DE MINERAÇÃO (STRATUM PROTOCOL)
PRIMARY_POOL_URL="${formData.primaryPool}"
BACKUP_POOL_URL="${formData.backupPool}"

# NOTIFICAÇÕES TELEGRAM BOT (CIRCUIT BREAKER)
TELEGRAM_BOT_TOKEN="YOUR_TELEGRAM_BOT_TOKEN_HERE"
TELEGRAM_CHAT_ID="YOUR_TELEGRAM_CHAT_ID_HERE"
TELEGRAM_NOTIFICATIONS_ENABLED=${formData.telegramNotificationsEnabled}

# WATCHDOG & SELF-HEALING 24/7
AUTO_REBOOT_MAX_ATTEMPTS=${formData.autoRebootMaxAttempts}
CIRCUIT_BREAKER_FAILURE_THRESHOLD=${formData.circuitBreakerFailureThreshold}
CIRCUIT_BREAKER_RESET_TIMEOUT_MS=${formData.circuitBreakerResetTimeoutMs}
`;
  };

  const handleCopyEnv = () => {
    navigator.clipboard.writeText(generateEnvFileContent());
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 2000);
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <Settings className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg font-bold text-white">Configuração & Gerenciador de Variáveis de Ambiente (.env)</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Ajuste limites de segurança térmica, pools de failover e chaves do Telegram isoladas em variáveis de ambiente.
            </p>
          </div>

          <button
            onClick={handleCopyEnv}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl text-xs transition flex items-center gap-1.5 self-start md:self-auto border border-slate-700"
          >
            {copiedEnv ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copiedEnv ? 'Copiado!' : 'Copiar .env Completo'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Editable Form */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Thermal Safety Settings */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-white border-b border-slate-800 pb-2">
                <Flame className="w-4 h-4 text-orange-400" />
                <span>1. Proteção Térmica & Limites (°C)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Temp Aviso (°C)</label>
                  <input
                    type="number"
                    value={formData.tempWarningThreshold}
                    onChange={(e) => setFormData({ ...formData, tempWarningThreshold: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Temp Throttle (°C)</label>
                  <input
                    type="number"
                    value={formData.tempThrottleThreshold}
                    onChange={(e) => setFormData({ ...formData, tempThrottleThreshold: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Corte Emergência (°C)</label>
                  <input
                    type="number"
                    value={formData.tempEmergencyCutoff}
                    onChange={(e) => setFormData({ ...formData, tempEmergencyCutoff: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-rose-400 font-bold rounded-xl px-3 py-2 text-xs focus:border-rose-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Pools Failover Settings */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-white border-b border-slate-800 pb-2">
                <Wifi className="w-4 h-4 text-cyan-400" />
                <span>2. Pools de Mineração & Stratum Protocol</span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Pool Primária URL</label>
                  <input
                    type="text"
                    value={formData.primaryPool}
                    onChange={(e) => setFormData({ ...formData, primaryPool: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 font-mono rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Pool Secundária (Failover URL)</label>
                  <input
                    type="text"
                    value={formData.backupPool}
                    onChange={(e) => setFormData({ ...formData, backupPool: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 font-mono rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Watchdog & Circuit Breaker */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-white border-b border-slate-800 pb-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span>3. Watchdog & Resiliência Circuit Breaker</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Max Reboots Autônomos</label>
                  <input
                    type="number"
                    value={formData.autoRebootMaxAttempts}
                    onChange={(e) => setFormData({ ...formData, autoRebootMaxAttempts: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Circuit Breaker Limiar Falhas</label>
                  <input
                    type="number"
                    value={formData.circuitBreakerFailureThreshold}
                    onChange={(e) => setFormData({ ...formData, circuitBreakerFailureThreshold: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between">
              <button
                type="submit"
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center space-x-2 shadow-lg shadow-amber-500/10"
              >
                <Save className="w-4 h-4" />
                <span>Salvar Configurações</span>
              </button>

              {saved && (
                <span className="text-xs text-emerald-400 font-medium flex items-center gap-1 animate-fadeIn">
                  <Check className="w-4 h-4" /> Configurações salvas e aplicadas!
                </span>
              )}
            </div>

          </form>
        </div>

        {/* Right Column: Generated .env Preview */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center space-x-2 text-xs font-bold text-white border-b border-slate-800 pb-2">
            <Key className="w-4 h-4 text-amber-400" />
            <span>Visualização do Arquivo .env</span>
          </div>

          <pre className="p-4 bg-slate-950 text-emerald-400 font-mono text-[11px] rounded-xl border border-slate-800 overflow-x-auto leading-relaxed max-h-[460px]">
            {generateEnvFileContent()}
          </pre>
        </div>

      </div>

    </div>
  );
};
