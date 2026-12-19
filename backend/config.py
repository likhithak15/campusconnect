"""Application configuration loaded from environment variables."""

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


class Config:
    """Configuration values used by the Flask application."""

    # Used to sign JWT authentication tokens.
    # Always set SECRET_KEY in your environment for production deployments.
    SECRET_KEY = os.getenv("SECRET_KEY") or secrets.token_hex(32)

    # SQLite database stored inside backend/instance/campusconnect.db
    default_db_path = (INSTANCE_DIR / "campusconnect.db").as_posix()
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL", f"sqlite:///{default_db_path}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Allowed frontend origins for CORS (comma-separated in .env)
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]

    # JWT token lifetime in hours
    JWT_EXPIRATION_HOURS = int(os.getenv("JWT_EXPIRATION_HOURS", "24"))
