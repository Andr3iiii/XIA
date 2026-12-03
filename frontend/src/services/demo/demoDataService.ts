import { INITIAL_SYSTEM_SETTINGS } from '@/data/activityLogs';
import { INITIAL_DEMO_USERS } from '@/data/demoUsers';
import { INITIAL_INTEREST_QUESTIONS } from '@/data/interestQuestions';
import { INITIAL_STUDENTS } from '@/data/students';
import {
  getStoredAccessToken,
  isBackendApiEnabled,
  workspaceApi,
} from '@/services/api/apiClient';
import type {
  ActivityLogEntry,
  AptitudeQuestion,
  DemoUser,
  InterestQuestion,
  ScheduleEvent,
  StudentRecord,
  SystemSettings,
} from '@/types';
import { storageService } from './storageService';

export interface DemoStoreSnapshot {
  users: DemoUser[];
  students: StudentRecord[];
  aptitudeQuestions: AptitudeQuestion[];
  interestQuestions: InterestQuestion[];
  schedules: ScheduleEvent[];
  activityLogs: ActivityLogEntry[];
  settings: SystemSettings;
}

const KEYS = {
  USERS: 'users',
  STUDENTS: 'students',
  APTITUDE_QUESTIONS: 'aptitude_questions',
  INTEREST_QUESTIONS: 'interest_questions',
  SCHEDULES: 'schedules',
  ACTIVITY_LOGS: 'activity_logs',
  SETTINGS: 'settings',
  DEMO_PURGED_V3: 'demo_accounts_purged_v3',
} as const;

export const DEFAULT_MASTER_ADMIN: DemoUser = {
  id: 'usr-master-admin',
  username: 'admin',
  email: 'admin@unc.edu.ph',
  password: 'admin123',
  fullName: 'System Administrator',
  role: 'admin',
  status: 'active',
  avatarInitials: 'SA',
  titleOrSection: 'Master Administrator',
  createdAt: '2026-01-01T00:00:00.000Z',
  lastLoginAt: 'Never',
};

const LEGACY_DEMO_USER_IDS = new Set(INITIAL_DEMO_USERS.map((u) => u.id));
const LEGACY_DEMO_STUDENT_IDS = new Set(INITIAL_STUDENTS.map((s) => s.studentId));
const LEGACY_DUMMY_Q_IDS = new Set([
  'apt-num-01', 'apt-num-02', 'apt-num-03',
  'apt-log-01', 'apt-log-02', 'apt-log-03',
  'apt-ver-01', 'apt-ver-02', 'apt-ver-03',
  'apt-ana-01', 'apt-ana-02', 'apt-ana-03',
  'apt-sci-01', 'apt-sci-02', 'apt-sci-03',
  'apt-tec-01', 'apt-tec-02', 'apt-tec-03',
]);

function ensureMasterAdminExists(users: DemoUser[]): DemoUser[] {
  const hasAdmin = users.some(
    (u) => u.id === DEFAULT_MASTER_ADMIN.id || u.role === 'admin'
  );
  return hasAdmin ? users : [DEFAULT_MASTER_ADMIN, ...users];
}

function syncRemoteBucket(
  bucket:
    | 'students'
    | 'aptitude_questions'
    | 'interest_questions'
    | 'schedules'
    | 'activity_logs'
    | 'settings',
  payload: unknown
): void {
  if (!isBackendApiEnabled() || !getStoredAccessToken()) return;
  void workspaceApi.syncBucket(bucket, payload).catch((err) => {
    console.error(`[WorkspaceSync] Failed to sync ${bucket}:`, err);
  });
}

