import React, { useState } from 'react';
import { BpmnWorkflow, BpmnStep } from '../types/mining';
import { GitFork, Clock, ShieldCheck, Copy, Check, Code2, AlertTriangle, ArrowRight } from 'lucide-react';

interface BpmnViewerProps {
  workflows: BpmnWorkflow[];
}

export const BpmnViewer: React.FC<BpmnViewerProps> = ({ workflows }) => {
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(workflows[0]?.id || 'bpmn-auto-healing');
  const [activeTab, setActiveTab] = useState<'diagram' | 'xml'>('diagram');
  const [copiedXml, setCopiedXml] = useState<boolean>(false);

  const selectedWorkflow = workflows.find((w) => w.id === selectedWorkflowId) || workflows[0];

  const handleCopyXml = () => {
    if (selectedWorkflow) {
      navigator.clipboard.writeText(selectedWorkflow.bpmnXml);
      setCopiedXml(true);
      setTimeout(() => setCopiedXml(false), 2000);
    }
  };

  const renderStepNode = (step: BpmnStep, index: number) => {
    const getNodeStyle = () => {
      switch (step.type) {
        case 'StartEvent':
          return 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300';
        case 'ServiceTask':
          return 'bg-sky-500/10 border-sky-500/40 text-sky-200';
        case 'ExclusiveGateway':
          return 'bg-amber-500/10 border-amber-500/40 text-amber-200';
        case 'TimerEvent':
          return 'bg-orange-500/10 border-orange-500/40 text-orange-200';
        case 'EndEvent':
          return 'bg-purple-500/10 border-purple-500/40 text-purple-300';
        default:
          return 'bg-slate-800 border-slate-700 text-slate-200';
      }
    };

    return (
      <div key={step.id} className="relative flex flex-col items-center">
        {/* Connection Arrow */}
        {index > 0 && (
          <div className="my-2 flex flex-col items-center">
            <div className="w-0.5 h-6 bg-slate-700" />
            <ArrowRight className="w-4 h-4 text-slate-500 rotate-90 -mt-1" />
          </div>
        )}

        <div className={`w-full max-w-xl p-4 rounded-xl border ${getNodeStyle()} transition shadow-sm space-y-1.5`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-slate-950/60 border border-slate-800">
              {step.type}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Passo #{index + 1}</span>
          </div>

          <h4 className="text-sm font-bold text-white">{step.label}</h4>
          <p className="text-xs text-slate-300 leading-relaxed">{step.description}</p>

          {step.condition && (
            <div className="mt-2 bg-slate-950/80 p-2 rounded-lg border border-amber-500/30 text-[11px] font-mono text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              <span>Gateway Decisão: {step.condition}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Title & Selector */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <GitFork className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg font-bold text-white">Especificação BPMN 2.0 & Diagramas de Processos</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Mapeamento rigoroso dos processos operacionais autônomos 24/7 com Gateways, Timer Events e Service Tasks.
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('diagram')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'diagram' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Fluxograma
            </button>
            <button
              onClick={() => setActiveTab('xml')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${
                activeTab === 'xml' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              XML BPMN 2.0
            </button>
          </div>
        </div>

        {/* Workflow Selection Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-800">
          {workflows.map((wf) => {
            const isSelected = wf.id === selectedWorkflowId;
            return (
              <button
                key={wf.id}
                onClick={() => setSelectedWorkflowId(wf.id)}
                className={`p-3.5 rounded-xl text-left border transition ${
                  isSelected
                    ? 'bg-amber-500/10 border-amber-500/40 text-white shadow-md'
                    : 'bg-slate-950/60 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono text-amber-400 font-bold">{wf.category}</span>
                  {isSelected && <ShieldCheck className="w-4 h-4 text-amber-400" />}
                </div>
                <h3 className="text-xs font-bold text-white line-clamp-1">{wf.title}</h3>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Process View */}
      {selectedWorkflow && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <div className="mb-6 pb-4 border-b border-slate-800">
            <span className="text-xs font-mono text-amber-400 font-bold uppercase">{selectedWorkflow.category}</span>
            <h3 className="text-xl font-bold text-white mt-1">{selectedWorkflow.title}</h3>
            <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">{selectedWorkflow.summary}</p>
          </div>

          {activeTab === 'diagram' ? (
            <div className="flex flex-col items-center py-4 bg-slate-950/80 rounded-2xl border border-slate-800/80 p-6">
              <div className="w-full flex flex-col items-center">
                {selectedWorkflow.steps.map((step, idx) => renderStepNode(step, idx))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-center bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-xs text-slate-400 font-mono">Padrão XML ISO/IEC 19510 BPMN 2.0 Compliant</span>
                <button
                  onClick={handleCopyXml}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition flex items-center gap-1.5"
                >
                  {copiedXml ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedXml ? 'Copiado!' : 'Copiar XML BPMN'}</span>
                </button>
              </div>

              <pre className="p-4 bg-slate-950 text-emerald-400 font-mono text-xs rounded-xl border border-slate-800 overflow-x-auto leading-relaxed max-h-[500px]">
                {selectedWorkflow.bpmnXml}
              </pre>
            </div>
          )}

        </div>
      )}

    </div>
  );
};
