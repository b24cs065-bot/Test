import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function getHomeRouteForRole(role) {
  switch (role) {
    case 'student':
      return '/student';
    case 'faculty':
      return '/faculty';
    case 'department_head':
      return '/department';
    case 'admin':
      return '/admin';
    default:
      return '/';
  }
}

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <div className="skeleton" style={{ width: 160, height: 18, margin: '0 auto 10px' }} />
          <p style={{ fontSize: '0.88rem' }}>Verifying institutional session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login/student" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return children;
}
