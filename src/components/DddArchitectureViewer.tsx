import React, { useState } from 'react';
import { PythonFileSnippet } from '../data/pythonBlueprints';
import { Cpu, FolderTree, Code2, Copy, Check, Layers, ShieldCheck } from 'lucide-react';

interface DddArchitectureViewerProps {
  snippets: PythonFileSnippet[];
}

export const DddArchitectureViewer: React.FC<DddArchitectureViewerProps> = ({ snippets }) => {
  const [selectedSnippetPath, setSelectedSnippetPath] = useState<string>(snippets[0]?.path || '');
  const [copied, setCopied] = useState<boolean>(false);

  const selectedSnippet = snippets.find((s) => s.path === selectedSnippetPath) || snippets[0];

  const handleCopy = () => {
    if (selectedSnippet) {
      navigator.clipboard.writeText(selectedSnippet.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title & Architecture Blueprint Overview */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <Cpu className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg font-bold text-white">Arquitetura Hexagonal & Domain-Driven Design (DDD)</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Código fonte Python 3.11+ totalmente isolado com Entidades, Value Objects, Portas (Strategy) e Adaptadores de Infraestrutura.
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
            <Layers className="w-4 h-4 text-emerald-400" />
            <span className="text-slate-300 font-mono">Clean Architecture · Python 3.11+</span>
          </div>
        </div>

        {/* Bounded Context Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-800 text-xs">
          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
            <span className="text-amber-400 font-bold block mb-1">1. Telemetria & Saúde</span>
            <p className="text-slate-400 text-[11px]">Sensores térmicos, estatísticas de hash, ventoinhas e sanidade do hardware.</p>
          </div>
          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
            <span className="text-amber-400 font-bold block mb-1">2. Watchdog & Orquestração</span>
            <p className="text-slate-400 text-[11px]">Agregado Miner, auto-recuperação, controle de estado e comandos de reboot.</p>
          </div>
          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
            <span className="text-amber-400 font-bold block mb-1">3. Integração com Pools</span>
            <p className="text-slate-400 text-[11px]">Gerenciador Stratum, monitor de latência ping e failover de pools.</p>
          </div>
          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
            <span className="text-amber-400 font-bold block mb-1">4. Notificações e Alertas</span>
            <p className="text-slate-400 text-[11px]">Dispatching com Circuit Breaker para Telegram Bot e Webhooks HTTP.</p>
          </div>
        </div>
      </div>

      {/* Code Inspector Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: File Explorer Tree */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center space-x-2 text-xs font-bold text-white border-b border-slate-800 pb-2">
            <FolderTree className="w-4 h-4 text-amber-400" />
            <span>Estrutura de Módulos (Hexagonal)</span>
          </div>

          <div className="space-y-1">
            {snippets.map((snip) => {
              const isSelected = snip.path === selectedSnippetPath;
              return (
                <button
                  key={snip.path}
                  onClick={() => setSelectedSnippetPath(snip.path)}
                  className={`w-full text-left p-3 rounded-xl text-xs transition flex flex-col space-y-1 ${
                    isSelected
                      ? 'bg-amber-500/10 border border-amber-500/40 text-white font-semibold shadow-sm'
                      : 'bg-slate-950/50 hover:bg-slate-800/60 border border-transparent text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-amber-400 font-bold uppercase">{snip.boundedContext}</span>
                    {isSelected && <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />}
                  </div>
                  <span className="font-mono text-slate-200 text-[11px] truncate">{snip.moduleName}</span>
                  <span className="font-mono text-[10px] text-slate-500 truncate">{snip.path}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Python Code Viewer */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          {selectedSnippet && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono font-bold text-amber-400 uppercase">{selectedSnippet.boundedContext}</span>
                  <h3 className="text-base font-bold text-white mt-0.5">{selectedSnippet.moduleName}</h3>
                  <p className="text-xs text-slate-400 mt-1 font-mono">{selectedSnippet.path}</p>
                </div>

                <button
                  onClick={handleCopy}
                  className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 self-start sm:self-auto"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copiado!' : 'Copiar Código Python'}</span>
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                {selectedSnippet.description}
              </p>

              <div className="relative rounded-xl border border-slate-800 bg-slate-950 p-4 overflow-x-auto max-h-[500px]">
                <pre className="font-mono text-xs text-slate-200 leading-relaxed">
                  <code>{selectedSnippet.code}</code>
                </pre>
              </div>
            </>
          )}
        </div>

      </div>

    </div>
  );
};
