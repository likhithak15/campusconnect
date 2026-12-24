"""Super Administrator college-wide management, approvals, users, and analytics API routes."""

import re
from datetime import date
from flask import Blueprint, g, jsonify, request
from sqlalchemy import func
from auth_utils import (
    build_registrations_csv_response,
    safe_int,
    safe_str,
    super_admin_required,
)
from models import Club, ClubMembership, Event, Registration, User, db
from routes.clubs import _serialize_clubs_batched
from routes.events import serialize_events_batched

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _is_valid_url(url: str) -> bool:
    if not url:
        return True
    return url.startswith("http://") or url.startswith("https://") or url.startswith("/")


def _upsert_club_admin(club: Club, user: User) -> ClubMembership:
    """Attach a user as active club_admin without committing (caller owns transaction)."""
    membership = ClubMembership.query.filter_by(user_id=user.id, club_id=club.id).first()
    if membership:
        membership.club_role = "club_admin"
        membership.membership_status = "active"
    else:
        membership = ClubMembership(
            user_id=user.id,
            club_id=club.id,
            club_role="club_admin",
            membership_status="active",
        )
        db.session.add(membership)

    if user.role not in ("super_admin", "admin"):
        user.role = "club_admin"

    return membership


@admin_bp.get("/dashboard")
@super_admin_required
def get_admin_dashboard():
    """Return college-wide analytics across every club, student, and event (batched queries)."""
    today = date.today()

    all_clubs = Club.query.all()
    approved_clubs = [c for c in all_clubs if c.status == "approved"]
    pending_club_requests = [c for c in all_clubs if c.status == "pending"]

    all_events = Event.query.all()
    event_ids = [e.id for e in all_events]
    reg_counts_map: dict[int, int] = {}
    if event_ids:
        rows = (
            db.session.query(Registration.event_id, func.count(Registration.id))
            .filter(Registration.event_id.in_(event_ids), Registration.status == "registered")
            .group_by(Registration.event_id)
            .all()
        )
        reg_counts_map = {eid: cnt for eid, cnt in rows}

    # Batch active admins per club
    memberships = ClubMembership.query.filter_by(
        club_role="club_admin", membership_status="active"
    ).all()
    admins_by_club: dict[int, list[dict]] = {}
    for m in memberships:
        if m.user is None:
            continue
        admins_by_club.setdefault(m.club_id, []).append({
            "id": m.user.id,
            "name": m.user.name,
            "email": m.user.email,
            "membership_id": m.id,
        })

    total_events = len(all_events)
    approved_events = [e for e in all_events if e.approval_status == "approved"]
    pending_event_approvals = [e for e in all_events if e.approval_status == "pending"]
    upcoming_events = sum(1 for e in approved_events if e.event_date >= today)
    past_events = len(approved_events) - upcoming_events

    total_students = User.query.filter_by(role="student").count()
    total_club_admins = User.query.filter_by(role="club_admin").count()
    total_super_admins = User.query.filter(User.role.in_(("super_admin", "admin"))).count()

    active_registrations = Registration.query.filter_by(status="registered").count()
    cancelled_registrations = Registration.query.filter_by(status="cancelled").count()

    total_capacity = sum(e.capacity for e in approved_events)
    approved_active_regs = sum(reg_counts_map.get(e.id, 0) for e in approved_events)
    utilization_rate = (
        round((approved_active_regs / total_capacity) * 100, 1)
        if total_capacity > 0
        else 0
    )

    club_overview = []
    for club in sorted(approved_clubs, key=lambda c: c.club_name):
        c_events = [e for e in all_events if e.club_id == club.id]
        c_approved = [e for e in c_events if e.approval_status == "approved"]
        c_pending = [e for e in c_events if e.approval_status == "pending"]
        c_regs = sum(reg_counts_map.get(e.id, 0) for e in c_approved)
        c_cap = sum(e.capacity for e in c_approved)
        club_overview.append({
            "id": club.id,
            "club_name": club.club_name,
            "category": club.category,
            "events": len(c_approved),
            "pending_events": len(c_pending),
            "registrations": c_regs,
            "capacity": c_cap,
            "admins": admins_by_club.get(club.id, []),
        })
    club_overview.sort(key=lambda c: c["registrations"], reverse=True)

    category_stats = {}
    for event in approved_events:
        cat = event.category
        if cat not in category_stats:
            category_stats[cat] = {
                "category": cat,
                "events": 0,
                "registrations": 0,
                "capacity": 0,
            }
        category_stats[cat]["events"] += 1
        category_stats[cat]["registrations"] += reg_counts_map.get(event.id, 0)
        category_stats[cat]["capacity"] += event.capacity

    recent_regs = (
        Registration.query.order_by(Registration.registration_date.desc())
        .limit(8)
        .all()
    )

    capacity_alerts = []
    for event in sorted(approved_events, key=lambda e: e.event_date):
        if event.event_date < today:
            continue
        reg_count = reg_counts_map.get(event.id, 0)
        fill_pct = round((reg_count / event.capacity) * 100, 1) if event.capacity else 0
        if fill_pct >= 70:
            capacity_alerts.append({
                "id": event.id,
                "title": event.title,
                "club_name": event.club.club_name if event.club else event.organizer,
                "category": event.category,
                "event_date": event.event_date.isoformat(),
                "registered_count": reg_count,
                "capacity": event.capacity,
                "fill_percentage": fill_pct,
            })

    top_events = sorted(
        [
            {
                "id": e.id,
                "title": e.title,
                "club_name": e.club.club_name if e.club else e.organizer,
                "category": e.category,
                "registered_count": reg_counts_map.get(e.id, 0),
                "capacity": e.capacity,
                "event_date": e.event_date.isoformat(),
            }
            for e in approved_events
        ],
        key=lambda item: item["registered_count"],
        reverse=True,
    )[:5]

    return jsonify({
        "summary": {
            "total_clubs": len(approved_clubs),
            "pending_club_requests": len(pending_club_requests),
            "total_events": total_events,
            "approved_events": len(approved_events),
            "pending_event_approvals": len(pending_event_approvals),
            "upcoming_events": upcoming_events,
            "past_events": past_events,
            "total_students": total_students,
            "total_club_admins": total_club_admins,
            "total_super_admins": total_super_admins,
            "active_registrations": active_registrations,
            "cancelled_registrations": cancelled_registrations,
            "total_capacity": total_capacity,
            "utilization_rate": utilization_rate,
        },
        "club_overview": club_overview,
        "categories": sorted(
            category_stats.values(), key=lambda c: c["registrations"], reverse=True
        ),
        "capacity_alerts": capacity_alerts,
        "top_events": top_events,
        "pending_clubs": _serialize_clubs_batched(pending_club_requests[:5], include_private=True),
        "pending_events": serialize_events_batched(pending_event_approvals[:5]),
        "recent_registrations": [
            reg.to_dict(
                include_user=True,
                include_event=True,
                event_registered_count=reg_counts_map.get(reg.event_id, 0),
            )
            for reg in recent_regs
        ],
    }), 200


