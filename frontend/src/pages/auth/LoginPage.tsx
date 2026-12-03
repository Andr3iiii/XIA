import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Button from '@mui/joy/Button';
import Checkbox from '@mui/joy/Checkbox';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import DialogTitle from '@mui/joy/DialogTitle';
import DialogContent from '@mui/joy/DialogContent';
import DialogActions from '@mui/joy/DialogActions';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
} from 'lucide-react';
import uncLogo from '@/assets/unc image.png';
import { AuthLayout } from '@/layouts/AuthLayout/AuthLayout';
import { getDashboardPathForRole, useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, 'Enter your username or email address.'),
  password: z.string().min(4, 'Password must be at least 4 characters.'),
  rememberMe: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const DEMO_PRESETS = [
  {
    label: 'Student (Completed Profile)',
    name: 'Maya Santos',
    email: 'student@strandpath.demo',
    pass: 'student123',
    note: 'View completed profile & schedule',
  },
  {
    label: 'Student (In-Progress)',
    name: 'Carlos Reyes',
    email: 'student2@strandpath.demo',
    pass: 'student123',
    note: 'Take scheduled assessments',
  },
  {
    label: 'Guidance Counselor',
    name: 'Dr. Elena Cruz, RGC',
    email: 'counselor@strandpath.demo',
    pass: 'counselor123',
    note: 'Manage schedules, exams & invitations',
  },
  {
    label: 'Master Admin',
    name: 'Prof. Marco Villanueva',
    email: 'admin@strandpath.demo',
    pass: 'admin123',
    note: 'Manage users, questions & logs',
  },
];

export const LoginPage: React.FC = () => {
  const { isAuthenticated, session, login, isAuthenticating } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSubmitted, setForgotSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
      rememberMe: true,
    },
  });

  const rememberMe = watch('rememberMe');

  if (isAuthenticated && session) {
    return <Navigate to={getDashboardPathForRole(session.role)} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    const result = await login(values);
    if (!result.success) {
      setAuthError(result.error ?? 'Authentication failed.');
      return;
    }
    notify('Signed in successfully', {
      description: 'Redirecting to your role-assigned workspace.',
      variant: 'success',
    });
    if (result.redirectTo) {
      navigate(result.redirectTo, { replace: true });
    }
  };

  const applyDemoPreset = (email: string, pass: string) => {
    setAuthError(null);
    setValue('identifier', email, { shouldValidate: true });
    setValue('password', pass, { shouldValidate: true });
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    setForgotSubmitted(true);
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-lg">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 shadow-sm">
          {/* UNC Institutional Crest & Header */}
          <div className="flex flex-col items-center text-center">
            <img
              src={uncLogo}
              alt="University of Nueva Caceres Logo"
              className="h-20 w-20 object-contain"
            />
            <h1 className="mt-3 text-lg font-semibold tracking-tight text-neutral-900">
              Sign in to your account
            </h1>
            <p className="mt-1 text-xs text-neutral-500 max-w-sm">
              Enter your assigned institutional username or email. Your role is determined
              automatically upon verification.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="identifier"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Username or Email
              </label>
              <input
                id="identifier"
                type="text"
                autoComplete="username"
                placeholder="e.g., student@strandpath.demo"
                {...register('identifier')}
                className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
              />
              {errors.identifier && (
                <p className="mt-1 text-xs text-red-700">{errors.identifier.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotSubmitted(false);
                    setForgotEmail('');
                    setForgotOpen(true);
                  }}
                  className="text-xs font-medium text-red-700 hover:text-red-800"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...register('password')}
                  className="w-full rounded-lg border border-neutral-300 bg-white pl-3.5 pr-10 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-700">{errors.password.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <Checkbox
                size="sm"
                label="Keep demo session active in this browser"
                checked={rememberMe}
                onChange={(e) => setValue('rememberMe', e.target.checked)}
                sx={{ fontSize: '0.75rem' }}
              />
            </div>

            <Button
              type="submit"
              fullWidth
              loading={isAuthenticating}
              sx={{ py: 1.15, fontSize: '0.875rem' }}
            >
              Sign In
            </Button>
          </form>

          {/* Development / Demo Quick-Fill Credentials Box */}
          <div className="mt-6 border-t border-neutral-200 pt-5">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
                <KeyRound className="h-3.5 w-3.5 text-red-700" />
                <span>Demo Mode Quick-Fill Credentials</span>
              </div>
              <span className="text-[11px] text-neutral-500">Dev / Prototype Only</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEMO_PRESETS.map((preset) => (
                <button
                  key={preset.email}
                  type="button"
                  onClick={() => applyDemoPreset(preset.email, preset.pass)}
                  className="text-left rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 hover:border-red-400 hover:bg-red-50/50 transition-colors"
                >
                  <p className="text-xs font-semibold text-neutral-800">{preset.label}</p>
                  <p className="text-[11px] font-mono text-neutral-500 truncate">{preset.email}</p>
                  <p className="mt-0.5 text-[11px] text-neutral-500">{preset.note}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Prototype Modal */}
      <Modal
        open={forgotOpen}
        onClose={(_e, reason) => {
          if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
          setForgotOpen(false);
        }}
      >
        <ModalDialog variant="outlined" sx={{ maxWidth: 420, width: '92%' }}>
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            Password Recovery (Prototype)
          </DialogTitle>
          <DialogContent>
            {forgotSubmitted ? (
              <div className="space-y-3 py-2">
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Simulated recovery request recorded</p>
                    <p className="mt-0.5">
                      No email was sent in prototype mode. Contact your Guidance Office or system
                      administrator for password resets.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <form id="forgot-password-form" onSubmit={handleForgotSubmit} className="space-y-3 pt-1">
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Enter your registered school email address to request a password reset.
                </p>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@strandpath.demo"
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                />
              </form>
            )}
          </DialogContent>
          <DialogActions>
            {!forgotSubmitted && (
              <Button type="submit" form="forgot-password-form" size="sm">
                Simulate Reset Link
              </Button>
            )}
            <Button
              variant="plain"
              color="neutral"
              size="sm"
              onClick={() => setForgotOpen(false)}
            >
              Back
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </AuthLayout>
  );
};
