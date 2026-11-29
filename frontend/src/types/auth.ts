export type UserRole = 'student' | 'counselor' | 'admin';

export type AccountStatus = 'active' | 'inactive';

export interface DemoUser {
  id: string;
  username: string;
  email: string;
  /** Demo-only credential for Phase 1 frontend simulation. Never used in production. */
  password: string;
  fullName: string;
  role: UserRole;
  status: AccountStatus;
  avatarInitials: string;
  titleOrSection: string;
  studentId?: string;
  createdAt: string;
  lastLoginAt: string;
}

export type AuthenticatedUser = Omit<DemoUser, 'password'>;

export interface AuthSession {
  user: AuthenticatedUser;
  role: UserRole;
  /** Simulated bearer token placeholder for Phase 2 API transition */
  demoToken: string;
  authenticatedAt: string;
  rememberMe: boolean;
}

export interface LoginCredentials {
  identifier: string;
  password: string;
  rememberMe: boolean;
}