# ---------------- CLUB MANAGEMENT ----------------


@admin_bp.get("/clubs")
@super_admin_required
def list_admin_clubs():
    """List all clubs across every status (pending, approved, rejected, inactive)."""
    status = (request.args.get("status") or "").strip().lower()
    search = (request.args.get("search") or "").strip().lower()

    query = Club.query
    if status in ("pending", "approved", "rejected", "inactive"):
        query = query.filter(Club.status == status)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                func.lower(Club.club_name).like(pattern),
                func.lower(Club.category).like(pattern),
                func.lower(Club.description).like(pattern),
            )
        )

    clubs = query.order_by(Club.created_at.desc()).all()
    return jsonify({
        "clubs": _serialize_clubs_batched(clubs, include_private=True),
        "total": len(clubs),
    }), 200


@admin_bp.post("/clubs")
@super_admin_required
def create_club():
    """Create a new college club atomically in a single DB transaction."""
    data = request.get_json(silent=True) or {}
    try:
        club_name = safe_str(data, "club_name")
        description = safe_str(data, "description")
        category = safe_str(data, "category")
        logo = safe_str(data, "logo")
        contact_email = safe_str(data, "contact_email").lower()
        contact_phone = safe_str(data, "contact_phone")
        status = safe_str(data, "status", "approved").lower()
        admin_user_id_raw = data.get("admin_user_id")
        admin_user_id = (
            safe_int(admin_user_id_raw, "admin_user_id")
            if admin_user_id_raw not in (None, "")
            else None
        )
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    if len(club_name) < 3:
        return jsonify({"error": "Club name must be at least 3 characters."}), 400
    if len(description) < 10:
        return jsonify({"error": "Club description must be at least 10 characters."}), 400
    if not category:
        return jsonify({"error": "Please select a club category."}), 400
    if contact_email and not EMAIL_PATTERN.match(contact_email):
        return jsonify({"error": "Invalid contact email address."}), 400
    if not _is_valid_url(logo):
        return jsonify({"error": "Logo URL must start with http://, https://, or /."}), 400
    if status not in ("approved", "pending", "inactive", "rejected"):
        status = "approved"

    if Club.query.filter(func.lower(Club.club_name) == club_name.lower()).first():
        return jsonify({"error": "A club with this name already exists."}), 409

    admin_user = None
    if admin_user_id is not None:
        admin_user = db.session.get(User, admin_user_id)
        if not admin_user:
            return jsonify({"error": "Selected admin user was not found."}), 404

    club = Club(
        club_name=club_name,
        description=description,
        category=category,
        logo=logo or None,
        contact_email=contact_email or None,
        contact_phone=contact_phone or None,
        status=status,
        approved_by=g.current_user.id if status == "approved" else None,
    )
    db.session.add(club)
    db.session.flush()  # Assigns club.id within the single transaction

    if admin_user:
        _upsert_club_admin(club, admin_user)

    db.session.commit()
    return jsonify({
        "message": f'Club "{club.club_name}" created successfully.',
        "club": club.to_dict(include_admins=True, include_stats=True, include_private_admin_info=True),
    }), 201


