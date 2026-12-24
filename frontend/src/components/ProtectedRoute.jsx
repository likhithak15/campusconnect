import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, getHomePathForRole } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles = null, requireAdmin = false }) {
  const { user, isAuthenticated, isSuperAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span>Loading your workspace...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isSuperAdmin) {
    return <Navigate to={getHomePathForRole(user?.role)} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const effectiveRole = user?.role === 'admin' ? 'super_admin' : user?.role;
    if (!allowedRoles.includes(effectiveRole)) {
      return <Navigate to={getHomePathForRole(effectiveRole)} replace />;
    }
  }

  return children;
}
