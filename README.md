# CampusConnect — Smart Campus Event Management System

> **One Campus. Every Opportunity. One Platform.**

CampusConnect is a full-stack web application built for the **Varnio Developer Internship Assessment** (Deadline: **25 December 2026**). It replaces scattered WhatsApp forwards, posters, and emails with a single centralized platform where **students** discover and register for campus events and **administrators** manage events, participants, and capacity analytics.

---

## Features

### Student Portal
- **Secure Authentication**: Student registration, login, logout, password hashing (`Werkzeug`), and JWT session persistence.
- **Student Dashboard**: Welcome overview, total events, active registrations count, upcoming opportunities, recently added events, and interactive category breakdown.
- **Event Discovery**: Responsive card grid with live search, category pills, date filter, and Upcoming / Past / All timeframe toggle.
- **Event Details**: Full description, category, date, time, venue, organizer, registration deadline, live seat meter, and status badge.
- **Smart Registration**: One-click registration with automatic prevention of duplicates, full-capacity events, and past-deadline sign-ups, plus easy cancellation that frees the seat immediately.
- **My Registrations**: Track active and cancelled event passes, jump to event details, or cancel upcoming registrations.

### Admin Console
- **Role-Based Access Control**: Strictly protected admin routes on both the React frontend and Flask REST API (`403 Forbidden` for students).
- **Analytics Dashboard**: Total events, active vs. cancelled registrations, student count, seat utilization %, category engagement bars, capacity alerts (70%+ full), top events, and recent activity feed.
- **Event Management**: Create, edit, and delete events via validated modals with live capacity meters and search.
- **Participant Management**: View registered students across all events, filter by event/status/search, and export lists to CSV.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, JavaScript, HTML5, CSS3, React Router, Lucide React icons |
| Backend | Python 3, Flask, Flask-SQLAlchemy, Flask-Cors, PyJWT, python-dotenv, Werkzeug |
| Database | SQLite (`backend/instance/campusconnect.db`) |
| Tooling | VS Code, Git & GitHub |

---

## Project Structure

```text
CampusConnect/
├── backend/
│   ├── app.py                  # Flask application factory, CORS, blueprint registration
│   ├── config.py               # Environment-based configuration
│   ├── models.py               # SQLAlchemy models (User, Event, Registration)
│   ├── auth_utils.py           # JWT helpers & @token_required / @admin_required decorators
│   ├── seed.py                 # Database initialization & realistic sample data script
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── auth.py             # /api/auth/register, /login, /me
│   │   ├── events.py           # /api/events CRUD & filtering
│   │   ├── registrations.py    # /api/events/<id>/register, /my-registrations, DELETE
│   │   └── admin.py            # /api/admin/dashboard, /events, /registrations
│   ├── .env.example            # Template for local environment variables
│   └── requirements.txt        # Pinned Python dependencies
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js          # Dev proxy (/api -> http://127.0.0.1:5000)
│   └── src/
│       ├── components/         # AppShell, EventCard, CategoryBanner, Modals, StatCard, etc.
│       ├── context/            # AuthContext & ToastContext
│       ├── pages/              # Landing, Auth, Student Portal, and Admin Console pages
│       ├── services/api.js     # Centralized fetch wrapper with JWT headers
│       ├── utils/eventHelpers.js
│       ├── App.jsx
│       ├── App.css             # Dark charcoal + lime green design system
│       └── main.jsx
├── docs/
│   ├── CampusConnect_Presentation.html  # Interactive 7-slide deck (open in browser)
│   ├── PRESENTATION_OUTLINE.md          # Slide script & speaker notes
│   └── AI_USAGE_DECLARATION.md          # Transparent AI usage template
├── README.md
└── .gitignore
```

---

## Database Schema

1. **`users`** — `id`, `name`, `email` (unique), `password_hash`, `role` (`student` | `admin`), `created_at`
2. **`events`** — `id`, `title`, `description`, `category`, `event_date`, `event_time`, `venue`, `organizer`, `registration_deadline`, `capacity`, `image_url`, `created_at`
3. **`registrations`** — `id`, `user_id` (FK → `users.id`), `event_id` (FK → `events.id`), `registration_date`, `status` (`registered` | `cancelled`), with `UNIQUE(user_id, event_id)`

