"""Administrator analytics, event management, and participant API routes."""

from datetime import date
from flask import Blueprint, jsonify, request
from sqlalchemy import func
from auth_utils import admin_required
from models import Event, Registration, User, db

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/dashboard")
@admin_required
def get_admin_dashboard():
    """Return high-level metrics and analytics for the admin dashboard."""
    today = date.today()

    all_events = Event.query.all()
    total_events = len(all_events)
    upcoming_events = sum(1 for e in all_events if e.event_date >= today)
    past_events = total_events - upcoming_events

    total_students = User.query.filter_by(role="student").count()
    active_registrations = Registration.query.filter_by(status="registered").count()
    cancelled_registrations = Registration.query.filter_by(status="cancelled").count()

    total_capacity = sum(e.capacity for e in all_events)
    utilization_rate = (
        round((active_registrations / total_capacity) * 100, 1)
        if total_capacity > 0
        else 0
    )

    # Category breakdown with event counts and active registrations
    category_stats = {}
    for event in all_events:
        cat = event.category
        if cat not in category_stats:
            category_stats[cat] = {
                "category": cat,
                "events": 0,
                "registrations": 0,
                "capacity": 0,
            }
        category_stats[cat]["events"] += 1
        category_stats[cat]["registrations"] += event.active_registration_count()
        category_stats[cat]["capacity"] += event.capacity

    # Recent registrations for live activity feed
    recent_regs = (
        Registration.query.order_by(Registration.registration_date.desc())
        .limit(8)
        .all()
    )

    # Events nearing or at capacity (>= 75% full and upcoming)
    capacity_alerts = []
    for event in sorted(all_events, key=lambda e: e.event_date):
        if event.event_date < today:
            continue
        reg_count = event.active_registration_count()
        fill_pct = round((reg_count / event.capacity) * 100, 1) if event.capacity else 0
        if fill_pct >= 70:
            capacity_alerts.append({
                "id": event.id,
                "title": event.title,
                "category": event.category,
                "event_date": event.event_date.isoformat(),
                "registered_count": reg_count,
                "capacity": event.capacity,
                "fill_percentage": fill_pct,
            })

    # Top events by registration count
    top_events = sorted(
        [
            {
                "id": e.id,
                "title": e.title,
                "category": e.category,
                "registered_count": e.active_registration_count(),
                "capacity": e.capacity,
                "event_date": e.event_date.isoformat(),
            }
            for e in all_events
        ],
        key=lambda item: item["registered_count"],
        reverse=True,
    )[:5]

    return jsonify({
        "summary": {
            "total_events": total_events,
            "upcoming_events": upcoming_events,
            "past_events": past_events,
            "total_students": total_students,
            "active_registrations": active_registrations,
            "cancelled_registrations": cancelled_registrations,
            "total_capacity": total_capacity,
            "utilization_rate": utilization_rate,
        },
        "categories": sorted(
            category_stats.values(), key=lambda c: c["registrations"], reverse=True
        ),
        "capacity_alerts": capacity_alerts,
        "top_events": top_events,
        "recent_registrations": [
            reg.to_dict(include_user=True, include_event=True) for reg in recent_regs
        ],
    }), 200


@admin_bp.get("/events")
@admin_required
def list_admin_events():
    """Return all events with registration counts for management tables."""
    search = (request.args.get("search") or "").strip().lower()
    query = Event.query

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                func.lower(Event.title).like(pattern),
                func.lower(Event.category).like(pattern),
                func.lower(Event.organizer).like(pattern),
            )
        )

    events = query.order_by(Event.event_date.desc()).all()
    return jsonify({
        "events": [event.to_dict() for event in events],
        "total": len(events),
    }), 200


@admin_bp.get("/registrations")
@admin_required
def list_admin_registrations():
    """Return registered students across all events (filterable by event or status)."""
    event_id = request.args.get("event_id", type=int)
    status = (request.args.get("status") or "").strip().lower()
    search = (request.args.get("search") or "").strip().lower()

    query = Registration.query.join(User, Registration.user_id == User.id).join(
        Event, Registration.event_id == Event.id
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

    registrations = query.order_by(Registration.registration_date.desc()).all()
    return jsonify({
        "registrations": [
            reg.to_dict(include_user=True, include_event=True) for reg in registrations
        ],
        "total": len(registrations),
    }), 200
