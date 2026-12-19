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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AppShell({ children }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeSidebar = () => setSidebarOpen(false);

  const studentLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/events', label: 'Discover Events', icon: Compass },
    { to: '/my-registrations', label: 'My Registrations', icon: Ticket },
  ];

  const adminLinks = [
    { to: '/admin', label: 'Overview', icon: ShieldCheck, end: true },
    { to: '/admin/events', label: 'Manage Events', icon: CalendarRange },
    { to: '/admin/registrations', label: 'Registrations', icon: Users },
    { to: '/events', label: 'Student View', icon: Compass },
  ];

  const navLinks = isAdmin ? adminLinks : studentLinks;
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
        <div className="sidebar-brand" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link to={isAdmin ? '/admin' : '/dashboard'} className="brand" onClick={closeSidebar}>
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

        <div className="sidebar-section-label">
          {isAdmin ? 'Admin Console' : 'Student Portal'}
        </div>

        <nav className="sidebar-nav">
          {navLinks.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={closeSidebar}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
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
              <div className="user-role">{user?.role}</div>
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
          <Link to={isAdmin ? '/admin' : '/dashboard'} className="brand">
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