---

## How Frontend Communicates with Backend

1. React components call helper functions in `frontend/src/services/api.js` (e.g., `api.getEvents()`, `api.registerForEvent(id)`).
2. `api.js` attaches `Authorization: Bearer <JWT_TOKEN>` from `localStorage` and sends JSON requests to `/api/...`.
3. During development, `frontend/vite.config.js` proxies `/api/*` requests directly to Flask at `http://127.0.0.1:5000`.
4. Flask verifies the JWT (`auth_utils.py`), validates input and role permissions, queries/updates SQLite via SQLAlchemy, and returns structured JSON with proper HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`).
5. React updates state and renders live feedback or toast notifications.

---

## Setup & Run Instructions

### Prerequisites
- **Python 3.10+** (verified with Python 3.14.8)
- **Node.js 18+ and npm** (install from https://nodejs.org/ if not yet installed)

### 1. Backend Setup (Flask + SQLite)

```powershell
cd CampusConnect\backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment (PowerShell)
.\.venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Optional: copy .env.example to .env and set your own SECRET_KEY
Copy-Item .env.example .env

# Initialize database and insert 10 sample events + demo accounts
python seed.py

# Start Flask API server on http://127.0.0.1:5000
python app.py
```

> **Note (Windows):** If `python` triggers the Microsoft Store alias, replace `python` with the full path to your installed Python binary (for example, `C:\Users\<YourUser>\AppData\Local\Python\bin\python.exe`).

### 2. Frontend Setup (React + Vite)

Open a **second terminal**:

```powershell
cd CampusConnect\frontend

# Install npm packages
npm install

# Start Vite development server on http://localhost:5173
npm run dev
```

Open **`http://localhost:5173`** in your browser.

### 3. Production Build Check

```powershell
cd CampusConnect\frontend
npm run build
```

---

## Demo Accounts (Local Development Only)

The `seed.py` script creates these sample accounts strictly for local assessment testing. **Never reuse these credentials in production.** You can override them via `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD`, `DEMO_STUDENT_EMAIL`, and `DEMO_STUDENT_PASSWORD` in `backend/.env`.

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@campusconnect.edu` | `Admin@123` |
| Student | `student@campusconnect.edu` | `Student@123` |

---

## REST API Reference

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/register` | Public | Register a new student account |
| `POST` | `/api/auth/login` | Public | Log in and receive JWT token |
| `GET` | `/api/auth/me` | Auth | Get current authenticated user |
| `GET` | `/api/events` | Public | List events (`search`, `category`, `date`, `timeframe`) |
| `GET` | `/api/events/<id>` | Public | Get event details & live seat count |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/<id>` | Admin | Update an existing event |
| `DELETE` | `/api/events/<id>` | Admin | Delete an event (cascades registrations) |
| `POST` | `/api/events/<id>/register` | Auth | Register current user for an event |
| `GET` | `/api/my-registrations` | Auth | List current user's registrations |
| `DELETE` | `/api/registrations/<id>` | Owner/Admin | Cancel a registration and free the seat |
| `GET` | `/api/admin/dashboard` | Admin | Analytics summary, categories, alerts |
| `GET` | `/api/admin/events` | Admin | All events with live registration counts |
| `GET` | `/api/admin/registrations` | Admin | Filterable participant list across events |

---

## Assessment Deliverables

- **Working Source Code**: `backend/` + `frontend/`
- **7-Slide Presentation**:
  - Open [`docs/CampusConnect_Presentation.html`](docs/CampusConnect_Presentation.html) in any browser (use Arrow keys to navigate, `Ctrl+P` to save as PDF).
  - Full outline & speaker notes: [`docs/PRESENTATION_OUTLINE.md`](docs/PRESENTATION_OUTLINE.md)
- **AI Usage Declaration**: [`docs/AI_USAGE_DECLARATION.md`](docs/AI_USAGE_DECLARATION.md) (review and fill in all `[FILL IN]` sections before submitting).
