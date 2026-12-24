import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  Compass,
  LayoutDashboard,
  Ticket,
  ShieldCheck,
  CalendarRange,
  Users,
  LogOut,
  Menu,
  X,
  Building2,
  ClipboardCheck,
  FilePlus2,
  BarChart3,
  Settings,
  UserCircle2,
  PlusCircle,
} from 'lucide-react';
import { useAuth, getHomePathForRole } from '../context/AuthContext';
import { getRoleLabel } from '../utils/eventHelpers';

export default function AppShell({ children }) {
  const { user, isSuperAdmin, isClubAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeSidebar = () => setSidebarOpen(false);
  const homePath = getHomePathForRole(user?.role);

  const superAdminLinks = [
    { to: '/admin', label: 'Dashboard', icon: ShieldCheck, end: true },
    { to: '/admin/clubs', label: 'Manage Clubs', icon: Building2 },
    { to: '/admin/club-requests', label: 'Club Requests', icon: PlusCircle },
    { to: '/admin/event-approvals', label: 'Event Approvals', icon: ClipboardCheck },
    { to: '/admin/events', label: 'All Events', icon: CalendarRange },
    { to: '/admin/users', label: 'Students & Users', icon: Users },
    { to: '/admin/registrations', label: 'Registrations', icon: Ticket },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const clubAdminLinks = [
    { to: '/club-admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/club-admin/club', label: 'My Club', icon: Building2 },
    { to: '/club-admin/events?create=1', label: 'Create Event', icon: FilePlus2 },
    { to: '/club-admin/events', label: 'Manage Events', icon: CalendarRange, end: true },
    { to: '/club-admin/registrations', label: 'Registrations', icon: Users },
    { to: '/club-admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const studentLinks = [
    { to: '/dashboard', label: 'Home', icon: LayoutDashboard, end: true },
    { to: '/events', label: 'Explore Events', icon: Compass },
    { to: '/clubs', label: 'Explore Clubs', icon: Building2 },
    { to: '/my-registrations', label: 'My Registrations', icon: Ticket },
    { to: '/club-requests', label: 'Request a Club', icon: PlusCircle },
    { to: '/settings', label: 'Profile', icon: UserCircle2 },
  ];

  const navLinks = isSuperAdmin
    ? superAdminLinks
    : isClubAdmin
    ? clubAdminLinks
    : studentLinks;

  const sectionLabel = isSuperAdmin
    ? 'Super Admin Console'
    : isClubAdmin
    ? 'Club Admin Workspace'
    : 'Student Portal';

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div
          className="sidebar-brand"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Link to={homePath} className="brand" onClick={closeSidebar}>
            <span className="brand-mark">
              <CalendarCheck2 size={18} strokeWidth={2.3} />
            </span>
            <span>CampusConnect</span>
          </Link>
          <button
            type="button"
            className="icon-btn"
            style={{ display: sidebarOpen ? 'inline-flex' : 'none' }}
            onClick={closeSidebar}
            aria-label="Close navigation menu"
          >
            <X size={16} />
          </button>
        </div>

        <div className="sidebar-section-label">{sectionLabel}</div>

        <nav className="sidebar-nav">
          {navLinks.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={closeSidebar}
              className={({ isActive }) => {
                // Keep Create Event link from matching Manage Events unless query string present
                const active = to.includes('?') ? false : isActive;
                return `nav-link ${active ? 'active' : ''}`;
              }}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{getRoleLabel(user?.role)}</div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm btn-block"
            onClick={handleLogout}
          >
            <LogOut size={15} />
            Log Out
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="mobile-topbar">
          <Link to={homePath} className="brand">
            <span className="brand-mark">
              <CalendarCheck2 size={17} strokeWidth={2.3} />
            </span>
            <span>CampusConnect</span>
          </Link>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={18} />
          </button>
        </header>

        <main className="page-container">{children}</main>
      </div>
    </div>
  );
}
