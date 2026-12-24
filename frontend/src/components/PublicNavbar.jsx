import { Link } from 'react-router-dom';
import { CalendarCheck2, LogIn, UserPlus, LayoutDashboard, Building2, Compass } from 'lucide-react';
import { useAuth, getHomePathForRole } from '../context/AuthContext';

export default function PublicNavbar() {
  const { user, isAuthenticated } = useAuth();

  return (
    <header className="public-nav">
      <div className="public-nav-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <CalendarCheck2 size={18} strokeWidth={2.3} />
          </span>
          <span>CampusConnect</span>
        </Link>

        <nav className="public-nav-links">
          <Link to="/clubs" className="btn btn-ghost btn-sm">
            <Building2 size={15} />
            Explore Clubs
          </Link>
          <Link to="/events" className="btn btn-ghost btn-sm">
            <Compass size={15} />
            Events
          </Link>
          {isAuthenticated ? (
            <Link
              to={getHomePathForRole(user?.role)}
              className="btn btn-primary btn-sm"
            >
              <LayoutDashboard size={15} />
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                <LogIn size={15} />
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                <UserPlus size={15} />
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
