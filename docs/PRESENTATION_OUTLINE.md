# CampusConnect — Multi-Club Platform Presentation Outline (7 Slides)

## Slide 1: Project Title & Overview
- **Title:** CampusConnect — Centralized Multi-Club Campus Event Management Platform
- **Tagline:** *One Campus. Every Club. One Platform.*
- **Stack:** React 18, Vite 6, Flask 3.1, SQLAlchemy 2.1, PyJWT, SQLite (PostgreSQL-ready on Render)

## Slide 2: Problem Statement
- Announcements scattered across WhatsApp groups, posters, and spreadsheets.
- Duplicate registrations, overbooked workshops, and missed deadlines.
- No centralized oversight for college administrators or isolated tooling for individual clubs.

## Slide 3: Solution — Three Role-Based Workspaces
- **Super Admin (College Admin):** Club CRUD, club request review, Club Admin assignment, event approval queue, user/role management, college-wide analytics, CSV export.
- **Club Admin:** Dedicated club workspace, event submission/editing/resubmission, rejection feedback view, operational status control, private club-scoped registrations & CSV export.
- **Student:** Single account to explore approved clubs & events, filter by club/category/date, live seat counts, one-click registration & cancellation, request new clubs.

## Slide 4: Architecture & Security Hardening
- **Backend:** Flask Blueprints (`auth`, `clubs`, `events`, `registrations`, `club_admin`, `admin`) + SQLAlchemy ORM + safe idempotent `migrations.py`.
- **Security Controls:**
  - Mandatory `SECRET_KEY` in production (`FLASK_ENV=production` / `RENDER=true`).
  - `token_version` JWT revocation on password change.
  - Per-IP sliding-window rate limiting on `/api/auth/login` and `/api/auth/register`.
  - Strict server-side club ownership checks (`403 Forbidden` on cross-club access).
  - Public club responses strip admin emails and internal membership IDs.
  - Concurrency-safe seat capacity locking (`BEGIN IMMEDIATE` / `SELECT ... FOR UPDATE`).
  - CSV formula-injection neutralization and DB `CheckConstraint`s.

## Slide 5: Event Approval & Club Lifecycle Workflows
- Club Rep requests club (`pending`) → Super Admin approves/rejects → Approving promotes requester to `club_admin`.
- Club Admin creates event (`pending`) → Super Admin approves or rejects with reason → Rejected event shows reason → Club Admin edits & resubmits → Approved events appear to students.

## Slide 6: Testing & Verification
- Automated regression suite: `backend/tests/test_regression.py` covering auth, rate limiting, JWT revocation, PII hiding, malformed JSON handling, strict RBAC, cross-club `403` isolation, concurrency-safe capacity checks, status transitions, and CSV export.
- Production build verified via `vite build` with dark navy + cyan/purple design system.

## Slide 7: Deployment & Future Roadmap
- **Deployment:** Frontend on Vercel (`frontend/vercel.json`) · Backend on Render (`render.yaml`, `backend/Procfile`, `gunicorn app:app`).
- **Future Enhancements:** Student self-join club memberships, SMTP email notifications, image file uploads, forgot-password flow, Redis-backed rate limiting.
