import { INITIAL_ACTIVITY_LOGS, INITIAL_SYSTEM_SETTINGS } from '@/data/activityLogs';
import { INITIAL_APTITUDE_QUESTIONS } from '@/data/aptitudeQuestions';
import { INITIAL_DEMO_USERS } from '@/data/demoUsers';
import { INITIAL_INTEREST_QUESTIONS } from '@/data/interestQuestions';
import { INITIAL_STUDENTS } from '@/data/students';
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
  DATA_WIPED: 'data_wiped',
} as const;

function stripAllStudentAssessmentData(students: StudentRecord[]): StudentRecord[] {
  const now = new Date().toISOString();
  return students.map((student) => ({
    ...student,
    aptitudeStatus: 'not_started',
    interestStatus: 'not_started',
    pathwayStatus: 'not_started',
    aptitudeResult: null,
    interestResult: null,
    pathwayPreference: null,
    draft: {
      aptitudeAnswers: {},
      aptitudeCurrentIndex: 0,
      interestResponses: {},
      interestCurrentPage: 0,
      updatedAt: now,
    },
    consultationStatus: 'pending',
    counselorNotes: [],
    history: [],
    notifications: [],
  }));
}

export const demoDataService = {
  loadInitialSnapshot(): DemoStoreSnapshot {
    const isDataWiped = storageService.get<boolean>(KEYS.DATA_WIPED, false);
    const storedUsers = storageService.get<DemoUser[]>(KEYS.USERS, INITIAL_DEMO_USERS);
    // Ensure bot accounts exist & upgrade legacy "Bot X —" labels to realistic student names
    const existingUserIds = new Set(storedUsers.map((u) => u.id));
    const missingSeedUsers = INITIAL_DEMO_USERS.filter((u) => !existingUserIds.has(u.id));
    const hydratedUsers = [...storedUsers, ...missingSeedUsers].map((u) => {
      if (u.id.startsWith('usr-bot-') && u.fullName.startsWith('Bot ')) {
        const seedUser = INITIAL_DEMO_USERS.find((su) => su.id === u.id);
        if (seedUser) return { ...u, fullName: seedUser.fullName, avatarInitials: seedUser.avatarInitials, titleOrSection: seedUser.titleOrSection };
      }
      return u;
    });

    const fallbackStudents = isDataWiped
      ? stripAllStudentAssessmentData(INITIAL_STUDENTS)
      : INITIAL_STUDENTS;

    const storedStudents = storageService.get<StudentRecord[]>(
      KEYS.STUDENTS,
      fallbackStudents
    );
    const existingStudentIds = new Set(storedStudents.map((s) => s.studentId));
    const missingSeedStudents = fallbackStudents.filter(
      (s) => !existingStudentIds.has(s.studentId)
    );

    // Ensure legacy localStorage records hydrate notifications (but NEVER re-inject exam/interest data after a wipe)
    const hydratedStudents = [...storedStudents, ...missingSeedStudents].map((stu) => {
      const seedMatch = fallbackStudents.find((s) => s.studentId === stu.studentId);
      let next = stu;

      if (!Array.isArray(next.notifications)) {
        next = { ...next, notifications: isDataWiped ? [] : (seedMatch?.notifications ?? []) };
      }

      if (!isDataWiped && next.studentId.startsWith('G10-2026-B') && seedMatch) {
        if (next.fullName.startsWith('Bot ') || !next.interestResult || !next.pathwayPreference) {
          next = {
            ...next,
            fullName: seedMatch.fullName,
            avatarInitials: seedMatch.avatarInitials,
            guardianName: seedMatch.guardianName,
            bio: seedMatch.bio,
            interestStatus: next.interestResult ? next.interestStatus : seedMatch.interestStatus,
            interestResult: next.interestResult ?? seedMatch.interestResult,
            pathwayStatus: next.pathwayPreference ? next.pathwayStatus : seedMatch.pathwayStatus,
            pathwayPreference: next.pathwayPreference ?? seedMatch.pathwayPreference,
            history: next.history.length > 0 ? next.history : seedMatch.history,
          };
        }
      }

      return next;
    });

    const LEGACY_DUMMY_Q_IDS = new Set([
      'apt-num-01', 'apt-num-02', 'apt-num-03',
      'apt-log-01', 'apt-log-02', 'apt-log-03',
      'apt-ver-01', 'apt-ver-02', 'apt-ver-03',
      'apt-ana-01', 'apt-ana-02', 'apt-ana-03',
      'apt-sci-01', 'apt-sci-02', 'apt-sci-03',
      'apt-tec-01', 'apt-tec-02', 'apt-tec-03',
    ]);
    const storedAptitudeQuestions = storageService
      .get<AptitudeQuestion[]>(KEYS.APTITUDE_QUESTIONS, INITIAL_APTITUDE_QUESTIONS)
      .filter((q) => !LEGACY_DUMMY_Q_IDS.has(q.id));

    return {
      users: hydratedUsers,
      students: hydratedStudents,
      aptitudeQuestions: storedAptitudeQuestions,
      interestQuestions: storageService.get<InterestQuestion[]>(
        KEYS.INTEREST_QUESTIONS,
        INITIAL_INTEREST_QUESTIONS
      ),
      schedules: storageService.get<ScheduleEvent[]>(KEYS.SCHEDULES, []),
      activityLogs: storageService.get<ActivityLogEntry[]>(
        KEYS.ACTIVITY_LOGS,
        INITIAL_ACTIVITY_LOGS
      ),
      settings: storageService.get<SystemSettings>(
        KEYS.SETTINGS,
        INITIAL_SYSTEM_SETTINGS
      ),
    };
  },

  saveUsers(users: DemoUser[]): void {
    storageService.set(KEYS.USERS, users);
  },

  saveStudents(students: StudentRecord[]): void {
    storageService.set(KEYS.STUDENTS, students);
  },

  saveAptitudeQuestions(questions: AptitudeQuestion[]): void {
    storageService.set(KEYS.APTITUDE_QUESTIONS, questions);
  },

  saveInterestQuestions(questions: InterestQuestion[]): void {
    storageService.set(KEYS.INTEREST_QUESTIONS, questions);
  },

  saveSchedules(schedules: ScheduleEvent[]): void {
    storageService.set(KEYS.SCHEDULES, schedules);
  },

  saveActivityLogs(logs: ActivityLogEntry[]): void {
    storageService.set(KEYS.ACTIVITY_LOGS, logs);
  },

  saveSettings(settings: SystemSettings): void {
    storageService.set(KEYS.SETTINGS, settings);
  },

  resetAll(): DemoStoreSnapshot {
    storageService.clearAllDemoState();
    const wipedStudents = stripAllStudentAssessmentData(INITIAL_STUDENTS);
    const wipedSnapshot: DemoStoreSnapshot = {
      users: INITIAL_DEMO_USERS,
      students: wipedStudents,
      aptitudeQuestions: [],
      interestQuestions: INITIAL_INTEREST_QUESTIONS,
      schedules: [],
      activityLogs: [],
      settings: INITIAL_SYSTEM_SETTINGS,
    };

    // Persist the wiped slate + DATA_WIPED marker so page reloads never restore pre-filled exam scores
    storageService.set(KEYS.DATA_WIPED, true);
    storageService.set(KEYS.USERS, wipedSnapshot.users);
    storageService.set(KEYS.STUDENTS, wipedSnapshot.students);
    storageService.set(KEYS.APTITUDE_QUESTIONS, wipedSnapshot.aptitudeQuestions);
    storageService.set(KEYS.INTEREST_QUESTIONS, wipedSnapshot.interestQuestions);
    storageService.set(KEYS.SCHEDULES, wipedSnapshot.schedules);
    storageService.set(KEYS.ACTIVITY_LOGS, wipedSnapshot.activityLogs);
    storageService.set(KEYS.SETTINGS, wipedSnapshot.settings);

    return wipedSnapshot;
  },
};