@admin_bp.put("/clubs/<int:club_id>")
@super_admin_required
def update_club(club_id: int):
    """Edit club details or deactivate/reactivate a club."""
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"error": "Club not found."}), 404

    data = request.get_json(silent=True) or {}
    try:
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

        if "description" in data:
            desc = safe_str(data, "description")
            if len(desc) < 10:
                return jsonify({"error": "Club description must be at least 10 characters."}), 400
            club.description = desc

        if "category" in data:
            cat = safe_str(data, "category")
            if cat:
                club.category = cat

        if "logo" in data:
            logo = safe_str(data, "logo")
            if not _is_valid_url(logo):
                return jsonify({"error": "Logo URL must start with http://, https://, or /."}), 400
            club.logo = logo or None

        if "contact_email" in data:
            email = safe_str(data, "contact_email").lower()
            if email and not EMAIL_PATTERN.match(email):
                return jsonify({"error": "Invalid contact email address."}), 400
            club.contact_email = email or None

        if "contact_phone" in data:
            club.contact_phone = safe_str(data, "contact_phone") or None

        if "status" in data and data["status"] in ("pending", "approved", "rejected", "inactive"):
            club.status = data["status"]
            if club.status == "approved":
                club.approved_by = g.current_user.id
                club.rejection_reason = None
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    db.session.commit()
    return jsonify({
        "message": "Club updated successfully.",
        "club": club.to_dict(include_admins=True, include_stats=True, include_private_admin_info=True),
    }), 200


@admin_bp.delete("/clubs/<int:club_id>")
@super_admin_required
def delete_club(club_id: int):
    """Delete a club (events remain safely preserved with club_id set to NULL)."""
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"error": "Club not found."}), 404

    name = club.club_name
    db.session.delete(club)
    db.session.commit()
    return jsonify({"message": f'Club "{name}" deleted successfully.'}), 200


@admin_bp.post("/clubs/<int:club_id>/review")
@super_admin_required
def review_club_request(club_id: int):
    """Approve or reject a club creation request atomically in a single commit."""
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"error": "Club not found."}), 404

    data = request.get_json(silent=True) or {}
    try:
        decision = safe_str(data, "decision").lower()
        reason = safe_str(data, "rejection_reason")
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    if decision not in ("approve", "reject"):
        return jsonify({"error": "Decision must be 'approve' or 'reject'."}), 400

    if decision == "approve":
        club.status = "approved"
        club.approved_by = g.current_user.id
        club.rejection_reason = None
        if club.requested_by:
            requester = db.session.get(User, club.requested_by)
            if requester:
                _upsert_club_admin(club, requester)
        db.session.commit()
        return jsonify({
            "message": f'Club "{club.club_name}" approved and activated.',
            "club": club.to_dict(include_admins=True, include_stats=True, include_private_admin_info=True),
        }), 200

    club.status = "rejected"
    club.rejection_reason = reason or "Request did not meet campus club guidelines."
    db.session.commit()
    return jsonify({
        "message": f'Club request "{club.club_name}" rejected.',
        "club": club.to_dict(include_admins=True, include_stats=True, include_private_admin_info=True),
    }), 200


