"""Club Admin API routes — strictly scoped to the logged-in admin's assigned club(s)."""

from datetime import date
from flask import Blueprint, g, jsonify, request
from sqlalchemy import func
from auth_utils import (
    build_registrations_csv_response,
    club_admin_required,
    get_user_managed_club_ids,
    is_super_admin,
    safe_str,
    user_can_manage_club,
)
from models import Club, Event, Registration, User, db
from routes.clubs import _serialize_clubs_batched
from routes.events import serialize_events_batched

club_admin_bp = Blueprint("club_admin", __name__, url_prefix="/api/club-admin")


def _resolve_target_club_ids(requested_club_id: int | None = None):
    """Strictly validate which club_id(s) the caller can query."""
    user = g.current_user
    if is_super_admin(user):
        if requested_club_id:
            club = db.session.get(Club, requested_club_id)
            if not club:
                return None, (jsonify({"error": "Club not found."}), 404)
            return [club.id], None
        return [c.id for c in Club.query.all()], None

    managed_ids = get_user_managed_club_ids(user)
    if not managed_ids:
        return None, (jsonify({"error": "No club is assigned to your account."}), 403)

    if requested_club_id is not None:
        if requested_club_id not in managed_ids:
            return None, (jsonify({"error": "You are not authorized to access another club's data."}), 403)
        return [requested_club_id], None

    return managed_ids, None


@club_admin_bp.get("/dashboard")
@club_admin_required
def get_club_dashboard():
    """Return analytics scoped strictly to the Club Admin's assigned club."""
    requested_club_id = request.args.get("club_id", type=int)
    club_ids, err = _resolve_target_club_ids(requested_club_id)
    if err:
        return err

    primary_club = db.session.get(Club, club_ids[0]) if club_ids else None
    managed_clubs = Club.query.filter(Club.id.in_(club_ids)).order_by(Club.club_name.asc()).all()

    events = Event.query.filter(Event.club_id.in_(club_ids)).order_by(Event.event_date.asc()).all()
    event_ids = [e.id for e in events]
    reg_counts_map: dict[int, int] = {}
    if event_ids:
        rows = (
            db.session.query(Registration.event_id, func.count(Registration.id))
            .filter(Registration.event_id.in_(event_ids), Registration.status == "registered")
            .group_by(Registration.event_id)
            .all()
        )
        reg_counts_map = {eid: cnt for eid, cnt in rows}

    today = date.today()
    total_events = len(events)
    approved_events = [e for e in events if e.approval_status == "approved"]
    pending_events = [e for e in events if e.approval_status == "pending"]
    rejected_events = [e for e in events if e.approval_status == "rejected"]
    upcoming_events = [
        e for e in approved_events if e.event_date >= today and e.event_status == "active"
    ]

    total_registrations = sum(reg_counts_map.get(e.id, 0) for e in events)
    approved_active_regs = sum(reg_counts_map.get(e.id, 0) for e in approved_events)
    total_capacity = sum(e.capacity for e in approved_events)
    available_seats = sum(
        max(e.capacity - reg_counts_map.get(e.id, 0), 0) for e in upcoming_events
    )
    utilization_rate = (
        round((approved_active_regs / total_capacity) * 100, 1)
        if total_capacity > 0
        else 0
    )

    recent_regs = []
    cancelled_count = 0
    if event_ids:
        recent_regs = (
            Registration.query.filter(Registration.event_id.in_(event_ids))
            .order_by(Registration.registration_date.desc())
            .limit(8)
            .all()
        )
        cancelled_count = Registration.query.filter(
            Registration.event_id.in_(event_ids),
            Registration.status == "cancelled",
        ).count()

    cat_stats = {}
    for e in events:
        cat = e.category
        if cat not in cat_stats:
            cat_stats[cat] = {"category": cat, "events": 0, "registrations": 0, "capacity": 0}
        cat_stats[cat]["events"] += 1
        cat_stats[cat]["registrations"] += reg_counts_map.get(e.id, 0)
        cat_stats[cat]["capacity"] += e.capacity

    top_events = sorted(
        [
            {
                "id": e.id,
                "title": e.title,
                "category": e.category,
                "event_date": e.event_date.isoformat(),
                "registered_count": reg_counts_map.get(e.id, 0),
                "capacity": e.capacity,
                "approval_status": e.approval_status,
            }
            for e in events
        ],
        key=lambda x: x["registered_count"],
        reverse=True,
    )[:5]

    return jsonify({
        "club": (
            primary_club.to_dict(include_admins=True, include_stats=True, include_private_admin_info=True)
            if primary_club
            else None
        ),
        "managed_clubs": _serialize_clubs_batched(managed_clubs, include_private=True),
        "summary": {
            "total_events": total_events,
            "approved_events": len(approved_events),
            "upcoming_events": len(upcoming_events),
            "pending_approvals": len(pending_events),
            "rejected_events": len(rejected_events),
            "total_registrations": total_registrations,
            "cancelled_registrations": cancelled_count,
            "total_capacity": total_capacity,
            "available_seats": available_seats,
            "utilization_rate": utilization_rate,
        },
        "categories": sorted(cat_stats.values(), key=lambda c: c["registrations"], reverse=True),
        "top_events": top_events,
        "pending_events": serialize_events_batched(pending_events, current_user_id=g.current_user.id),
        "rejected_events": serialize_events_batched(rejected_events, current_user_id=g.current_user.id),
        "recent_registrations": [
            reg.to_dict(
                include_user=True,
                include_event=True,
                event_registered_count=reg_counts_map.get(reg.event_id, 0),
            )
            for reg in recent_regs
        ],
    }), 200


