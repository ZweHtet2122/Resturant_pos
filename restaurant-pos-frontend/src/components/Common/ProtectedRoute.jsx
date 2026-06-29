import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children, isAuthenticated, requiredRole, userRole, redirectTo }) => {
  console.log('ProtectedRoute check:', { isAuthenticated, requiredRole, userRole, redirectTo });

  if (!isAuthenticated) {
    console.log('Not authenticated, redirect to:', redirectTo);
    return <Navigate to={redirectTo} replace />;
  }

  if (requiredRole) {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!roles.includes(userRole)) {
      console.log(`Role mismatch: required ${roles}, got ${userRole}. Redirect to: ${redirectTo}`);
      return <Navigate to={redirectTo} replace />;
    }
  }

  console.log('Access granted');
  return children;
};

export default ProtectedRoute;