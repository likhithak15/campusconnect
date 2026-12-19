"""SQLAlchemy database models for CampusConnect."""

from datetime import date, datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import check_password_hash, generate_password_hash

db = SQLAlchemy()


def utc_now():
    """Return the current UTC timestamp (timezone-aware)."""
    return datetime.now(timezone.utc)


class User(db.Model):
    """Represents a student or administrator account."""

    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="student")  # 'student' or 'admin'
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    # One user can have many event registrations
    registrations = db.relationship(
        "Registration",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )

    def set_password(self, raw_password: str) -> None:
        """Hash and store the user's password securely."""
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        """Verify a plaintext password against the stored hash."""
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self) -> dict:
        """Serialize safe user fields (never exposes password_hash)."""
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Event(db.Model):
    """Represents a campus event that students can discover and register for."""

    __tablename__ = "events"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(60), nullable=False, index=True)
    event_date = db.Column(db.Date, nullable=False, index=True)
    event_time = db.Column(db.String(40), nullable=False)
    venue = db.Column(db.String(160), nullable=False)
    organizer = db.Column(db.String(120), nullable=False)
    registration_deadline = db.Column(db.Date, nullable=False)
    capacity = db.Column(db.Integer, nullable=False)
    image_url = db.Column(db.String(500), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    # Deleting an event cascades to its registrations
    registrations = db.relationship(
        "Registration",
        back_populates="event",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )

    def active_registration_count(self) -> int:
        """Count students currently holding an active registration."""
        return self.registrations.filter_by(status="registered").count()

    def to_dict(self, current_user_id: int | None = None) -> dict:
        """Serialize event details with live seat count and optional user status."""
        today = date.today()
        registered_count = self.active_registration_count()
        available_seats = max(self.capacity - registered_count, 0)
        is_past = self.event_date < today
        deadline_passed = self.registration_deadline < today
        is_full = available_seats == 0

        user_registration = None
        if current_user_id is not None:
            user_registration = self.registrations.filter_by(
                user_id=current_user_id
            ).first()

        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "category": self.category,
            "event_date": self.event_date.isoformat(),
            "event_time": self.event_time,
            "venue": self.venue,
            "organizer": self.organizer,
            "registration_deadline": self.registration_deadline.isoformat(),
            "capacity": self.capacity,
            "registered_count": registered_count,
            "available_seats": available_seats,
            "image_url": self.image_url or "",
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "is_past": is_past,
            "deadline_passed": deadline_passed,
            "is_full": is_full,
            "user_registration_status": user_registration.status if user_registration else None,
            "user_registration_id": user_registration.id if user_registration else None,
        }


class Registration(db.Model):
    """Links a student user to an event they have registered for."""

    __tablename__ = "registrations"
    __table_args__ = (
        db.UniqueConstraint("user_id", "event_id", name="uq_user_event_registration"),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    event_id = db.Column(db.Integer, db.ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    registration_date = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    status = db.Column(db.String(20), nullable=False, default="registered")  # 'registered' or 'cancelled'

    user = db.relationship("User", back_populates="registrations")
    event = db.relationship("Event", back_populates="registrations")

    def to_dict(self, include_user: bool = False, include_event: bool = True) -> dict:
        """Serialize registration details for student or admin views."""
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "event_id": self.event_id,
            "registration_date": (
                self.registration_date.isoformat() if self.registration_date else None
            ),
            "status": self.status,
        }
        if include_user and self.user:
            data["student"] = {
                "id": self.user.id,
                "name": self.user.name,
                "email": self.user.email,
            }
        if include_event and self.event:
            data["event"] = self.event.to_dict(current_user_id=self.user_id)
        return data
