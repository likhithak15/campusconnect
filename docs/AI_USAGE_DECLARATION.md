# AI Usage Declaration — CampusConnect

## 1. AI Tools Used

The following AI tools were used as development assistants during the implementation of CampusConnect:

- **Antigravity (AI Coding Assistant):** Used for project scaffolding, generating and improving frontend and backend code, implementing application features, designing the user interface, debugging, writing automated backend test scripts, and preparing technical documentation.
- **ChatGPT (OpenAI):** Used for understanding technical concepts, planning application architecture, improving prompts, debugging development issues, reviewing code explanations, preparing documentation, and structuring the project presentation.

AI tools were used as development aids. The generated outputs were reviewed, integrated, and tested as part of the project development process.

---

## 2. How AI Tools Supported the Development

AI tools were used as supporting resources during the development of CampusConnect. They helped me understand technical concepts, explore implementation approaches, troubleshoot errors, and improve the application.

The assistance included:

- **Project Planning:** Exploring the application architecture, identifying suitable technologies, and organizing the development workflow.
- **Frontend Development:** Getting assistance with React components, UI improvements, styling, and responsive layouts.
- **Backend Development:** Getting guidance on Flask routes, database models, authentication, and REST API implementation.
- **Feature Development:** Receiving implementation suggestions for student event management, club administration, event approval, and registration workflows.
- **Debugging:** Understanding errors, investigating unexpected application behavior, and exploring possible solutions.
- **Testing:** Preparing test scenarios and understanding automated backend test results.
- **Documentation:** Getting assistance with organizing technical documentation and presentation content.

AI-generated suggestions and code were used as development assistance and were reviewed and integrated into the project.

## 3. My Personal Contributions and Responsibilities

I was actively involved in planning, developing, configuring, and preparing CampusConnect for demonstration.

### Project Planning and Design
- Identified the need for a centralized campus event management platform.
- Developed the concept of bringing multiple college clubs and their events into one platform.
- Defined the three user roles: Student, Club Admin, and Super Admin.
- Planned the club request, club approval, event submission, and event approval workflows.
- Selected and worked with the technologies used in the application.

### Application Development
- Worked on frontend and backend integration.
- Configured the application structure and development environment.
- Worked on implementing and refining the different user workflows.
- Reviewed the application interface and made improvements to the overall user experience.
- Worked on understanding authentication, authorization, database operations, and API communication.

### Testing and Debugging
- Ran the application locally and in the deployed environment.
- Checked the major student and administrator workflows.
- Investigated application errors and worked on resolving development issues.
- Reviewed backend automated test results.
- Checked the behavior of registration, cancellation, role-based access, and event management functionality.

### Deployment and Project Management
- Maintained the source code using Git and GitHub.
- Managed project updates and repository synchronization.
- Deployed the frontend through Vercel.
- Deployed the backend through Render.
- Prepared the README, technical documentation, and project presentation.

Through this project, I gained practical experience in full-stack application development, database management, REST API integration, authentication, deployment, debugging, and software project development.

## 4. Technical Challenges Encountered

During development, I encountered several technical challenges.

### Challenge 1: Database Migration and Role Management

The initial application structure required an upgrade to support three distinct roles: Student, Club Admin, and Super Admin.

This required changes to the database structure and role-management logic while preserving existing data.

### Challenge 2: Multi-Club Data Isolation

Since multiple clubs operate within the same platform, it was important to ensure that each Club Admin could manage only their assigned club.

This required server-side ownership validation and authorization checks to prevent unauthorized access to other clubs' information.

### Challenge 3: Event Registration and Seat Management

The application needed to prevent duplicate registrations and registrations beyond an event's available capacity.

Registration cancellation and re-registration also needed to be handled correctly.

### Challenge 4: Frontend Form State Management

Some frontend forms experienced unwanted resetting behavior because of React state and effect dependencies.

This required reviewing component state management and stabilizing dependencies.

### Challenge 5: Local Environment and Deployment

During development, I encountered Windows PowerShell command-execution issues, Python environment configuration problems, and deployment configuration challenges.

I also had to understand the differences between local development environments and cloud deployment environments.

---

## 5. How These Challenges Were Addressed

- Updated database migration logic to support the additional user roles while preserving existing records.
- Implemented server-side club ownership checks to enforce multi-club data isolation.
- Improved event registration validation to prevent duplicate registrations and overbooking.
- Reviewed registration cancellation and re-registration behavior.
- Improved React form state management to prevent unwanted resets.
- Configured the Python virtual environment and backend dependencies.
- Worked with Node.js and npm to execute the React application.
- Configured frontend and backend deployment using Vercel and Render.
- Reviewed automated API test results and used debugging to resolve development issues.

The backend automated test suite was used to verify important areas such as authentication, role-based access, duplicate registration prevention, capacity validation, cancellation, and database operations.

---

## 6. Future Improvements

Potential improvements identified for future development include:

- QR-code-based event check-in.
- Email notifications and event reminders.
- Waitlist management for fully booked events.
- Student club membership requests.
- Event calendar integration.
- Password recovery and email verification.
- Advanced analytics for club administrators.
- Improved automated frontend testing.
- Enhanced audit logging and monitoring.

These improvements can further increase the platform's usability, scalability, and reliability.

---

## 7. Integrity Confirmation

I confirm that AI tools were used as development assistants during the creation of CampusConnect.

I have disclosed the AI tools used and the areas where AI assistance contributed to the project. I also participated in project configuration, feature planning, customization, debugging, testing, deployment, and documentation.

I take responsibility for the submitted project and for explaining its architecture, implementation, functionality, and technical decisions during evaluation.

**Name:** Likhitha Kottakota

**Project:** CampusConnect – Multi-Club Campus Event Management Platform

**Date:** 25 December 2026
