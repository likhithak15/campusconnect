import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import EventsPage from './pages/EventsPage';
import EventDetailPage from './pages/EventDetailPage';
import ClubsPage from './pages/ClubsPage';
import ClubDetailPage from './pages/ClubDetailPage';
import ClubRequestsStudentPage from './pages/ClubRequestsStudentPage';
import SettingsPage from './pages/SettingsPage';

import StudentDashboard from './pages/StudentDashboard';
import MyRegistrationsPage from './pages/MyRegistrationsPage';

import ClubAdminDashboard from './pages/ClubAdminDashboard';
import ClubAdminMyClubPage from './pages/ClubAdminMyClubPage';
import ClubAdminEventsPage from './pages/ClubAdminEventsPage';
import ClubAdminRegistrationsPage from './pages/ClubAdminRegistrationsPage';
import ClubAdminAnalyticsPage from './pages/ClubAdminAnalyticsPage';

import AdminDashboard from './pages/AdminDashboard';
import AdminClubsPage from './pages/AdminClubsPage';
import AdminClubRequestsPage from './pages/AdminClubRequestsPage';
import AdminEventApprovalsPage from './pages/AdminEventApprovalsPage';
import AdminEventsPage from './pages/AdminEventsPage';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminRegistrationsPage from './pages/AdminRegistrationsPage';
import AdminAnalyticsPage from './pages/AdminAnalyticsPage';

function WithShell({ children, allowedRoles = null }) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public Discovery Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/events" element={<EventsPage />} />
      <Route path="/events/:id" element={<EventDetailPage />} />
      <Route path="/clubs" element={<ClubsPage />} />
      <Route path="/clubs/:id" element={<ClubDetailPage />} />

      {/* Student Portal */}
      <Route
        path="/dashboard"
        element={
          <WithShell allowedRoles={['student', 'club_admin', 'super_admin']}>
            <StudentDashboard />
          </WithShell>
        }
      />
      <Route
        path="/my-registrations"
        element={
          <WithShell allowedRoles={['student', 'club_admin', 'super_admin']}>
            <MyRegistrationsPage />
          </WithShell>
        }
      />
      <Route
        path="/club-requests"
        element={
          <WithShell allowedRoles={['student', 'club_admin', 'super_admin']}>
            <ClubRequestsStudentPage />
          </WithShell>
        }
      />

      {/* Shared Profile / Settings */}
      <Route
        path="/settings"
        element={
          <WithShell allowedRoles={['student', 'club_admin', 'super_admin']}>
            <SettingsPage />
          </WithShell>
        }
      />

      {/* Club Admin Workspace */}
      <Route
        path="/club-admin"
        element={
          <WithShell allowedRoles={['club_admin', 'super_admin']}>
            <ClubAdminDashboard />
          </WithShell>
        }
      />
      <Route
        path="/club-admin/club"
        element={
          <WithShell allowedRoles={['club_admin', 'super_admin']}>
            <ClubAdminMyClubPage />
          </WithShell>
        }
      />
      <Route
        path="/club-admin/events"
        element={
          <WithShell allowedRoles={['club_admin', 'super_admin']}>
            <ClubAdminEventsPage />
          </WithShell>
        }
      />
      <Route
        path="/club-admin/registrations"
        element={
          <WithShell allowedRoles={['club_admin', 'super_admin']}>
            <ClubAdminRegistrationsPage />
          </WithShell>
        }
      />
      <Route
        path="/club-admin/analytics"
        element={
          <WithShell allowedRoles={['club_admin', 'super_admin']}>
            <ClubAdminAnalyticsPage />
          </WithShell>
        }
      />

      {/* Super Admin Console */}
      <Route
        path="/admin"
        element={
          <WithShell allowedRoles={['super_admin']}>
            <AdminDashboard />
          </WithShell>
        }
      />
      <Route
        path="/admin/clubs"
        element={
          <WithShell allowedRoles={['super_admin']}>
            <AdminClubsPage />
          </WithShell>
        }
      />
      <Route
        path="/admin/club-requests"
        element={
          <WithShell allowedRoles={['super_admin']}>
            <AdminClubRequestsPage />
          </WithShell>
        }
      />
      <Route
        path="/admin/event-approvals"
        element={
          <WithShell allowedRoles={['super_admin']}>
            <AdminEventApprovalsPage />
          </WithShell>
        }
      />
      <Route
        path="/admin/events"
        element={
          <WithShell allowedRoles={['super_admin']}>
            <AdminEventsPage />
          </WithShell>
        }
      />
      <Route
        path="/admin/users"
        element={
          <WithShell allowedRoles={['super_admin']}>
            <AdminUsersPage />
          </WithShell>
        }
      />
      <Route
        path="/admin/registrations"
        element={
          <WithShell allowedRoles={['super_admin']}>
            <AdminRegistrationsPage />
          </WithShell>
        }
      />
      <Route
        path="/admin/analytics"
        element={
          <WithShell allowedRoles={['super_admin']}>
            <AdminAnalyticsPage />
          </WithShell>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
