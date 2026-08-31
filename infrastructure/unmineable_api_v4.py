"""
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
                "auto_payout_threshold": 10.0, # XLM minimum payout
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
            }
