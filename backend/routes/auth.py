"""Authentication API routes: register, login, and current user profile."""

import re
from flask import Blueprint, g, jsonify, request
from auth_utils import create_access_token, token_required
from models import User, db

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@auth_bp.post("/register")
def register():
    """Register a new student account and return an auth token."""
    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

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
    user = User(name=name, email=email, role="student")
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    token = create_access_token(user)
    return jsonify({
        "message": "Account created successfully.",
        "token": token,
        "user": user.to_dict(),
    }), 201


@auth_bp.post("/login")
def login():
    """Authenticate an existing student or administrator."""
    data = request.get_json(silent=True) or {}

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401

    token = create_access_token(user)
    return jsonify({
        "message": "Login successful.",
        "token": token,
        "user": user.to_dict(),
    }), 200


@auth_bp.get("/me")
@token_required
def get_me():
    """Return the currently authenticated user's profile."""
    return jsonify({"user": g.current_user.to_dict()}), 200
