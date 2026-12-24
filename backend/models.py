"""SQLAlchemy database models for the CampusConnect Multi-Club Platform."""

from datetime import date, datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import check_password_hash, generate_password_hash

db = SQLAlchemy()

VALID_USER_ROLES = ("super_admin", "club_admin", "student", "admin")  # 'admin' kept solely for legacy migration compatibility
VALID_CLUB_STATUSES = ("pending", "approved", "rejected", "inactive")
VALID_CLUB_ROLES = ("club_admin", "member")
VALID_MEMBERSHIP_STATUSES = ("active", "inactive", "pending")
VALID_APPROVAL_STATUSES = ("pending", "approved", "rejected")
VALID_EVENT_STATUSES = ("active", "cancelled", "completed")
VALID_REGISTRATION_STATUSES = ("registered", "cancelled")


def utc_now():
    """Return the current UTC timestamp (timezone-aware)."""
    return datetime.now(timezone.utc)


class User(db.Model):
    """Represents a super admin, club admin, or student account."""

    __tablename__ = "users"
    __table_args__ = (
        db.CheckConstraint(
            "role IN ('super_admin', 'club_admin', 'student', 'admin')",
            name="ck_users_role_valid",
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="student")
    token_version = db.Column(db.Integer, nullable=False, default=1)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    registrations = db.relationship(
        "Registration",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )
    club_memberships = db.relationship(
        "ClubMembership",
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

    def managed_clubs_summary(self) -> list[dict]:
        """Return active clubs where this user holds club_admin permissions."""
        memberships = (
            self.club_memberships.filter_by(
                club_role="club_admin", membership_status="active"
            )
            .join(Club, ClubMembership.club_id == Club.id)
            .all()
        )
        return [
            {
                "id": m.club.id,
                "club_name": m.club.club_name,
                "category": m.club.category,
                "status": m.club.status,
                "logo": m.club.logo or "",
                "club_role": m.club_role,
                "membership_status": m.membership_status,
            }
            for m in memberships
            if m.club is not None
        ]

    def to_dict(
        self,
        include_clubs: bool = False,
        include_stats: bool = False,
        registration_count: int | None = None,
    ) -> dict:
        """Serialize safe user fields (never exposes password_hash or token_version)."""
        data = {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_clubs:
            data["managed_clubs"] = self.managed_clubs_summary()
        if include_stats:
            data["registration_count"] = (
                registration_count
                if registration_count is not None
                else self.registrations.filter_by(status="registered").count()
            )
        return data


class Club(db.Model):
    """Represents a college club that organizes events under CampusConnect."""

    __tablename__ = "clubs"
    __table_args__ = (
        db.CheckConstraint(
            "status IN ('pending', 'approved', 'rejected', 'inactive')",
            name="ck_clubs_status_valid",
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    club_name = db.Column(db.String(140), unique=True, nullable=False, index=True)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(60), nullable=False, index=True)
    logo = db.Column(db.String(500), nullable=True)
    contact_email = db.Column(db.String(180), nullable=True)
    contact_phone = db.Column(db.String(40), nullable=True)
    status = db.Column(db.String(20), nullable=False, default="pending", index=True)
    rejection_reason = db.Column(db.Text, nullable=True)
    requested_by = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    approved_by = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    memberships = db.relationship(
        "ClubMembership",
        back_populates="club",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )
    events = db.relationship(
        "Event",
        back_populates="club",
        lazy="dynamic",
    )
    requester = db.relationship("User", foreign_keys=[requested_by])
    approver = db.relationship("User", foreign_keys=[approved_by])

    def active_admins(self, include_private: bool = False) -> list[dict]:
        """Return active club admins; private emails/membership IDs omitted in public views."""
        rows = self.memberships.filter_by(
            club_role="club_admin", membership_status="active"
        ).all()
        admins = []
        for row in rows:
            if row.user is None:
                continue
            item = {
                "id": row.user.id,
                "name": row.user.name,
            }
            if include_private:
                item["email"] = row.user.email
                item["membership_id"] = row.id
            admins.append(item)
        return admins

    def to_dict(
        self,
        include_admins: bool = True,
        include_stats: bool = True,
        include_private_admin_info: bool = False,
        stats_override: dict | None = None,
        admins_override: list[dict] | None = None,
    ) -> dict:
        """Serialize club metadata without leaking admin PII on public endpoints."""
        data = {
            "id": self.id,
            "club_name": self.club_name,
            "description": self.description,
            "category": self.category,
            "logo": self.logo or "",
            "contact_email": self.contact_email or "",
            "contact_phone": self.contact_phone or "",
            "status": self.status,
            "rejection_reason": self.rejection_reason or "",
            "requested_by": self.requested_by if include_private_admin_info else None,
            "requested_by_name": (
                (self.requester.name if self.requester else None)
                if include_private_admin_info
                else None
            ),
            "requested_by_email": (
                (self.requester.email if self.requester else None)
                if include_private_admin_info
                else None
            ),
            "approved_by": self.approved_by if include_private_admin_info else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_admins:
            admins = (
                admins_override
                if admins_override is not None
                else self.active_admins(include_private=include_private_admin_info)
            )
            data["admins"] = admins
            data["admin_count"] = len(admins)
        if include_stats:
            if stats_override is not None:
                data.update(stats_override)
            else:
                all_events = self.events.all()
                approved_events = [e for e in all_events if e.approval_status == "approved"]
                upcoming_approved = [
                    e for e in approved_events if e.event_date >= date.today()
                ]
                total_regs = sum(e.active_registration_count() for e in approved_events)
                data["total_events"] = len(all_events)
                data["approved_events_count"] = len(approved_events)
                data["upcoming_events_count"] = len(upcoming_approved)
                data["pending_events_count"] = sum(
                    1 for e in all_events if e.approval_status == "pending"
                )
                data["total_registrations"] = total_regs
                data["member_count"] = self.memberships.filter_by(
                    membership_status="active"
                ).count()
        return data


class ClubMembership(db.Model):
    """Links users to clubs with a club-scoped role and membership status."""

    __tablename__ = "club_memberships"
    __table_args__ = (
        db.UniqueConstraint("user_id", "club_id", name="uq_user_club_membership"),
        db.CheckConstraint(
            "club_role IN ('club_admin', 'member')",
            name="ck_club_memberships_role_valid",
        ),
        db.CheckConstraint(
            "membership_status IN ('active', 'inactive', 'pending')",
            name="ck_club_memberships_status_valid",
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    club_id = db.Column(
        db.Integer,
        db.ForeignKey("clubs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    club_role = db.Column(db.String(30), nullable=False, default="member")
    membership_status = db.Column(db.String(20), nullable=False, default="active")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    user = db.relationship("User", back_populates="club_memberships")
    club = db.relationship("Club", back_populates="memberships")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "club_id": self.club_id,
            "club_role": self.club_role,
            "membership_status": self.membership_status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "user": self.user.to_dict() if self.user else None,
            "club_name": self.club.club_name if self.club else None,
        }


class Event(db.Model):
    """Represents a campus event belonging to a club."""

    __tablename__ = "events"
    __table_args__ = (
        db.CheckConstraint("capacity >= 1", name="ck_events_capacity_positive"),
        db.CheckConstraint(
            "approval_status IN ('pending', 'approved', 'rejected')",
            name="ck_events_approval_status_valid",
        ),
        db.CheckConstraint(
            "event_status IN ('active', 'cancelled', 'completed')",
            name="ck_events_event_status_valid",
        ),
    )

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

    club_id = db.Column(
        db.Integer,
        db.ForeignKey("clubs.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    created_by = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    approval_status = db.Column(
        db.String(20), nullable=False, default="approved", index=True
    )
    rejection_reason = db.Column(db.Text, nullable=True)
    event_status = db.Column(
        db.String(20), nullable=False, default="active"
    )
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    club = db.relationship("Club", back_populates="events")
    creator = db.relationship("User", foreign_keys=[created_by])
    registrations = db.relationship(
        "Registration",
        back_populates="event",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )

    def active_registration_count(self) -> int:
        """Count students currently holding an active registration."""
        return self.registrations.filter_by(status="registered").count()

    def to_dict(
        self,
        current_user_id: int | None = None,
        registered_count: int | None = None,
        user_reg_override: tuple[int | None, str | None] | None = None,
    ) -> dict:
        """Serialize event details with optional pre-aggregated counts to avoid N+1 queries."""
        today = date.today()
        reg_count = (
            registered_count
            if registered_count is not None
            else self.active_registration_count()
        )
        available_seats = max(self.capacity - reg_count, 0)
        is_past = self.event_date < today
        deadline_passed = self.registration_deadline < today
        is_full = available_seats == 0

        if user_reg_override is not None:
            user_reg_id, user_reg_status = user_reg_override
        elif current_user_id is not None:
            user_registration = self.registrations.filter_by(
                user_id=current_user_id
            ).first()
            user_reg_id = user_registration.id if user_registration else None
            user_reg_status = user_registration.status if user_registration else None
        else:
            user_reg_id = None
            user_reg_status = None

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
            "registered_count": reg_count,
            "available_seats": available_seats,
            "image_url": self.image_url or "",
            "club_id": self.club_id,
            "club_name": self.club.club_name if self.club else self.organizer,
            "club_category": self.club.category if self.club else self.category,
            "club_logo": (self.club.logo or "") if self.club else "",
            "club_status": self.club.status if self.club else "approved",
            "created_by": self.created_by,
            "created_by_name": self.creator.name if self.creator else None,
            "approval_status": self.approval_status or "approved",
            "rejection_reason": self.rejection_reason or "",
            "event_status": self.event_status or "active",
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "is_past": is_past,
            "deadline_passed": deadline_passed,
            "is_full": is_full,
            "user_registration_status": user_reg_status,
            "user_registration_id": user_reg_id,
        }


class Registration(db.Model):
    """Links a student user to an event they have registered for."""

    __tablename__ = "registrations"
    __table_args__ = (
        db.UniqueConstraint("user_id", "event_id", name="uq_user_event_registration"),
        db.CheckConstraint(
            "status IN ('registered', 'cancelled')",
            name="ck_registrations_status_valid",
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    event_id = db.Column(
        db.Integer,
        db.ForeignKey("events.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    registration_date = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    status = db.Column(db.String(20), nullable=False, default="registered")

    user = db.relationship("User", back_populates="registrations")
    event = db.relationship("Event", back_populates="registrations")

    def to_dict(
        self,
        include_user: bool = False,
        include_event: bool = True,
        event_registered_count: int | None = None,
    ) -> dict:
        """Serialize registration details for student, club admin, or super admin views."""
        iso_date = self.registration_date.isoformat() if self.registration_date else None
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "student_id": self.user_id,
            "event_id": self.event_id,
            "registration_date": iso_date,
            "registered_at": iso_date,
            "status": self.status,
            "registration_status": self.status,
        }
        if include_user and self.user:
            data["student"] = {
                "id": self.user.id,
                "name": self.user.name,
                "email": self.user.email,
                "role": self.user.role,
            }
        if include_event and self.event:
            data["event"] = self.event.to_dict(
                current_user_id=self.user_id,
                registered_count=event_registered_count,
                user_reg_override=(self.id, self.status),
            )
        return data
