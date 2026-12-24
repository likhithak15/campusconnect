"""Event discovery (approved only) and strictly authorized CRUD API routes."""

from datetime import date, datetime
from flask import Blueprint, g, jsonify, request
from sqlalchemy import func
from auth_utils import (
    get_optional_current_user,
    get_user_managed_club_ids,
    is_super_admin,
    safe_int,
    safe_str,
    token_required,
    user_can_manage_club,
)
from models import Club, Event, Registration, db

events_bp = Blueprint("events", __name__, url_prefix="/api/events")

VALID_CATEGORIES = [
    "Hackathon",
    "Workshop",
    "Technical",
    "Seminar",
    "Competition",
    "Cultural",
    "Startup",
    "Sports",
    "Music",
    "Dance",
    "Photography",
    "Literary",
]


def parse_iso_date(value) -> date | None:
    """Safely parse a YYYY-MM-DD date string."""
    if not value or not isinstance(value, str):
        return None
    try:
        return datetime.strptime(value.strip(), "%Y-%m-%d").date()
    except ValueError:
        return None


def serialize_events_batched(events: list[Event], current_user_id: int | None = None) -> list[dict]:
    """Serialize events with batched registration counts & current user status (no N+1)."""
    if not events:
        return []
    event_ids = [e.id for e in events]

    counts_rows = (
        db.session.query(Registration.event_id, func.count(Registration.id))
        .filter(Registration.event_id.in_(event_ids), Registration.status == "registered")
        .group_by(Registration.event_id)
        .all()
    )
    counts_map = {eid: cnt for eid, cnt in counts_rows}

    user_regs_map: dict[int, tuple[int, str]] = {}
    if current_user_id is not None:
        u_rows = Registration.query.filter(
            Registration.user_id == current_user_id,
            Registration.event_id.in_(event_ids),
        ).all()
        user_regs_map = {r.event_id: (r.id, r.status) for r in u_rows}

    return [
        ev.to_dict(
            current_user_id=current_user_id,
            registered_count=counts_map.get(ev.id, 0),
            user_reg_override=user_regs_map.get(ev.id, (None, None)),
        )
        for ev in events
    ]


def validate_event_payload(data: dict, existing_event: Event | None = None):
    """Strictly validate event fields for create or update requests."""
    if not isinstance(data, dict):
        return None, "Request body must be a JSON object."

    try:
        title = safe_str(data, "title", existing_event.title if existing_event else "")
        description = safe_str(data, "description", existing_event.description if existing_event else "")
        category = safe_str(data, "category", existing_event.category if existing_event else "")
        event_time = safe_str(data, "event_time", existing_event.event_time if existing_event else "")
        venue = safe_str(data, "venue", existing_event.venue if existing_event else "")
        organizer = safe_str(data, "organizer", existing_event.organizer if existing_event else "")
        image_url = safe_str(data, "image_url", (existing_event.image_url or "") if existing_event else "")

        if "capacity" in data:
            capacity = safe_int(data.get("capacity"), "Capacity")
        else:
            capacity = existing_event.capacity if existing_event else 0
    except ValueError as exc:
        return None, str(exc)

    if "event_date" in data:
        event_date = parse_iso_date(data.get("event_date"))
    else:
        event_date = existing_event.event_date if existing_event else None

    if "registration_deadline" in data:
        registration_deadline = parse_iso_date(data.get("registration_deadline"))
    else:
        registration_deadline = existing_event.registration_deadline if existing_event else None

    if len(title) < 3:
        return None, "Event title must be at least 3 characters."
    if len(description) < 10:
        return None, "Event description must be at least 10 characters."
    if not category:
        return None, "Please select an event category."
    if not event_date:
        return None, "Please provide a valid event date (YYYY-MM-DD)."
    if not event_time:
        return None, "Please provide an event time."
    if not venue:
        return None, "Please provide an event venue."
    if not registration_deadline:
        return None, "Please provide a valid registration deadline (YYYY-MM-DD)."
    if registration_deadline > event_date:
        return None, "Registration deadline cannot be after the event date."
    if capacity < 1:
        return None, "Capacity must be at least 1 seat."
    if image_url and not (
        image_url.startswith("http://")
        or image_url.startswith("https://")
        or image_url.startswith("/")
    ):
        return None, "Image URL must start with http://, https://, or /."

    if existing_event:
        current_registered = existing_event.active_registration_count()
        if capacity < current_registered:
            return (
                None,
                f"Capacity cannot be less than current active registrations ({current_registered}).",
            )

    return {
        "title": title,
        "description": description,
        "category": category,
        "event_date": event_date,
        "event_time": event_time,
        "venue": venue,
        "organizer": organizer,
        "registration_deadline": registration_deadline,
        "capacity": capacity,
        "image_url": image_url or None,
    }, None


