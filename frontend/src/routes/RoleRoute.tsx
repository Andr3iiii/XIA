import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types';

interface RoleRouteProps {
  allowedRoles: UserRole[];
}

/**
 * Phase 1 Frontend Role Guard Simulation.
 * Blocks manual URL navigation across role portals and routes to /unauthorized.
 * Phase 2 will pair this with server-enforced FastAPI RBAC middleware.
 */
export const RoleRoute: React.FC<RoleRouteProps> = ({ allowedRoles }) => {
  const { session } = useAuth();

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(session.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};