@club_admin_bp.get("/events")
@club_admin_required
def list_club_events():
    """Return ONLY events belonging to the logged-in Club Admin's assigned club(s)."""
    requested_club_id = request.args.get("club_id", type=int)
    club_ids, err = _resolve_target_club_ids(requested_club_id)
    if err:
        return err

    approval_status = (request.args.get("approval_status") or "").strip().lower()
    search = (request.args.get("search") or "").strip().lower()

    query = Event.query.filter(Event.club_id.in_(club_ids))
    if approval_status in ("pending", "approved", "rejected"):
        query = query.filter(Event.approval_status == approval_status)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                func.lower(Event.title).like(pattern),
                func.lower(Event.category).like(pattern),
                func.lower(Event.venue).like(pattern),
            )
        )

    events = query.order_by(Event.event_date.desc()).all()
    return jsonify({
        "events": serialize_events_batched(events, current_user_id=g.current_user.id),
        "total": len(events),
    }), 200


@club_admin_bp.patch("/events/<int:event_id>/status")
@club_admin_required
def update_event_status(event_id: int):
    """Update operational event status strictly following approval state transitions."""
    event = db.session.get(Event, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404
    if not user_can_manage_club(g.current_user, event.club_id):
        return jsonify({"error": "You are not authorized to modify another club's event."}), 403

    data = request.get_json(silent=True) or {}
    try:
        new_status = safe_str(data, "event_status").lower()
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    if new_status not in ("active", "cancelled", "completed"):
        return jsonify({"error": "event_status must be 'active', 'cancelled', or 'completed'."}), 400

    if event.approval_status != "approved" and new_status in ("active", "completed"):
        return jsonify({
            "error": "Only approved events can be marked as active or completed."
        }), 400

    event.event_status = new_status
    db.session.commit()
    return jsonify({
        "message": f"Event status updated to {new_status}.",
        "event": event.to_dict(current_user_id=g.current_user.id),
    }), 200


@club_admin_bp.post("/events/<int:event_id>/resubmit")
@club_admin_required
def resubmit_event(event_id: int):
    """Resubmit a rejected event back to Pending Approval."""
    event = db.session.get(Event, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404
    if not user_can_manage_club(g.current_user, event.club_id):
        return jsonify({"error": "You are not authorized to resubmit another club's event."}), 403
    if event.approval_status != "rejected":
        return jsonify({"error": "Only rejected events can be resubmitted."}), 400

    event.approval_status = "pending"
    event.rejection_reason = None
    db.session.commit()
    return jsonify({
        "message": "Event resubmitted for Super Admin approval.",
        "event": event.to_dict(current_user_id=g.current_user.id),
    }), 200


def _query_club_registrations(club_ids: list[int]):
    """Build strictly club-scoped registration query from query params."""
    event_id = request.args.get("event_id", type=int)
    status = (request.args.get("status") or "").strip().lower()
    search = (request.args.get("search") or "").strip().lower()

    if event_id:
        event = db.session.get(Event, event_id)
        if not event or event.club_id not in club_ids:
            return None, (
                jsonify({"error": "You are not authorized to access registrations for this event."}),
                403,
            )

    query = (
        Registration.query.join(Event, Registration.event_id == Event.id)
        .join(User, Registration.user_id == User.id)
        .filter(Event.club_id.in_(club_ids))
    )

    if event_id:
        query = query.filter(Registration.event_id == event_id)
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

    return query.order_by(Registration.registration_date.desc()).all(), None


@club_admin_bp.get("/registrations")
@club_admin_required
def list_club_registrations():
    """Return registrations strictly for events owned by the logged-in Club Admin."""
    requested_club_id = request.args.get("club_id", type=int)
    club_ids, err = _resolve_target_club_ids(requested_club_id)
    if err:
        return err

    registrations, err = _query_club_registrations(club_ids)
    if err:
        return err

    return jsonify({
        "registrations": [
            reg.to_dict(include_user=True, include_event=True) for reg in registrations
        ],
        "total": len(registrations),
    }), 200


@club_admin_bp.get("/registrations/export")
@club_admin_required
def export_club_registrations_csv():
    """Export registrations for the Club Admin's own club(s) as CSV via shared helper."""
    requested_club_id = request.args.get("club_id", type=int)
    club_ids, err = _resolve_target_club_ids(requested_club_id)
    if err:
        return err

    registrations, err = _query_club_registrations(club_ids)
    if err:
        return err

    return build_registrations_csv_response(registrations, filename_prefix="club-registrations")