@admin_bp.post("/clubs/<int:club_id>/assign-admin")
@super_admin_required
def assign_club_admin(club_id: int):
    """Assign an existing user (by user_id or email) as Club Admin for this club."""
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"error": "Club not found."}), 404

    data = request.get_json(silent=True) or {}
    try:
        user_id_raw = data.get("user_id")
        user_id = safe_int(user_id_raw, "user_id") if user_id_raw not in (None, "") else None
        email = safe_str(data, "email").lower()
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    user = None
    if user_id is not None:
        user = db.session.get(User, user_id)
    elif email:
        user = User.query.filter_by(email=email).first()

    if not user:
        return jsonify({"error": "User not found. Please select a valid registered user."}), 404

    _upsert_club_admin(club, user)
    db.session.commit()
    return jsonify({
        "message": f"{user.name} is now assigned as Club Admin for {club.club_name}.",
        "club": club.to_dict(include_admins=True, include_stats=True, include_private_admin_info=True),
    }), 200


@admin_bp.delete("/clubs/<int:club_id>/admins/<int:user_id>")
@super_admin_required
def remove_club_admin(club_id: int, user_id: int):
    """Remove a Club Admin assignment from a club."""
    membership = ClubMembership.query.filter_by(
        club_id=club_id, user_id=user_id, club_role="club_admin"
    ).first()
    if not membership:
        return jsonify({"error": "Admin assignment not found."}), 404

    user = membership.user
    db.session.delete(membership)
    db.session.flush()

    if user and user.role == "club_admin":
        remaining = ClubMembership.query.filter_by(
            user_id=user.id, club_role="club_admin", membership_status="active"
        ).count()
        if remaining == 0:
            user.role = "student"

    db.session.commit()
    club = db.session.get(Club, club_id)
    return jsonify({
        "message": "Club Admin removed successfully.",
        "club": (
            club.to_dict(include_admins=True, include_stats=True, include_private_admin_info=True)
            if club
            else None
        ),
    }), 200


# ---------------- EVENTS & APPROVALS ----------------


@admin_bp.get("/events")
@super_admin_required
def list_admin_events():
    """Return all events across all clubs (filterable by approval_status, club_id, search)."""
    search = (request.args.get("search") or "").strip().lower()
    approval_status = (request.args.get("approval_status") or "").strip().lower()
    club_id = request.args.get("club_id", type=int)

    query = Event.query.outerjoin(Club, Event.club_id == Club.id)

    if approval_status in ("pending", "approved", "rejected"):
        query = query.filter(Event.approval_status == approval_status)
    if club_id:
        query = query.filter(Event.club_id == club_id)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                func.lower(Event.title).like(pattern),
                func.lower(Event.category).like(pattern),
                func.lower(Event.organizer).like(pattern),
                func.lower(func.coalesce(Club.club_name, "")).like(pattern),
            )
        )

    events = query.order_by(Event.event_date.desc()).all()
    return jsonify({
        "events": serialize_events_batched(events, current_user_id=g.current_user.id),
        "total": len(events),
    }), 200


