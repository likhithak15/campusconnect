"""Permanent automated regression & security test suite for CampusConnect.

Runs against an isolated temporary clone of campusconnect.db (never mutates demo data).

Usage:
    python backend/tests/test_regression.py
"""

import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from datetime import date, timedelta

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, BACKEND_DIR)


class CampusConnectRegressionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp_dir = tempfile.mkdtemp(prefix="cc_reg_")
        cls.test_db = os.path.join(cls.tmp_dir, "regression.db")
        src_db = os.path.join(BACKEND_DIR, "instance", "campusconnect.db")
        shutil.copy2(src_db, cls.test_db)

        os.environ["DATABASE_URL"] = f"sqlite:///{cls.test_db.replace(os.sep, '/')}"
        os.environ["SECRET_KEY"] = "regression-test-secret-key-at-least-32-chars"
        os.environ["FLASK_ENV"] = "development"
        os.environ["RATE_LIMIT_ENABLED"] = "1"

        from app import create_app
        from auth_utils import reset_rate_limiter
        from models import db

        cls.reset_rate_limiter = staticmethod(reset_rate_limiter)
        cls.db = db
        cls.app = create_app()
        cls.client = cls.app.test_client()

    @classmethod
    def tearDownClass(cls):
        with cls.app.app_context():
            cls.db.session.remove()
            cls.db.engine.dispose()
        shutil.rmtree(cls.tmp_dir, ignore_errors=True)

    def setUp(self):
        self.reset_rate_limiter()

    def login(self, email, password):
        r = self.client.post("/api/auth/login", json={"email": email, "password": password})
        self.assertEqual(r.status_code, 200, f"Login failed for {email}: {r.get_json()}")
        data = r.get_json()
        return {"Authorization": f"Bearer {data['token']}"}, data["user"], data["token"]

    def test_01_production_requires_secret_key(self):
        env = os.environ.copy()
        env["FLASK_ENV"] = "production"
        env["SECRET_KEY"] = ""
        env["RENDER"] = "true"
        proc = subprocess.run(
            [sys.executable, "-c", "import config"],
            cwd=BACKEND_DIR,
            env=env,
            capture_output=True,
            text=True,
        )
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("SECRET_KEY", proc.stderr)

    def test_02_public_clubs_hide_admin_email_and_membership_ids(self):
        r = self.client.get("/api/clubs")
        self.assertEqual(r.status_code, 200)
        clubs = r.get_json()["clubs"]
        self.assertGreater(len(clubs), 0)
        for club in clubs:
            self.assertIsNone(club["requested_by_email"])
            for admin in club["admins"]:
                self.assertNotIn("email", admin)
                self.assertNotIn("membership_id", admin)

        # Single club public detail also hides PII
        detail = self.client.get(f"/api/clubs/{clubs[0]['id']}").get_json()["club"]
        for admin in detail["admins"]:
            self.assertNotIn("email", admin)
            self.assertNotIn("membership_id", admin)

        # Super Admin endpoint DOES include private admin info
        sa_hdr, _, _ = self.login("admin@campusconnect.edu", "Admin@123")
        admin_clubs = self.client.get("/api/admin/clubs", headers=sa_hdr).get_json()["clubs"]
        has_email = any("email" in a for c in admin_clubs for a in c["admins"])
        self.assertTrue(has_email)

    def test_03_malformed_json_returns_400_not_500(self):
        sa_hdr, _, _ = self.login("admin@campusconnect.edu", "Admin@123")

        r = self.client.post("/api/events", headers=sa_hdr, json={
            "title": None,
            "description": 12345,
            "capacity": "abc",
        })
        self.assertEqual(r.status_code, 400)

        r = self.client.post("/api/admin/clubs", headers=sa_hdr, json={
            "club_name": "Bad Admin ID Club",
            "description": "Valid description for testing bad integer handling.",
            "category": "Technical",
            "admin_user_id": "not-an-int",
        })
        self.assertEqual(r.status_code, 400)

        clubs = self.client.get("/api/admin/clubs", headers=sa_hdr).get_json()["clubs"]
        r = self.client.post(f"/api/admin/clubs/{clubs[0]['id']}/assign-admin", headers=sa_hdr, json={
            "user_id": "xyz",
        })
        self.assertEqual(r.status_code, 400)

    def test_04_rate_limiting_blocks_brute_force(self):
        statuses = []
        for _ in range(17):
            r = self.client.post("/api/auth/login", json={
                "email": "nobody@campusconnect.edu",
                "password": "wrong",
            })
            statuses.append(r.status_code)
        self.assertIn(429, statuses)

    def test_05_password_change_revokes_previous_jwt(self):
        email = "revocation.test@campusconnect.edu"
        r = self.client.post("/api/auth/register", json={
            "name": "Revoke Tester",
            "email": email,
            "password": "Password@1",
        })
        self.assertEqual(r.status_code, 201)
        old_token = r.get_json()["token"]
        old_hdr = {"Authorization": f"Bearer {old_token}"}

        self.assertEqual(self.client.get("/api/auth/me", headers=old_hdr).status_code, 200)

        pw_res = self.client.put("/api/auth/password", headers=old_hdr, json={
            "current_password": "Password@1",
            "new_password": "Password@2",
        })
        self.assertEqual(pw_res.status_code, 200)
        new_token = pw_res.get_json()["token"]
        new_hdr = {"Authorization": f"Bearer {new_token}"}

        # Old JWT MUST now be rejected with 401
        self.assertEqual(self.client.get("/api/auth/me", headers=old_hdr).status_code, 401)
        # New JWT returned by endpoint works immediately
        self.assertEqual(self.client.get("/api/auth/me", headers=new_hdr).status_code, 200)

    def test_06_status_transition_and_orphan_club_admin_guards(self):
        sa_hdr, _, _ = self.login("admin@campusconnect.edu", "Admin@123")
        ca_coding_hdr, ca_coding, _ = self.login("coding.admin@campusconnect.edu", "Club@123")
        coding_club_id = ca_coding["managed_clubs"][0]["id"]

        # Create a pending event
        today = date.today()
        r = self.client.post("/api/events", headers=ca_coding_hdr, json={
            "title": "Status Guard Pending Event",
            "description": "Testing that pending events cannot be marked completed.",
            "category": "Technical",
            "event_date": (today + timedelta(days=25)).isoformat(),
            "event_time": "10:00 AM",
            "venue": "Lab 1",
            "organizer": "Coding Club",
            "registration_deadline": (today + timedelta(days=20)).isoformat(),
            "capacity": 10,
            "club_id": coding_club_id,
        })
        self.assertEqual(r.status_code, 201)
        pending_id = r.get_json()["event"]["id"]

        # Cannot mark pending event as completed or active
        r = self.client.patch(
            f"/api/club-admin/events/{pending_id}/status",
            headers=ca_coding_hdr,
            json={"event_status": "completed"},
        )
        self.assertEqual(r.status_code, 400)

        # Cannot promote unassigned student directly to club_admin
        _, st_user, _ = self.login("vikram.patel@campusconnect.edu", "Student@123")
        r = self.client.put(
            f"/api/admin/users/{st_user['id']}/role",
            headers=sa_hdr,
            json={"role": "club_admin"},
        )
        self.assertEqual(r.status_code, 400)

    def test_07_cross_club_isolation_and_csv_export(self):
        sa_hdr, _, _ = self.login("admin@campusconnect.edu", "Admin@123")
        ca_coding_hdr, ca_coding, _ = self.login("coding.admin@campusconnect.edu", "Club@123")
        ca_robotics_hdr, ca_robotics, _ = self.login("robotics.admin@campusconnect.edu", "Club@123")
        robotics_club_id = ca_robotics["managed_clubs"][0]["id"]

        # Cross-club access blocked with 403
        self.assertEqual(
            self.client.get(f"/api/club-admin/dashboard?club_id={robotics_club_id}", headers=ca_coding_hdr).status_code,
            403,
        )
        self.assertEqual(
            self.client.get(f"/api/club-admin/registrations/export?club_id={robotics_club_id}", headers=ca_coding_hdr).status_code,
            403,
        )

        # Valid CSV exports work via shared helper
        club_csv = self.client.get("/api/club-admin/registrations/export", headers=ca_coding_hdr)
        self.assertEqual(club_csv.status_code, 200)
        self.assertIn("text/csv", club_csv.content_type)
        self.assertIn("Registration ID", club_csv.get_data(as_text=True))

        sa_csv = self.client.get("/api/admin/registrations/export", headers=sa_hdr)
        self.assertEqual(sa_csv.status_code, 200)
        self.assertIn("text/csv", sa_csv.content_type)

    def test_08_atomic_capacity_duplicate_cancel_and_reregister(self):
        sa_hdr, _, _ = self.login("admin@campusconnect.edu", "Admin@123")
        st1_hdr, _, _ = self.login("student@campusconnect.edu", "Student@123")
        st2_hdr, _, _ = self.login("ananya.reddy@campusconnect.edu", "Student@123")

        today = date.today()
        r = self.client.post("/api/events", headers=sa_hdr, json={
            "title": "Single Seat Capacity Test",
            "description": "Event with exactly one seat to verify atomic locking.",
            "category": "Workshop",
            "event_date": (today + timedelta(days=30)).isoformat(),
            "event_time": "11:00 AM",
            "venue": "Room 101",
            "organizer": "CampusConnect",
            "registration_deadline": (today + timedelta(days=28)).isoformat(),
            "capacity": 1,
            "approval_status": "approved",
        })
        self.assertEqual(r.status_code, 201)
        ev_id = r.get_json()["event"]["id"]

        r1 = self.client.post(f"/api/events/{ev_id}/register", headers=st1_hdr)
        self.assertEqual(r1.status_code, 201)
        reg_id = r1.get_json()["registration"]["id"]

        # Duplicate blocked
        self.assertEqual(self.client.post(f"/api/events/{ev_id}/register", headers=st1_hdr).status_code, 409)
        # Capacity blocked
        self.assertEqual(self.client.post(f"/api/events/{ev_id}/register", headers=st2_hdr).status_code, 409)
        # Cancel frees seat
        self.assertEqual(self.client.delete(f"/api/registrations/{reg_id}", headers=st1_hdr).status_code, 200)
        # Re-register works
        self.assertEqual(self.client.post(f"/api/events/{ev_id}/register", headers=st1_hdr).status_code, 201)


if __name__ == "__main__":
    unittest.main(verbosity=2)
