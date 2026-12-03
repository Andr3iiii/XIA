import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthenticatedUser, AuthSession, LoginCredentials, UserRole } from '@/types';
import {
  ApiError,
  AUTH_CHANGED_EVENT,
  authApi,
  clearAuthTokens,
  getStoredAccessToken,
  getStoredRefreshToken,
  isBackendApiEnabled,
  saveAuthTokens,
  type ApiUserSummary,
} from '@/services/api/apiClient';
import { demoDataService } from '@/services/demo/demoDataService';
import { useDemoData } from './DemoDataContext';

const SESSION_KEY = 'strandpath_xai_session';

function loadStoredSession(): AuthSession | null {
  try {
    const raw =
      localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    // In live backend mode, require a real JWT access token
    if (isBackendApiEnabled() && !getStoredAccessToken()) {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function mapApiUserToAuthenticatedUser(apiUser: ApiUserSummary): AuthenticatedUser {
  const titleOrSection =
    apiUser.title_or_section ||
    (apiUser.role === 'student'
      ? `Grade 10 - ${apiUser.section || 'Einstein'}`
      : apiUser.role === 'admin'
      ? 'Master Administrator'
      : 'Guidance Counselor');

  return {
    id: apiUser.id,
    username: apiUser.username,
    email: apiUser.email,
    fullName: apiUser.full_name,
    role: apiUser.role,
    status: apiUser.is_active ? 'active' : 'inactive',
    avatarInitials: apiUser.avatar_initials,
    titleOrSection,
    studentId: apiUser.student_number ?? undefined,
    createdAt: apiUser.created_at ?? new Date().toISOString(),
    lastLoginAt: apiUser.last_login_at ?? new Date().toISOString(),
  };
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { users, logActivity } = useDemoData();
  const [session, setSession] = useState<AuthSession | null>(() => loadStoredSession());
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Verify live JWT session on startup when backend API is enabled
  useEffect(() => {
    if (!isBackendApiEnabled() || !session) return;
    let active = true;
    authApi
      .me()
      .then((apiUser) => {
        if (!active) return;
        const refreshedUser = mapApiUserToAuthenticatedUser(apiUser);
        setSession((prev) => {
          if (!prev) return prev;
          const updated: AuthSession = {
            ...prev,
            user: refreshedUser,
            role: refreshedUser.role,
          };
          const storage = prev.rememberMe ? localStorage : sessionStorage;
          storage.setItem(SESSION_KEY, JSON.stringify(updated));
          return updated;
        });
      })
      .catch(() => {
        if (!active) return;
        clearAuthTokens();
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);
        setSession(null);
      });

    return () => {
      active = false;
    };
    // Run once on mount to validate restored JWT
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<LoginResult> => {
      setIsAuthenticating(true);

      // LIVE FASTAPI + POSTGRESQL + ARGON2ID + JWT AUTH
      if (isBackendApiEnabled()) {
        try {
          const tokenResp = await authApi.login(
            credentials.identifier.trim(),
            credentials.password
          );
          saveAuthTokens(
            tokenResp.access_token,
            tokenResp.refresh_token,
            credentials.rememberMe
          );

          const authUser = mapApiUserToAuthenticatedUser(tokenResp.user);
          const now = new Date().toISOString();
          const newSession: AuthSession = {
            user: authUser,
            role: authUser.role,
            demoToken: tokenResp.access_token,
            authenticatedAt: now,
            rememberMe: credentials.rememberMe,
          };

          localStorage.removeItem(SESSION_KEY);
          sessionStorage.removeItem(SESSION_KEY);
          const storage = credentials.rememberMe ? localStorage : sessionStorage;
          storage.setItem(SESSION_KEY, JSON.stringify(newSession));

          setSession(newSession);
          setIsAuthenticating(false);
          window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));

          return {
            success: true,
            redirectTo: getDashboardPathForRole(authUser.role),
          };
        } catch (err) {
          setIsAuthenticating(false);
          const msg =
            err instanceof ApiError
              ? err.message
              : 'Unable to sign in. Please verify your credentials and try again.';
          return { success: false, error: msg };
        }
      }

      // OFFLINE LOCAL FALLBACK (when VITE_API_BASE_URL is unset)
      await new Promise((resolve) => window.setTimeout(resolve, 250));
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
          error: 'Invalid username/email or password. Please verify your credentials.',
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
        demoToken: `local.${matched.role}.${Date.now()}`,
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
        details: 'Authenticated via unified login portal.',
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
    if (isBackendApiEnabled()) {
      const refreshToken = getStoredRefreshToken();
      void authApi.logout(refreshToken).catch(() => {
        // Ignore network errors during logout
      });
      clearAuthTokens();
    } else if (session) {
      logActivity({
        activity: 'User signed out',
        category: 'auth',
        userName: session.user.fullName,
        role: session.role,
        details: 'Signed out cleanly.',
        status: 'info',
      });
    }
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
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
