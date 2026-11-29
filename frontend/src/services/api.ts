import axios from 'axios';

/**
 * Centralized Axios client wired to the StrandPath XAI FastAPI backend (`/api/v1`).
 *
 * - Set `VITE_USE_BACKEND_API=true` and `VITE_API_BASE_URL=http://localhost:8000/api/v1`
 *   to communicate with FastAPI + PostgreSQL + scikit-learn/SHAP.
 * - Frontend NEVER loads `.joblib` model files, NEVER accesses DB credentials,
 *   and NEVER executes production Random Forest or SHAP algorithms in the browser.
 */
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const IS_BACKEND_API_ENABLED =
  String(import.meta.env.VITE_USE_BACKEND_API || 'false').toLowerCase() === 'true';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const rawSession =
      localStorage.getItem('strandpath_xai_session') ||
      sessionStorage.getItem('strandpath_xai_session');

    if (rawSession) {
      try {
        const parsed = JSON.parse(rawSession) as {
          accessToken?: string;
          demoToken?: string;
        };
        const token = parsed.accessToken || parsed.demoToken;
        if (token && config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch {
        // Ignore malformed local session payload
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error)
);

export const API_ENDPOINTS = {
  AUTH_LOGIN: '/auth/login',
  AUTH_REFRESH: '/auth/refresh',
  AUTH_ME: '/auth/me',
  AUTH_LOGOUT: '/auth/logout',
  STUDENTS: '/students',
  STUDENT_ME: '/students/me',
  STUDENT_MY_PROFILE: '/students/me/profile',
  STUDENT_MY_ACADEMICS: '/students/me/academic-records',
  STUDENT_MY_PATHWAYS: '/students/me/pathways',
  STUDENT_MY_ATHLETIC: '/students/me/athletic-context',
  APTITUDE_ACTIVE: '/assessments/aptitude/active',
  APTITUDE_ATTEMPTS: '/assessments/aptitude/attempts',
  APTITUDE_SUBMIT: '/assessments/aptitude/submit',
  APTITUDE_HISTORY: '/assessments/aptitude/history',
  INTEREST_ACTIVE: '/assessments/interest/active',
  INTEREST_ATTEMPTS: '/assessments/interest/attempts',
  INTEREST_SUBMIT: '/assessments/interest/submit',
  INTEREST_HISTORY: '/assessments/interest/history',
  QUESTIONS_APTITUDE: '/questions/aptitude',
  QUESTIONS_APTITUDE_IMPORT: '/questions/aptitude/import',
  QUESTIONS_INTEREST: '/questions/interest',
  RECOMMENDATIONS_MODEL_STATUS: '/recommendations/model-status',
  RECOMMENDATIONS_GENERATE: (studentId: string) => `/recommendations/generate/${studentId}`,
  RECOMMENDATIONS_ME_LATEST: '/recommendations/me/latest',
  RECOMMENDATIONS_BY_STUDENT: (studentId: string) => `/recommendations/students/${studentId}`,
  EXPLANATIONS: (recommendationId: string) => `/explanations/${recommendationId}`,
  EXPLANATIONS_BY_STRAND: (recommendationId: string, strandCode: string) =>
    `/explanations/${recommendationId}/strand/${strandCode}`,
  COUNSELOR_NOTES: (studentId: string) => `/counselors/students/${studentId}/notes`,
  COUNSELOR_APPROVE: (recommendationId: string) =>
    `/counselors/recommendations/${recommendationId}/approve`,
  REPORTS_ME_LATEST: '/reports/me/latest',
  REPORTS_RELEASE: (recommendationId: string) => `/reports/${recommendationId}/release`,
  REPORTS_BULK_RELEASE: '/reports/bulk-release',
  REPORTS_EXPORT_CSV: '/reports/export/csv',
  NOTIFICATIONS_ME: '/notifications/me',
  NOTIFICATIONS_READ: (notificationId: string) => `/notifications/${notificationId}/read`,
  ANALYTICS_PSYCHOMETRICS: '/analytics/psychometrics',
  ANALYTICS_RECOMMENDATIONS: '/analytics/recommendations/distribution',
  ADMIN_USERS: '/admin/users',
  ADMIN_AUDIT_LOGS: '/admin/audit-logs',
  ADMIN_SETTINGS: '/admin/settings',
} as const;

export const backendApi = {
  login: (identifier: string, password: string) =>
    apiClient.post(API_ENDPOINTS.AUTH_LOGIN, { identifier, password }).then((r) => r.data),
  getMe: () => apiClient.get(API_ENDPOINTS.AUTH_ME).then((r) => r.data),
  getModelStatus: () =>
    apiClient.get(API_ENDPOINTS.RECOMMENDATIONS_MODEL_STATUS).then((r) => r.data),
  getMyProfile: () => apiClient.get(API_ENDPOINTS.STUDENT_ME).then((r) => r.data),
  submitAptitude: (answers: Record<string, string>) =>
    apiClient.post(API_ENDPOINTS.APTITUDE_SUBMIT, { answers }).then((r) => r.data),
  submitInterest: (responses: Record<string, number>) =>
    apiClient.post(API_ENDPOINTS.INTEREST_SUBMIT, { responses }).then((r) => r.data),
  generateRecommendation: (studentId: string) =>
    apiClient.post(API_ENDPOINTS.RECOMMENDATIONS_GENERATE(studentId)).then((r) => r.data),
  getExplanations: (recommendationId: string) =>
    apiClient.get(API_ENDPOINTS.EXPLANATIONS(recommendationId)).then((r) => r.data),
  approveRecommendation: (recommendationId: string) =>
    apiClient.post(API_ENDPOINTS.COUNSELOR_APPROVE(recommendationId)).then((r) => r.data),
  bulkReleaseReports: (studentIds: string[], counselorMessage?: string) =>
    apiClient
      .post(API_ENDPOINTS.REPORTS_BULK_RELEASE, {
        student_ids: studentIds,
        counselor_message: counselorMessage,
      })
      .then((r) => r.data),
  getPsychometrics: (includeTestBots = false) =>
    apiClient
      .get(API_ENDPOINTS.ANALYTICS_PSYCHOMETRICS, {
        params: { include_test_bots: includeTestBots },
      })
      .then((r) => r.data),
};
