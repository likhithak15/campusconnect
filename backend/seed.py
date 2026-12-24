"""Database initialization and idempotent multi-club seed script.

Preserves all existing users, events, and registrations safely while upgrading
the platform with college clubs, Club Admin memberships, club requests, and
sample pending/rejected events for testing the full approval workflow.

Usage:
    python seed.py
"""

import os
from datetime import date, timedelta
from app import create_app
from migrations import run_migrations
from models import Club, ClubMembership, Event, Registration, User, db


def seed_database():
    """Run migrations and seed realistic multi-club demo data idempotently."""
    app = create_app()

    with app.app_context():
        run_migrations()

        # 1. Accounts (Super Admin, Club Admins, Students)
        super_admin_email = os.getenv("DEMO_ADMIN_EMAIL", "admin@campusconnect.edu").lower()
        super_admin_password = os.getenv("DEMO_ADMIN_PASSWORD", "Admin@123")
        club_admin_password = os.getenv("DEMO_CLUB_ADMIN_PASSWORD", "Club@123")
        student_email = os.getenv("DEMO_STUDENT_EMAIL", "student@campusconnect.edu").lower()
        student_password = os.getenv("DEMO_STUDENT_PASSWORD", "Student@123")

        sample_users = [
            ("Campus Super Admin", super_admin_email, super_admin_password, "super_admin"),
            ("Arjun Mehta", "coding.admin@campusconnect.edu", club_admin_password, "club_admin"),
            ("Meera Iyer", "robotics.admin@campusconnect.edu", club_admin_password, "club_admin"),
            ("Siddharth Kapoor", "gdsc.admin@campusconnect.edu", club_admin_password, "club_admin"),
            ("Neha Kulkarni", "cultural.admin@campusconnect.edu", club_admin_password, "club_admin"),
            ("Rahul Deshmukh", "ecell.admin@campusconnect.edu", club_admin_password, "club_admin"),
            ("Aarav Sharma", student_email, student_password, "student"),
            ("Ananya Reddy", "ananya.reddy@campusconnect.edu", student_password, "student"),
            ("Rohan Verma", "rohan.verma@campusconnect.edu", student_password, "student"),
            ("Priya Nair", "priya.nair@campusconnect.edu", student_password, "student"),
            ("Karthik Rao", "karthik.rao@campusconnect.edu", student_password, "student"),
            ("Vikram Patel", "vikram.patel@campusconnect.edu", student_password, "student"),
        ]

        user_map = {}
        for name, email, password, role in sample_users:
            user = User.query.filter_by(email=email).first()
            if not user:
                user = User(name=name, email=email, role=role)
                user.set_password(password)
                db.session.add(user)
                db.session.flush()
            elif email == super_admin_email and user.role == "admin":
                user.role = "super_admin"
            user_map[email] = user

        super_admin = user_map[super_admin_email]

        # 2. College Clubs (9 approved + 1 pending club creation request)
        sample_clubs = [
            {
                "club_name": "Coding Club",
                "description": "Competitive programming, full-stack hackathons, open-source sprints, and peer coding mentorship for builders across all branches.",
                "category": "Coding",
                "contact_email": "coding.club@campusconnect.edu",
                "contact_phone": "+91 98765 11001",
                "status": "approved",
                "admin_email": "coding.admin@campusconnect.edu",
            },
            {
                "club_name": "Robotics Club",
                "description": "Autonomous bots, embedded hardware, drones, mechatronics design, and inter-college robotics competitions.",
                "category": "Robotics",
                "contact_email": "robotics.club@campusconnect.edu",
                "contact_phone": "+91 98765 11002",
                "status": "approved",
                "admin_email": "robotics.admin@campusconnect.edu",
            },
            {
                "club_name": "Google Developer Student Club",
                "description": "Hands-on workshops on AI/ML, Cloud, Android, Web, and solution challenges guided by student developer leads.",
                "category": "AI & Data",
                "contact_email": "gdsc@campusconnect.edu",
                "contact_phone": "+91 98765 11003",
                "status": "approved",
                "admin_email": "gdsc.admin@campusconnect.edu",
            },
            {
                "club_name": "Photography Club",
                "description": "Campus photo walks, portrait and night photography workshops, editing labs, and annual visual storytelling exhibitions.",
                "category": "Photography",
                "contact_email": "photo.club@campusconnect.edu",
                "contact_phone": "+91 98765 11004",
                "status": "approved",
                "admin_email": "cultural.admin@campusconnect.edu",
            },
            {
                "club_name": "Dance Club",
                "description": "Contemporary, hip-hop, classical fusion, street battles, and stage choreography for campus cultural festivals.",
                "category": "Dance",
                "contact_email": "dance.club@campusconnect.edu",
                "contact_phone": "+91 98765 11005",
                "status": "approved",
                "admin_email": "cultural.admin@campusconnect.edu",
            },
            {
                "club_name": "Music Club",
                "description": "Acoustic jam nights, live bands, vocal training, music production sessions, and battle-of-the-bands events.",
                "category": "Music",
                "contact_email": "music.club@campusconnect.edu",
                "contact_phone": "+91 98765 11006",
                "status": "approved",
                "admin_email": "cultural.admin@campusconnect.edu",
            },
            {
                "club_name": "Entrepreneurship Club",
                "description": "Startup pitch nights, founder fireside chats, incubation support, product validation sprints, and E-Summit.",
                "category": "Entrepreneurship",
                "contact_email": "ecell@campusconnect.edu",
                "contact_phone": "+91 98765 11007",
                "status": "approved",
                "admin_email": "ecell.admin@campusconnect.edu",
            },
            {
                "club_name": "Literary Club",
                "description": "Debates, MUNs, creative writing circles, poetry slams, book clubs, and editorial publishing.",
                "category": "Literary",
                "contact_email": "literary.club@campusconnect.edu",
                "contact_phone": "+91 98765 11008",
                "status": "approved",
                "admin_email": "ecell.admin@campusconnect.edu",
            },
            {
                "club_name": "Sports Club",
                "description": "Inter-department tournaments across cricket, football, badminton, basketball, athletics, and campus fitness leagues.",
                "category": "Sports",
                "contact_email": "sports.club@campusconnect.edu",
                "contact_phone": "+91 98765 11009",
                "status": "approved",
                "admin_email": None,
            },
            {
                "club_name": "Astronomy & Space Society",
                "description": "Proposed student club for stargazing nights, astrophotography sessions, telescope workshops, and space tech seminars.",
                "category": "Technical",
                "contact_email": "ananya.reddy@campusconnect.edu",
                "contact_phone": "+91 98765 11010",
                "status": "pending",
                "admin_email": None,
                "requested_by_email": "ananya.reddy@campusconnect.edu",
            },
        ]

        club_map = {}
        for item in sample_clubs:
            club = Club.query.filter_by(club_name=item["club_name"]).first()
            if not club:
                requester = (
                    user_map.get(item["requested_by_email"])
                    if item.get("requested_by_email")
                    else None
                )
                club = Club(
                    club_name=item["club_name"],
                    description=item["description"],
                    category=item["category"],
                    contact_email=item["contact_email"],
                    contact_phone=item["contact_phone"],
                    status=item["status"],
                    requested_by=requester.id if requester else None,
                    approved_by=super_admin.id if item["status"] == "approved" else None,
                )
                db.session.add(club)
                db.session.flush()
            club_map[club.club_name] = club

            # Assign demo Club Admin membership idempotently
            admin_email = item.get("admin_email")
            if admin_email and admin_email in user_map:
                admin_user = user_map[admin_email]
                existing_m = ClubMembership.query.filter_by(
                    user_id=admin_user.id, club_id=club.id
                ).first()
                if not existing_m:
                    db.session.add(
                        ClubMembership(
                            user_id=admin_user.id,
                            club_id=club.id,
                            club_role="club_admin",
                            membership_status="active",
                        )
                    )

        db.session.flush()

        # 3. Map existing legacy events (if club_id is NULL) to appropriate clubs without overwriting data
        organizer_to_club = {
            "CSE AI Society": "Google Developer Student Club",
            "Coding Club & Industry Cell": "Coding Club",
            "Web & Cloud Guild": "Google Developer Student Club",
            "Cyber Defense Chapter": "Coding Club",
            "Robotics & Mechatronics Club": "Robotics Club",
            "IEEE Student Branch": "Robotics Club",
            "Student Cultural Council": "Dance Club",
            "E-Cell & Incubation Centre": "Entrepreneurship Club",
            "Product Design Collective": "Photography Club",
            "Open Source Club": "Coding Club",
        }
        for existing_event in Event.query.all():
            if existing_event.club_id is None:
                target_club_name = organizer_to_club.get(existing_event.organizer, "Coding Club")
                target_club = club_map.get(target_club_name)
                if target_club:
                    existing_event.club_id = target_club.id
                    if not existing_event.created_by:
                        # Pick that club's first admin if any
                        first_admin = target_club.memberships.filter_by(club_role="club_admin").first()
                        existing_event.created_by = first_admin.user_id if first_admin else super_admin.id
            if not existing_event.approval_status:
                existing_event.approval_status = "approved"
            if not existing_event.event_status:
                existing_event.event_status = "active"

        # 4. Seed baseline + workflow-demo events (idempotent by title)
        today = date.today()
        new_events = [
            {
                "title": "AI and Machine Learning Workshop",
                "description": "Hands-on workshop covering supervised learning, feature engineering, and deploying lightweight ML models with Python and scikit-learn.",
                "category": "Workshop",
                "event_date": today + timedelta(days=5),
                "event_time": "10:00 AM – 4:00 PM",
                "venue": "Block A, AI Innovation Lab 302",
                "organizer": "Google Developer Student Club",
                "club_name": "Google Developer Student Club",
                "registration_deadline": today + timedelta(days=3),
                "capacity": 40,
                "approval_status": "approved",
            },
            {
                "title": "National Level Hackathon",
                "description": "Flagship 24-hour coding marathon bringing together developers, designers, and problem-solvers across FinTech, EdTech, and Smart Campus tracks.",
                "category": "Hackathon",
                "event_date": today + timedelta(days=14),
                "event_time": "9:00 AM (24 Hours)",
                "venue": "Main Auditorium & Innovation Hub",
                "organizer": "Coding Club",
                "club_name": "Coding Club",
                "registration_deadline": today + timedelta(days=10),
                "capacity": 120,
                "approval_status": "approved",
            },
            {
                "title": "Robotics Competition",
                "description": "Autonomous bots obstacle course and line-follower arena open to teams of 2–4 students from all departments.",
                "category": "Competition",
                "event_date": today + timedelta(days=21),
                "event_time": "10:30 AM – 5:00 PM",
                "venue": "Mechanical Engineering Quadrangle",
                "organizer": "Robotics Club",
                "club_name": "Robotics Club",
                "registration_deadline": today + timedelta(days=16),
                "capacity": 50,
                "approval_status": "approved",
            },
            {
                "title": "Startup Innovation Challenge",
                "description": "Pitch your product idea to angel investors, alumni founders, and incubation mentors for workspace access and seed grants.",
                "category": "Startup",
                "event_date": today + timedelta(days=18),
                "event_time": "1:30 PM – 5:00 PM",
                "venue": "Entrepreneurship Cell Lounge",
                "organizer": "Entrepreneurship Club",
                "club_name": "Entrepreneurship Club",
                "registration_deadline": today + timedelta(days=15),
                "capacity": 35,
                "approval_status": "approved",
            },
            {
                "title": "Competitive Programming Night Sprint",
                "description": "Fast-paced 3-hour algorithmic contest featuring dynamic programming, graphs, and greedy challenges. Awaiting Super Admin sign-off.",
                "category": "Competition",
                "event_date": today + timedelta(days=11),
                "event_time": "6:00 PM – 9:00 PM",
                "venue": "CS Lab 204",
                "organizer": "Coding Club",
                "club_name": "Coding Club",
                "registration_deadline": today + timedelta(days=9),
                "capacity": 60,
                "approval_status": "pending",
            },
            {
                "title": "Drone Assembly & Flight Bootcamp",
                "description": "Weekend session covering quadcopter frames, flight controllers, calibration, and safe indoor hover tests. Awaiting Super Admin review.",
                "category": "Workshop",
                "event_date": today + timedelta(days=19),
                "event_time": "10:00 AM – 3:00 PM",
                "venue": "Robotics Maker Space",
                "organizer": "Robotics Club",
                "club_name": "Robotics Club",
                "registration_deadline": today + timedelta(days=14),
                "capacity": 30,
                "approval_status": "pending",
            },
            {
                "title": "Late Night Open Jam Session",
                "description": "Unplugged acoustic evening with campus bands and solo performers.",
                "category": "Music",
                "event_date": today + timedelta(days=16),
                "event_time": "8:30 PM – 11:30 PM",
                "venue": "Open Air Amphitheatre",
                "organizer": "Music Club",
                "club_name": "Music Club",
                "registration_deadline": today + timedelta(days=14),
                "capacity": 100,
                "approval_status": "rejected",
                "rejection_reason": "Audio permits end at 9:30 PM on weekdays. Please reschedule earlier and resubmit.",
            },
        ]

        for data in new_events:
            existing = Event.query.filter_by(title=data["title"]).first()
            if existing:
                continue
            club = club_map.get(data["club_name"])
            first_admin = (
                club.memberships.filter_by(club_role="club_admin").first() if club else None
            )
            event = Event(
                title=data["title"],
                description=data["description"],
                category=data["category"],
                event_date=data["event_date"],
                event_time=data["event_time"],
                venue=data["venue"],
                organizer=data["organizer"],
                registration_deadline=data["registration_deadline"],
                capacity=data["capacity"],
                club_id=club.id if club else None,
                created_by=first_admin.user_id if first_admin else super_admin.id,
                approval_status=data["approval_status"],
                rejection_reason=data.get("rejection_reason"),
                event_status="active",
            )
            db.session.add(event)

        db.session.flush()

        # 5. Seed baseline registrations if missing
        student_emails = [
            student_email,
            "ananya.reddy@campusconnect.edu",
            "rohan.verma@campusconnect.edu",
            "priya.nair@campusconnect.edu",
            "karthik.rao@campusconnect.edu",
            "vikram.patel@campusconnect.edu",
        ]
        seed_links = [
            (student_emails[0], "AI and Machine Learning Workshop"),
            (student_emails[0], "National Level Hackathon"),
            (student_emails[1], "AI and Machine Learning Workshop"),
            (student_emails[2], "National Level Hackathon"),
            (student_emails[2], "Robotics Competition"),
            (student_emails[3], "Startup Innovation Challenge"),
            (student_emails[5], "Startup Innovation Challenge"),
        ]
        for email, title in seed_links:
            user = user_map.get(email)
            event = Event.query.filter_by(title=title).first()
            if not user or not event or event.approval_status != "approved":
                continue
            if not Registration.query.filter_by(user_id=user.id, event_id=event.id).first():
                db.session.add(
                    Registration(user_id=user.id, event_id=event.id, status="registered")
                )

        db.session.commit()

        print("Multi-club database migrated & seeded successfully.")
        print(f"Users: {User.query.count()} (Super Admins: {User.query.filter_by(role='super_admin').count()}, Club Admins: {User.query.filter_by(role='club_admin').count()}, Students: {User.query.filter_by(role='student').count()})")
        print(f"Clubs: {Club.query.count()} (Approved: {Club.query.filter_by(status='approved').count()}, Pending: {Club.query.filter_by(status='pending').count()})")
        print(f"Events: {Event.query.count()} (Approved: {Event.query.filter_by(approval_status='approved').count()}, Pending: {Event.query.filter_by(approval_status='pending').count()}, Rejected: {Event.query.filter_by(approval_status='rejected').count()})")
        print(f"Registrations: {Registration.query.count()}")
        print(f"Demo Super Admin: {super_admin_email}")
        print("Demo Club Admins: coding.admin@campusconnect.edu, robotics.admin@campusconnect.edu, gdsc.admin@campusconnect.edu, cultural.admin@campusconnect.edu, ecell.admin@campusconnect.edu")
        print(f"Demo Student:     {student_email}")


if __name__ == "__main__":
    seed_database()
