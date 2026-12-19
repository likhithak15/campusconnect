import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import StudentDashboard from './pages/StudentDashboard';
import EventsPage from './pages/EventsPage';
import EventDetailPage from './pages/EventDetailPage';
import MyRegistrationsPage from './pages/MyRegistrationsPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminEventsPage from './pages/AdminEventsPage';
import AdminRegistrationsPage from './pages/AdminRegistrationsPage';

function WithShell({ children, requireAdmin = false }) {
  return (
    <ProtectedRoute requireAdmin={requireAdmin}>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Event Detail (accessible both publicly & when authenticated) */}
      <Route path="/events/:id" element={<EventDetailPage />} />

      {/* Student Portal Routes */}
      <Route
        path="/dashboard"
        element={
          <WithShell>
            <StudentDashboard />
          </WithShell>
        }
      />
      <Route
        path="/events"
        element={
          <WithShell>
            <EventsPage />
          </WithShell>
        }
      />
      <Route
        path="/my-registrations"
        element={
          <WithShell>
            <MyRegistrationsPage />
          </WithShell>
        }
      />

      {/* Admin Console Routes (strictly restricted to role === 'admin') */}
      <Route
        path="/admin"
        element={
          <WithShell requireAdmin>
            <AdminDashboard />
          </WithShell>
        }
      />
      <Route
        path="/admin/events"
        element={
          <WithShell requireAdmin>
            <AdminEventsPage />
          </WithShell>
        }
      />
      <Route
        path="/admin/registrations"
        element={
          <WithShell requireAdmin>
            <AdminRegistrationsPage />
          </WithShell>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
