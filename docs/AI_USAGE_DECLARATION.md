# AI Usage Declaration — CampusConnect

**Project:** CampusConnect – Smart Campus Event Management System  
**Assessment:** Varnio Developer Internship Assessment  
**Submission Deadline:** 25 December 2026  
**Student Name:** `[FILL IN: Your Full Name]`  
**Date Completed:** `[FILL IN: Submission Date]`

> **Instructions for the Student:**  
> Before submitting, replace every `[FILL IN: ...]` placeholder with your genuine, verified experience. Do **not** submit any claim about work or testing that you did not personally perform.

---

## 1. AI Tools Used

- **Antigravity (AI Coding Assistant)** — used for project scaffolding, generating initial backend/frontend code, designing the CSS theme, writing the automated backend API test script, and drafting documentation templates.
- `[FILL IN: List any other AI tools you used, e.g., ChatGPT, GitHub Copilot, Gemini web, or write "None"]`

---

## 2. What AI Generated

During development, the AI assistant generated:
1. **Backend (`backend/`)**: Flask app structure (`app.py`, `config.py`), SQLAlchemy models (`models.py`), JWT helpers (`auth_utils.py`), REST route blueprints (`routes/auth.py`, `routes/events.py`, `routes/registrations.py`, `routes/admin.py`), and sample seed script (`seed.py`).
2. **Frontend (`frontend/`)**: Vite/React configuration, centralized API service (`services/api.js`), auth & toast contexts, reusable UI components (`AppShell`, `EventCard`, `CategoryBanner`, modals), all student and admin pages, and the dark charcoal + lime green design system (`App.css`).
3. **Automated Backend Verification**: A test script covering 44 API, RBAC, validation, and SQLite persistence checks.
4. **Documentation Drafts**: Initial `README.md`, 7-slide presentation outline (`docs/PRESENTATION_OUTLINE.md`), HTML slide deck (`docs/CampusConnect_Presentation.html`), and this AI declaration template.

---

## 3. What I Personally Modified, Tested, and Implemented

> **[VERIFY & FILL IN YOURSELF — Describe only what you actually did:]**

- Environment setup on my local machine (installing Node.js if needed, creating/running the venv, launching both servers): `[FILL IN]`
- UI/content customizations I personally made (e.g., adjusting copy, adding custom event images, tweaking colors, replacing slide placeholders with real screenshots): `[FILL IN]`
- End-to-end manual testing I personally ran in the browser:
  - `[ ]` Registered a new student account and logged in/out
  - `[ ]` Searched events, filtered by category, date, and upcoming/past
  - `[ ]` Registered for an event, checked duplicate block, cancelled, and verified seat count updated
  - `[ ]` Logged in as admin, created/edited/deleted an event, inspected registrations, and exported CSV
  - `[ ]` Confirmed student accounts cannot access `/admin` routes
- Code review & understanding: `[FILL IN: Briefly explain which files you studied so you can walk evaluators through them]`

---

## 4. One Technical Issue Encountered

> **Real issue observed during initial build (you may keep this if you verify it, or replace it with your own):**

- **PowerShell Quote-Escaping & Environment Alias Issue on Windows**:
  - Running `python --version` in PowerShell invoked the Windows Store stub instead of the installed Python 3.14 interpreter (`C:\Users\<User>\AppData\Local\Python\bin\python.exe`), and an inline `python -c "..."` API test script hit a syntax error due to nested quote escaping in PowerShell.
  - Additionally, **Node.js / npm** was not installed in PATH at scaffold time, so the frontend build (`npm install` / `npm run build`) could not be executed until Node.js LTS is installed locally.
- `[FILL IN: Optionally describe an additional UI/runtime issue you encountered and fixed during your own browser testing]`

---

## 5. How That Issue Was Resolved

- Invoked the real Python executable directly and isolated backend dependencies inside a dedicated virtual environment (`backend\.venv`).
- Moved the automated backend test suite into a standalone Python file (`test_api.py`) rather than an inline PowerShell string, which then ran cleanly and passed all **44 checks** (auth, RBAC `403`, duplicate `409`, capacity `409`, cancellation seat release, re-registration reactivation, and cascade delete).
- `[FILL IN: Confirm how you installed Node.js, ran npm install && npm run dev / npm run build, and verified the full UI in your browser]`

---

## Integrity Confirmation

I confirm that this declaration accurately reflects the AI assistance used and the work I personally reviewed, modified, and verified.

**Signature:** `[FILL IN: Your Name]`  
**Date:** `[FILL IN: Date]`
