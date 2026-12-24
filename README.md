# CampusConnect — Centralized Multi-Club Campus Event Management Platform

**One Campus. Every Club. One Platform.**

CampusConnect is a full-stack multi-club campus event management system built with **React 18, Vite 6, Flask, SQLAlchemy, PyJWT, and SQLite**. It enables college administrators, individual club administrators, and students to collaborate securely on one unified platform.

---

## 1. Roles & Capabilities

### Super Admin (`super_admin`) — College Administrator
- College-wide dashboard (students, approved clubs, events, registrations, pending club requests, pending event approvals, club-wise overview, category engagement, capacity alerts).
- Create, edit, deactivate, or delete college clubs.
- Assign or remove Club Admins for specific clubs.
- Approve or reject student-submitted club creation requests (approving auto-promotes the requester to `club_admin`).
- Review, approve, or reject events submitted by Club Admins (with mandatory rejection reason).
- Manage all users and roles (prevents self-demotion).
- Monitor registrations across all clubs and export CSVs.

### Club Admin (`club_admin`) — Individual Club Administrator
- Dedicated club-scoped workspace (supports managing multiple assigned clubs via a switcher).
- Edit own club profile (description, logo URL, contact email & phone).
- Create events → automatically enter `pending` approval status.
- Edit rejected events (viewing the Super Admin's rejection reason) and resubmit for approval.
- Manage event operational status (`active`, `completed`, `cancelled`).
- View registrations and export CSV **exclusively for their own club's events**.
- **Security Guarantee:** Backend strictly verifies club ownership on every endpoint — a Club Admin can never view, edit, delete, or export another club's data (`403 Forbidden`).

### Student (`student`) — General User
- One account for all approved clubs and events.
- Browse the public club directory and filter events by club, category, keyword, date, or upcoming/past.
- Register for approved events with live seat counts, duplicate prevention, deadline checks, and instant cancellation.
- Submit a request to register a new club and track approval status.
- Manage profile name and password.

---

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, React Router DOM 6, Lucide React, JavaScript (ES Modules), Vanilla CSS3 (Dark Navy + Cyan & Purple theme) |
| **Backend** | Python, Flask 3.1, Flask-SQLAlchemy, SQLAlchemy 2.1, Flask-CORS, python-dotenv, Gunicorn |
| **Database** | SQLite (with `PRAGMA foreign_keys=ON`; also supports PostgreSQL via `DATABASE_URL`) |
| **Auth & Security** | PyJWT (`HS256`), Werkzeug password hashing, server-side role & club-ownership guards, CSV formula-injection sanitization |
| **Deployment** | Vercel (frontend SPA rewrite via `frontend/vercel.json`) · Render (backend via `gunicorn app:app`) |

---

## 3. Database Architecture & Safe Migration

Tables in `backend/models.py`:
- **`users`** — `id`, `name`, `email` (unique), `password_hash`, `role` (`super_admin` | `club_admin` | `student`), `created_at`
- **`clubs`** — `id`, `club_name` (unique), `description`, `category`, `logo`, `contact_email`, `contact_phone`, `status` (`pending` | `approved` | `rejected` | `inactive`), `rejection_reason`, `requested_by`, `approved_by`, `created_at`
- **`club_memberships`** — `id`, `user_id`, `club_id`, `club_role` (`club_admin` | `member`), `membership_status`, `created_at`, `UNIQUE(user_id, club_id)`
- **`events`** — existing columns plus `club_id`, `created_by`, `approval_status` (`pending` | `approved` | `rejected`), `rejection_reason`, `event_status` (`active` | `cancelled` | `completed`)
- **`registrations`** — `id`, `user_id`, `event_id`, `registration_date`, `status` (`registered` | `cancelled`), `UNIQUE(user_id, event_id)`

Safe, idempotent schema updates live in `backend/migrations.py` and run automatically on app startup without dropping existing tables or data. Legacy `admin` users are safely upgraded to `super_admin`.

---

## 4. Key REST API Endpoints

- **Auth (`/api/auth`):** `POST /register`, `POST /login`, `GET /me`, `PUT /profile`, `PUT /password`
- **Clubs (`/api/clubs`):** `GET ""` (approved public), `GET /:id`, `POST /request`, `GET /my-requests`, `GET /my-club`, `PUT /:id`
- **Events (`/api/events`):** `GET ""` (approved only; filters: `search`, `category`, `club_id`, `date`, `timeframe`), `GET /:id`, `POST ""`, `PUT /:id`, `DELETE /:id`
- **Registrations (`/api`):** `POST /events/:id/register`, `GET /my-registrations`, `DELETE /registrations/:id`
- **Club Admin (`/api/club-admin`, strictly club-scoped):** `GET /dashboard`, `GET /events`, `PATCH /events/:id/status`, `POST /events/:id/resubmit`, `GET /registrations`, `GET /registrations/export`
- **Super Admin (`/api/admin`, `super_admin` only):** `GET /dashboard`, `GET/POST/PUT/DELETE /clubs`, `POST /clubs/:id/review`, `POST /clubs/:id/assign-admin`, `DELETE /clubs/:id/admins/:user_id`, `GET /events`, `POST /events/:id/review`, `GET /users`, `PUT /users/:id/role`, `GET /registrations`, `GET /registrations/export`

---

## 5. Running Locally

### Backend
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python seed.py    # runs safe migration + seeds clubs, admins, pending/rejected demo items
python app.py     # http://127.0.0.1:5000
```

### Frontend
```powershell
cd frontend
npm install
npm run dev       # http://localhost:5173 (proxies /api to port 5000)
```

### Demo Accounts (Seeded Locally)
| Role | Email | Password |
|---|---|---|
| Super Admin | `admin@campusconnect.edu` | `Admin@123` |
| Club Admin (Coding Club) | `coding.admin@campusconnect.edu` | `Club@123` |
| Club Admin (Robotics Club) | `robotics.admin@campusconnect.edu` | `Club@123` |
| Club Admin (GDSC) | `gdsc.admin@campusconnect.edu` | `Club@123` |
| Club Admin (Photo/Dance/Music) | `cultural.admin@campusconnect.edu` | `Club@123` |
| Club Admin (E-Cell/Literary) | `ecell.admin@campusconnect.edu` | `Club@123` |
| Student | `student@campusconnect.edu` | `Student@123` |

---

## 6. Deployment Guide (Vercel + Render)

### Backend on Render
- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `gunicorn app:app`
- **Environment Variables:**
  - `FLASK_ENV=production` and `FLASK_DEBUG=0`
  - `SECRET_KEY` — long random string (**mandatory** — app refuses to boot in production without it)
  - `CORS_ORIGINS` — your Vercel URL (e.g., `https://campusconnect.vercel.app`, comma-separated if multiple)
  - `RATE_LIMIT_ENABLED=1` — enables sliding-window auth rate limiting (use Redis/Flask-Limiter if scaling beyond 1 instance)
  - `DATABASE_URL` —
    - *Option A (Recommended for production):* Attach a Render PostgreSQL database and paste its URL (`postgres://` is auto-normalized to `postgresql://`).
    - *Option B (SQLite persistence):* Attach a Render Persistent Disk mounted at `/var/data` and set `DATABASE_URL=sqlite:////var/data/campusconnect.db` (otherwise Render's ephemeral disk resets SQLite on redeploy).
- Blueprint template: `render.yaml` and `backend/Procfile` are included at the repository root and `backend/`.
- Optional one-time seed in Render Shell: `python seed.py`

### Frontend on Vercel
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** Already configured via `frontend/vercel.json`.
- **Environment Variables:**
  - `VITE_API_BASE_URL` — your Render backend URL ending with `/api` (e.g., `https://campusconnect-api.onrender.com/api`)
  - Demo quick-fill buttons on `/login` are automatically **excluded** from production builds unless you explicitly set `VITE_ENABLE_DEMO_ACCOUNTS=true`.

### Automated Regression Tests
```powershell
.\backend\.venv\Scripts\python.exe backend\tests\test_regression.py
```

Never commit `.env`, database files, `SECRET_KEY`, or production credentials to Git.
