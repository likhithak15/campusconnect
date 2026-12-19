import { Link } from 'react-router-dom';
import { CalendarCheck2, LogIn, UserPlus, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PublicNavbar() {
  const { isAuthenticated, isAdmin } = useAuth();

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
          {isAuthenticated ? (
            <Link
              to={isAdmin ? '/admin' : '/dashboard'}
              className="btn btn-primary btn-sm"
            >
              <LayoutDashboard size={15} />
              Go to Dashboard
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
