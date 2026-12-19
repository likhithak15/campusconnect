"""Event discovery and admin CRUD API routes."""

from datetime import date, datetime
from flask import Blueprint, jsonify, request
from auth_utils import admin_required, get_optional_current_user
from models import Event, db

events_bp = Blueprint("events", __name__, url_prefix="/api/events")

VALID_CATEGORIES = [
    "Hackathon",
    "Workshop",
    "Technical",
    "Seminar",
    "Competition",
    "Cultural",
    "Startup",
]


def parse_iso_date(value: str | None) -> date | None:
    """Safely parse a YYYY-MM-DD date string."""
    if not value:
        return None
    try:
        return datetime.strptime(value.strip(), "%Y-%m-%d").date()
    except (ValueError, AttributeError):
        return None


def validate_event_payload(data: dict, existing_event: Event | None = None):
    """Validate event fields for create or update requests."""
    title = (data.get("title") if "title" in data else (existing_event.title if existing_event else "")).strip()
    description = (
        data.get("description") if "description" in data else (existing_event.description if existing_event else "")
    ).strip()
    category = (
        data.get("category") if "category" in data else (existing_event.category if existing_event else "")
    ).strip()
    event_time = (
        data.get("event_time") if "event_time" in data else (existing_event.event_time if existing_event else "")
    ).strip()
    venue = (data.get("venue") if "venue" in data else (existing_event.venue if existing_event else "")).strip()
    organizer = (
        data.get("organizer") if "organizer" in data else (existing_event.organizer if existing_event else "")
    ).strip()
    image_url = (
        data.get("image_url") if "image_url" in data else (existing_event.image_url or "" if existing_event else "")
    ).strip()

    if "event_date" in data:
        event_date = parse_iso_date(data.get("event_date"))
    else:
        event_date = existing_event.event_date if existing_event else None

    if "registration_deadline" in data:
        registration_deadline = parse_iso_date(data.get("registration_deadline"))
    else:
        registration_deadline = existing_event.registration_deadline if existing_event else None

    if "capacity" in data:
        try:
            capacity = int(data.get("capacity"))
        except (TypeError, ValueError):
            return None, "Capacity must be a valid whole number."
    else:
        capacity = existing_event.capacity if existing_event else 0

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
    if not organizer:
        return None, "Please provide an organizer name."
    if not registration_deadline:
        return None, "Please provide a valid registration deadline (YYYY-MM-DD)."
    if registration_deadline > event_date:
        return None, "Registration deadline cannot be after the event date."
    if capacity < 1:
        return None, "Capacity must be at least 1 seat."
    if image_url and not (image_url.startswith("http://") or image_url.startswith("https://") or image_url.startswith("/")):
        return None, "Image URL must start with http://, https://, or /."

    if existing_event:
        current_registered = existing_event.active_registration_count()
        if capacity < current_registered:
            return None, f"Capacity cannot be less than current active registrations ({current_registered})."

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
    """Return events filtered by search query, category, date, or time frame."""
    current_user = get_optional_current_user()
    user_id = current_user.id if current_user else None

    search = (request.args.get("search") or "").strip().lower()
    category = (request.args.get("category") or "").strip()
    date_filter = (request.args.get("date") or "").strip()
    timeframe = (request.args.get("timeframe") or "all").strip().lower()  # all, upcoming, past
    sort = (request.args.get("sort") or "date_asc").strip().lower()

    query = Event.query

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                db.func.lower(Event.title).like(pattern),
                db.func.lower(Event.description).like(pattern),
                db.func.lower(Event.organizer).like(pattern),
                db.func.lower(Event.venue).like(pattern),
            )
        )

    if category and category.lower() != "all":
        query = query.filter(db.func.lower(Event.category) == category.lower())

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

    # Collect all available categories from database plus defaults
    db_categories = [row[0] for row in db.session.query(Event.category).distinct().all()]
    categories = sorted(set(VALID_CATEGORIES) | set(db_categories))

    return jsonify({
        "events": [event.to_dict(current_user_id=user_id) for event in events],
        "categories": categories,
        "total": len(events),
    }), 200


@events_bp.get("/<int:event_id>")
def get_event(event_id: int):
    """Return full details for a single event."""
    event = db.session.get(Event, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404

    current_user = get_optional_current_user()
    user_id = current_user.id if current_user else None

    return jsonify({"event": event.to_dict(current_user_id=user_id)}), 200


@events_bp.post("")
@admin_required
def create_event():
    """Create a new campus event (admin only)."""
    data = request.get_json(silent=True) or {}
    cleaned, error = validate_event_payload(data)
    if error:
        return jsonify({"error": error}), 400

    event = Event(**cleaned)
    db.session.add(event)
    db.session.commit()

    return jsonify({
        "message": "Event created successfully.",
        "event": event.to_dict(),
    }), 201


@events_bp.put("/<int:event_id>")
@admin_required
def update_event(event_id: int):
    """Update an existing campus event (admin only)."""
    event = db.session.get(Event, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404

    data = request.get_json(silent=True) or {}
    cleaned, error = validate_event_payload(data, existing_event=event)
    if error:
        return jsonify({"error": error}), 400

    for field, value in cleaned.items():
        setattr(event, field, value)

    db.session.commit()
    return jsonify({
        "message": "Event updated successfully.",
        "event": event.to_dict(),
    }), 200


@events_bp.delete("/<int:event_id>")
@admin_required
def delete_event(event_id: int):
    """Delete an event and its associated registrations (admin only)."""
    event = db.session.get(Event, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404

    db.session.delete(event)
    db.session.commit()
    return jsonify({"message": "Event deleted successfully."}), 200
