from functools import lru_cache
from os import getenv
from pathlib import Path

from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
ENV_FILE = BASE_DIR / ".env"


def _load_env_file() -> None:
    if not ENV_FILE.exists():
        return

    for raw_line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and not getenv(key):
            import os

            os.environ[key] = value


_load_env_file()


class Settings(BaseModel):
    app_name: str = getenv("APP_NAME", "EnterpriseFlow Copilot")
    app_version: str = getenv("APP_VERSION", "0.1.0")
    environment: str = getenv("ENVIRONMENT", "development")
    log_level: str = getenv("LOG_LEVEL", "INFO")
    database_url: str = getenv("DATABASE_URL", f"sqlite:///{(DATA_DIR / 'app.db').as_posix()}")
    llm_provider: str = getenv("LLM_PROVIDER", "mock")
    llm_base_url: str = getenv("LLM_BASE_URL", getenv("OPENAI_BASE_URL", ""))
    llm_api_key: str = getenv("LLM_API_KEY", getenv("OPENAI_API_KEY", ""))
    llm_model: str = getenv("LLM_MODEL", "gpt-4o-mini")
    allow_mock_llm_fallback: bool = getenv("ALLOW_MOCK_LLM_FALLBACK", "true").lower() == "true"
    embedding_model: str = getenv(
        "EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2"
    )
    chroma_persist_directory: str = getenv(
        "CHROMA_PERSIST_DIRECTORY", "./chroma_store"
    )
    upload_dir: str = getenv("UPLOAD_DIR", "./data/uploads")


@lru_cache
def get_settings() -> Settings:
    return Settings()
