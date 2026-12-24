"""Student event registration API routes with concurrency-safe capacity validation."""

from datetime import date
from flask import Blueprint, g, jsonify
from sqlalchemy import func, text
from sqlalchemy.exc import IntegrityError
from auth_utils import token_required, user_can_manage_club
from models import Event, Registration, db, utc_now

registrations_bp = Blueprint("registrations", __name__, url_prefix="/api")


def _lock_event_for_registration(event_id: int) -> Event | None:
    """Acquire an atomic write/row lock around the seat-count check and insert."""
    dialect = db.engine.dialect.name
    if dialect == "sqlite":
        # A no-op UPDATE acquires SQLite's RESERVED write lock atomically inside
        # SQLAlchemy's managed transaction, serializing concurrent processes/threads.
        result = db.session.execute(
            text("UPDATE events SET capacity = capacity WHERE id = :event_id"),
            {"event_id": event_id},
        )
        if result.rowcount == 0:
            return None
        db.session.expire_all()
        return db.session.get(Event, event_id)
    # PostgreSQL / MySQL row-level lock
    return Event.query.filter_by(id=event_id).with_for_update().first()


@registrations_bp.post("/events/<int:event_id>/register")
@token_required
def register_for_event(event_id: int):
    """Register the logged-in user for an approved, active event with atomic capacity check."""
    try:
        event = _lock_event_for_registration(event_id)
        if not event:
            db.session.rollback()
            return jsonify({"error": "Event not found."}), 404

        if event.approval_status != "approved":
            db.session.rollback()
            return jsonify({"error": "Registrations are only open for approved events."}), 403

        if event.club and event.club.status != "approved":
            db.session.rollback()
            return jsonify({"error": "This club is not currently active."}), 403

        if event.event_status == "cancelled":
            db.session.rollback()
            return jsonify({"error": "This event has been cancelled."}), 400

        today = date.today()
        if event.event_date < today or event.event_status == "completed":
            db.session.rollback()
            return jsonify({"error": "This event has already taken place."}), 400

        if event.registration_deadline < today:
            db.session.rollback()
            return jsonify({"error": "The registration deadline for this event has passed."}), 400

        existing = Registration.query.filter_by(
            user_id=g.current_user.id, event_id=event.id
        ).first()

        if existing and existing.status == "registered":
            db.session.rollback()
            return jsonify({"error": "You are already registered for this event."}), 409

        active_count = event.active_registration_count()
        if active_count >= event.capacity:
            db.session.rollback()
            return jsonify({"error": "Sorry, this event is currently full."}), 409

        if existing and existing.status == "cancelled":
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
    """List all registrations (active and cancelled) for the logged-in user with batched counts."""
    registrations = (
        Registration.query.filter_by(user_id=g.current_user.id)
        .join(Event, Registration.event_id == Event.id)
        .order_by(Event.event_date.asc())
        .all()
    )

    event_ids = [r.event_id for r in registrations]
    counts_map: dict[int, int] = {}
    if event_ids:
        rows = (
            db.session.query(Registration.event_id, func.count(Registration.id))
            .filter(Registration.event_id.in_(event_ids), Registration.status == "registered")
            .group_by(Registration.event_id)
            .all()
        )
        counts_map = {eid: cnt for eid, cnt in rows}

    return jsonify({
        "registrations": [
            reg.to_dict(
                include_event=True,
                event_registered_count=counts_map.get(reg.event_id, 0),
            )
            for reg in registrations
        ],
        "active_count": sum(1 for reg in registrations if reg.status == "registered"),
        "total": len(registrations),
    }), 200


@registrations_bp.delete("/registrations/<int:registration_id>")
@token_required
def cancel_registration(registration_id: int):
    """Cancel a registration owned by the user, the event's Club Admin, or Super Admin."""
    registration = db.session.get(Registration, registration_id)
    if not registration:
        return jsonify({"error": "Registration not found."}), 404

    event = registration.event
    is_owner = registration.user_id == g.current_user.id
    can_manage = user_can_manage_club(g.current_user, event.club_id if event else None)

    if not is_owner and not can_manage:
        return jsonify({"error": "You are not allowed to cancel this registration."}), 403

    if registration.status == "cancelled":
        return jsonify({"error": "This registration is already cancelled."}), 400

    if event and event.event_date < date.today() and not can_manage:
        return jsonify({"error": "Cannot cancel a registration for a past event."}), 400

    registration.status = "cancelled"
    db.session.commit()

    return jsonify({
        "message": "Registration cancelled successfully.",
        "registration": registration.to_dict(include_event=True),
    }), 200
