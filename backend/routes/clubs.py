"""Club directory, club requests, and club profile API routes."""

import re
from datetime import date
from flask import Blueprint, g, jsonify, request
from sqlalchemy import func
from auth_utils import (
    club_admin_required,
    get_optional_current_user,
    get_user_managed_club_ids,
    is_super_admin,
    safe_str,
    token_required,
    user_can_manage_club,
)
from models import Club, ClubMembership, Event, Registration, db

clubs_bp = Blueprint("clubs", __name__, url_prefix="/api/clubs")

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

DEFAULT_CLUB_CATEGORIES = [
    "Technical",
    "Coding",
    "Robotics",
    "AI & Data",
    "Design",
    "Cultural",
    "Music",
    "Dance",
    "Photography",
    "Entrepreneurship",
    "Literary",
    "Sports",
]


def is_valid_image_url(url: str) -> bool:
    if not url:
        return True
    return url.startswith("http://") or url.startswith("https://") or url.startswith("/")


def _serialize_clubs_batched(clubs: list[Club], include_private: bool = False) -> list[dict]:
    """Serialize multiple clubs efficiently using grouped SQL queries (no N+1)."""
    if not clubs:
        return []
    club_ids = [c.id for c in clubs]
    today = date.today()

    # Batch event counts and active registration counts per club
    events = Event.query.filter(Event.club_id.in_(club_ids)).all()
    event_ids = [e.id for e in events]
    reg_counts_by_event: dict[int, int] = {}
    if event_ids:
        reg_rows = (
            db.session.query(Registration.event_id, func.count(Registration.id))
            .filter(Registration.event_id.in_(event_ids), Registration.status == "registered")
            .group_by(Registration.event_id)
            .all()
        )
        reg_counts_by_event = {eid: cnt for eid, cnt in reg_rows}

    stats_by_club = {
        cid: {
            "total_events": 0,
            "approved_events_count": 0,
            "upcoming_events_count": 0,
            "pending_events_count": 0,
            "total_registrations": 0,
            "member_count": 0,
        }
        for cid in club_ids
    }
    for ev in events:
        st = stats_by_club.get(ev.club_id)
        if not st:
            continue
        st["total_events"] += 1
        if ev.approval_status == "approved":
            st["approved_events_count"] += 1
            st["total_registrations"] += reg_counts_by_event.get(ev.id, 0)
            if ev.event_date >= today:
                st["upcoming_events_count"] += 1
        elif ev.approval_status == "pending":
            st["pending_events_count"] += 1

    # Batch memberships & active admins
    memberships = (
        ClubMembership.query.filter(
            ClubMembership.club_id.in_(club_ids),
            ClubMembership.membership_status == "active",
        ).all()
    )
    admins_by_club: dict[int, list[dict]] = {cid: [] for cid in club_ids}
    for m in memberships:
        if m.club_id in stats_by_club:
            stats_by_club[m.club_id]["member_count"] += 1
        if m.club_role == "club_admin" and m.user is not None:
            admin_entry = {"id": m.user.id, "name": m.user.name}
            if include_private:
                admin_entry["email"] = m.user.email
                admin_entry["membership_id"] = m.id
            admins_by_club[m.club_id].append(admin_entry)

    return [
        club.to_dict(
            include_admins=True,
            include_stats=True,
            include_private_admin_info=include_private,
            stats_override=stats_by_club.get(club.id),
            admins_override=admins_by_club.get(club.id, []),
        )
        for club in clubs
    ]


@clubs_bp.get("")
def list_clubs():
    """Return approved clubs for the public directory (no private admin PII exposed)."""
    current_user = get_optional_current_user()
    include_all = request.args.get("include_all", "").lower() == "true"
    search = (request.args.get("search") or "").strip().lower()
    category = (request.args.get("category") or "").strip()

    show_private = bool(include_all and is_super_admin(current_user))
    query = Club.query
    if not show_private:
        query = query.filter(Club.status == "approved")

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                func.lower(Club.club_name).like(pattern),
                func.lower(Club.description).like(pattern),
                func.lower(Club.category).like(pattern),
            )
        )

    if category and category.lower() != "all":
        query = query.filter(func.lower(Club.category) == category.lower())

    clubs = query.order_by(Club.club_name.asc()).all()

    db_categories = [
        row[0]
        for row in db.session.query(Club.category)
        .filter(Club.status == "approved")
        .distinct()
        .all()
    ]
    categories = sorted(set(DEFAULT_CLUB_CATEGORIES) | set(db_categories))

    return jsonify({
        "clubs": _serialize_clubs_batched(clubs, include_private=show_private),
        "categories": categories,
        "total": len(clubs),
    }), 200


@clubs_bp.get("/my-requests")
@token_required
def get_my_club_requests():
    """Return club creation requests submitted by the logged-in user."""
    clubs = (
        Club.query.filter_by(requested_by=g.current_user.id)
        .order_by(Club.created_at.desc())
        .all()
    )
    return jsonify({
        "requests": _serialize_clubs_batched(clubs, include_private=True),
        "total": len(clubs),
    }), 200


