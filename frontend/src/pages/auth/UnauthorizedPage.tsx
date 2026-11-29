import React from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@mui/joy/Button';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '@/context/AuthContext';

export const UnauthorizedPage: React.FC = () => {
  const { session, logout } = useAuth();
  const navigate = useNavigate();

  const handleBackToPortal = () => {
    if (session) {
      navigate(getDashboardPathForRole(session.role), { replace: true });
    } else {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Your current role{' '}
          {session && (
            <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">
              ({session.role})
            </span>
          )}{' '}
          does not have permission to view the requested portal page.
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">
          Note: Phase 1 route guards simulate RBAC in the frontend; backend authorization will be
          enforced in Phase 2.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Button
            size="sm"
            startDecorator={<ArrowLeft className="h-4 w-4" />}
            onClick={handleBackToPortal}
          >
            Return to My Dashboard
          </Button>
          {session && (
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }}
            >
              Switch Account
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
