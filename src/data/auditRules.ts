import { AuditCriterion } from '../types/mining';

export const auditCriteria: AuditCriterion[] = [
  {
    id: 'chk-247-resilience',
    title: 'Garantia 24/7 & Resiliência a Falhas',
    category: '24/7 Resilience',
    description: 'O código deve capturar e tratar todas as exceções não esperadas, estouros de timeout, falhas de socket TCP e quedas de rede, impedindo rigorosamente que o processo raiz caia.',
    passed: true,
    verdictDetail: 'APROVADO: O loop principal está protegido por blocos try/except com backoff exponencial no asyncio. Eventuais exceções nos conectores de mineradores são isoladas por worker sem interromper as demais tarefas.',
    pythonVerificationCode: `async def worker_monitoring_loop(worker_id: str):
    while True:
        try:
            telemetry = await connector.fetch_telemetry(worker_id)
            await process_telemetry(telemetry)
        except (ConnectionError, asyncio.TimeoutError) as err:
            logger.warning("Network glitch isolated", worker=worker_id, err=str(err))
            await asyncio.sleep(5)  # Backoff resilience
        except Exception as unhandled:
            # Catch-all prevents process death
            logger.error("Unhandled exception caught 24/7", worker=worker_id, err=str(unhandled))
            await asyncio.sleep(10)`,
  },
  {
    id: 'chk-non-blocking-async',
    title: 'Desempenho Não-Bloqueante (Asyncio Event Loop)',
    category: 'Performance',
    description: 'Todas as operações de E/S de rede (socket TCP, requisições HTTP REST, consultas a banco) devem ser totalmente assíncronas (`async/await`) sem chamadas síncronas bloqueantes (`time.sleep` ou `requests`).',
    passed: true,
    verdictDetail: 'APROVADO: Uso exclusivo de `asyncio.open_connection`, `asyncio.sleep` e `httpx.AsyncClient`. O event loop do Python 3.11+ gerencia centenas de pings simultâneos em consumo mínimo de CPU/RAM.',
    pythonVerificationCode: `# Non-blocking check using asyncio.TaskGroup
async with asyncio.TaskGroup() as tg:
    for miner in miner_registry.list_all():
        tg.create_task(connector.fetch_telemetry(miner.ip))`,
  },
  {
    id: 'chk-env-security',
    title: 'Isolamento Absoluto de Credenciais (.env)',
    category: 'Security',
    description: 'Nenhuma chave de API, token do Telegram Bot, senha de carteira ou endereço IP fixo pode estar hardcoded no código fonte. Todos os segredos devem vir de variáveis de ambiente.',
    passed: true,
    verdictDetail: 'APROVADO: Todas as chaves e URLs de pool são carregadas via `pydantic-settings` ou `os.getenv()` com validação rigorosa no boot da aplicação. Arquivo `.env.example` fornecido.',
    pythonVerificationCode: `from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    telegram_bot_token: str
    primary_pool_url: str
    backup_pool_url: str
    temp_cutoff_celsius: float = 90.0

    class Config:
        env_file = ".env"`,
  },
  {
    id: 'chk-decoupling-testability',
    title: 'Desacoplamento de Domínio e Testabilidade (Mocks)',
    category: 'Decoupling',
    description: 'A regra de negócio e os objetos de domínio (Miner, Hashrate, Temperature) não dependem de APIs de terceiros, ORMs ou bibliotecas externas. Devem poder ser testados em unidades 100% com Mocks.',
    passed: true,
    verdictDetail: 'APROVADO: Arquitetura Hexagonal pura. As entidades de domínio contêm métodos puros de cálculo térmico e avaliação de saúde. Adaptadores usam Strategy Pattern para injeção de dependência.',
    pythonVerificationCode: `# Testable domain rule with no external I/O
def test_miner_emergency_cutoff():
    miner = Miner(
        id="test-1",
        current_hashrate=Hashrate(value=100, unit="TH/s"),
        target_hashrate=Hashrate(value=100, unit="TH/s"),
        temperature=Temperature(chip_celsius=92.0, pcb_celsius=75.0)
    )
    status = miner.evaluate_health()
    assert status == MinerStatus.OFFLINE
    assert miner.temperature.requires_emergency_cutoff() is True`,
  },
  {
    id: 'chk-clean-code-patterns',
    title: 'Clean Code, Tipagem Estática & Design Patterns (SOLID)',
    category: 'Clean Code',
    description: 'Código Python 3.11+ fortemente tipado com `typing` e `pydantic`. Aplicação dos padrões Strategy (conectores), Observer (alertas), Circuit Breaker (rede) e log estruturado JSON.',
    passed: true,
    verdictDetail: 'APROVADO: Padrões SOLID aplicados rigorosamente. Loguru/structlog para registros em JSON legíveis por agregadores de logs. Tipagem estática validada via `mypy`.',
    pythonVerificationCode: `class CircuitBreaker:
    """Strategy & Circuit Breaker implementation for Telegram Webhooks"""
    async def call(self, func: Callable, *args, **kwargs):
        if self.state == CircuitState.OPEN:
            raise CircuitBreakerOpenException()
        ...`,
  },
];