@events_bp.get("")
def list_events():
    """Return ONLY approved events from approved clubs (public & student view)."""
    current_user = get_optional_current_user()
    user_id = current_user.id if current_user else None

    search = (request.args.get("search") or "").strip().lower()
    category = (request.args.get("category") or "").strip()
    club_id = request.args.get("club_id", type=int)
    date_filter = (request.args.get("date") or "").strip()
    timeframe = (request.args.get("timeframe") or "all").strip().lower()
    sort = (request.args.get("sort") or "date_asc").strip().lower()

    query = Event.query.outerjoin(Club, Event.club_id == Club.id).filter(
        Event.approval_status == "approved",
        db.or_(Event.club_id.is_(None), Club.status == "approved"),
    )

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                func.lower(Event.title).like(pattern),
                func.lower(Event.description).like(pattern),
                func.lower(Event.organizer).like(pattern),
                func.lower(Event.venue).like(pattern),
                func.lower(func.coalesce(Club.club_name, "")).like(pattern),
            )
        )

    if category and category.lower() != "all":
        query = query.filter(func.lower(Event.category) == category.lower())

    if club_id:
        query = query.filter(Event.club_id == club_id)

    if date_filter:
        parsed_date = parse_iso_date(date_filter)
        if not parsed_date:
            return jsonify({"error": "Invalid date filter format. Use YYYY-MM-DD."}), 400
        query = query.filter(Event.event_date == parsed_date)

    today = date.today()
    if timeframe == "upcoming":
        query = query.filter(Event.event_date >= today)
    elif timeframe == "past":
        query = query.filter(Event.event_date < today)

    if sort == "newest":
        query = query.order_by(Event.created_at.desc())
    elif sort == "date_desc":
        query = query.order_by(Event.event_date.desc())
    else:
        query = query.order_by(Event.event_date.asc())

    events = query.all()

    db_categories = [
        row[0]
        for row in db.session.query(Event.category)
        .filter(Event.approval_status == "approved")
        .distinct()
        .all()
    ]
    categories = sorted(set(VALID_CATEGORIES) | set(db_categories))

    return jsonify({
        "events": serialize_events_batched(events, current_user_id=user_id),
        "categories": categories,
        "total": len(events),
    }), 200


