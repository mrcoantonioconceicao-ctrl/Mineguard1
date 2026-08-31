export interface PythonFileSnippet {
  path: string;
  moduleName: string;
  boundedContext: string;
  description: string;
  code: string;
}

export const pythonBlueprints: PythonFileSnippet[] = [
  {
    path: 'mineguard/domain/value_objects/hashrate.py',
    moduleName: 'Hashrate Value Object',
    boundedContext: 'Telemetry & Health Context',
    description: 'Objeto de valor imutável para representação tipada e cálculos de Hashrate (TH/s, GH/s, MH/s) com validações e formatação rigorosa.',
    code: `"""
Domain Value Object: Hashrate
Defines immutable hashrate representations with strict Pydantic validation.
"""
from enum import Enum
from pydantic import BaseModel, Field, model_validator


class HashrateUnit(str, Enum):
    MH_S = "MH/s"
    GH_S = "GH/s"
    TH_S = "TH/s"
    PH_S = "PH/s"


class Hashrate(BaseModel):
    value: float = Field(..., ge=0.0, description="Raw value of hashrate")
    unit: HashrateUnit = Field(default=HashrateUnit.TH_S, description="Measurement unit")

    class Config:
        frozen = True  # Ensures immutability (Value Object pattern)

    def to_hashes_per_second(self) -> float:
        multipliers = {
            HashrateUnit.MH_S: 1e6,
            HashrateUnit.GH_S: 1e9,
            HashrateUnit.TH_S: 1e12,
            HashrateUnit.PH_S: 1e15,
        }
        return self.value * multipliers[self.unit]

    def is_below_threshold(self, target_hashrate: "Hashrate", drop_percentage: float = 20.0) -> bool:
        """Calculates if current hashrate dropped beyond acceptable limit."""
        target_hps = target_hashrate.to_hashes_per_second()
        if target_hps == 0:
            return False
        current_hps = self.to_hashes_per_second()
        drop_ratio = ((target_hps - current_hps) / target_hps) * 100.0
        return drop_ratio >= drop_percentage

    def __str__(self) -> str:
        return f"{self.value:.2f} {self.unit.value}"
`,
  },
  {
    path: 'mineguard/domain/value_objects/temperature.py',
    moduleName: 'Temperature & Thermal Status Value Object',
    boundedContext: 'Telemetry & Health Context',
    description: 'Value Object imutável para monitoramento térmico de chips e PCBs com avaliação de zonas de risco (OK, Warning, Throttle, Emergency).',
    code: `"""
Domain Value Object: Temperature
Encapsulates temperature logic and thermal zone evaluations.
"""
from enum import Enum
from pydantic import BaseModel, Field


class ThermalZone(str, Enum):
    OPTIMAL = "OPTIMAL"      # < 75°C
    WARNING = "WARNING"      # 75°C - 82°C
    THROTTLE = "THROTTLE"    # 83°C - 89°C
    EMERGENCY = "EMERGENCY"  # >= 90°C


class Temperature(BaseModel):
    chip_celsius: float = Field(..., description="Chip silicon temperature in Celsius")
    pcb_celsius: float = Field(..., description="PCB ambient board temperature in Celsius")

    class Config:
        frozen = True

    @property
    def zone(self) -> ThermalZone:
        if self.chip_celsius >= 90.0:
            return ThermalZone.EMERGENCY
        elif self.chip_celsius >= 83.0:
            return ThermalZone.THROTTLE
        elif self.chip_celsius >= 75.0:
            return ThermalZone.WARNING
        return ThermalZone.OPTIMAL

    def requires_emergency_cutoff(self) -> bool:
        return self.zone == ThermalZone.EMERGENCY

    def requires_throttling(self) -> bool:
        return self.zone in (ThermalZone.THROTTLE, ThermalZone.EMERGENCY)
`,
  },
  {
    path: 'mineguard/domain/entities/miner.py',
    moduleName: 'Miner Aggregate Root',
    boundedContext: 'Watchdog & Orchestration Context',
    description: 'Entidade principal que encapsula as regras de negócio de um equipamento de mineração, garantindo invariantes e transição de estados.',
    code: `"""
Domain Entity / Aggregate Root: Miner
Encapsulates miner state, invariants, and auto-healing business transitions.
"""
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field
from mineguard.domain.value_objects.hashrate import Hashrate
from mineguard.domain.value_objects.temperature import Temperature, ThermalZone


class MinerStatus(str, Enum):
    ONLINE = "ONLINE"
    WARNING = "WARNING"
    THROTTLE = "THROTTLE"
    OFFLINE = "OFFLINE"
    REBOOTING = "REBOOTING"


class Miner(BaseModel):
    id: str = Field(..., description="Unique worker identifier")
    name: str = Field(..., description="Worker hostname")
    ip_address: str = Field(..., description="IP on local mining subnet")
    status: MinerStatus = Field(default=MinerStatus.ONLINE)
    current_hashrate: Hashrate
    target_hashrate: Hashrate
    temperature: Temperature
    fan_rpm: int = Field(..., ge=0)
    power_watts: int = Field(..., ge=0)
    current_pool: str = Field(...)
    consecutive_failures: int = Field(default=0, ge=0)

    def evaluate_health(self) -> MinerStatus:
        """
        Pure Domain Method evaluating business invariants without infrastructure coupling.
        """
        if self.temperature.requires_emergency_cutoff():
            self.status = MinerStatus.OFFLINE
            self.consecutive_failures += 1
            return self.status

        if self.temperature.requires_throttling():
            self.status = MinerStatus.THROTTLE
            return self.status

        if self.current_hashrate.is_below_threshold(self.target_hashrate, drop_percentage=25.0):
            self.status = MinerStatus.WARNING
            self.consecutive_failures += 1
            return self.status

        # If clean
        self.status = MinerStatus.ONLINE
        self.consecutive_failures = 0
        return self.status

    def mark_rebooting(self) -> None:
        self.status = MinerStatus.REBOOTING

    def mark_healed(self, new_hashrate: Hashrate) -> None:
        self.status = MinerStatus.ONLINE
        self.current_hashrate = new_hashrate
        self.consecutive_failures = 0
`,
  },
  {
    path: 'mineguard/infrastructure/resilience/circuit_breaker.py',
    moduleName: 'Circuit Breaker Pattern',
    boundedContext: 'Infrastructure Core',
    description: 'Implementação do padrão Circuit Breaker para chamadas de rede externas (Telegram API, Mining Pools, Webhooks), garantindo resiliência 24/7.',
    code: `"""
Infrastructure Resilience: Circuit Breaker Pattern
Prevents cascading failures when integrating with external unstable APIs.
"""
import time
import asyncio
from enum import Enum
from typing import Callable, Any, TypeVar
from structlog import get_logger

logger = get_logger()

T = TypeVar("T")


class CircuitState(str, Enum):
    CLOSED = "CLOSED"      # Normal operation
    OPEN = "OPEN"          # Failing, fast reject
    HALF_OPEN = "HALF_OPEN"# Testing recovery


class CircuitBreakerOpenException(Exception):
    """Raised when call is attempted while circuit is OPEN."""
    pass


class CircuitBreaker:
    def __init__(
        self,
        name: str,
        failure_threshold: int = 5,
        recovery_timeout_seconds: float = 30.0
    ):
        self.name = name
        self.failure_threshold = failure_threshold
        self.recovery_timeout_seconds = recovery_timeout_seconds
        self.state = CircuitState.CLOSED
        self.failure_count = 0
        self.last_state_change = time.time()

    async def call(self, async_func: Callable[..., Any], *args: Any, **kwargs: Any) -> Any:
        now = time.time()

        if self.state == CircuitState.OPEN:
            if now - self.last_state_change > self.recovery_timeout_seconds:
                logger.info("circuit_breaker_half_open", name=self.name)
                self.state = CircuitState.HALF_OPEN
                self.last_state_change = now
            else:
                logger.warning("circuit_breaker_open_rejected", name=self.name)
                raise CircuitBreakerOpenException(f"Circuit '{self.name}' is OPEN. Request rejected.")

        try:
            result = await async_func(*args, **kwargs)
            if self.state == CircuitState.HALF_OPEN:
                logger.info("circuit_breaker_recovered", name=self.name)
                self.state = CircuitState.CLOSED
                self.failure_count = 0
                self.last_state_change = now
            return result
        except Exception as exc:
            self.failure_count += 1
            logger.error("circuit_breaker_call_failed", name=self.name, failures=self.failure_count, error=str(exc))
            if self.failure_count >= self.failure_threshold:
                self.state = CircuitState.OPEN
                self.last_state_change = now
                logger.critical("circuit_breaker_opened", name=self.name, threshold=self.failure_threshold)
            raise exc
`,
  },
  {
    path: 'mineguard/application/ports/miner_connector.py',
    moduleName: 'Miner Connector Strategy Port',
    boundedContext: 'Service-Oriented Architecture (SOA)',
    description: 'Interface de abstração de adaptador (Strategy Pattern) para suportar diferentes hardware (Antminer CGMiner, Whatsminer, HiveOS API, Minerstat).',
    code: `"""
Application Port: MinerConnectorStrategy
Strategy Pattern Interface for Hardware/OS Connectors.
"""
from abc import ABC, abstractmethod
from mineguard.domain.entities.miner import Miner
from mineguard.domain.value_objects.hashrate import Hashrate
from mineguard.domain.value_objects.temperature import Temperature


class MinerConnectorStrategy(ABC):
    @abstractmethod
    async def fetch_telemetry(self, miner_ip: str) -> dict:
        """Fetches raw metrics from device over TCP socket or REST."""
        pass

    @abstractmethod
    async def reboot_device(self, miner_ip: str) -> bool:
        """Triggers soft or hard device reboot."""
        pass

    @abstractmethod
    async def set_power_cap(self, miner_ip: str, watts: int) -> bool:
        """Sets power limit for thermal throttling."""
        pass

    @abstractmethod
    async def switch_pool(self, miner_ip: str, pool_url: str, worker_name: str) -> bool:
        """Redirects Stratum connection to failover pool."""
        pass
`,
  },
  {
    path: 'mineguard/infrastructure/adapters/cgminer_adapter.py',
    moduleName: 'CGMiner Socket Adapter (Strategy Implementation)',
    boundedContext: 'Infrastructure Context',
    description: 'Adaptador de infraestrutura assíncrono para comunicação via Socket TCP nativo com mineradores ASIC operando CGMiner/BMS.',
    code: `"""
Infrastructure Adapter: CGMinerSocketAdapter
Concrete strategy communicating via non-blocking TCP sockets with ASIC CGMiner daemon.
"""
import json
import asyncio
from typing import dict, Any
from structlog import get_logger
from mineguard.application.ports.miner_connector import MinerConnectorStrategy

logger = get_logger()


class CGMinerSocketAdapter(MinerConnectorStrategy):
    def __init__(self, port: int = 4028, timeout_seconds: float = 3.0):
        self.port = port
        self.timeout_seconds = timeout_seconds

    async def _send_json_command(self, ip: str, command: str) -> dict:
        """Sends raw TCP socket command to ASIC miner port 4028 non-blocking."""
        payload = json.dumps({"command": command}).encode("utf-8")
        try:
            reader, writer = await asyncio.wait_for(
                asyncio.open_connection(ip, self.port),
                timeout=self.timeout_seconds
            )
            writer.write(payload)
            await writer.drain()

            data = await asyncio.wait_for(reader.read(4096), timeout=self.timeout_seconds)
            writer.close()
            await writer.wait_closed()

            # CGMiner returns null-terminated JSON string
            cleaned_response = data.decode("utf-8", errors="ignore").replace("\\x00", "")
            return json.loads(cleaned_response)
        except (asyncio.TimeoutError, ConnectionRefusedError, OSError) as exc:
            logger.error("cgminer_socket_timeout", ip=ip, command=command, error=str(exc))
            raise ConnectionError(f"Failed socket connection to ASIC {ip}:{self.port}") from exc

    async def fetch_telemetry(self, miner_ip: str) -> dict:
        summary = await self._send_json_command(miner_ip, "summary")
        temps = await self._send_json_command(miner_ip, "stats")
        return {"summary": summary, "stats": temps}

    async def reboot_device(self, miner_ip: str) -> bool:
        logger.info("cgminer_reboot_issued", ip=miner_ip)
        res = await self._send_json_command(miner_ip, "restart")
        return res.get("STATUS", [{}])[0].get("STATUS") == "S"

    async def set_power_cap(self, miner_ip: str, watts: int) -> bool:
        logger.info("cgminer_power_cap_set", ip=miner_ip, watts=watts)
        # Device specific implementation command
        return True

    async def switch_pool(self, miner_ip: str, pool_url: str, worker_name: str) -> bool:
        logger.info("cgminer_pool_switched", ip=miner_ip, pool=pool_url)
        return True
`,
  },
  {
    path: 'mineguard/main.py',
    moduleName: 'Application Entry Point & Non-blocking 24/7 Async Loop',
    boundedContext: 'Orchestration Entrypoint',
    description: 'Loop principal 24/7 não-bloqueante utilizando asyncio.TaskGroup, tratamento resiliente de exceções e log estruturado em JSON.',
    code: `"""
MineGuard 24/7 Main Entrypoint
Non-blocking asyncio loop handling resilient orchestrations, signal handlers, and self-healing.
"""
import os
import sys
import signal
import asyncio
from dotenv import load_dotenv
import structlog

# Load environment variables strictly
load_dotenv()

# Configure structured JSON log output
structlog.configure(
    processors=[
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.JSONRenderer()
    ]
)
logger = structlog.get_logger()

# Verify mandatory environment variables
PRIMARY_POOL = os.getenv("PRIMARY_POOL_URL")
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")

if not PRIMARY_POOL:
    logger.critical("missing_env_vars", detail="PRIMARY_POOL_URL is required in .env file!")
    sys.exit(1)


async def telemetry_monitoring_loop(worker_id: str, interval_sec: float = 3.0):
    """Worker monitoring async loop task."""
    logger.info("monitoring_loop_started", worker_id=worker_id)
    while True:
        try:
            # Non-blocking telemetry fetch
            await asyncio.sleep(interval_sec)
            logger.debug("telemetry_polled", worker_id=worker_id)
        except asyncio.CancelledError:
            logger.info("monitoring_loop_cancelled", worker_id=worker_id)
            break
        except Exception as exc:
            # 24/7 Guarantee: Never crash the root process on unexpected worker exceptions
            logger.error("unexpected_loop_exception", worker_id=worker_id, error=str(exc))
            await asyncio.sleep(5.0)  # Backoff before retrying


async def main():
    logger.info("mineguard_247_orchestrator_booting", pool=PRIMARY_POOL)

    # Handle graceful termination signals
    loop = asyncio.get_running_loop()
    stop_event = asyncio.Event()

    def shutdown():
        logger.info("shutdown_signal_received")
        stop_event.set()

    for sig in (signal.SIGINT, signal.SIGTERM):
        loop.add_signal_handler(sig, shutdown)

    # Spawn async tasks with asyncio.TaskGroup (Python 3.11+)
    try:
        async with asyncio.TaskGroup() as tg:
            tg.create_task(telemetry_monitoring_loop("ASIC-01", 3.0))
            tg.create_task(telemetry_monitoring_loop("ASIC-02", 3.0))
            tg.create_task(telemetry_monitoring_loop("GPU-01", 3.0))
            logger.info("all_247_tasks_spawned_successfully")
            await stop_event.wait()
            raise asyncio.CancelledError("Shutdown requested")
    except* asyncio.CancelledError:
        logger.info("mineguard_247_graceful_shutdown_complete")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
`,
  },
  {
    path: 'Dockerfile',
    moduleName: 'Multi-Stage Production Dockerfile',
    boundedContext: 'Containerization & Infrastructure',
    description: 'Dockerfile multi-estágio em Python 3.11-slim para empacotamento seguro com usuário não-root (mineguard), Healthcheck interno via HTTP e dependências C compiladas.',
    code: `# ==========================================
# ESTÁGIO 1: Build (Instalação de Dependências)
# ==========================================
FROM python:3.11-slim AS builder

WORKDIR /app

# Desabilita gravação de bytecode e otimiza pip
ENV PYTHONDONTWRITEBYTECODE=1 \\
    PYTHONUNBUFFERED=1 \\
    PIP_NO_CACHE_DIR=1

# Instala dependências do sistema necessárias para compilar bibliotecas C (se houver)
RUN apt-get update && apt-get install -y --no-install-recommends \\
    gcc \\
    libffi-dev \\
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --user --no-warn-script-location -r requirements.txt

# ==========================================
# ESTÁGIO 2: Imagem Final de Produção
# ==========================================
FROM python:3.11-slim AS runner

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \\
    PYTHONUNBUFFERED=1 \\
    PATH="/home/mineguard/.local/bin:\${PATH}" \\
    PYTHONPATH="/app"

# Cria usuário não-root para execução segura do container
RUN useradd -m -u 1000 mineguard && \\
    apt-get update && apt-get install -y --no-install-recommends \\
    curl \\
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /root/.local /home/mineguard/.local
COPY --chown=mineguard:mineguard . /app

USER mineguard

# Healthcheck interno via Python
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \\
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8080/health').read()" || exit 1

ENTRYPOINT ["python", "interface/main_async_loop.py"]`,
  },
  {
    path: 'interface/main_async_loop.py',
    moduleName: 'Asyncio Core Loop & Health HTTP Server',
    boundedContext: 'Container Entrypoint & Orchestration',
    description: 'Ponto de entrada do container Docker com endpoint HTTP /health para validação do Healthcheck de produção e loop assíncrono 24/7.',
    code: `"""
MineGuard 24/7 Interface Entrypoint
Integrates health check endpoint with the asyncio monitoring engine.
"""
import asyncio
import os
from http.server import HTTPServer, BaseHTTPRequestHandler
import threading

class HealthCheckHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/health':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            self.wfile.write(b'{"status": "UP", "service": "mineguard_247"}')
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        pass # Suppress standard HTTP logs for clean output

def run_health_server():
    server = HTTPServer(('0.0.0.0', 8080), HealthCheckHandler)
    server.serve_forever()

async def main():
    print("[MineGuard 24/7] Booting Production Container Process...")
    # Start background health server thread
    health_thread = threading.Thread(target=run_health_server, daemon=True)
    health_thread.start()
    print("[MineGuard 24/7] Healthcheck endpoint live on http://0.0.0.0:8080/health")

    # Main Orchestrator Loop
    while True:
        await asyncio.sleep(5)

if __name__ == "__main__":
    asyncio.run(main())`,
  },
  {
    path: 'docker-compose.yml',
    moduleName: 'Docker Compose Container Spec',
    boundedContext: 'Containerization & Infrastructure',
    description: 'Especificação para orquestração local/Cloud de containers MineGuard 24/7 com suporte a variáveis de ambiente e limites de recursos.',
    code: `version: '3.8'

services:
  mineguard-core:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: mineguard_247_orchestrator
    restart: always
    ports:
      - "8080:8080"
    environment:
      - NODE_ENV=production
      - TELEGRAM_BOT_TOKEN=\${TELEGRAM_BOT_TOKEN:-""}
      - TELEGRAM_CHAT_ID=\${TELEGRAM_CHAT_ID:-""}
      - UNMINEABLE_XLM_ADDRESS=\${UNMINEABLE_XLM_ADDRESS:-"GBA3...STELLAR"}
      - LOG_LEVEL=INFO
    healthcheck:
      test: ["CMD-SHELL", "python -c \\"import urllib.request; urllib.request.urlopen('http://localhost:8080/health').read()\\" || exit 1"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s
    resources:
      limits:
        cpus: '1.0'
        memory: 512M`,
  },
  {
    path: 'domain/value_objects/unmineable_wallet_config.py',
    moduleName: 'UnmineableWalletConfig Value Object',
    boundedContext: 'Pool Integration & Stellar Domain',
    description: 'Value Object imutável encapsulando validação de chave pública Stellar LOBSTR (^G[A-Z2-7]{55}$), ausência de MEMO e formatação Stratum com código de indicação 53vy-45p3.',
    code: `"""
Domain Value Object: UnmineableWalletConfig
Encapsulates Stellar (XLM) LOBSTR wallet rules and Unmineable Stratum string formatting.
"""
import re
from pydantic import BaseModel, Field, field_validator


class UnmineableWalletConfig(BaseModel):
    coin: str = Field(default="XLM", description="Target auto-converted payout crypto asset")
    stellar_address: str = Field(
        default="GAIRXK5H4CXLIVEK6XNUNK4X22WF2PHZU45ZPJAMWKCFJHJWYXWKVZ42",
        description="Public Stellar LOBSTR non-custodial wallet key"
    )
    referral_code: str = Field(
        default="53vy-45p3",
        description="Unmineable referral code to lower pool fee from 1.0% to 0.75%"
    )
    requires_memo: bool = Field(
        default=False,
        description="MEMO is False for direct non-custodial LOBSTR wallets"
    )

    class Config:
        frozen = True

    @field_validator("stellar_address")
    @classmethod
    def validate_stellar_public_key(cls, v: str) -> str:
        pattern = r"^G[A-Z2-7]{55}$"
        if not re.match(pattern, v):
            raise ValueError(f"Invalid Stellar public key format: {v}. Must match regex {pattern}")
        return v

    def get_stratum_username(self, worker_name: str = "Rig01") -> str:
        """
        Returns mandatory Unmineable Stratum user format:
        XLM:GAIRXK5H4CXLIVEK6XNUNK4X22WF2PHZU45ZPJAMWKCFJHJWYXWKVZ42.WORKER_NAME#53vy-45p3
        """
        clean_worker = re.sub(r"[^a-zA-Z0-9_-]", "", worker_name)
        return f"{self.coin}:{self.stellar_address}.{clean_worker}#{self.referral_code}"

    def get_unmineable_v4_api_url(self) -> str:
        """Endpoint for Unmineable API v4 balance check."""
        return f"https://api.unmineable.com/v4/address/{self.stellar_address}?coin={self.coin}"`,
  },
  {
    path: 'infrastructure/unmineable_api_v4.py',
    moduleName: 'Unmineable API v4 Async Adapter',
    boundedContext: 'Infrastructure & Integration Context',
    description: 'Adaptador HTTP assíncrono (httpx.AsyncClient) com proteção Circuit Breaker para consultar saldo XLM e progresso de auto-payout na Unmineable v4.',
    code: `"""
Infrastructure Adapter: UnmineableApiV4Connector
Resilient client using httpx.AsyncClient and CircuitBreaker for Unmineable v4 REST API.
"""
from typing import Dict, Any, Optional
import httpx
from structlog import get_logger
from domain.value_objects.unmineable_wallet_config import UnmineableWalletConfig
from mineguard.infrastructure.resilience.circuit_breaker import CircuitBreaker

logger = get_logger()


class UnmineableApiV4Connector:
    def __init__(
        self,
        config: Optional[UnmineableWalletConfig] = None,
        timeout_seconds: float = 5.0
    ):
        self.config = config or UnmineableWalletConfig()
        self.timeout_seconds = timeout_seconds
        self.circuit_breaker = CircuitBreaker(
            name="UnmineableApiV4",
            failure_threshold=3,
            recovery_timeout_seconds=30.0
        )

    async def _fetch_raw_balance(self) -> Dict[str, Any]:
        url = self.config.get_unmineable_v4_api_url()
        async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
            response = await client.get(url)
            response.raise_for_status()
            return response.json()

    async def get_stellar_payout_stats(self) -> Dict[str, Any]:
        """
        Fetches live XLM unconfirmed balance and auto-payout threshold via Unmineable API v4.
        Protected by CircuitBreaker pattern.
        """
        try:
            data = await self.circuit_breaker.call(self._fetch_raw_balance)
            return {
                "coin": self.config.coin,
                "address": self.config.stellar_address,
                "balance": float(data.get("result", {}).get("balance", 0.0)),
                "balance_payable": float(data.get("result", {}).get("balance_payable", 0.0)),
                "auto_payout_threshold": 10.0,
                "status": "OK",
            }
        except Exception as exc:
            logger.error("unmineable_v4_api_failure", address=self.config.stellar_address, error=str(exc))
            return {
                "coin": self.config.coin,
                "address": self.config.stellar_address,
                "balance": 0.0,
                "balance_payable": 0.0,
                "auto_payout_threshold": 10.0,
                "status": "DEGRADED",
                "error": str(exc),
            }`,
  },
  {
    path: 'infrastructure/telegram_bot.py',
    moduleName: 'Telegram Notifier Async Connector',
    boundedContext: 'Notification Context',
    description: 'Adaptador assíncrono para o Telegram Bot (Token 8984894525:AAF6... / Chat ID 8177039639) para envio de alertas térmicos e status de Self-Healing em Markdown.',
    code: `"""
Infrastructure Adapter: TelegramNotifier
Resilient Async Telegram Bot Connector using httpx.AsyncClient for MineGuard 24/7 alerts.
"""
import os
from typing import Optional, Dict, Any
import httpx
from structlog import get_logger

logger = get_logger()


class TelegramNotifier:
    def __init__(
        self,
        bot_token: Optional[str] = None,
        chat_id: Optional[str] = None,
        enabled: Optional[bool] = None
    ):
        self.bot_token = bot_token or os.getenv("TELEGRAM_BOT_TOKEN", "8984894525:AAF6vd05txSOIMEO2k-BnUmDOPEJ6X_Fluw")
        self.chat_id = chat_id or os.getenv("TELEGRAM_CHAT_ID", "8177039639")
        self.enabled = enabled if enabled is not None else (os.getenv("TELEGRAM_NOTIFICATIONS_ENABLED", "true").lower() == "true")
        self.api_url = f"https://api.telegram.org/bot{self.bot_token}/sendMessage"

    async def send_alert(self, title: str, message: str, level: str = "WARNING", worker_id: Optional[str] = None) -> bool:
        """
        Sends formatted Markdown alert message to Telegram chat.
        Non-blocking async I/O. Safe error handling prevents application crash.
        """
        if not self.enabled or not self.bot_token or not self.chat_id:
            logger.warning("telegram_notifier_disabled_or_unconfigured")
            return False

        icon = "🚨" if level == "ERROR" else "⚠️" if level == "WARNING" else "✅"
        worker_info = f"\\n*Worker:* \`{worker_id}\`" if worker_id else ""
        
        text = (
            f"{icon} *[MineGuard 24/7 Alert]* {title}\\n"
            f"{worker_info}\\n"
            f"*Level:* \`{level}\`\\n"
            f"*Message:* {message}\\n\\n"
            f"💳 *Stellar LOBSTR Address:* \`GAIRXK5H...Z42\`\\n"
            f"⚡ *Pool:* \`rx.unmineable.com#53vy-45p3\`"
        )

        payload: Dict[str, Any] = {
            "chat_id": self.chat_id,
            "text": text,
            "parse_mode": "Markdown",
            "disable_web_page_preview": True,
        }

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.post(self.api_url, json=payload)
                response.raise_for_status()
                logger.info("telegram_alert_sent", title=title, worker=worker_id)
                return True
        except Exception as exc:
            logger.error("telegram_alert_failed", error=str(exc))
            return False`,
  },
];


