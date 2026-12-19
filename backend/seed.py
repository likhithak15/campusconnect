"""Database initialization and idempotent sample data seed script.

Usage:
    python seed.py

Demo credentials are loaded from environment variables when provided.
Fallback values exist strictly for local internship assessment testing.
"""

import os
from datetime import date, timedelta
from app import create_app
from models import Event, Registration, User, db


def seed_database():
    """Create tables and insert realistic demo accounts, events, and registrations."""
    app = create_app()

    with app.app_context():
        db.create_all()

        # 1. Seed Demo Admin & Sample Students (idempotent by email)
        admin_email = os.getenv("DEMO_ADMIN_EMAIL", "admin@campusconnect.edu").lower()
        admin_password = os.getenv("DEMO_ADMIN_PASSWORD", "Admin@123")

        student_email = os.getenv("DEMO_STUDENT_EMAIL", "student@campusconnect.edu").lower()
        student_password = os.getenv("DEMO_STUDENT_PASSWORD", "Student@123")

        sample_users = [
            ("Campus Admin", admin_email, admin_password, "admin"),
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
            user_map[email] = user

        # 2. Seed 10 realistic campus events (relative to today so upcoming/past always look fresh)
        today = date.today()
        sample_events = [
            {
                "title": "AI and Machine Learning Workshop",
                "description": (
                    "A hands-on full-day workshop covering supervised learning, feature engineering, "
                    "and deploying lightweight ML models with Python and scikit-learn. Bring your laptop "
                    "to build and evaluate a live predictive classifier alongside faculty mentors."
                ),
                "category": "Workshop",
                "event_date": today + timedelta(days=5),
                "event_time": "10:00 AM – 4:00 PM",
                "venue": "Block A, AI Innovation Lab 302",
                "organizer": "CSE AI Society",
                "registration_deadline": today + timedelta(days=3),
                "capacity": 40,
            },
            {
                "title": "National Level Hackathon",
                "description": (
                    "CampusConnect's flagship 24-hour coding marathon bringing together developers, "
                    "designers, and problem-solvers from across the region. Tracks include FinTech, "
                    "EdTech, Sustainability, and Smart Campus Automation. Exciting prizes and internship interviews await."
                ),
                "category": "Hackathon",
                "event_date": today + timedelta(days=14),
                "event_time": "9:00 AM (24 Hours)",
                "venue": "Main Auditorium & Innovation Hub",
                "organizer": "Coding Club & Industry Cell",
                "registration_deadline": today + timedelta(days=10),
                "capacity": 120,
            },
            {
                "title": "Web Development Bootcamp",
                "description": (
                    "Master modern full-stack web development using React, REST APIs, and SQLite. "
                    "Participants will build, style, and deploy a complete portfolio application with "
                    "live code reviews from senior student engineers."
                ),
                "category": "Workshop",
                "event_date": today + timedelta(days=9),
                "event_time": "2:00 PM – 5:30 PM",
                "venue": "IT Seminar Hall, 2nd Floor",
                "organizer": "Web & Cloud Guild",
                "registration_deadline": today + timedelta(days=7),
                "capacity": 60,
            },
            {
                "title": "Cybersecurity Awareness Seminar",
                "description": (
                    "Learn how real-world web vulnerabilities happen and how engineers defend against them. "
                    "Topics include OWASP Top 10, phishing prevention, password security, JWT authentication, "
                    "and ethical hacking career pathways."
                ),
                "category": "Seminar",
                "event_date": today + timedelta(days=12),
                "event_time": "11:00 AM – 1:00 PM",
                "venue": "ECE Auditorium",
                "organizer": "Cyber Defense Chapter",
                "registration_deadline": today + timedelta(days=11),
                "capacity": 80,
            },
            {
                "title": "Robotics Competition",
                "description": (
                    "Put your autonomous bots to the test in our obstacle course and line-follower arena. "
                    "Open to teams of 2 to 4 students from all branches. Hardware safety briefings start "
                    "30 minutes before qualification rounds."
                ),
                "category": "Competition",
                "event_date": today + timedelta(days=21),
                "event_time": "10:30 AM – 5:00 PM",
                "venue": "Mechanical Engineering Quadrangle",
                "organizer": "Robotics & Mechatronics Club",
                "registration_deadline": today + timedelta(days=16),
                "capacity": 50,
            },
            {
                "title": "Technical Symposium",
                "description": (
                    "Annual inter-departmental symposium featuring paper presentations, technical quizzes, "
                    "poster showcases, and keynote talks from software architects and startup founders."
                ),
                "category": "Technical",
                "event_date": today + timedelta(days=28),
                "event_time": "9:30 AM – 4:30 PM",
                "venue": "Central Convention Centre",
                "organizer": "IEEE Student Branch",
                "registration_deadline": today + timedelta(days=22),
                "capacity": 150,
            },
            {
                "title": "Cultural Fest",
                "description": (
                    "Celebrate campus talent with live bands, contemporary dance battles, street theatre, "
                    "photography exhibitions, and food stalls across the open-air amphitheatre. "
                    "Free entry pass required via CampusConnect registration."
                ),
                "category": "Cultural",
                "event_date": today + timedelta(days=34),
                "event_time": "4:00 PM – 9:30 PM",
                "venue": "Open Air Amphitheatre",
                "organizer": "Student Cultural Council",
                "registration_deadline": today + timedelta(days=30),
                "capacity": 300,
            },
            {
                "title": "Startup Innovation Challenge",
                "description": (
                    "Pitch your product idea to a panel of angel investors, alumni founders, and incubation "
                    "mentors. Shortlisted teams receive workspace access, prototyping grants, and one-on-one "
                    "business model coaching."
                ),
                "category": "Startup",
                "event_date": today + timedelta(days=18),
                "event_time": "1:30 PM – 5:00 PM",
                "venue": "Entrepreneurship Cell Lounge",
                "organizer": "E-Cell & Incubation Centre",
                "registration_deadline": today + timedelta(days=15),
                "capacity": 35,
            },
            {
                "title": "UI/UX Design Sprint",
                "description": (
                    "Rapidly prototype a student-focused mobile interface in a single afternoon. "
                    "Learn visual hierarchy, spacing systems, accessibility fundamentals, and how to present "
                    "design rationale confidently in technical interviews."
                ),
                "category": "Workshop",
                "event_date": today + timedelta(days=2),
                "event_time": "3:00 PM – 6:00 PM",
                "venue": "Design Studio, Block C",
                "organizer": "Product Design Collective",
                "registration_deadline": today,
                "capacity": 5,  # Filled to 100% by seeded students so evaluators can test full-event state
            },
            {
                "title": "Open Source Orientation Day",
                "description": (
                    "A beginner-friendly walkthrough of Git, GitHub pull requests, issue triage, "
                    "and making your first meaningful open-source contribution. (Completed past event for archive view.)"
                ),
                "category": "Technical",
                "event_date": today - timedelta(days=10),
                "event_time": "2:00 PM – 4:00 PM",
                "venue": "Library Digital Commons",
                "organizer": "Open Source Club",
                "registration_deadline": today - timedelta(days=12),
                "capacity": 70,
            },
        ]

        event_map = {}
        for event_data in sample_events:
            event = Event.query.filter_by(title=event_data["title"]).first()
            if not event:
                event = Event(**event_data)
                db.session.add(event)
                db.session.flush()
            event_map[event.title] = event

        # 3. Seed realistic sample registrations (so dashboard & charts immediately have real data)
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
            (student_emails[0], "Open Source Orientation Day"),
            (student_emails[1], "AI and Machine Learning Workshop"),
            (student_emails[1], "Web Development Bootcamp"),
            (student_emails[1], "UI/UX Design Sprint"),
            (student_emails[2], "National Level Hackathon"),
            (student_emails[2], "Robotics Competition"),
            (student_emails[2], "UI/UX Design Sprint"),
            (student_emails[3], "Cultural Fest"),
            (student_emails[3], "Startup Innovation Challenge"),
            (student_emails[3], "UI/UX Design Sprint"),
            (student_emails[4], "Cybersecurity Awareness Seminar"),
            (student_emails[4], "Technical Symposium"),
            (student_emails[4], "UI/UX Design Sprint"),
            (student_emails[4], "AI and Machine Learning Workshop"),
            (student_emails[5], "UI/UX Design Sprint"),
            (student_emails[5], "Startup Innovation Challenge"),
        ]

        for email, title in seed_links:
            user = user_map.get(email)
            event = event_map.get(title)
            if not user or not event:
                continue
            exists = Registration.query.filter_by(
                user_id=user.id, event_id=event.id
            ).first()
            if not exists:
                db.session.add(
                    Registration(user_id=user.id, event_id=event.id, status="registered")
                )

        db.session.commit()

        print("Database initialized and seeded successfully.")
        print(f"Total users: {User.query.count()}")
        print(f"Total events: {Event.query.count()}")
        print(f"Total registrations: {Registration.query.count()}")
        print(f"Demo Admin login:   {admin_email}")
        print(f"Demo Student login: {student_email}")


if __name__ == "__main__":
    seed_database()
