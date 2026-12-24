"""Safe, idempotent schema migration for upgrading CampusConnect.

Preserves all existing users, clubs, events, and registrations without dropping tables.
Run automatically during app startup or manually with:
    python migrations.py
"""

import logging
from sqlalchemy import inspect, text
from sqlalchemy.exc import SQLAlchemyError
from models import Event, User, db

logger = logging.getLogger(__name__)


def _existing_columns(table_name: str) -> set[str]:
    inspector = inspect(db.engine)
    if table_name not in inspector.get_table_names():
        return set()
    return {col["name"] for col in inspector.get_columns(table_name)}


def _add_column_if_missing(table_name: str, column_name: str, ddl: str) -> bool:
    cols = _existing_columns(table_name)
    if column_name in cols:
        return False
    db.session.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {ddl}"))
    db.session.commit()
    return True


def run_migrations() -> list[str]:
    """Ensure new tables/columns exist and legacy values are safely normalized."""
    applied: list[str] = []

    db.create_all()

    # Extend existing users table safely (JWT revocation counter)
    if _add_column_if_missing("users", "token_version", "token_version INTEGER NOT NULL DEFAULT 1"):
        applied.append("users.token_version")

    # Extend existing events table safely
    event_additions = [
        ("club_id", "club_id INTEGER REFERENCES clubs(id) ON DELETE SET NULL"),
        ("created_by", "created_by INTEGER REFERENCES users(id) ON DELETE SET NULL"),
        ("approval_status", "approval_status VARCHAR(20) NOT NULL DEFAULT 'approved'"),
        ("rejection_reason", "rejection_reason TEXT"),
        ("event_status", "event_status VARCHAR(20) NOT NULL DEFAULT 'active'"),
    ]
    for col_name, ddl in event_additions:
        if _add_column_if_missing("events", col_name, ddl):
            applied.append(f"events.{col_name}")

    # Create helpful indexes if missing
    for idx_sql in (
        "CREATE INDEX IF NOT EXISTS ix_events_club_id ON events (club_id)",
        "CREATE INDEX IF NOT EXISTS ix_events_created_by ON events (created_by)",
        "CREATE INDEX IF NOT EXISTS ix_events_approval_status ON events (approval_status)",
    ):
        try:
            db.session.execute(text(idx_sql))
            db.session.commit()
        except SQLAlchemyError as exc:
            db.session.rollback()
            logger.warning("Could not ensure index (%s): %s", idx_sql, exc)

    # Normalize legacy 'admin' role to 'super_admin'
    legacy_admins = User.query.filter_by(role="admin").all()
    if legacy_admins:
        for user in legacy_admins:
            user.role = "super_admin"
        db.session.commit()
        applied.append(f"users.role_upgraded({len(legacy_admins)})")

    # Ensure existing events always have non-null status fields
    updated_events = 0
    for event in Event.query.all():
        changed = False
        if not event.approval_status:
            event.approval_status = "approved"
            changed = True
        if not event.event_status:
            event.event_status = "active"
            changed = True
        if changed:
            updated_events += 1
    if updated_events:
        db.session.commit()
        applied.append(f"events.status_backfilled({updated_events})")

    return applied


if __name__ == "__main__":
    from app import create_app

    app = create_app()
    with app.app_context():
        changes = run_migrations()
        print("Migration complete. Applied:", changes or "none (already up to date)")
