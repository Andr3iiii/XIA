import type {
  ActivityLogEntry,
  AptitudeQuestion,
  DemoUser,
  InterestQuestion,
  ScheduleEvent,
  StudentRecord,
  SystemSettings,
  UserRole,
} from '@/types';

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

export const ACCESS_TOKEN_KEY = 'strandpath_jwt_access_token';
export const REFRESH_TOKEN_KEY = 'strandpath_jwt_refresh_token';
export const AUTH_CHANGED_EVENT = 'strandpath-auth-changed';

export function isBackendApiEnabled(): boolean {
  return RAW_API_BASE.length > 0;
}

export function getApiBaseUrl(): string {
  return RAW_API_BASE;
}

export function getStoredAccessToken(): string | null {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY) || sessionStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveAuthTokens(
  accessToken: string,
  refreshToken: string,
  rememberMe: boolean
): void {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(ACCESS_TOKEN_KEY, accessToken);
    storage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  } catch {
    // Ignore storage errors
  }
}

export function clearAuthTokens(): void {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface ApiUserSummary {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  is_test_bot?: boolean;
  avatar_initials: string;
  student_number?: string | null;
  section?: string | null;
  title_or_section?: string | null;
  created_at?: string | null;
  last_login_at?: string | null;
}

export interface ApiTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: ApiUserSummary;
}

export interface WorkspaceStateResponse {
  users: DemoUser[];
  students: StudentRecord[];
  aptitudeQuestions: AptitudeQuestion[];
  interestQuestions: InterestQuestion[] | null;
  schedules: ScheduleEvent[];
  activityLogs: ActivityLogEntry[];
  settings: SystemSettings | null;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let refreshInFlight: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;

  const refreshToken = getStoredRefreshToken();
  if (!refreshToken || !RAW_API_BASE) return null;

  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${RAW_API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!res.ok) {
        clearAuthTokens();
        return null;
      }
      const data = (await res.json()) as ApiTokenResponse;
      const remember = Boolean(localStorage.getItem(REFRESH_TOKEN_KEY));
      saveAuthTokens(data.access_token, data.refresh_token, remember);
      return data.access_token;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  allowRetry = true
): Promise<T> {
  if (!RAW_API_BASE) {
    throw new ApiError(0, 'Backend API URL is not configured.');
  }

  const headers = new Headers(options.headers ?? {});
  if (!headers.has('Content-Type') && options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getStoredAccessToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${RAW_API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      0,
      'Cannot reach the backend server. Please check your internet connection or wait a few seconds for Render to wake up.'
    );
  }

  if (response.status === 401 && allowRetry && path !== '/auth/login' && path !== '/auth/refresh') {
    const newToken = await tryRefreshAccessToken();
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`);
      return apiRequest<T>(path, { ...options, headers }, false);
    }
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { detail?: string | { msg?: string }[] };
      if (typeof errBody.detail === 'string') {
        message = errBody.detail;
      } else if (Array.isArray(errBody.detail) && errBody.detail[0]?.msg) {
        message = errBody.detail[0].msg;
      }
    } catch {
      // Fallback to status message
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const authApi = {
  login(identifier: string, password: string): Promise<ApiTokenResponse> {
    return apiRequest<ApiTokenResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      },
      false
    );
  },

  logout(refreshToken: string | null): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(
      '/auth/logout',
      {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken ?? '' }),
      },
      false
    );
  },

  me(): Promise<ApiUserSummary> {
    return apiRequest<ApiUserSummary>('/auth/me', { method: 'GET' });
  },
};

export interface BulkUserImportItemPayload {
  full_name: string;
  email: string;
  username?: string;
  student_number: string;
  password?: string;
  role: UserRole;
  section?: string;
  is_active?: boolean;
  row_number?: number;
}

export interface BulkUserImportResponse {
  created_count: number;
  skipped_count: number;
  created_users: ApiUserSummary[];
  skipped: {
    row_number: number;
    email: string;
    student_number: string;
    reason: string;
  }[];
}

export const adminApi = {
  createUser(payload: {
    username: string;
    email: string;
    full_name: string;
    password: string;
    role: UserRole;
    section?: string;
    student_number?: string;
    is_active?: boolean;
  }): Promise<ApiUserSummary> {
    return apiRequest<ApiUserSummary>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  bulkImportUsers(users: BulkUserImportItemPayload[]): Promise<BulkUserImportResponse> {
    return apiRequest<BulkUserImportResponse>('/admin/users/bulk-import', {
      method: 'POST',
      body: JSON.stringify({ users }),
    });
  },

  updateUser(
    userId: string,
    payload: {
      full_name?: string;
      username?: string;
      email?: string;
      password?: string;
      is_active?: boolean;
      role?: UserRole;
      section?: string;
    }
  ): Promise<ApiUserSummary> {
    return apiRequest<ApiUserSummary>(`/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};

export type WorkspaceBucket =
  | 'students'
  | 'aptitude_questions'
  | 'interest_questions'
  | 'schedules'
  | 'activity_logs'
  | 'settings';

export const workspaceApi = {
  getState(): Promise<WorkspaceStateResponse> {
    return apiRequest<WorkspaceStateResponse>('/workspace/state', { method: 'GET' });
  },

  syncBucket(bucket: WorkspaceBucket, payload: unknown): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>(`/workspace/sync/${bucket}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  reset(): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>('/workspace/reset', { method: 'POST' });
  },
};