@clubs_bp.post("/request")
@token_required
def request_club_creation():
    """Submit a request to register a new club (pending Super Admin approval)."""
    data = request.get_json(silent=True) or {}
    try:
        club_name = safe_str(data, "club_name")
        description = safe_str(data, "description")
        category = safe_str(data, "category")
        logo = safe_str(data, "logo")
        contact_email = safe_str(data, "contact_email", fallback=g.current_user.email or "").lower()
        contact_phone = safe_str(data, "contact_phone")
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    if len(club_name) < 3:
        return jsonify({"error": "Club name must be at least 3 characters."}), 400
    if len(description) < 15:
        return jsonify({"error": "Please provide a club description (at least 15 characters)."}), 400
    if not category:
        return jsonify({"error": "Please choose a club category."}), 400
    if contact_email and not EMAIL_PATTERN.match(contact_email):
        return jsonify({"error": "Please enter a valid contact email address."}), 400
    if not is_valid_image_url(logo):
        return jsonify({"error": "Logo URL must start with http://, https://, or /."}), 400

    existing = Club.query.filter(func.lower(Club.club_name) == club_name.lower()).first()
    if existing:
        return jsonify({"error": "A club or request with this name already exists."}), 409

    club = Club(
        club_name=club_name,
        description=description,
        category=category,
        logo=logo or None,
        contact_email=contact_email or None,
        contact_phone=contact_phone or None,
        status="pending",
        requested_by=g.current_user.id,
    )
    db.session.add(club)
    db.session.commit()

    return jsonify({
        "message": "Club registration request submitted. It will appear publicly once approved by the Super Admin.",
        "club": club.to_dict(include_admins=True, include_stats=True, include_private_admin_info=True),
    }), 201


@clubs_bp.get("/my-club")
@club_admin_required
def get_my_managed_clubs():
    """Return full details for the club(s) assigned to the current Club Admin."""
    user = g.current_user
    if is_super_admin(user):
        clubs = Club.query.order_by(Club.club_name.asc()).all()
    else:
        club_ids = get_user_managed_club_ids(user)
        clubs = Club.query.filter(Club.id.in_(club_ids)).order_by(Club.club_name.asc()).all()

    return jsonify({
        "clubs": _serialize_clubs_batched(clubs, include_private=True),
        "total": len(clubs),
    }), 200


@clubs_bp.get("/<int:club_id>")
def get_club_detail(club_id: int):
    """Return club details plus approved events (private admin PII hidden from public)."""
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"error": "Club not found."}), 404

    current_user = get_optional_current_user()
    can_manage = user_can_manage_club(current_user, club.id)
    is_requester = bool(current_user and club.requested_by == current_user.id)

    if club.status != "approved" and not can_manage and not is_requester:
        return jsonify({"error": "Club not found or not yet approved."}), 404

    events_query = Event.query.filter_by(club_id=club.id)
    if not can_manage:
        events_query = events_query.filter_by(approval_status="approved")

    events = events_query.order_by(Event.event_date.asc()).all()
    user_id = current_user.id if current_user else None

    return jsonify({
        "club": club.to_dict(
            include_admins=True,
            include_stats=True,
            include_private_admin_info=(can_manage or is_requester),
        ),
        "events": [e.to_dict(current_user_id=user_id) for e in events],
        "can_manage": can_manage,
    }), 200


@clubs_bp.put("/<int:club_id>")
@token_required
def update_club_profile(club_id: int):
    """Allow Club Admin (own club only) or Super Admin to update club details."""
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"error": "Club not found."}), 404

    user = g.current_user
    if not user_can_manage_club(user, club.id):
        return jsonify({"error": "You do not have permission to edit this club."}), 403

    data = request.get_json(silent=True) or {}
    try:
        if "description" in data:
            description = safe_str(data, "description")
            if len(description) < 15:
                return jsonify({"error": "Club description must be at least 15 characters."}), 400
            club.description = description

        if "logo" in data:
            logo = safe_str(data, "logo")
            if not is_valid_image_url(logo):
                return jsonify({"error": "Logo URL must start with http://, https://, or /."}), 400
            club.logo = logo or None

        if "contact_email" in data:
            email = safe_str(data, "contact_email").lower()
            if email and not EMAIL_PATTERN.match(email):
                return jsonify({"error": "Please enter a valid contact email address."}), 400
            club.contact_email = email or None

        if "contact_phone" in data:
            club.contact_phone = safe_str(data, "contact_phone") or None

        # Only Super Admin may rename clubs, change categories, or change status
        if is_super_admin(user):
            if "club_name" in data:
                new_name = safe_str(data, "club_name")
                if len(new_name) < 3:
                    return jsonify({"error": "Club name must be at least 3 characters."}), 400
                dup = Club.query.filter(
                    func.lower(Club.club_name) == new_name.lower(), Club.id != club.id
                ).first()
                if dup:
                    return jsonify({"error": "Another club already uses this name."}), 409
                club.club_name = new_name
            if "category" in data:
                cat = safe_str(data, "category")
                if cat:
                    club.category = cat
            if "status" in data and data.get("status") in ("pending", "approved", "rejected", "inactive"):
                club.status = data["status"]
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    db.session.commit()
    return jsonify({
        "message": "Club profile updated successfully.",
        "club": club.to_dict(include_admins=True, include_stats=True, include_private_admin_info=True),
    }), 200
