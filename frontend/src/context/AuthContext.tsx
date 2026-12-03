import React, { createContext, useCallback, useContext, useState } from 'react';
import type { AuthenticatedUser, AuthSession, LoginCredentials, UserRole } from '@/types';
import { demoDataService } from '@/services/demo/demoDataService';
import { useDemoData } from './DemoDataContext';

const SESSION_KEY = 'strandpath_xai_session';

function loadStoredSession(): AuthSession | null {
  try {
    const raw =
      localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case 'student':
      return '/student/aptitude';
    case 'counselor':
      return '/counselor/dashboard';
    case 'admin':
      return '/admin/dashboard';
  }
}

interface LoginResult {
  success: boolean;
  error?: string;
  redirectTo?: string;
}

interface AuthContextValue {
  session: AuthSession | null;
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isAuthenticating: boolean;
  login: (credentials: LoginCredentials) => Promise<LoginResult>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Phase 1 Simulated Authentication & RBAC Context.
 *
 * SECURITY NOTICE: Frontend-only authentication and role checks are strictly
 * for Phase 1 UI/UX demonstration. In Phase 2, credential verification, token
 * issuance, and RBAC enforcement will move to the FastAPI backend.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { users, logActivity } = useDemoData();
  const [session, setSession] = useState<AuthSession | null>(() => loadStoredSession());
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<LoginResult> => {
      setIsAuthenticating(true);
      // Brief simulated network verification delay for realistic UX
      await new Promise((resolve) => window.setTimeout(resolve, 350));

      const normalizedId = credentials.identifier.trim().toLowerCase();
      const persistedUsers = demoDataService.loadInitialSnapshot().users;
      const mergedUsersMap = new Map<string, (typeof users)[number]>();
      for (const u of persistedUsers) mergedUsersMap.set(u.id, u);
      for (const u of users) mergedUsersMap.set(u.id, u);
      const latestUsers = Array.from(mergedUsersMap.values());

      const matched = latestUsers.find(
        (u) =>
          (u.email.toLowerCase() === normalizedId ||
            u.username.toLowerCase() === normalizedId) &&
          u.password === credentials.password
      );

      if (!matched) {
        setIsAuthenticating(false);
        return {
          success: false,
          error: 'Invalid username/email or password. Please verify your credentials or create a new account.',
        };
      }

      if (matched.status !== 'active') {
        setIsAuthenticating(false);
        return {
          success: false,
          error: 'This account is currently deactivated. Contact the Master Administrator.',
        };
      }

      const { password: _omitted, ...safeUser } = matched;
      const now = new Date().toISOString();
      const newSession: AuthSession = {
        user: { ...safeUser, lastLoginAt: now },
        role: matched.role,
        demoToken: `demo.phase1.${matched.role}.${Date.now()}`,
        authenticatedAt: now,
        rememberMe: credentials.rememberMe,
      };

      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      const storage = credentials.rememberMe ? localStorage : sessionStorage;
      storage.setItem(SESSION_KEY, JSON.stringify(newSession));

      setSession(newSession);
      setIsAuthenticating(false);

      logActivity({
        activity: `${matched.role === 'admin' ? 'Admin' : matched.role === 'counselor' ? 'Counselor' : 'Student'} logged in`,
        category: 'auth',
        userName: matched.fullName,
        role: matched.role,
        details: `Authenticated via unified login portal (Demo Session).`,
        status: 'success',
      });

      return {
        success: true,
        redirectTo: getDashboardPathForRole(matched.role),
      };
    },
    [users, logActivity]
  );

  const logout = useCallback(() => {
    if (session) {
      logActivity({
        activity: 'User signed out',
        category: 'auth',
        userName: session.user.fullName,
        role: session.role,
        details: 'Cleared Phase 1 local demo session.',
        status: 'info',
      });
    }
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
  }, [session, logActivity]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        isAuthenticated: Boolean(session),
        isAuthenticating,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
