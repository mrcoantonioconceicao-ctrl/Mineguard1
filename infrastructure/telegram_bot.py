"""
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
        worker_info = f"\n*Worker:* `{worker_id}`" if worker_id else ""
        
        text = (
            f"{icon} *[MineGuard 24/7 Alert]* {title}\n"
            f"{worker_info}\n"
            f"*Level:* `{level}`\n"
            f"*Message:* {message}\n\n"
            f"💳 *Stellar LOBSTR Address:* `GAIRXK5H...Z42`\n"
            f"⚡ *Pool:* `rx.unmineable.com#53vy-45p3`"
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
            return False
