"""Student event registration API routes."""

from datetime import date
from flask import Blueprint, g, jsonify
from sqlalchemy.exc import IntegrityError
from auth_utils import token_required
from models import Event, Registration, db, utc_now

registrations_bp = Blueprint("registrations", __name__, url_prefix="/api")


@registrations_bp.post("/events/<int:event_id>/register")
@token_required
def register_for_event(event_id: int):
    """Register the logged-in user for an event with full validation."""
    event = db.session.get(Event, event_id)
    if not event:
        return jsonify({"error": "Event not found."}), 404

    today = date.today()
    if event.event_date < today:
        return jsonify({"error": "This event has already taken place."}), 400

    if event.registration_deadline < today:
        return jsonify({"error": "The registration deadline for this event has passed."}), 400

    # Check if the student already has a registration row for this event
    existing = Registration.query.filter_by(
        user_id=g.current_user.id, event_id=event.id
    ).first()

    if existing and existing.status == "registered":
        return jsonify({"error": "You are already registered for this event."}), 409

    # Enforce seat capacity limit
    active_count = event.active_registration_count()
    if active_count >= event.capacity:
        return jsonify({"error": "Sorry, this event is currently full."}), 409

    try:
        if existing and existing.status == "cancelled":
            # Re-activate previous registration so the unique constraint stays intact
            existing.status = "registered"
            existing.registration_date = utc_now()
            registration = existing
        else:
            registration = Registration(
                user_id=g.current_user.id,
                event_id=event.id,
                status="registered",
            )
            db.session.add(registration)

        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "You are already registered for this event."}), 409

    return jsonify({
        "message": f"Successfully registered for {event.title}.",
        "registration": registration.to_dict(include_event=True),
    }), 201


@registrations_bp.get("/my-registrations")
@token_required
def get_my_registrations():
    """List all registrations (active and cancelled) for the logged-in student."""
    registrations = (
        Registration.query.filter_by(user_id=g.current_user.id)
        .join(Event, Registration.event_id == Event.id)
        .order_by(Event.event_date.asc())
        .all()
    )

    return jsonify({
        "registrations": [reg.to_dict(include_event=True) for reg in registrations],
        "active_count": sum(1 for reg in registrations if reg.status == "registered"),
        "total": len(registrations),
    }), 200


@registrations_bp.delete("/registrations/<int:registration_id>")
@token_required
def cancel_registration(registration_id: int):
    """Cancel a registration owned by the current user (or by an admin)."""
    registration = db.session.get(Registration, registration_id)
    if not registration:
        return jsonify({"error": "Registration not found."}), 404

    if registration.user_id != g.current_user.id and g.current_user.role != "admin":
        return jsonify({"error": "You are not allowed to cancel this registration."}), 403

    if registration.status == "cancelled":
        return jsonify({"error": "This registration is already cancelled."}), 400

    if registration.event and registration.event.event_date < date.today() and g.current_user.role != "admin":
        return jsonify({"error": "Cannot cancel a registration for a past event."}), 400

    registration.status = "cancelled"
    db.session.commit()

    return jsonify({
        "message": "Registration cancelled successfully.",
        "registration": registration.to_dict(include_event=True),
    }), 200
