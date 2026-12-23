from pathlib import Path

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Настройки берутся из переменных окружения. Значения по умолчанию годятся только для разработки."""

    database_url: str = "postgresql+psycopg://cabinet:cabinet@localhost:5432/cabinet"
    # Токен учебного покупателя и ключ учётной системы.
    demo_token: str = "demo-buyer-token"
    internal_key: str = "demo-internal-key"
    data_dir: Path = Path(__file__).resolve().parents[2] / "data"
    invoice_dir: Path = Path(__file__).resolve().parents[2] / "public"


settings = Settings()
