# CampusConnect — 7-Slide Presentation Outline & Speaker Notes

> Open `docs/CampusConnect_Presentation.html` in a browser for the styled dark charcoal + lime green slide deck (Arrow keys to navigate, `Ctrl+P` → Save as PDF).

---

## Slide 1: Project Title & Overview
- **Title**: CampusConnect — Smart Campus Event Management System
- **Tagline**: *One Campus. Every Opportunity. One Platform.*
- **Metadata**: Varnio Developer Internship Assessment · Deadline: 25 December 2026 · Built by `[YOUR NAME]`
- **Speaker Notes**:
  "CampusConnect is a full-stack web application designed to centralize how college students discover, register for, and track campus events while giving administrators a dedicated console to manage events and monitor seat capacity."

---

## Slide 2: Problem Statement & Existing Challenges
- **Scattered Information**: Hackathons, workshops, and fests are buried across WhatsApp groups, posters, and email threads.
- **Missed Deadlines**: Students learn about events too late or cannot tell whether seats remain open.
- **Manual Tracking**: Organizers rely on spreadsheets and disconnected Google Forms, leading to duplicates and overbooking.
- **No Analytics**: Administrators lack a single view of category interest, attendance, or capacity alerts.
- **Speaker Notes**:
  "Every semester students miss valuable hackathons and workshops simply because announcements get lost in chat groups. Organizers face the opposite pain: manually checking duplicate form submissions and counting seats."

---

## Slide 3: Proposed Solution & Key Features
- **Student Portal**:
  - Centralized event discovery with search, category pills, date filter, and upcoming/past toggle
  - Live seat availability & deadline status on every event
  - One-click registration with duplicate prevention, full-capacity protection, and cancellation
  - Personal "My Registrations" tracker
- **Admin Console**:
  - Secure role-based admin access (`403` for students)
  - Full event CRUD (Create, Edit, Delete) with input validation
  - Analytics dashboard with category engagement bars and capacity alerts
  - Filterable participant directory with CSV export
- **Speaker Notes**:
  "CampusConnect solves both sides cleanly in one platform: a fast discovery and registration workflow for students, and a real-time management and analytics console for administrators."

---

## Slide 4: Technology Stack & Architecture
- **Frontend**: React 18, Vite, JavaScript, HTML5, CSS3 (custom design system), React Router, Lucide React
- **Backend**: Python, Flask, Flask-SQLAlchemy, Flask-Cors, PyJWT, Werkzeug
- **Database**: SQLite with normalized relational tables (`users`, `events`, `registrations`)
- **Request Flow**: `React Frontend` → `api.js (JWT Bearer)` → `Vite Proxy (/api)` → `Flask REST Blueprints` → `SQLAlchemy ORM` → `SQLite`
- **Security**: Hashed passwords, signed JWT tokens, server-side role guards, `UNIQUE(user_id, event_id)` constraint.
- **Speaker Notes**:
  "I intentionally chose a clean, lightweight stack with no unnecessary frameworks so the architecture is reliable, fast to run locally, and easy to maintain."

---

## Slide 5: Implementation Screenshots & Workflow
- **Add your real screenshots here before submission**:
  1. Landing Page / Student Dashboard
  2. Event Discovery with Search & Category Filters
  3. Event Details & Live Registration Status
  4. Admin Dashboard Analytics & Manage Events Table
- **End-to-End Student Flow**: Sign up / Log in → Browse & filter → View live seats → Register → Track / Cancel in My Registrations.
- **End-to-End Admin Flow**: Log in as Admin → Create/Edit event → Monitor capacity alerts → Filter participants → Export CSV.
- **Speaker Notes**:
  "Replace the screenshot placeholders on Slide 5 of the HTML deck with real screenshots captured from your running local app after completing `npm run dev`."

---

## Slide 6: Challenges Faced & How They Were Resolved
1. **Preventing Duplicate & Overbooked Registrations**:
   - *Fix*: Added both a database-level `UNIQUE(user_id, event_id)` constraint and server-side seat count/deadline checks returning `409 Conflict` / `400 Bad Request`.
2. **Re-registering After Cancellation**:
   - *Fix*: Instead of failing on the unique constraint, cancelling marks `status = 'cancelled'` (preserving history and freeing the seat), and re-registering reactivates that same row cleanly.
3. **Preventing Privilege Escalation**:
   - *Fix*: Public `/api/auth/register` ignores any incoming `role` field and always assigns `'student'`. Every admin endpoint uses `@admin_required`.
4. **Offline-Safe Visual Polish**:
   - *Fix*: Built custom category-specific SVG/gradient banners (`CategoryBanner.jsx`) with graceful fallback when no external `image_url` is set.
- **Speaker Notes**:
  "Also add one personal challenge you solved during your own local testing so evaluators hear your authentic debugging process."

---

## Slide 7: Future Improvements & Conclusion
- **Future Roadmap**:
  - Email/SMS reminders before deadlines and event start times
  - QR code e-tickets and attendance check-in scanner
  - Team registration mode for hackathons and competitions
  - PostgreSQL migration & cloud deployment for campus-wide scale
  - Calendar export (`.ics` / Google Calendar integration)
- **Conclusion**:
  - CampusConnect delivers a complete, tested, responsive, role-secured event management platform ready for real campus use.
  - **Thank you — Q&A!**
