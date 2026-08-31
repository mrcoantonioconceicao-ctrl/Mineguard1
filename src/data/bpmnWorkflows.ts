import { BpmnWorkflow } from '../types/mining';

export const bpmnWorkflows: BpmnWorkflow[] = [
  {
    id: 'bpmn-auto-healing',
    title: 'Ciclo de Auto-Recuperação e Fault Tolerance (Watchdog 24/7)',
    category: 'Watchdog & Orchestration Context',
    summary: 'Fluxo autônomo e não-bloqueante de monitoramento contínuo, detecção de travamento de minerador ou queda de hash, redefinição de socket e auto-reboot controlado com temporizador.',
    bpmnXml: `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" id="Definitions_1">
  <bpmn:process id="Process_AutoHealing_247" isExecutable="true">
    <bpmn:startEvent id="Start_Timer_3s" name="Timer Interval (Cada 3s)"/>
    <bpmn:serviceTask id="Task_FetchTelemetry" name="Coletar Telemetria via Socket/API (CGMiner/HiveOS)"/>
    <bpmn:exclusiveGateway id="Gate_CheckHealth" name="Minerador Responde e Hash > 80%?"/>
    <bpmn:endEvent id="End_Healthy" name="Registrar Log OK e Aguardar Próximo Ciclo"/>
    <bpmn:serviceTask id="Task_SoftReset" name="Executar Soft Reset (Reiniciar Processo CGMiner)"/>
    <bpmn:timerEventDefinition id="Timer_Wait_15s" name="Aguardar 15 Segundos de Estabilização"/>
    <bpmn:exclusiveGateway id="Gate_CheckRecovered" name="Recuperou Hashrate?"/>
    <bpmn:serviceTask id="Task_HardReboot" name="Disparar Hard Reboot do SO (API HiveOS / Relé PDU)"/>
    <bpmn:serviceTask id="Task_NotifyTelegram" name="Disparar Notificação Urgente via Telegram Bot"/>
    <bpmn:endEvent id="End_Healed" name="Self-Healing Concluído com Sucesso"/>
  </bpmn:process>
</bpmn:definitions>`,
    steps: [
      {
        id: 'step-1',
        type: 'StartEvent',
        label: 'Start: Timer Event (24/7 Interval 3s)',
        description: 'Loop do Asyncio desperta a cada 3 segundos sem bloquear a thread principal.',
      },
      {
        id: 'step-2',
        type: 'ServiceTask',
        label: 'Service Task: Fetch Worker Telemetry',
        description: 'Conector Strategy envia socket ping em porta TCP 4028 (CGMiner) ou API HTTP REST.',
      },
      {
        id: 'step-3',
        type: 'ExclusiveGateway',
        label: 'Gateway: Hashrate > Threshold & Response OK?',
        description: 'Avalia se o hashrate está dentro do limite normal e sem erros de driver.',
        condition: 'IF Hashrate >= 80% Target AND Response == OK',
      },
      {
        id: 'step-4a',
        type: 'EndEvent',
        label: 'End: Normal State',
        description: 'Registra metadados estruturados JSON em buffer e retorna ao aguardo do próximo loop.',
      },
      {
        id: 'step-4b',
        type: 'ServiceTask',
        label: 'Service Task: Soft-Reset CGMiner Daemon',
        description: 'Manda comando restart API no minerador local sem desligar o host.',
      },
      {
        id: 'step-5',
        type: 'TimerEvent',
        label: 'Timer Event: Cooldown 15s',
        description: 'Aguarda inicialização dos chips e estabilização de frequência.',
      },
      {
        id: 'step-6',
        type: 'ExclusiveGateway',
        label: 'Gateway: Hashrate Restabelecido?',
        description: 'Verifica se os chips ASIC voltaram a responder.',
        condition: 'IF Hashrate > 80% THEN Healed ELSE Escalate',
      },
      {
        id: 'step-7',
        type: 'ServiceTask',
        label: 'Service Task: Hard Reboot SO / Power Cycle PDU',
        description: 'Se o soft reset falhar, envia sinal de corte de energia pelo relé inteligente PDU.',
      },
      {
        id: 'step-8',
        type: 'ServiceTask',
        label: 'Service Task: Dispatch Telegram Alert',
        description: 'Executa adapter com Circuit Breaker para enviar notificação em tempo real.',
      },
      {
        id: 'step-9',
        type: 'EndEvent',
        label: 'End: Self-Healing Executado',
        description: 'O minerador volta ao estado ONLINE com contadores de falhas zerados.',
      },
    ],
  },
  {
    id: 'bpmn-thermal-cutoff',
    title: 'Proteção Térmica Progressiva & Corte de Energia de Emergência',
    category: 'Telemetry & Health Context',
    summary: 'Algoritmo de proteção física em 3 estágios: Alerta por temperatura de atenção (>75°C), Throttle Térmico (>83°C) com redução de consumo W, e Corte de Energia Total (>90°C) para evitar danos de hardware.',
    bpmnXml: `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" id="Definitions_2">
  <bpmn:process id="Process_ThermalCutoff" isExecutable="true">
    <bpmn:startEvent id="Start_TempSensor" name="Chip Temperature Updated"/>
    <bpmn:exclusiveGateway id="Gate_TempLevel" name="Avaliar Nível de Temperatura (°C)"/>
    <bpmn:serviceTask id="Task_AvisoTelegram" name="Mandar Alerta de Advertência (75°C)"/>
    <bpmn:serviceTask id="Task_ReducePower" name="Aumentar Ventoinhas 100% + Reduzir PowerCap (83°C)"/>
    <bpmn:serviceTask id="Task_CutoffPDU" name="Disparar Relé PDU Desligamento Total (90°C)"/>
    <bpmn:timerEventDefinition id="Timer_Cooling_10m" name="Timer de Resfriamento Forçado (10 min)"/>
    <bpmn:endEvent id="End_Cutoff" name="Sistema Protegido em Estado Seguro"/>
  </bpmn:process>
</bpmn:definitions>`,
    steps: [
      {
        id: 'st-1',
        type: 'StartEvent',
        label: 'Start: Sensores de Temperatura Atualizados',
        description: 'Telemetria obtida via curva de sensores térmicos do chip PCB e die de silício.',
      },
      {
        id: 'st-2',
        type: 'ExclusiveGateway',
        label: 'Gateway: Avaliar Faixa Crítica Térmica',
        description: 'Compara a temperatura atual com os limites configurados no .env.',
        condition: 'Temp < 75°C (Normal) | 75°C-82°C (Aviso) | 83°C-89°C (Throttle) | >= 90°C (Cutoff)',
      },
      {
        id: 'st-3a',
        type: 'ServiceTask',
        label: 'Estágio 1: Aviso de Elevação (75°C)',
        description: 'Envia notificação informativa no Telegram de elevação de temperatura ambiente.',
      },
      {
        id: 'st-3b',
        type: 'ServiceTask',
        label: 'Estágio 2: Throttle Ativo (83°C)',
        description: 'Força velocidade dos coolers em 100% RPM e reduz limites de tensão e consumo em 30%.',
      },
      {
        id: 'st-3c',
        type: 'ServiceTask',
        label: 'Estágio 3: Corte de Emergência (90°C)',
        description: 'Corta alimentação das placas controladoras através de relé PDU ou desligamento por acionamento GPIO.',
      },
      {
        id: 'st-4',
        type: 'TimerEvent',
        label: 'Timer Event: Cooldown de Segurança (10 Minutos)',
        description: 'Mantém o equipamento totalmente desenergizado até dispersão do calor acoplado.',
      },
      {
        id: 'st-5',
        type: 'EndEvent',
        label: 'End: Equipamento Protegido',
        description: 'Previne desgaste prematuro ou queima de silício em operação unmanaged 24/7.',
      },
    ],
  },
  {
    id: 'bpmn-pool-failover',
    title: 'Failover de Pools & Rotação Autônoma por Lucratividade',
    category: 'Pool Integration Context',
    summary: 'Monitoramento contínuo da latência Stratum e taxa de shares rejeitados. Em caso de queda da pool primária ou variação de lucratividade, o orquestrador alterna para pools secundárias com Circuit Breaker.',
    bpmnXml: `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" id="Definitions_3">
  <bpmn:process id="Process_PoolFailover" isExecutable="true">
    <bpmn:startEvent id="Start_StratumPing" name="Checagem de Conectividade Stratum"/>
    <bpmn:exclusiveGateway id="Gate_PoolState" name="Stratum Primária Responde e Rejeitadas < 3%?"/>
    <bpmn:serviceTask id="Task_SwitchBackupPool" name="Alternar Conexão para Pool Secundária"/>
    <bpmn:serviceTask id="Task_RotacaoAlgoritmo" name="Avaliar Rotação de Algoritmo por Rentabilidade API"/>
    <bpmn:endEvent id="End_PoolActive" name="Sessão Stratum Ativa na Melhor Pool"/>
  </bpmn:process>
</bpmn:definitions>`,
    steps: [
      {
        id: 'pf-1',
        type: 'StartEvent',
        label: 'Start: Stratum Ping & Stale Share Check',
        description: 'Mede latência da porta TCP Stratum e proporção de aceitação de blocos.',
      },
      {
        id: 'pf-2',
        type: 'ExclusiveGateway',
        label: 'Gateway: Pool Primária Operacional?',
        description: 'Verifica falha de socket, timeout > 5000ms ou shares rejeitadas > 3%.',
        condition: 'IF Ping < 5000ms AND Rejected < 3% THEN Keep Primaria ELSE Switch',
      },
      {
        id: 'pf-3',
        type: 'ServiceTask',
        label: 'Service Task: Activate Backup Pool Connection',
        description: 'Envia payload stratum.reconnect para o pool alternativo pré-configurado no .env.',
      },
      {
        id: 'pf-4',
        type: 'ServiceTask',
        label: 'Service Task: Profitability Auto-Rotation API',
        description: 'Consulta API de rentabilidade em tempo real (ex: NiceHash / WhatToMine API) com Circuit Breaker.',
      },
      {
        id: 'pf-5',
        type: 'EndEvent',
        label: 'End: Redirecionamento Concluído',
        description: 'Operação de mineração retoma em ambiente de maior margem e conectividade estável.',
      },
    ],
  },
  {
    id: 'bpmn-unmineable-xlm',
    title: 'Liquidação Stellar (XLM) via Unmineable v4 com Código de Indicação (53vy-45p3)',
    category: 'Pool Integration Context',
    summary: 'Fluxo autônomo de formatação Stratum com endereço LOBSTR (GAIRXK5H...), aplicação do código de indicação 53vy-45p3 (redução de taxa para 0.75%), verificação de saldo via API v4 da Unmineable e auto-payout direto na carteira Stellar.',
    bpmnXml: `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" id="Definitions_4">
  <bpmn:process id="Process_UnmineableStellar" isExecutable="true">
    <bpmn:startEvent id="Start_FormatStratum" name="Formatar String Stratum Unmineable"/>
    <bpmn:serviceTask id="Task_ValidateStellarRegex" name="Validar Endereço LOBSTR (GAIRXK5H... / ^G[A-Z2-7]{55}$)"/>
    <bpmn:serviceTask id="Task_ApplyReferral" name="Anexar Referral 53vy-45p3 (Taxa 0.75%)"/>
    <bpmn:serviceTask id="Task_CheckUnmineableV4" name="Consultar Saldo XLM via Unmineable API v4 (CircuitBreaker)"/>
    <bpmn:exclusiveGateway id="Gate_CheckPayoutLimit" name="Saldo XLM >= 10.0 (Auto-Payout)?"/>
    <bpmn:serviceTask id="Task_TriggerStellarPayout" name="Processar Transferência Automática para LOBSTR"/>
    <bpmn:serviceTask id="Task_NotifyTelegramPayout" name="Enviar Notificação no Telegram com Hash da Transação XLM"/>
    <bpmn:endEvent id="End_PayoutComplete" name="Liquidação Stellar Concluída"/>
  </bpmn:process>
</bpmn:definitions>`,
    steps: [
      {
        id: 'ux-1',
        type: 'StartEvent',
        label: 'Start: Inicializar Conexão Stratum Unmineable',
        description: 'Mapeamento do trabalhador e configuração de auto-conversão para a moeda Stellar (XLM).',
      },
      {
        id: 'ux-2',
        type: 'ServiceTask',
        label: 'Service Task: Validar Value Object UnmineableWalletConfig',
        description: 'Verifica regex ^G[A-Z2-7]{55}$ para o endereço LOBSTR GAIRXK5H4CXLIVEK6XNUNK4X22WF2PHZU45ZPJAMWKCFJHJWYXWKVZ42.',
      },
      {
        id: 'ux-3',
        type: 'ServiceTask',
        label: 'Service Task: Aplicar Código de Indicação 53vy-45p3',
        description: 'Anexa #53vy-45p3 na string Stratum para reduzir a taxa da pool de 1.0% para 0.75%.',
      },
      {
        id: 'ux-4',
        type: 'ServiceTask',
        label: 'Service Task: Consultar API Unmineable v4 (httpx.AsyncClient)',
        description: 'Requisita /v4/address/{stellar_address}?coin=XLM com proteção Circuit Breaker.',
      },
      {
        id: 'ux-5',
        type: 'ExclusiveGateway',
        label: 'Gateway: Saldo Atingiu Limite Mínimo (>= 10 XLM)?',
        description: 'Avalia se o valor pendente está liberado para saque automático direto na LOBSTR.',
        condition: 'IF Balance >= 10.0 XLM THEN Trigger Auto-Payout ELSE Accumulate',
      },
      {
        id: 'ux-6',
        type: 'ServiceTask',
        label: 'Service Task: Disparar Notificação de Liquidação Stellar',
        description: 'Envia relatório formatado no Telegram com saldo acumulado e confirmação de envio.',
      },
      {
        id: 'ux-7',
        type: 'EndEvent',
        label: 'End: Recompensas Liquidadas em XLM',
        description: 'Valores transferidos diretamente para a carteira Stellar sem custódia intermediária.',
      },
    ],
  },
];

