"""Application configuration loaded from environment variables.

Required production environment variables (Render):
- SECRET_KEY: persistent long random string (mandatory when FLASK_ENV=production or RENDER=true)
- DATABASE_URL: PostgreSQL connection URL or persistent-disk SQLite path
- CORS_ORIGINS: comma-separated allowed frontend origins (e.g. https://your-app.vercel.app)
- FLASK_DEBUG: '0' in production, '1' locally (defaults to '0')
- JWT_EXPIRATION_HOURS: optional integer lifetime (defaults to 24)
"""

import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

# Base directory is CampusConnect/backend/
BASE_DIR = Path(__file__).resolve().parent

# Load variables from backend/.env if it exists
load_dotenv(BASE_DIR / ".env")

INSTANCE_DIR = BASE_DIR / "instance"
INSTANCE_DIR.mkdir(exist_ok=True)


def _normalize_database_url(raw_url: str | None) -> str:
    """Resolve database URL cleanly for local SQLite and Render PostgreSQL."""
    if not raw_url:
        default_db_path = (INSTANCE_DIR / "campusconnect.db").as_posix()
        return f"sqlite:///{default_db_path}"
    if raw_url.startswith("postgres://"):
        return raw_url.replace("postgres://", "postgresql://", 1)
    return raw_url


def _is_production() -> bool:
    """Detect production deployment (Render or FLASK_ENV=production)."""
    return (
        os.getenv("FLASK_ENV", "").strip().lower() == "production"
        or os.getenv("RENDER", "").strip().lower() in ("true", "1")
    )


def _resolve_secret_key() -> str:
    """Require a stable SECRET_KEY in production; allow ephemeral key in local dev only."""
    env_key = (os.getenv("SECRET_KEY") or "").strip()
    if env_key:
        return env_key
    if _is_production():
        raise RuntimeError(
            "SECRET_KEY environment variable is required in production. "
            "Generate a strong random key and set it in your hosting dashboard."
        )
    return secrets.token_hex(32)


def _parse_int_env(name: str, default: int, minimum: int = 1) -> int:
    """Safely parse positive integer environment variables."""
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        value = int(raw.strip())
    except ValueError as exc:
        raise RuntimeError(f"Environment variable {name} must be an integer.") from exc
    return max(value, minimum)


class Config:
    """Configuration values used by the Flask application."""

    IS_PRODUCTION = _is_production()
    DEBUG = (not IS_PRODUCTION) and (os.getenv("FLASK_DEBUG", "0").strip().lower() in ("1", "true", "yes"))

    SECRET_KEY = _resolve_secret_key()
    SQLALCHEMY_DATABASE_URI = _normalize_database_url(os.getenv("DATABASE_URL"))
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Allowed frontend origins for CORS (comma-separated in .env; trailing slashes stripped)
    CORS_ORIGINS = [
        origin.strip().rstrip("/")
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]

    JWT_EXPIRATION_HOURS = _parse_int_env("JWT_EXPIRATION_HOURS", default=24, minimum=1)
    RATE_LIMIT_ENABLED = os.getenv("RATE_LIMIT_ENABLED", "1").strip().lower() not in ("0", "false", "no")