@events_bp.get("/<int:event_id>")
def get_event(event_id: int):
    """Return full details for a single event (non-approved events restricted to owner/Super Admin)."""
    event = db.session.get(Event, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404

    current_user = get_optional_current_user()
    can_manage = user_can_manage_club(current_user, event.club_id)
    club_approved = event.club is None or event.club.status == "approved"

    if (event.approval_status != "approved" or not club_approved) and not can_manage:
        return jsonify({"error": "This event is not publicly available."}), 403

    user_id = current_user.id if current_user else None
    return jsonify({
        "event": event.to_dict(current_user_id=user_id),
        "can_manage": can_manage,
    }), 200


@events_bp.post("")
@token_required
def create_event():
    """Create a new campus event (strict ownership & approval enforcement)."""
    user = g.current_user
    if not is_super_admin(user) and user.role != "club_admin":
        return jsonify({"error": "Only Club Admins or Super Admins can create events."}), 403

    data = request.get_json(silent=True) or {}
    cleaned, error = validate_event_payload(data)
    if error:
        return jsonify({"error": error}), 400

    raw_club_id = data.get("club_id")
    club = None

    if is_super_admin(user):
        if raw_club_id not in (None, ""):
            try:
                club_id = safe_int(raw_club_id, "club_id")
            except ValueError as exc:
                return jsonify({"error": str(exc)}), 400
            club = db.session.get(Club, club_id)
            if not club:
                return jsonify({"error": "Selected club does not exist."}), 404
        approval_status = data.get("approval_status", "approved")
        if approval_status not in ("approved", "pending"):
            approval_status = "approved"
    else:
        managed_ids = get_user_managed_club_ids(user)
        if not managed_ids:
            return jsonify({"error": "No active club is assigned to your account."}), 403

        if raw_club_id not in (None, ""):
            try:
                club_id = safe_int(raw_club_id, "club_id")
            except ValueError as exc:
                return jsonify({"error": str(exc)}), 400
            if not user_can_manage_club(user, club_id):
                return jsonify({"error": "You are not authorized to create events for this club."}), 403
        else:
            club_id = managed_ids[0]

        club = db.session.get(Club, club_id)
        if not club or club.status != "approved":
            return jsonify({"error": "Your club must be approved before creating events."}), 400

        approval_status = "pending"

    if club and not cleaned["organizer"]:
        cleaned["organizer"] = club.club_name
    elif not cleaned["organizer"]:
        return jsonify({"error": "Please provide an organizer name or select a club."}), 400

    event = Event(
        **cleaned,
        club_id=club.id if club else None,
        created_by=user.id,
        approval_status=approval_status,
        rejection_reason=None,
        event_status="active",
    )
    db.session.add(event)
    db.session.commit()

    message = (
        "Event submitted for Super Admin approval."
        if approval_status == "pending"
        else "Event created and published successfully."
    )
    return jsonify({
        "message": message,
        "event": event.to_dict(current_user_id=user.id),
    }), 201


@events_bp.put("/<int:event_id>")
@token_required
def update_event(event_id: int):
    """Update an existing event (strictly restricted to owning Club Admin or Super Admin)."""
    event = db.session.get(Event, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404

    user = g.current_user
    if not user_can_manage_club(user, event.club_id):
        return jsonify({"error": "You do not have permission to edit this event."}), 403

    data = request.get_json(silent=True) or {}
    cleaned, error = validate_event_payload(data, existing_event=event)
    if error:
        return jsonify({"error": error}), 400

    if not cleaned["organizer"]:
        cleaned["organizer"] = event.club.club_name if event.club else event.organizer

    for field, value in cleaned.items():
        setattr(event, field, value)

    if is_super_admin(user):
        if "club_id" in data:
            raw_club_id = data.get("club_id")
            if raw_club_id in (None, ""):
                event.club_id = None
            else:
                try:
                    new_club_id = safe_int(raw_club_id, "club_id")
                except ValueError as exc:
                    return jsonify({"error": str(exc)}), 400
                club = db.session.get(Club, new_club_id)
                if not club:
                    return jsonify({"error": "Selected club does not exist."}), 404
                event.club_id = club.id
        if data.get("event_status") in ("active", "cancelled", "completed"):
            event.event_status = data["event_status"]
    else:
        if data.get("resubmit") or event.approval_status == "rejected":
            event.approval_status = "pending"
            event.rejection_reason = None
        if data.get("event_status") in ("active", "cancelled", "completed"):
            if event.approval_status != "approved" and data["event_status"] in ("active", "completed"):
                return jsonify({"error": "Only approved events can be marked active or completed."}), 400
            event.event_status = data["event_status"]

    db.session.commit()
    return jsonify({
        "message": (
            "Event updated and resubmitted for Super Admin approval."
            if (not is_super_admin(user) and event.approval_status == "pending")
            else "Event updated successfully."
        ),
        "event": event.to_dict(current_user_id=user.id),
    }), 200


@events_bp.delete("/<int:event_id>")
@token_required
def delete_event(event_id: int):
    """Delete an event and its registrations (strictly owning Club Admin or Super Admin)."""
    event = db.session.get(Event, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404

    if not user_can_manage_club(g.current_user, event.club_id):
        return jsonify({"error": "You do not have permission to delete this event."}), 403

    db.session.delete(event)
    db.session.commit()
    return jsonify({"message": "Event deleted successfully."}), 200
