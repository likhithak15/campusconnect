"""JWT authentication helpers and route protection decorators."""

from datetime import datetime, timedelta, timezone
from functools import wraps
import jwt
from flask import current_app, g, jsonify, request
from models import User, db


def create_access_token(user: User) -> str:
    """Create a signed JWT token containing the user's ID and role."""
    now = datetime.now(timezone.utc)
    hours = current_app.config.get("JWT_EXPIRATION_HOURS", 24)
    payload = {
        "sub": str(user.id),
        "role": user.role,
        "iat": now,
        "exp": now + timedelta(hours=hours),
    }
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm="HS256")


def decode_token(token: str) -> dict | None:
    """Decode and validate a JWT token. Returns payload dict or None."""
    try:
        return jwt.decode(
            token, current_app.config["SECRET_KEY"], algorithms=["HS256"]
        )
    except jwt.PyJWTError:
        return None


def get_bearer_token() -> str | None:
    """Extract token from the Authorization: Bearer <token> header."""
    auth_header = request.headers.get("Authorization", "")
    parts = auth_header.split()
    if len(parts) == 2 and parts[0].lower() == "bearer":
        return parts[1]
    return None


def get_optional_current_user() -> User | None:
    """Return the logged-in user if a valid token is present, else None."""
    token = get_bearer_token()
    if not token:
        return None
    payload = decode_token(token)
    if not payload or "sub" not in payload:
        return None
    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError):
        return None
    return db.session.get(User, user_id)


def token_required(func):
    """Require a valid JWT token and attach the User to flask.g.current_user."""

    @wraps(func)
    def wrapper(*args, **kwargs):
        user = get_optional_current_user()
        if not user:
            return jsonify({"error": "Authentication required. Please log in."}), 401
        g.current_user = user
        return func(*args, **kwargs)

    return wrapper


def admin_required(func):
    """Require an authenticated administrator account."""

    @wraps(func)
    @token_required
    def wrapper(*args, **kwargs):
        if g.current_user.role != "admin":
            return jsonify({"error": "Administrator access required."}), 403
        return func(*args, **kwargs)

    return wrapper