@admin_bp.post("/events/<int:event_id>/review")
@super_admin_required
def review_event(event_id: int):
    """Approve or reject an event submitted by a Club Admin."""
    event = db.session.get(Event, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404

    data = request.get_json(silent=True) or {}
    try:
        decision = safe_str(data, "decision").lower()
        reason = safe_str(data, "rejection_reason")
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    if decision not in ("approve", "reject"):
        return jsonify({"error": "Decision must be 'approve' or 'reject'."}), 400

    if decision == "approve":
        event.approval_status = "approved"
        event.rejection_reason = None
        db.session.commit()
        return jsonify({
            "message": f'Event "{event.title}" approved and is now visible to students.',
            "event": event.to_dict(),
        }), 200

    if len(reason) < 5:
        return jsonify({"error": "Please provide a clear rejection reason (at least 5 characters)."}), 400

    event.approval_status = "rejected"
    event.rejection_reason = reason
    db.session.commit()
    return jsonify({
        "message": f'Event "{event.title}" rejected.',
        "event": event.to_dict(),
    }), 200


# ---------------- USER MANAGEMENT ----------------


@admin_bp.get("/users")
@super_admin_required
def list_users():
    """Return all registered students and administrators with batched registration counts."""
    role = (request.args.get("role") or "").strip().lower()
    search = (request.args.get("search") or "").strip().lower()

    query = User.query
    if role in ("student", "club_admin", "super_admin"):
        query = query.filter(User.role == role)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                func.lower(User.name).like(pattern),
                func.lower(User.email).like(pattern),
            )
        )

    users = query.order_by(User.created_at.desc()).all()
    user_ids = [u.id for u in users]
    reg_counts_map: dict[int, int] = {}
    if user_ids:
        rows = (
            db.session.query(Registration.user_id, func.count(Registration.id))
            .filter(Registration.user_id.in_(user_ids), Registration.status == "registered")
            .group_by(Registration.user_id)
            .all()
        )
        reg_counts_map = {uid: cnt for uid, cnt in rows}

    return jsonify({
        "users": [
            u.to_dict(
                include_clubs=True,
                include_stats=True,
                registration_count=reg_counts_map.get(u.id, 0),
            )
            for u in users
        ],
        "total": len(users),
    }), 200


@admin_bp.put("/users/<int:user_id>/role")
@super_admin_required
def update_user_role(user_id: int):
    """Update a user's role safely (prevents self-demotion and orphaned club_admin role)."""
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}
    try:
        new_role = safe_str(data, "role").lower()
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    if new_role not in ("student", "club_admin", "super_admin"):
        return jsonify({"error": "Role must be 'student', 'club_admin', or 'super_admin'."}), 400

    if user.id == g.current_user.id and new_role != "super_admin":
        return jsonify({"error": "You cannot remove your own Super Admin privileges."}), 400

    if new_role == "club_admin":
        active_assignments = ClubMembership.query.filter_by(
            user_id=user.id, club_role="club_admin", membership_status="active"
        ).count()
        if active_assignments == 0:
            return jsonify({
                "error": "Assign this user to at least one club via Manage Clubs before setting them as Club Admin."
            }), 400

    user.role = new_role
    db.session.commit()
    return jsonify({
        "message": f"Updated {user.name}'s role to {new_role}.",
        "user": user.to_dict(include_clubs=True, include_stats=True),
    }), 200


# ---------------- REGISTRATIONS & CSV EXPORT ----------------


def _query_all_registrations():
    event_id = request.args.get("event_id", type=int)
    club_id = request.args.get("club_id", type=int)
    status = (request.args.get("status") or "").strip().lower()
    search = (request.args.get("search") or "").strip().lower()

    query = Registration.query.join(User, Registration.user_id == User.id).join(
        Event, Registration.event_id == Event.id
    )

    if event_id:
        query = query.filter(Registration.event_id == event_id)
    if club_id:
        query = query.filter(Event.club_id == club_id)
    if status in ("registered", "cancelled"):
        query = query.filter(Registration.status == status)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                func.lower(User.name).like(pattern),
                func.lower(User.email).like(pattern),
                func.lower(Event.title).like(pattern),
            )
        )

    return query.order_by(Registration.registration_date.desc()).all()


@admin_bp.get("/registrations")
@super_admin_required
def list_admin_registrations():
    """Return registered students across all clubs and events."""
    registrations = _query_all_registrations()
    return jsonify({
        "registrations": [
            reg.to_dict(include_user=True, include_event=True) for reg in registrations
        ],
        "total": len(registrations),
    }), 200


@admin_bp.get("/registrations/export")
@super_admin_required
def export_all_registrations_csv():
    """Export filtered registrations across all clubs as CSV via shared helper."""
    registrations = _query_all_registrations()
    return build_registrations_csv_response(
        registrations, filename_prefix="campusconnect-all-registrations"
    )