export const demoDataService = {
  loadInitialSnapshot(): DemoStoreSnapshot {
    // When connected to live FastAPI + PostgreSQL, start clean in memory and hydrate via JWT API
    if (isBackendApiEnabled()) {
      return {
        users: [],
        students: [],
        aptitudeQuestions: [],
        interestQuestions: INITIAL_INTEREST_QUESTIONS,
        schedules: [],
        activityLogs: [],
        settings: INITIAL_SYSTEM_SETTINGS,
      };
    }

    const isDemoPurged = storageService.get<boolean>(KEYS.DEMO_PURGED_V3, false);

    let storedUsers = storageService.get<DemoUser[]>(KEYS.USERS, [DEFAULT_MASTER_ADMIN]);
    let storedStudents = storageService.get<StudentRecord[]>(KEYS.STUDENTS, []);
    let storedSchedules = storageService.get<ScheduleEvent[]>(KEYS.SCHEDULES, []);
    let storedLogs = storageService.get<ActivityLogEntry[]>(KEYS.ACTIVITY_LOGS, []);

    if (!isDemoPurged) {
      storedUsers = ensureMasterAdminExists(
        storedUsers.filter((u) => !LEGACY_DEMO_USER_IDS.has(u.id))
      );
      storedStudents = storedStudents.filter(
        (s) => !LEGACY_DEMO_STUDENT_IDS.has(s.studentId)
      );
      storedSchedules = [];
      storedLogs = [];

      storageService.set(KEYS.USERS, storedUsers);
      storageService.set(KEYS.STUDENTS, storedStudents);
      storageService.set(KEYS.SCHEDULES, storedSchedules);
      storageService.set(KEYS.ACTIVITY_LOGS, storedLogs);
      storageService.set(KEYS.DEMO_PURGED_V3, true);

      try {
        const rawSession =
          localStorage.getItem('strandpath_xai_session') ||
          sessionStorage.getItem('strandpath_xai_session');
        if (rawSession) {
          const parsed = JSON.parse(rawSession) as { user?: { id?: string } };
          if (parsed?.user?.id && LEGACY_DEMO_USER_IDS.has(parsed.user.id)) {
            localStorage.removeItem('strandpath_xai_session');
            sessionStorage.removeItem('strandpath_xai_session');
          }
        }
      } catch {
        // Ignore malformed storage
      }
    } else {
      storedUsers = ensureMasterAdminExists(storedUsers);
    }

    const hydratedStudents = storedStudents.map((stu) =>
      Array.isArray(stu.notifications) ? stu : { ...stu, notifications: [] }
    );

    const storedAptitudeQuestions = storageService
      .get<AptitudeQuestion[]>(KEYS.APTITUDE_QUESTIONS, [])
      .filter((q) => !LEGACY_DUMMY_Q_IDS.has(q.id));

    return {
      users: storedUsers,
      students: hydratedStudents,
      aptitudeQuestions: storedAptitudeQuestions,
      interestQuestions: storageService.get<InterestQuestion[]>(
        KEYS.INTEREST_QUESTIONS,
        INITIAL_INTEREST_QUESTIONS
      ),
      schedules: storedSchedules,
      activityLogs: storedLogs,
      settings: storageService.get<SystemSettings>(
        KEYS.SETTINGS,
        INITIAL_SYSTEM_SETTINGS
      ),
    };
  },

  saveUsers(users: DemoUser[]): void {
    if (isBackendApiEnabled()) return;
    storageService.set(KEYS.USERS, users);
  },

  saveStudents(students: StudentRecord[]): void {
    if (isBackendApiEnabled()) {
      syncRemoteBucket('students', students);
      return;
    }
    storageService.set(KEYS.STUDENTS, students);
  },

  saveAptitudeQuestions(questions: AptitudeQuestion[]): void {
    if (isBackendApiEnabled()) {
      syncRemoteBucket('aptitude_questions', questions);
      return;
    }
    storageService.set(KEYS.APTITUDE_QUESTIONS, questions);
  },

  saveInterestQuestions(questions: InterestQuestion[]): void {
    if (isBackendApiEnabled()) {
      syncRemoteBucket('interest_questions', questions);
      return;
    }
    storageService.set(KEYS.INTEREST_QUESTIONS, questions);
  },

  saveSchedules(schedules: ScheduleEvent[]): void {
    if (isBackendApiEnabled()) {
      syncRemoteBucket('schedules', schedules);
      return;
    }
    storageService.set(KEYS.SCHEDULES, schedules);
  },

  saveActivityLogs(logs: ActivityLogEntry[]): void {
    if (isBackendApiEnabled()) {
      syncRemoteBucket('activity_logs', logs);
      return;
    }
    storageService.set(KEYS.ACTIVITY_LOGS, logs);
  },

  saveSettings(settings: SystemSettings): void {
    if (isBackendApiEnabled()) {
      syncRemoteBucket('settings', settings);
      return;
    }
    storageService.set(KEYS.SETTINGS, settings);
  },

  resetAll(): DemoStoreSnapshot {
    if (isBackendApiEnabled() && getStoredAccessToken()) {
      void workspaceApi.reset().catch((err) => {
        console.error('[WorkspaceSync] Failed to reset backend workspace:', err);
      });
      return {
        users: [],
        students: [],
        aptitudeQuestions: [],
        interestQuestions: INITIAL_INTEREST_QUESTIONS,
        schedules: [],
        activityLogs: [],
        settings: INITIAL_SYSTEM_SETTINGS,
      };
    }

    storageService.clearAllDemoState();
    const wipedSnapshot: DemoStoreSnapshot = {
      users: [DEFAULT_MASTER_ADMIN],
      students: [],
      aptitudeQuestions: [],
      interestQuestions: INITIAL_INTEREST_QUESTIONS,
      schedules: [],
      activityLogs: [],
      settings: INITIAL_SYSTEM_SETTINGS,
    };

    storageService.set(KEYS.DEMO_PURGED_V3, true);
    storageService.set(KEYS.USERS, wipedSnapshot.users);
    storageService.set(KEYS.STUDENTS, wipedSnapshot.students);
    storageService.set(KEYS.APTITUDE_QUESTIONS, wipedSnapshot.aptitudeQuestions);
    storageService.set(KEYS.INTEREST_QUESTIONS, wipedSnapshot.interestQuestions);
    storageService.set(KEYS.SCHEDULES, wipedSnapshot.schedules);
    storageService.set(KEYS.ACTIVITY_LOGS, wipedSnapshot.activityLogs);
    storageService.set(KEYS.SETTINGS, wipedSnapshot.settings);

    try {
      localStorage.removeItem('strandpath_xai_session');
      sessionStorage.removeItem('strandpath_xai_session');
    } catch {
      // Ignore in non-browser test environments
    }

    return wipedSnapshot;
  },
};
