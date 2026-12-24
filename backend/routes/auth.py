"""Authentication API routes: register, login, profile, and password updates with revocation."""

import re
from flask import Blueprint, g, jsonify, request
from auth_utils import create_access_token, rate_limit, safe_str, token_required
from models import User, db

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@auth_bp.post("/register")
@rate_limit(max_requests=10, window_seconds=60, scope="auth_register")
def register():
    """Register a new student account and return an auth token."""
    data = request.get_json(silent=True) or {}
    try:
        name = safe_str(data, "name")
        email = safe_str(data, "email").lower()
        password = data.get("password") if isinstance(data.get("password"), str) else ""
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    if len(name) < 2:
        return jsonify({"error": "Please enter your full name (at least 2 characters)."}), 400
    if not EMAIL_PATTERN.match(email):
        return jsonify({"error": "Please enter a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400

    existing_user = User.query.filter_by(email=email).first()
    if existing_user:
        return jsonify({"error": "An account with this email already exists."}), 409

    # Public registration always creates a 'student' account (prevents privilege escalation)
    user = User(name=name, email=email, role="student", token_version=1)
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    token = create_access_token(user)
    return jsonify({
        "message": "Account created successfully.",
        "token": token,
        "user": user.to_dict(include_clubs=True),
    }), 201


@auth_bp.post("/login")
@rate_limit(max_requests=15, window_seconds=60, scope="auth_login")
def login():
    """Authenticate an existing student, club admin, or super admin."""
    data = request.get_json(silent=True) or {}
    try:
        email = safe_str(data, "email").lower()
        password = data.get("password") if isinstance(data.get("password"), str) else ""
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401

    token = create_access_token(user)
    return jsonify({
        "message": "Login successful.",
        "token": token,
        "user": user.to_dict(include_clubs=True),
    }), 200


@auth_bp.get("/me")
@token_required
def get_me():
    """Return the currently authenticated user's profile and managed clubs."""
    return jsonify({"user": g.current_user.to_dict(include_clubs=True, include_stats=True)}), 200


@auth_bp.put("/profile")
@token_required
def update_profile():
    """Update the authenticated user's display name."""
    data = request.get_json(silent=True) or {}
    try:
        name = safe_str(data, "name")
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    if len(name) < 2:
        return jsonify({"error": "Name must be at least 2 characters long."}), 400

    g.current_user.name = name
    db.session.commit()
    return jsonify({
        "message": "Profile updated successfully.",
        "user": g.current_user.to_dict(include_clubs=True, include_stats=True),
    }), 200


@auth_bp.put("/password")
@token_required
def update_password():
    """Change password, invalidate previous JWTs via token_version, and return a fresh token."""
    data = request.get_json(silent=True) or {}
    current_password = data.get("current_password") if isinstance(data.get("current_password"), str) else ""
    new_password = data.get("new_password") if isinstance(data.get("new_password"), str) else ""

    if not g.current_user.check_password(current_password):
        return jsonify({"error": "Current password is incorrect."}), 400
    if len(new_password) < 6:
        return jsonify({"error": "New password must be at least 6 characters long."}), 400

    g.current_user.set_password(new_password)
    g.current_user.token_version = int(g.current_user.token_version or 1) + 1
    db.session.commit()

    # Issue a fresh token so the active session continues uninterrupted while all older JWTs fail
    new_token = create_access_token(g.current_user)
    return jsonify({
        "message": "Password updated successfully. Other active sessions have been signed out.",
        "token": new_token,
    }), 200
