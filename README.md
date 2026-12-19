# 🌿 CampusConnect
### Discover. Connect. Participate. Grow.

**CampusConnect** is an intelligent campus event discovery and management platform designed to bring students, events, workshops, hackathons and campus opportunities together in one centralized digital ecosystem.

It simplifies event discovery, streamlines registrations and helps students stay connected with everything happening on their campus.

---

## ✨ About the Project

College students often miss valuable opportunities because event announcements are scattered across WhatsApp groups, notice boards, emails and different platforms.

CampusConnect aims to solve this problem by providing a centralized platform where students can discover upcoming events, register for activities and manage their participation.

The platform also provides administrators with tools to manage events, monitor registrations and understand student engagement.

## 🎯 Key Features

### 👩‍🎓 Student Features

- **Student Authentication:** Secure student registration and login.
- **Event Discovery:** Explore campus events in one place.
- **Smart Search:** Search and filter events based on categories and other available criteria.
- **Event Registration:** Register for events through the platform.
- **Registration Management:** View personal event registrations.
- **Personalized Experience:** Discover events based on student interests.

### 🛠️ Administrative Features

- Create and manage campus events.
- Update event information.
- Monitor student registrations.
- Manage event availability.
- View event and registration information.

### 🚀 Innovative Features

- Smart event recommendations based on student interests.
- Campus event discovery and trending activities.
- Event capacity and seat availability management.
- Personalized campus experience.
- Student engagement insights.

*Note: Advanced features should be documented as completed only after they have been implemented and tested.*

---

## 🧰 Technology Stack

| Category | Technology |
|---|---|
| Frontend | React.js |
| Development Server | Vite |
| Programming Language | JavaScript |
| Backend | Python Flask |
| Database | SQLite |
| API Communication | REST APIs |
| Styling | HTML5, CSS3 |
| Version Control | Git & GitHub |
| Development Environment | VS Code |

### Why These Technologies?

- **React.js:** Helps create reusable, interactive and dynamic user interfaces.
- **Vite:** Provides a fast development environment and optimized production builds.
- **Python Flask:** Handles backend logic, authentication and API requests.
- **SQLite:** Provides lightweight relational database storage.
- **REST APIs:** Enable communication between the frontend and backend.

---

## 🏗️ Project Architecture

CampusConnect follows a frontend-backend architecture.

```text
              STUDENT / ADMIN
                     |
                     |
              REACT FRONTEND
                  (Vite)
                     |
                     |
                 REST APIs
                     |
                     |
              PYTHON FLASK
                  BACKEND
                     |
                     |
                SQLITE DB
                     |
                     |
            DATA & APPLICATION
                  LOGIC
```

---

## 📂 Project Structure

```text
CampusConnect/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   │
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── routes/
│   ├── services/
│   ├── app.py
│   ├── models.py
│   ├── config.py
│   └── requirements.txt
│
├── README.md
└── .gitignore
```

*The structure above describes the intended organization. Adjust it to match the actual files in your repository.*

---

## ⚙️ Installation and Setup

Follow these steps to run CampusConnect locally.

### Prerequisites

Install the following:

- [Node.js (LTS)](https://nodejs.org/)
- [Python](https://www.python.org/downloads/)
- [Git](https://git-scm.com/)
- Visual Studio Code

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Navigate into the project:

```bash
cd CampusConnect
```

### 2. Frontend Setup

Open a terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

### 3. Backend Setup

Open another terminal:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```bash
pip install -r requirements.txt
```

Start the Flask application using the entry point configured in your project. For example:

```bash
python app.py
```

The backend will run at the address configured in the application, commonly:

```text
http://127.0.0.1:5000
```

Keep both frontend and backend servers running while using the application.

---

## 🗄️ Database

CampusConnect uses SQLite for persistent data storage.

The database is designed to manage information such as:

- Student accounts.
- Event information.
- Event registrations.
- Student interests.
- Saved events.

Database initialization should be performed using the project's database initialization or seed script, if provided.

---

## 🔐 Security

Security considerations include:

- Password hashing.
- Input validation.
- Authentication and authorization.
- Role-based access control.
- Duplicate registration prevention.
- Protected administrative operations.

Never commit passwords, secret keys, database credentials or private environment files to GitHub.

---

## 🧪 Testing

The application should be tested for:

- Student registration and login.
- Event searching and filtering.
- Event registration.
- Duplicate registration prevention.
- Event cancellation.
- Seat availability.
- Administrative access restrictions.
- Event management.
- Database persistence.

Only mark individual test cases as completed after successfully verifying them.

---

## 🔮 Future Enhancements

Potential improvements include:

- Advanced machine-learning-based event recommendations.
- QR-based digital event passes.
- Automated event reminders.
- Advanced student engagement analytics.
- Event waitlist management.
- Event scheduling conflict detection.
- Mobile application integration.

---

## 🤖 AI-Assisted Development

AI coding assistants were used as development-support tools during the creation of CampusConnect.

They assisted with activities such as:
- Project planning and architecture suggestions.
- Code generation and implementation support.
- Debugging and troubleshooting.
- UI/UX improvement suggestions.
- Technical explanations and documentation.

The generated code was reviewed and tested as part of the development process. Specific tool contributions and personal modifications are documented separately in the AI Usage Declaration.

---

## 👩‍💻 Developer

**Likhitha Kottakota**

B.Tech – Electronics and Communication Engineering

Interested in Software Development, Web Technologies and Artificial Intelligence.

GitHub: [@likhithak15](https://github.com/likhithak15)

---

## 💚 Project Vision

CampusConnect aims to make campus life more connected, organized and opportunity-driven.

**One platform. Every opportunity. A more connected campus.**


