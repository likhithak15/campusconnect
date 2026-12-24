"""JWT authentication helpers, rate limiting, role guards, CSV helpers, and ownership checks."""

import csv
import io
import threading
import time
from collections import defaultdict, deque
from datetime import date, datetime, timedelta, timezone
from functools import wraps
import jwt
from flask import Response, current_app, g, jsonify, request
from models import ClubMembership, User, db

# Lightweight thread-safe in-memory sliding-window rate limiter (use Redis/Flask-Limiter for multi-node scale)
_rate_limit_lock = threading.Lock()
_rate_limit_hits: dict[str, deque[float]] = defaultdict(deque)


def reset_rate_limiter() -> None:
    """Clear rate limiter state (used by automated tests)."""
    with _rate_limit_lock:
        _rate_limit_hits.clear()


def _client_ip() -> str:
    forwarded = request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
    return forwarded or request.remote_addr or "unknown"


def rate_limit(max_requests: int, window_seconds: int, scope: str = "default"):
    """Apply sliding-window per-IP rate limiting to an endpoint."""

    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            if not current_app.config.get("RATE_LIMIT_ENABLED", True):
                return func(*args, **kwargs)

            now = time.monotonic()
            cutoff = now - window_seconds
            key = f"{scope}:{_client_ip()}"

            with _rate_limit_lock:
                hits = _rate_limit_hits[key]
                while hits and hits[0] <= cutoff:
                    hits.popleft()
                if len(hits) >= max_requests:
                    retry_after = max(int(window_seconds - (now - hits[0])) + 1, 1)
                    response = jsonify({
                        "error": f"Too many requests. Please try again in {retry_after} seconds."
                    })
                    response.status_code = 429
                    response.headers["Retry-After"] = str(retry_after)
                    return response
                hits.append(now)

            return func(*args, **kwargs)

        return wrapper

    return decorator


def create_access_token(user: User) -> str:
    """Create a signed JWT token containing user ID, role, and token_version for revocation."""
    now = datetime.now(timezone.utc)
    hours = current_app.config.get("JWT_EXPIRATION_HOURS", 24)
    payload = {
        "sub": str(user.id),
        "role": user.role,
        "tv": int(user.token_version or 1),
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
    """Return the logged-in user if JWT is valid AND matches current token_version."""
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
    user = db.session.get(User, user_id)
    if not user:
        return None

    # Validate token_version so password changes immediately revoke prior JWTs
    token_version = payload.get("tv", 1)
    if int(user.token_version or 1) != int(token_version):
        return None
    return user


def is_super_admin(user: User | None) -> bool:
    """Check whether a user holds college-wide Super Admin privileges."""
    return bool(user and user.role in ("super_admin", "admin"))


def get_user_managed_club_ids(user: User | None) -> list[int]:
    """Return IDs of clubs where the user holds an active club_admin membership."""
    if not user:
        return []
    rows = ClubMembership.query.filter_by(
        user_id=user.id,
        club_role="club_admin",
        membership_status="active",
    ).all()
    return [row.club_id for row in rows]


def user_can_manage_club(user: User | None, club_id: int | None) -> bool:
    """Strictly verify whether user can manage resources belonging to club_id."""
    if not user:
        return False
    if is_super_admin(user):
        return True
    if club_id is None or user.role != "club_admin":
        return False
    membership = ClubMembership.query.filter_by(
        user_id=user.id,
        club_id=club_id,
        club_role="club_admin",
        membership_status="active",
    ).first()
    return membership is not None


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


def super_admin_required(func):
    """Require an authenticated Super Admin account."""

    @wraps(func)
    @token_required
    def wrapper(*args, **kwargs):
        if not is_super_admin(g.current_user):
            return jsonify({"error": "Super Administrator access required."}), 403
        return func(*args, **kwargs)

    return wrapper


# Backwards-compatible alias for any existing import
admin_required = super_admin_required


def club_admin_required(func):
    """Require an authenticated Club Admin with at least one assigned club (or Super Admin)."""

    @wraps(func)
    @token_required
    def wrapper(*args, **kwargs):
        user = g.current_user
        if is_super_admin(user):
            return func(*args, **kwargs)
        if user.role != "club_admin":
            return jsonify({"error": "Club Administrator access required."}), 403
        managed_ids = get_user_managed_club_ids(user)
        if not managed_ids:
            return jsonify({"error": "No club is currently assigned to your account."}), 403
        g.managed_club_ids = managed_ids
        return func(*args, **kwargs)

    return wrapper


def safe_str(data: dict, key: str, fallback: str = "") -> str:
    """Safely extract and strip a string field from JSON without crashing on non-strings."""
    if key not in data:
        return (fallback or "").strip()
    val = data.get(key)
    if val is None:
        return ""
    if not isinstance(val, str):
        raise ValueError(f"{key} must be text.")
    return val.strip()


def safe_int(value, field_name: str = "value") -> int:
    """Safely parse an integer field, raising ValueError with a clean message."""
    if isinstance(value, bool):
        raise ValueError(f"{field_name} must be a valid whole number.")
    try:
        return int(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{field_name} must be a valid whole number.") from exc


def sanitize_csv_cell(value) -> str:
    """Protect exported CSV cells against formula injection in Excel/Sheets."""
    text = str(value if value is not None else "")
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{text}"
    return text


def build_registrations_csv_response(registrations: list, filename_prefix: str) -> Response:
    """Shared CSV export builder for both Club Admin and Super Admin endpoints."""
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Registration ID",
        "Student Name",
        "Student Email",
        "Club",
        "Event Title",
        "Category",
        "Event Date",
        "Registered At",
        "Status",
    ])
    for reg in registrations:
        club_label = (
            reg.event.club.club_name
            if reg.event and reg.event.club
            else (reg.event.organizer if reg.event else "")
        )
        writer.writerow([
            sanitize_csv_cell(reg.id),
            sanitize_csv_cell(reg.user.name if reg.user else ""),
            sanitize_csv_cell(reg.user.email if reg.user else ""),
            sanitize_csv_cell(club_label),
            sanitize_csv_cell(reg.event.title if reg.event else ""),
            sanitize_csv_cell(reg.event.category if reg.event else ""),
            sanitize_csv_cell(reg.event.event_date.isoformat() if reg.event else ""),
            sanitize_csv_cell(reg.registration_date.isoformat() if reg.registration_date else ""),
            sanitize_csv_cell(reg.status),
        ])

    filename = f"{filename_prefix}-{date.today().isoformat()}.csv"
    return Response(
        output.getvalue(),
        mimetype="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
