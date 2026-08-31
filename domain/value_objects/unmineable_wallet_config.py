"""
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
        return f"https://api.unmineable.com/v4/address/{self.stellar_address}?coin={self.coin}"
