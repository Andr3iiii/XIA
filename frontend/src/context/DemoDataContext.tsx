import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { demoDataService } from '@/services/demo/demoDataService';
import {
  adminApi,
  AUTH_CHANGED_EVENT,
  getStoredAccessToken,
  isBackendApiEnabled,
  workspaceApi,
} from '@/services/api/apiClient';
import { INITIAL_INTEREST_QUESTIONS } from '@/data/interestQuestions';
import { INITIAL_SYSTEM_SETTINGS } from '@/data/activityLogs';
import type {
  ActivityLogEntry,
  AptitudeQuestion,
  AssessmentStatus,
  ConsultationStatus,
  CounselorNote,
  DemoUser,
  ExamAssessmentType,
  InterestQuestion,
  PathwayPreference,
  ScheduleEvent,
  ScheduleTargetMode,
  StudentNotification,
  StudentRecord,
  SubjectCode,
  SubjectGrade,
  SystemSettings,
  UserRole,
} from '@/types';
import {
  calculateAptitudeResult,
  calculateInterestResult,
} from '@/utils/scoring/assessmentScoring';
import { INTEREST_DOMAINS, INTEREST_DOMAIN_META } from '@/data/strands';
import {
  generateMockRecommendation,
  isCounselorReviewed,
} from '@/utils/recommendations/mockRecommendationEngine';
import { BOT_PERSONAS, BOT_STUDENT_RECORDS } from '@/data/botStudents';
import {
  build100ItemAptitudeBank,
  simulateGrade10BotExam,
  type Grade10BotBehaviorConfig,
} from '@/utils/testing/studentBotEngine';

export interface ScheduleExamInput {
  title: string;
  assessmentType: ExamAssessmentType;
  targetMode: ScheduleTargetMode;
  targetSection?: string;
  targetStudentIds: string[];
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  notes?: string;
  counselorName: string;
}

export interface SendInvitationInput {
  studentIds: string[];
  targetMode?: ScheduleTargetMode;
  targetSection?: string;
  counselorName: string;
  invitationLetter: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
}

interface DemoDataContextValue {
  users: DemoUser[];
  students: StudentRecord[];
  aptitudeQuestions: AptitudeQuestion[];
  interestQuestions: InterestQuestion[];
  schedules: ScheduleEvent[];
  activityLogs: ActivityLogEntry[];
  settings: SystemSettings;

  getStudentById: (studentId: string) => StudentRecord | undefined;
  updateStudentPersonalInfo: (
    studentId: string,
    patch: Partial<Pick<StudentRecord, 'contactNumber' | 'guardianName' | 'guardianContact' | 'bio'>>
  ) => void;
  saveAptitudeDraft: (
    studentId: string,
    answers: Record<string, string>,
    currentIndex: number
  ) => void;
  submitAptitudeAssessment: (
    studentId: string,
    answers: Record<string, string>,
    actorName: string
  ) => void;
  terminateAptitudeWithZero: (
    studentId: string,
    actorName: string,
    reason: string
  ) => void;
  saveInterestDraft: (
    studentId: string,
    responses: Record<string, number>,
    currentPage: number
  ) => void;
  submitInterestAssessment: (
    studentId: string,
    responses: Record<string, number>,
    actorName: string
  ) => void;
  terminateInterestWithZero: (
    studentId: string,
    actorName: string,
    reason: string
  ) => void;
  savePathwayPreferences: (
    studentId: string,
    preferences: PathwayPreference,
    actorName: string
  ) => void;

  addCounselorNote: (
    studentId: string,
    note: Omit<CounselorNote, 'id' | 'createdAt' | 'studentId'>
  ) => void;
  updateConsultationStatus: (
    studentId: string,
    status: ConsultationStatus,
    actorName: string
  ) => void;
  sendRecommendationToStudent: (
    studentId: string,
    counselorName: string,
    counselorMessage?: string
  ) => void;
  sendBulkRecommendationsToStudents: (
    studentIds: string[],
    counselorName: string,
    counselorMessage?: string,
    options?: { requireCounselorReview?: boolean }
  ) => number;
  scheduleExam: (input: ScheduleExamInput) => ScheduleEvent;
  sendInterviewInvitation: (input: SendInvitationInput) => {
    event: ScheduleEvent;
    sentCount: number;
  };
  deleteScheduleEvent: (scheduleId: string, actorName: string, actorRole?: UserRole) => void;
  markNotificationRead: (studentId: string, notificationId: string) => void;

  runBotExamBatch: (
    botStudentIds: string[],
    config: Grade10BotBehaviorConfig,
    actorName: string
  ) => { botsProcessed: number; totalAnswers: number; durationMs: number };
  resetBotAssessments: (actorName: string) => void;
  ensure100ItemAptitudeBank: (actorName: string) => number;

  createDemoUser: (
    userInput: Omit<DemoUser, 'id' | 'createdAt' | 'lastLoginAt' | 'avatarInitials'>,
    actorName: string
  ) => DemoUser;
  updateDemoUser: (
    userId: string,
    patch: Partial<Omit<DemoUser, 'id'>>,
    actorName: string
  ) => void;
  toggleDemoUserStatus: (userId: string, actorName: string) => void;

  upsertAptitudeQuestion: (question: AptitudeQuestion, actorName: string) => void;
  importAptitudeQuestions: (
    questions: AptitudeQuestion[],
    mode: 'append' | 'replace',
    actorName: string
  ) => void;
  deleteAptitudeQuestion: (questionId: string, actorName: string) => void;
  upsertInterestQuestion: (question: InterestQuestion, actorName: string) => void;
  importInterestQuestions: (
    questions: InterestQuestion[],
    mode: 'append' | 'replace',
    actorName: string
  ) => void;
  deleteInterestQuestion: (questionId: string, actorName: string) => void;

  updateSettings: (patch: Partial<SystemSettings>, actorName: string) => void;
  logActivity: (entry: {
    activity: string;
    category: ActivityLogEntry['category'];
    userName: string;
    role: UserRole;
    details: string;
    status?: ActivityLogEntry['status'];
  }) => void;
  resetDemoData: () => void;

  // Live Backend PostgreSQL Sync & Argon2id User Account API
  isSyncingFromServer: boolean;
  refreshFromServer: () => Promise<void>;
  createAccountAsync: (
    userInput: Omit<DemoUser, 'id' | 'createdAt' | 'lastLoginAt' | 'avatarInitials'>,
    actorName: string
  ) => Promise<void>;
  bulkImportAccountsAsync: (
    rows: {
      rowNumber: number;
      fullName: string;
      email: string;
      username: string;
      idNumber: string;
      password: string;
      role: UserRole;
      section: string;
      titleOrSection: string;
      status: DemoUser['status'];
    }[],
    actorName: string
  ) => Promise<{
    createdCount: number;
    skippedCount: number;
    skipped: { rowNumber: number; email: string; studentNumber: string; reason: string }[];
  }>;
  updateAccountAsync: (
    userId: string,
    patch: Partial<Omit<DemoUser, 'id'>>,
    actorName: string
  ) => Promise<void>;
  toggleAccountStatusAsync: (userId: string, actorName: string) => Promise<void>;
}

const DemoDataContext = createContext<DemoDataContextValue | null>(null);

function makeInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const DemoDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState(() => demoDataService.loadInitialSnapshot());
  const [users, setUsers] = useState<DemoUser[]>(initial.users);
  const [students, setStudents] = useState<StudentRecord[]>(initial.students);
  const [aptitudeQuestions, setAptitudeQuestions] = useState<AptitudeQuestion[]>(
    initial.aptitudeQuestions
  );
  const [interestQuestions, setInterestQuestions] = useState<InterestQuestion[]>(
    initial.interestQuestions
  );
  const [schedules, setSchedules] = useState<ScheduleEvent[]>(initial.schedules);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>(initial.activityLogs);
  const [settings, setSettings] = useState<SystemSettings>(initial.settings);
  const [isSyncingFromServer, setIsSyncingFromServer] = useState(false);

  const refreshFromServer = useCallback(async () => {
    if (!isBackendApiEnabled()) return;
    const token = getStoredAccessToken();
    if (!token) {
      setUsers([]);
      setStudents([]);
      setSchedules([]);
      setActivityLogs([]);
      return;
    }
    setIsSyncingFromServer(true);
    try {
      const state = await workspaceApi.getState();
      setUsers(Array.isArray(state.users) ? state.users : []);
      setStudents(Array.isArray(state.students) ? state.students : []);
      setAptitudeQuestions(
        Array.isArray(state.aptitudeQuestions) ? state.aptitudeQuestions : []
      );
      setInterestQuestions(
        Array.isArray(state.interestQuestions) && state.interestQuestions.length > 0
          ? state.interestQuestions
          : INITIAL_INTEREST_QUESTIONS
      );
      setSchedules(Array.isArray(state.schedules) ? state.schedules : []);
      setActivityLogs(Array.isArray(state.activityLogs) ? state.activityLogs : []);
      setSettings(state.settings ?? INITIAL_SYSTEM_SETTINGS);
    } catch (err) {
      console.error('[WorkspaceSync] Failed to load server state:', err);
    } finally {
      setIsSyncingFromServer(false);
    }
  }, []);

  useEffect(() => {
    if (!isBackendApiEnabled()) return;
    void refreshFromServer();
    const handleAuthChange = () => {
      void refreshFromServer();
    };
    window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChange);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChange);
    };
  }, [refreshFromServer]);

  const logActivity = useCallback(
    (entry: {
      activity: string;
      category: ActivityLogEntry['category'];
      userName: string;
      role: UserRole;
      details: string;
      status?: ActivityLogEntry['status'];
    }) => {
      const nextEntry: ActivityLogEntry = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        activity: entry.activity,
        category: entry.category,
        userName: entry.userName,
        role: entry.role,
        details: entry.details,
        status: entry.status ?? 'success',
      };
      setActivityLogs((prev) => {
        const updated = [nextEntry, ...prev].slice(0, 120);
        demoDataService.saveActivityLogs(updated);
        return updated;
      });
    },
    []
  );

  const getStudentById = useCallback(
    (studentId: string) => students.find((s) => s.studentId === studentId || s.id === studentId),
    [students]
  );

  const updateStudentPersonalInfo = useCallback(
    (
      studentId: string,
      patch: Partial<Pick<StudentRecord, 'contactNumber' | 'guardianName' | 'guardianContact' | 'bio'>>
    ) => {
      setStudents((prev) => {
        const next = prev.map((s) =>
          s.studentId === studentId ? { ...s, ...patch } : s
        );
        demoDataService.saveStudents(next);
        return next;
      });
    },
    []
  );

  const saveAptitudeDraft = useCallback(
    (studentId: string, answers: Record<string, string>, currentIndex: number) => {
      const now = new Date().toISOString();
      setStudents((prev) => {
        const next: StudentRecord[] = prev.map((s) => {
          if (s.studentId !== studentId) return s;
          const nextStatus: AssessmentStatus =
            s.aptitudeStatus === 'completed' ? 'completed' : 'in_progress';
          return {
            ...s,
            aptitudeStatus: nextStatus,
            draft: {
              ...s.draft,
              aptitudeAnswers: { ...answers },
              aptitudeCurrentIndex: currentIndex,
              updatedAt: now,
            },
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });
    },
    []
  );

  const submitAptitudeAssessment = useCallback(
    (studentId: string, answers: Record<string, string>, actorName: string) => {
      const now = new Date().toISOString();
      const result = calculateAptitudeResult(aptitudeQuestions, answers, now);

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (s.studentId !== studentId) return s;
          const historyItem = {
            id: `hist-apt-${Date.now()}`,
            studentId,
            type: 'aptitude' as const,
            title: 'Aptitude Assessment Submitted',
            completedAt: now,
            summaryMetric: `${result.rawScore}/${result.totalQuestions} (${result.overallPercentage}%)`,
            status: 'Completed' as const,
          };
          const recHistory =
            s.interestStatus === 'completed'
              ? [
                  {
                    id: `hist-rec-${Date.now() + 1}`,
                    studentId,
                    type: 'recommendation' as const,
                    title: 'Prototype Strand Recommendation Updated',
                    completedAt: now,
                    summaryMetric: 'Demo Logic v1.0',
                    status: 'Generated' as const,
                  },
                ]
              : [];

          return {
            ...s,
            aptitudeStatus: 'completed' as const,
            aptitudeResult: result,
            draft: {
              ...s.draft,
              aptitudeAnswers: { ...answers },
              aptitudeCurrentIndex: 0,
              updatedAt: now,
            },
            history: [...recHistory, historyItem, ...s.history],
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      logActivity({
        activity: 'Assessment submitted',
        category: 'assessment',
        userName: actorName,
        role: 'student',
        details: `Submitted Aptitude Assessment (${result.rawScore}/${result.totalQuestions}, ${result.overallPercentage}%).`,
        status: 'success',
      });
    },
    [aptitudeQuestions, logActivity]
  );

  const terminateAptitudeWithZero = useCallback(
    (studentId: string, actorName: string, reason: string) => {
      const now = new Date().toISOString();
      const zeroResult = calculateAptitudeResult(aptitudeQuestions, {}, now);

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (s.studentId !== studentId) return s;
          const historyItem = {
            id: `hist-apt-viol-${Date.now()}`,
            studentId,
            type: 'aptitude' as const,
            title: 'Aptitude Assessment Terminated (Proctor Violation)',
            completedAt: now,
            summaryMetric: `0/${zeroResult.totalQuestions} (0% — Violation)`,
            status: 'Completed' as const,
          };
          return {
            ...s,
            aptitudeStatus: 'completed' as const,
            aptitudeResult: zeroResult,
            draft: {
              ...s.draft,
              aptitudeAnswers: {},
              aptitudeCurrentIndex: 0,
              updatedAt: now,
            },
            history: [historyItem, ...s.history],
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      logActivity({
        activity: 'Exam terminated — score 0 (Proctor violation)',
        category: 'assessment',
        userName: actorName,
        role: 'student',
        details: `Aptitude Assessment auto-scored 0% and locked. Reason: ${reason}.`,
        status: 'warning',
      });
    },
    [aptitudeQuestions, logActivity]
  );

  const saveInterestDraft = useCallback(
    (studentId: string, responses: Record<string, number>, currentPage: number) => {
      const now = new Date().toISOString();
      setStudents((prev) => {
        const next: StudentRecord[] = prev.map((s) => {
          if (s.studentId !== studentId) return s;
          const nextStatus: AssessmentStatus =
            s.interestStatus === 'completed' ? 'completed' : 'in_progress';
          return {
            ...s,
            interestStatus: nextStatus,
            draft: {
              ...s.draft,
              interestResponses: { ...responses },
              interestCurrentPage: currentPage,
              updatedAt: now,
            },
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });
    },
    []
  );

  const submitInterestAssessment = useCallback(
    (studentId: string, responses: Record<string, number>, actorName: string) => {
      const now = new Date().toISOString();
      const result = calculateInterestResult(interestQuestions, responses, now);
      const topDomain = Object.values(result.domainScores).sort(
        (a, b) => b.normalizedScore - a.normalizedScore
      )[0];

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (s.studentId !== studentId) return s;
          const historyItem = {
            id: `hist-int-${Date.now()}`,
            studentId,
            type: 'interest' as const,
            title: 'Career Interest Questionnaire Submitted',
            completedAt: now,
            summaryMetric: `Top: ${topDomain.label} (${topDomain.normalizedScore}/100)`,
            status: 'Completed' as const,
          };
          const recHistory =
            s.aptitudeStatus === 'completed'
              ? [
                  {
                    id: `hist-rec-${Date.now() + 1}`,
                    studentId,
                    type: 'recommendation' as const,
                    title: 'Prototype Strand Recommendation Updated',
                    completedAt: now,
                    summaryMetric: 'Demo Logic v1.0',
                    status: 'Generated' as const,
                  },
                ]
              : [];

          return {
            ...s,
            interestStatus: 'completed' as const,
            interestResult: result,
            draft: {
              ...s.draft,
              interestResponses: { ...responses },
              interestCurrentPage: 0,
              updatedAt: now,
            },
            history: [...recHistory, historyItem, ...s.history],
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      logActivity({
        activity: 'Assessment submitted',
        category: 'assessment',
        userName: actorName,
        role: 'student',
        details: `Completed Career Interest Questionnaire (Top domain: ${topDomain.label}).`,
        status: 'success',
      });
    },
    [interestQuestions, logActivity]
  );

  const terminateInterestWithZero = useCallback(
    (studentId: string, actorName: string, reason: string) => {
      const now = new Date().toISOString();
      const zeroDomains = INTEREST_DOMAINS.reduce(
        (acc, domain) => {
          acc[domain] = {
            domain,
            label: INTEREST_DOMAIN_META[domain].label,
            averageLikert: 0,
            normalizedScore: 0,
            itemCount: interestQuestions.filter(
              (q) => q.status === 'active' && q.domain === domain
            ).length,
          };
          return acc;
        },
        {} as ReturnType<typeof calculateInterestResult>['domainScores']
      );

      const zeroResult = {
        completedAt: now,
        responses: {},
        domainScores: zeroDomains,
      };

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (s.studentId !== studentId) return s;
          const historyItem = {
            id: `hist-int-viol-${Date.now()}`,
            studentId,
            type: 'interest' as const,
            title: 'Career Interest Assessment Terminated (Proctor Violation)',
            completedAt: now,
            summaryMetric: '0/100 (Violation)',
            status: 'Completed' as const,
          };
          return {
            ...s,
            interestStatus: 'completed' as const,
            interestResult: zeroResult,
            draft: {
              ...s.draft,
              interestResponses: {},
              interestCurrentPage: 0,
              updatedAt: now,
            },
            history: [historyItem, ...s.history],
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      logActivity({
        activity: 'Exam terminated — score 0 (Proctor violation)',
        category: 'assessment',
        userName: actorName,
        role: 'student',
        details: `Career Interest Assessment auto-scored 0 and locked. Reason: ${reason}.`,
        status: 'warning',
      });
    },
    [interestQuestions, logActivity]
  );

  const savePathwayPreferences = useCallback(
    (studentId: string, preferences: PathwayPreference, actorName: string) => {
      const now = new Date().toISOString();
      const stamped = { ...preferences, updatedAt: now };

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (s.studentId !== studentId) return s;
          const historyItem = {
            id: `hist-path-${Date.now()}`,
            studentId,
            type: 'pathway' as const,
            title: 'College & Career Pathway Preferences Saved',
            completedAt: now,
            summaryMetric: stamped.isUndecided
              ? 'Marked as Undecided'
              : `${stamped.selectedPathwayIds.length} pathway(s) selected`,
            status: 'Updated' as const,
          };
          return {
            ...s,
            pathwayStatus: 'completed' as const,
            pathwayPreference: stamped,
            history: [historyItem, ...s.history],
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      logActivity({
        activity: 'Pathway preferences updated',
        category: 'assessment',
        userName: actorName,
        role: 'student',
        details: stamped.isUndecided
          ? 'Marked career pathway preference as Undecided.'
          : `Saved ${stamped.selectedPathwayIds.length} preferred college/career pathway(s).`,
        status: 'info',
      });
    },
    [logActivity]
  );

  const addCounselorNote = useCallback(
    (studentId: string, note: Omit<CounselorNote, 'id' | 'createdAt' | 'studentId'>) => {
      const now = new Date().toISOString();
      const fullNote: CounselorNote = {
        ...note,
        id: `note-${Date.now()}`,
        studentId,
        createdAt: now,
      };

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (s.studentId !== studentId) return s;
          return {
            ...s,
            consultationStatus: note.status,
            counselorNotes: [fullNote, ...s.counselorNotes],
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      logActivity({
        activity: 'Counselor reviewed recommendation',
        category: 'counseling',
        userName: note.counselorName,
        role: 'counselor',
        details: `Added review note (${note.status}) for student ${studentId}.`,
        status: 'success',
      });
    },
    [logActivity]
  );

  const updateConsultationStatus = useCallback(
    (studentId: string, status: ConsultationStatus, actorName: string) => {
      setStudents((prev) => {
        const next = prev.map((s) =>
          s.studentId === studentId ? { ...s, consultationStatus: status } : s
        );
        demoDataService.saveStudents(next);
        return next;
      });
      logActivity({
        activity: 'Consultation status updated',
        category: 'counseling',
        userName: actorName,
        role: 'counselor',
        details: `Updated student ${studentId} consultation status to ${status}.`,
        status: 'info',
      });
    },
    [logActivity]
  );

  const sendRecommendationToStudent = useCallback(
    (studentId: string, counselorName: string, counselorMessage?: string) => {
      const now = new Date().toISOString();
      let sentStrandLabel = '';

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (s.studentId !== studentId) return s;
          const report = generateMockRecommendation(s);
          const top = report.rankedStrands[0];
          sentStrandLabel = top.shortName;

          const topPositives = top.factors
            .filter((f) => f.direction === 'positive')
            .slice(0, 3);

          const highlights =
            topPositives.length > 0
              ? topPositives.map(
                  (f) => `${f.featureName} (${f.featureValue}) — ${f.rationale}`
                )
              : top.factors
                  .slice(0, 2)
                  .map((f) => `${f.featureName} (${f.featureValue})`);

          const simpleReason =
            topPositives.length >= 2
              ? `${top.shortName} is recommended for you based on your strengths in ${topPositives[0].featureName.toLowerCase()} and ${topPositives[1].featureName.toLowerCase()}, along with your overall Grade 10 assessment profile.`
              : `${top.shortName} is recommended for you based on your combined Grade 10 academic record and profiling assessment scores.`;

          const notification: StudentNotification = {
            id: `notif-${Date.now()}`,
            studentId,
            title: 'Official SHS Strand Recommendation Report',
            sentBy: counselorName,
            sentAt: now,
            read: false,
            recommendedStrandCode: top.strandCode,
            recommendedStrandName: top.strandName,
            recommendedShortName: top.shortName,
            track: top.track,
            demoAlignmentScore: top.demoAlignmentScore,
            secondaryStrands: report.rankedStrands.slice(1, 3).map((alt) => ({
              shortName: alt.shortName,
              strandName: alt.strandName,
              score: alt.demoAlignmentScore,
            })),
            simpleReason,
            keyHighlights: highlights,
            counselorMessage:
              counselorMessage?.trim() ||
              `Your Guidance Counselor has reviewed your Grade 10 profile and released your recommended Senior High School strand report. Please review this with your parents and bring any questions to our consultation.`,
          };

          const existing = Array.isArray(s.notifications) ? s.notifications : [];
          return {
            ...s,
            notifications: [notification, ...existing],
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      logActivity({
        activity: 'Counselor sent strand recommendation',
        category: 'counseling',
        userName: counselorName,
        role: 'counselor',
        details: `Released ${sentStrandLabel || 'SHS'} recommendation report to student ${studentId}.`,
        status: 'success',
      });
    },
    [logActivity]
  );

  const sendBulkRecommendationsToStudents = useCallback(
    (
      studentIds: string[],
      counselorName: string,
      counselorMessage?: string,
      options?: { requireCounselorReview?: boolean }
    ): number => {
      if (studentIds.length === 0) return 0;
      const requireReview = options?.requireCounselorReview ?? true;
      const targetSet = new Set(studentIds);
      const now = new Date().toISOString();

      const eligibleIds = new Set(
        students
          .filter((s) => {
            if (!targetSet.has(s.studentId)) return false;
            if (!s.academics || s.academics.length < 7) return false;
            const report = generateMockRecommendation(s);
            if (!report.isCompleteProfile) return false;
            if (requireReview && !isCounselorReviewed(s)) return false;
            return true;
          })
          .map((s) => s.studentId)
      );

      if (eligibleIds.size === 0) return 0;

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (!eligibleIds.has(s.studentId)) return s;
          const report = generateMockRecommendation(s);
          const top = report.rankedStrands[0];
          const topPositives = top.factors
            .filter((f) => f.direction === 'positive')
            .slice(0, 3);

          const highlights =
            topPositives.length > 0
              ? topPositives.map(
                  (f) => `${f.featureName} (${f.featureValue}) — ${f.rationale}`
                )
              : top.factors
                  .slice(0, 2)
                  .map((f) => `${f.featureName} (${f.featureValue})`);

          const simpleReason =
            topPositives.length >= 2
              ? `${top.shortName} is recommended for you based on your strengths in ${topPositives[0].featureName.toLowerCase()} and ${topPositives[1].featureName.toLowerCase()}, along with your overall Grade 10 assessment profile.`
              : `${top.shortName} is recommended for you based on your combined Grade 10 academic record and profiling assessment scores.`;

          const notification: StudentNotification = {
            id: `notif-bulk-${Date.now()}-${s.studentId}`,
            studentId: s.studentId,
            title: 'Official SHS Strand Recommendation Report',
            sentBy: counselorName,
            sentAt: now,
            read: false,
            recommendedStrandCode: top.strandCode,
            recommendedStrandName: top.strandName,
            recommendedShortName: top.shortName,
            track: top.track,
            demoAlignmentScore: top.demoAlignmentScore,
            secondaryStrands: report.rankedStrands.slice(1, 3).map((alt) => ({
              shortName: alt.shortName,
              strandName: alt.strandName,
              score: alt.demoAlignmentScore,
            })),
            simpleReason,
            keyHighlights: highlights,
            counselorMessage:
              counselorMessage?.trim() ||
              `Your Guidance Counselor has reviewed your Grade 10 assessment results and released your official Senior High School strand recommendation report. Please review this with your parents and bring any questions to our consultation.`,
          };

          const existing = Array.isArray(s.notifications) ? s.notifications : [];
          return {
            ...s,
            notifications: [notification, ...existing],
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      logActivity({
        activity: 'Counselor bulk-sent strand recommendations',
        category: 'counseling',
        userName: counselorName,
        role: 'counselor',
        details: `Released official SHS strand recommendation reports to ${eligibleIds.size} reviewed & completed student(s) at once.`,
        status: 'success',
      });

      return eligibleIds.size;
    },
    [logActivity, students]
  );

  const runBotExamBatch = useCallback(
    (
      botStudentIds: string[],
      config: Grade10BotBehaviorConfig,
      actorName: string
    ) => {
      const start = performance.now();
      const targetSet = new Set(botStudentIds);
      const now = new Date().toISOString();
      const activeCount = aptitudeQuestions.filter((q) => q.status === 'active').length;
      let botsProcessed = 0;
      let totalAnswers = 0;

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (!targetSet.has(s.studentId)) return s;
          const persona = BOT_PERSONAS.find((b) => b.studentId === s.studentId);
          if (!persona) return s;

          const sim = simulateGrade10BotExam(
            persona,
            aptitudeQuestions,
            interestQuestions,
            config
          );
          const aptResult = calculateAptitudeResult(
            aptitudeQuestions,
            sim.aptitudeAnswers,
            now
          );
          const intResult = calculateInterestResult(
            interestQuestions,
            sim.interestResponses,
            now
          );

          botsProcessed += 1;
          totalAnswers += sim.answeredCount;

          const topInterest = Object.values(intResult.domainScores).sort(
            (a, b) => b.normalizedScore - a.normalizedScore
          )[0];

          return {
            ...s,
            aptitudeStatus: 'completed' as const,
            interestStatus: 'completed' as const,
            pathwayStatus: 'completed' as const,
            aptitudeResult: aptResult,
            interestResult: intResult,
            pathwayPreference: sim.pathwayPreference,
            draft: {
              aptitudeAnswers: sim.aptitudeAnswers,
              aptitudeCurrentIndex: 0,
              interestResponses: sim.interestResponses,
              interestCurrentPage: 0,
              updatedAt: now,
            },
            history: [
              {
                id: `hist-bot-rec-${Date.now()}-${persona.botIndex}`,
                studentId: s.studentId,
                type: 'recommendation' as const,
                title: 'Prototype Strand Recommendation Generated',
                completedAt: now,
                summaryMetric: 'Demo Logic v1.0',
                status: 'Generated' as const,
              },
              {
                id: `hist-bot-apt-${Date.now()}-${persona.botIndex}`,
                studentId: s.studentId,
                type: 'aptitude' as const,
                title: `Aptitude Assessment Submitted (${activeCount} items)`,
                completedAt: now,
                summaryMetric: `${aptResult.rawScore}/${aptResult.totalQuestions} (${aptResult.overallPercentage}%)`,
                status: 'Completed' as const,
              },
              {
                id: `hist-bot-int-${Date.now()}-${persona.botIndex}`,
                studentId: s.studentId,
                type: 'interest' as const,
                title: 'Career Interest Profile Recorded',
                completedAt: now,
                summaryMetric: `Top: ${topInterest.label} (${topInterest.normalizedScore}/100)`,
                status: 'Completed' as const,
              },
            ],
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      const durationMs = Math.max(1, Math.round(performance.now() - start));
      logActivity({
        activity: 'Admin ran Grade 10 bot exam simulation',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: `Simulated ${botStudentIds.length} Grade 10 test bot(s) across ${activeCount} aptitude items (${botStudentIds.length * activeCount} responses in ${durationMs}ms).`,
        status: 'success',
      });

      return {
        botsProcessed: botStudentIds.length,
        totalAnswers: botStudentIds.length * activeCount,
        durationMs,
      };
    },
    [aptitudeQuestions, interestQuestions, logActivity]
  );

  const resetBotAssessments = useCallback(
    (actorName: string) => {
      const botIds = new Set(BOT_PERSONAS.map((b) => b.studentId));
      const now = new Date().toISOString();

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (!botIds.has(s.studentId)) return s;
          const freshBot = BOT_STUDENT_RECORDS.find((b) => b.studentId === s.studentId);
          return {
            ...s,
            aptitudeStatus: 'not_started' as const,
            aptitudeResult: null,
            // Preserve each bot's realistic student profile (interests, pathways, bio)
            interestStatus: freshBot?.interestStatus ?? 'completed',
            interestResult: freshBot?.interestResult ?? s.interestResult,
            pathwayStatus: freshBot?.pathwayStatus ?? 'completed',
            pathwayPreference: freshBot?.pathwayPreference ?? s.pathwayPreference,
            consultationStatus: 'pending' as const,
            notifications: [],
            history: freshBot?.history ?? [],
            draft: {
              aptitudeAnswers: {},
              aptitudeCurrentIndex: 0,
              interestResponses: freshBot?.draft.interestResponses ?? {},
              interestCurrentPage: 0,
              updatedAt: now,
            },
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      logActivity({
        activity: 'Admin reset Grade 10 test bots',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: 'Reset aptitude exams for all 10 student test accounts while keeping their Grade 10 student profiles.',
        status: 'info',
      });
    },
    [logActivity]
  );

  const ensure100ItemAptitudeBank = useCallback(
    (actorName: string): number => {
      const expanded = build100ItemAptitudeBank(aptitudeQuestions);
      const activeTotal = expanded.filter((q) => q.status === 'active').length;
      setAptitudeQuestions(expanded);
      demoDataService.saveAptitudeQuestions(expanded);

      logActivity({
        activity: 'Admin loaded 100-item aptitude exam',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: `Prepared ${activeTotal} active aptitude questions across 6 domains for 100-item bot stress testing.`,
        status: 'info',
      });
      return activeTotal;
    },
    [aptitudeQuestions, logActivity]
  );

  const markNotificationRead = useCallback((studentId: string, notificationId: string) => {
    setStudents((prev) => {
      const next = prev.map((s) => {
        if (s.studentId !== studentId) return s;
        const existing = Array.isArray(s.notifications) ? s.notifications : [];
        return {
          ...s,
          notifications: existing.map((n) =>
            n.id === notificationId ? { ...n, read: true } : n
          ),
        };
      });
      demoDataService.saveStudents(next);
      return next;
    });
  }, []);

function extractSectionName(titleOrSection: string): string {
  const cleaned = titleOrSection.trim();
  if (!cleaned) return 'Einstein';
  const dashParts = cleaned.split(/[-—–]/);
  const tail = dashParts[dashParts.length - 1].replace(/^section\s+/i, '').trim();
  return tail || 'Einstein';
}

function buildNewStudentRecord(
  user: DemoUser,
  studentId: string,
  schoolName: string,
  academicYear: string
): StudentRecord {
  const now = new Date().toISOString();
  const section = extractSectionName(user.titleOrSection);
  const subjects: { code: SubjectCode; name: string; teacher: string }[] = [
    { code: 'math', name: 'Mathematics 10', teacher: 'Grade 10 Math Faculty' },
    { code: 'science', name: 'Science 10', teacher: 'Grade 10 Science Faculty' },
    { code: 'english', name: 'English 10', teacher: 'Grade 10 English Faculty' },
    { code: 'ict', name: 'ICT & Computer Systems', teacher: 'Grade 10 ICT Faculty' },
    { code: 'filipino', name: 'Filipino 10', teacher: 'Grade 10 Filipino Faculty' },
    { code: 'social_studies', name: 'Araling Panlipunan (Social Studies)', teacher: 'Grade 10 AP Faculty' },
    { code: 'tle_business', name: 'TLE — Entrepreneurship & Applied Skills', teacher: 'Grade 10 TLE Faculty' },
  ];

  const academics: SubjectGrade[] = subjects.map((sub) => ({
    id: `${studentId}-${sub.code}`,
    subjectCode: sub.code,
    subjectName: sub.name,
    academicYear,
    gradingPeriod: 'SY Final (Q1–Q4)',
    q1: 85,
    q2: 85,
    q3: 85,
    q4: 85,
    finalGrade: 85,
    teacher: sub.teacher,
    remarks: 'Passed',
  }));

  return {
    id: studentId,
    studentId,
    userId: user.id,
    assignedCounselorId: 'unassigned',
    fullName: user.fullName,
    email: user.email,
    contactNumber: '',
    avatarInitials: user.avatarInitials,
    gradeLevel: 'Grade 10',
    section,
    academicYear,
    school: schoolName,
    adviser: 'Assigned Class Adviser',
    guardianName: `Parent / Guardian of ${user.fullName.split(' ')[0]}`,
    guardianContact: '',
    bio: '',
    academics,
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
  };
}

  const createDemoUser = useCallback(
    (
      userInput: Omit<DemoUser, 'id' | 'createdAt' | 'lastLoginAt' | 'avatarInitials'>,
      actorName: string
    ): DemoUser => {
      const now = new Date().toISOString();
      const uniqueSuffix = String(Date.now()).slice(-4);
      const generatedStudentId =
        userInput.role === 'student'
          ? userInput.studentId?.trim() || `G10-2026-${uniqueSuffix}`
          : undefined;

      const created: DemoUser = {
        ...userInput,
        id: `usr-${Date.now()}`,
        studentId: generatedStudentId,
        avatarInitials: makeInitials(userInput.fullName),
        createdAt: now,
        lastLoginAt: 'Never',
      };

      setUsers((prev) => {
        const next = [created, ...prev];
        demoDataService.saveUsers(next);
        return next;
      });

      if (created.role === 'student' && generatedStudentId) {
        const newStudent = buildNewStudentRecord(
          created,
          generatedStudentId,
          settings.schoolName,
          settings.academicYear
        );
        setStudents((prev) => {
          const next = [newStudent, ...prev];
          demoDataService.saveStudents(next);
          return next;
        });
      }

      logActivity({
        activity: 'Account created',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: `Created ${created.role} account for ${created.fullName} (${created.email}).`,
        status: 'success',
      });
      return created;
    },
    [logActivity, settings.academicYear, settings.schoolName]
  );

  const updateDemoUser = useCallback(
    (userId: string, patch: Partial<Omit<DemoUser, 'id'>>, actorName: string) => {
      let updatedUserRecord: DemoUser | null = null;

      setUsers((prev) => {
        const next = prev.map((u) => {
          if (u.id !== userId) return u;
          const updatedName = patch.fullName ?? u.fullName;
          const nextRole = patch.role ?? u.role;
          const ensuredStudentId =
            nextRole === 'student'
              ? u.studentId || patch.studentId || `G10-2026-${String(Date.now()).slice(-4)}`
              : u.studentId;
          updatedUserRecord = {
            ...u,
            ...patch,
            studentId: ensuredStudentId,
            avatarInitials: makeInitials(updatedName),
          };
          return updatedUserRecord;
        });
        demoDataService.saveUsers(next);
        return next;
      });

      if (updatedUserRecord) {
        const synced = updatedUserRecord as DemoUser;
        if (synced.role === 'student' && synced.studentId) {
          setStudents((prev) => {
            const exists = prev.some(
              (s) => s.userId === userId || s.studentId === synced.studentId
            );
            const next = exists
              ? prev.map((s) =>
                  s.userId === userId || s.studentId === synced.studentId
                    ? {
                        ...s,
                        fullName: synced.fullName,
                        email: synced.email,
                        avatarInitials: synced.avatarInitials,
                        section: extractSectionName(synced.titleOrSection),
                      }
                    : s
                )
              : [
                  buildNewStudentRecord(
                    synced,
                    synced.studentId!,
                    settings.schoolName,
                    settings.academicYear
                  ),
                  ...prev,
                ];
            demoDataService.saveStudents(next);
            return next;
          });
        }
      }

      logActivity({
        activity: 'Updated user account',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: `Updated account metadata (${userId}).`,
        status: 'info',
      });
    },
    [logActivity, settings.academicYear, settings.schoolName]
  );

  const toggleDemoUserStatus = useCallback(
    (userId: string, actorName: string) => {
      let targetDesc = userId;
      let nextStatus: 'active' | 'inactive' = 'active';
      setUsers((prev) => {
        const next = prev.map((u) => {
          if (u.id !== userId) return u;
          nextStatus = u.status === 'active' ? 'inactive' : 'active';
          targetDesc = `${u.fullName} (${u.email})`;
          return { ...u, status: nextStatus };
        });
        demoDataService.saveUsers(next);
        return next;
      });
      logActivity({
        activity: nextStatus === 'active' ? 'Admin activated account' : 'Admin deactivated account',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: `Set account ${targetDesc} to ${nextStatus}.`,
        status: nextStatus === 'active' ? 'success' : 'warning',
      });
    },
    [logActivity]
  );

  const upsertAptitudeQuestion = useCallback(
    (question: AptitudeQuestion, actorName: string) => {
      let isEdit = false;
      setAptitudeQuestions((prev) => {
        const exists = prev.some((q) => q.id === question.id);
        isEdit = exists;
        const next = exists
          ? prev.map((q) => (q.id === question.id ? question : q))
          : [question, ...prev];
        demoDataService.saveAptitudeQuestions(next);
        return next;
      });
      logActivity({
        activity: isEdit ? 'Admin updated aptitude question' : 'Admin added aptitude question',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: `${isEdit ? 'Updated' : 'Created'} item ${question.id} (${question.domain}).`,
        status: 'info',
      });
    },
    [logActivity]
  );

  const importAptitudeQuestions = useCallback(
    (
      incoming: AptitudeQuestion[],
      mode: 'append' | 'replace',
      actorName: string
    ) => {
      if (!incoming.length) return;
      setAptitudeQuestions((prev) => {
        const next = mode === 'replace' ? [...incoming] : [...incoming, ...prev];
        demoDataService.saveAptitudeQuestions(next);
        return next;
      });
      logActivity({
        activity: 'Admin imported aptitude questionnaire',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: `Imported ${incoming.length} aptitude question(s) via CSV/Excel (${mode} mode).`,
        status: 'success',
      });
    },
    [logActivity]
  );

  const deleteAptitudeQuestion = useCallback(
    (questionId: string, actorName: string) => {
      setAptitudeQuestions((prev) => {
        const next = prev.filter((q) => q.id !== questionId);
        demoDataService.saveAptitudeQuestions(next);
        return next;
      });
      logActivity({
        activity: 'Admin removed aptitude question',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: `Deleted prototype aptitude item ${questionId}.`,
        status: 'warning',
      });
    },
    [logActivity]
  );

  const upsertInterestQuestion = useCallback(
    (question: InterestQuestion, actorName: string) => {
      let isEdit = false;
      setInterestQuestions((prev) => {
        const exists = prev.some((q) => q.id === question.id);
        isEdit = exists;
        const next = exists
          ? prev.map((q) => (q.id === question.id ? question : q))
          : [question, ...prev];
        demoDataService.saveInterestQuestions(next);
        return next;
      });
      logActivity({
        activity: isEdit ? 'Admin updated interest item' : 'Admin added interest item',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: `${isEdit ? 'Updated' : 'Created'} Likert statement ${question.id} (${question.domain}).`,
        status: 'info',
      });
    },
    [logActivity]
  );

  const importInterestQuestions = useCallback(
    (
      incoming: InterestQuestion[],
      mode: 'append' | 'replace',
      actorName: string
    ) => {
      if (!incoming.length) return;
      setInterestQuestions((prev) => {
        const next = mode === 'replace' ? [...incoming] : [...incoming, ...prev];
        demoDataService.saveInterestQuestions(next);
        return next;
      });
      logActivity({
        activity: 'Imported career interest questionnaire',
        category: 'admin',
        userName: actorName,
        role: 'counselor',
        details: `Imported ${incoming.length} career interest statement(s) via CSV/Excel (${mode} mode).`,
        status: 'success',
      });
    },
    [logActivity]
  );

  const scheduleExam = useCallback(
    (input: ScheduleExamInput): ScheduleEvent => {
      const now = new Date().toISOString();
      const matchedStudents =
        input.targetMode === 'section'
          ? students.filter(
              (s) =>
                input.targetSection === 'ALL' ||
                (input.targetSection && s.section === input.targetSection)
            )
          : students.filter((s) => input.targetStudentIds.includes(s.studentId));

      const resolvedIds = matchedStudents.map((s) => s.studentId);
      const resolvedNames = matchedStudents.map((s) => s.fullName);

      const newEvent: ScheduleEvent = {
        id: `sched-exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'exam',
        title: input.title.trim() || 'Scheduled Assessment Session',
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        venue: input.venue.trim() || 'Online / Guidance Testing Room',
        targetMode: input.targetMode,
        targetSection: input.targetMode === 'section' ? input.targetSection : undefined,
        targetStudentIds: resolvedIds,
        targetStudentNames: resolvedNames,
        assessmentType: input.assessmentType,
        notes: input.notes?.trim() || undefined,
        createdBy: input.counselorName,
        createdAt: now,
      };

      setSchedules((prev) => {
        const next = [newEvent, ...prev];
        demoDataService.saveSchedules(next);
        return next;
      });

      const targetSet = new Set(resolvedIds);
      const examLabel =
        input.assessmentType === 'both'
          ? 'Aptitude & Career Interest Assessments'
          : input.assessmentType === 'aptitude'
            ? 'Aptitude Assessment'
            : 'Career Interest Assessment';

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (!targetSet.has(s.studentId)) return s;
          const notif: StudentNotification = {
            id: `notif-exam-${Date.now()}-${s.studentId}`,
            studentId: s.studentId,
            kind: 'exam_schedule',
            scheduleId: newEvent.id,
            title: `Scheduled Exam: ${examLabel}`,
            sentBy: input.counselorName,
            sentAt: now,
            read: false,
            recommendedStrandCode: 'GAS',
            recommendedStrandName: examLabel,
            recommendedShortName: 'Exam Schedule',
            track: 'Academic Track',
            demoAlignmentScore: 0,
            secondaryStrands: [],
            simpleReason: `Your ${examLabel} has been scheduled on ${input.date} (${input.startTime}–${input.endTime}) at ${newEvent.venue}.`,
            keyHighlights: [
              `Assessment: ${examLabel}`,
              `Date: ${input.date}`,
              `Time Window: ${input.startTime} – ${input.endTime}`,
              `Venue: ${newEvent.venue}`,
            ],
            counselorMessage:
              input.notes?.trim() ||
              `Please log in during your assigned schedule window to complete your ${examLabel}.`,
            scheduledDate: input.date,
            scheduledStartTime: input.startTime,
            scheduledEndTime: input.endTime,
            scheduledVenue: newEvent.venue,
          };
          return {
            ...s,
            notifications: [notif, ...(Array.isArray(s.notifications) ? s.notifications : [])],
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      logActivity({
        activity: 'Counselor scheduled exam session',
        category: 'counseling',
        userName: input.counselorName,
        role: 'counselor',
        details: `Scheduled ${examLabel} on ${input.date} (${input.startTime}–${input.endTime}) for ${
          input.targetMode === 'section'
            ? `Section ${input.targetSection} (${resolvedIds.length} students)`
            : `${resolvedIds.length} individual student(s)`
        }.`,
        status: 'success',
      });

      return newEvent;
    },
    [students, logActivity]
  );

  const sendInterviewInvitation = useCallback(
    (input: SendInvitationInput): { event: ScheduleEvent; sentCount: number } => {
      const now = new Date().toISOString();
      const targetSet = new Set(input.studentIds);
      const matched = students.filter((s) => targetSet.has(s.studentId));
      const resolvedIds = matched.map((s) => s.studentId);
      const resolvedNames = matched.map((s) => s.fullName);

      const newEvent: ScheduleEvent = {
        id: `sched-int-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'interview',
        title:
          matched.length === 1
            ? `1-on-1 Interview: ${matched[0].fullName}`
            : `1-on-1 Counseling Interviews (${matched.length} students)`,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        venue: input.venue.trim() || 'Guidance Office — Consultation Room',
        targetMode: input.targetMode ?? 'individual',
        targetSection: input.targetSection,
        targetStudentIds: resolvedIds,
        targetStudentNames: resolvedNames,
        invitationLetter: input.invitationLetter.trim(),
        createdBy: input.counselorName,
        createdAt: now,
      };

      setSchedules((prev) => {
        const next = [newEvent, ...prev];
        demoDataService.saveSchedules(next);
        return next;
      });

      setStudents((prev) => {
        const next = prev.map((s) => {
          if (!targetSet.has(s.studentId)) return s;
          const report = generateMockRecommendation(s);
          const top = report.rankedStrands[0];
          const notif: StudentNotification = {
            id: `notif-inv-${Date.now()}-${s.studentId}`,
            studentId: s.studentId,
            kind: 'interview_invitation',
            scheduleId: newEvent.id,
            title: '1-on-1 Counseling Interview Invitation',
            sentBy: input.counselorName,
            sentAt: now,
            read: false,
            recommendedStrandCode: top.strandCode,
            recommendedStrandName: top.strandName,
            recommendedShortName: top.shortName,
            track: top.track,
            demoAlignmentScore: top.demoAlignmentScore,
            secondaryStrands: report.rankedStrands.slice(1, 3).map((alt) => ({
              shortName: alt.shortName,
              strandName: alt.strandName,
              score: alt.demoAlignmentScore,
            })),
            simpleReason: `You are invited to a 1-on-1 SHS Strand Counseling Interview on ${input.date} (${input.startTime}–${input.endTime}) at ${newEvent.venue}.`,
            keyHighlights: [
              `Interview Date: ${input.date}`,
              `Scheduled Time: ${input.startTime} – ${input.endTime}`,
              `Venue: ${newEvent.venue}`,
              `Counselor: ${input.counselorName}`,
            ],
            counselorMessage: input.invitationLetter.trim(),
            scheduledDate: input.date,
            scheduledStartTime: input.startTime,
            scheduledEndTime: input.endTime,
            scheduledVenue: newEvent.venue,
            invitationLetter: input.invitationLetter.trim(),
          };
          return {
            ...s,
            consultationStatus: 'scheduled' as const,
            notifications: [notif, ...(Array.isArray(s.notifications) ? s.notifications : [])],
          };
        });
        demoDataService.saveStudents(next);
        return next;
      });

      logActivity({
        activity: 'Counselor sent 1-on-1 interview invitation',
        category: 'counseling',
        userName: input.counselorName,
        role: 'counselor',
        details: `Sent scheduled 1-on-1 counseling interview invitation (${input.date} ${input.startTime}–${input.endTime}) to ${resolvedIds.length} student(s).`,
        status: 'success',
      });

      return { event: newEvent, sentCount: resolvedIds.length };
    },
    [students, logActivity]
  );

  const deleteScheduleEvent = useCallback(
    (scheduleId: string, actorName: string, actorRole: UserRole = 'counselor') => {
      setSchedules((prev) => {
        const next = prev.filter((ev) => ev.id !== scheduleId);
        demoDataService.saveSchedules(next);
        return next;
      });
      logActivity({
        activity: 'Schedule event removed',
        category: 'counseling',
        userName: actorName,
        role: actorRole,
        details: `Cancelled or removed schedule entry ${scheduleId}.`,
        status: 'warning',
      });
    },
    [logActivity]
  );

  const deleteInterestQuestion = useCallback(
    (questionId: string, actorName: string) => {
      setInterestQuestions((prev) => {
        const next = prev.filter((q) => q.id !== questionId);
        demoDataService.saveInterestQuestions(next);
        return next;
      });
      logActivity({
        activity: 'Removed interest item',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: `Deleted prototype interest statement ${questionId}.`,
        status: 'warning',
      });
    },
    [logActivity]
  );

  const updateSettings = useCallback(
    (patch: Partial<SystemSettings>, actorName: string) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        demoDataService.saveSettings(next);
        return next;
      });
      logActivity({
        activity: 'Admin updated system settings',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: 'Saved prototype configuration preferences.',
        status: 'info',
      });
    },
    [logActivity]
  );

  const resetDemoData = useCallback(() => {
    if (isBackendApiEnabled()) {
      void (async () => {
        try {
          await workspaceApi.reset();
          await refreshFromServer();
        } catch (err) {
          console.error('[WorkspaceSync] Failed to reset backend workspace:', err);
        }
      })();
      return;
    }
    const fresh = demoDataService.resetAll();
    setUsers(fresh.users);
    setStudents(fresh.students);
    setAptitudeQuestions(fresh.aptitudeQuestions);
    setInterestQuestions(fresh.interestQuestions);
    setSchedules(fresh.schedules);
    setActivityLogs(fresh.activityLogs);
    setSettings(fresh.settings);
  }, [refreshFromServer]);

  const createAccountAsync = useCallback(
    async (
      userInput: Omit<DemoUser, 'id' | 'createdAt' | 'lastLoginAt' | 'avatarInitials'>,
      actorName: string
    ) => {
      if (isBackendApiEnabled()) {
        await adminApi.createUser({
          username: userInput.username.trim().toLowerCase(),
          email: userInput.email.trim().toLowerCase(),
          full_name: userInput.fullName.trim(),
          password: userInput.password,
          role: userInput.role,
          section:
            userInput.role === 'student'
              ? extractSectionName(userInput.titleOrSection)
              : undefined,
          student_number:
            userInput.role === 'student' && userInput.studentId?.trim()
              ? userInput.studentId.trim()
              : undefined,
          is_active: userInput.status === 'active',
        });
        await refreshFromServer();
        return;
      }
      createDemoUser(userInput, actorName);
    },
    [createDemoUser, refreshFromServer]
  );

  const bulkImportAccountsAsync = useCallback(
    async (
      rows: {
        rowNumber: number;
        fullName: string;
        email: string;
        username: string;
        idNumber: string;
        password: string;
        role: UserRole;
        section: string;
        titleOrSection: string;
        status: DemoUser['status'];
      }[],
      actorName: string
    ) => {
      if (!rows.length) {
        return { createdCount: 0, skippedCount: 0, skipped: [] };
      }

      if (isBackendApiEnabled()) {
        const res = await adminApi.bulkImportUsers(
          rows.map((r) => ({
            row_number: r.rowNumber,
            full_name: r.fullName.trim(),
            email: r.email.trim().toLowerCase(),
            username: r.username.trim().toLowerCase(),
            student_number: r.idNumber.trim(),
            password: r.password.trim(),
            role: r.role,
            section: r.role === 'student' ? r.section.trim() : undefined,
            is_active: r.status === 'active',
          }))
        );
        await refreshFromServer();
        return {
          createdCount: res.created_count,
          skippedCount: res.skipped_count,
          skipped: res.skipped.map((s) => ({
            rowNumber: s.row_number,
            email: s.email,
            studentNumber: s.student_number,
            reason: s.reason,
          })),
        };
      }

      // Local fallback mode when backend API URL is not configured
      const existingEmails = new Set(users.map((u) => u.email.trim().toLowerCase()));
      const existingUsernames = new Set(users.map((u) => u.username.trim().toLowerCase()));
      const existingStudentIds = new Set(
        users.map((u) => (u.studentId ?? '').trim().toLowerCase()).filter(Boolean)
      );

      const now = new Date().toISOString();
      const createdUsers: DemoUser[] = [];
      const createdStudents: StudentRecord[] = [];
      const skipped: { rowNumber: number; email: string; studentNumber: string; reason: string }[] =
        [];

      rows.forEach((row, index) => {
        const email = row.email.trim().toLowerCase();
        const username = row.username.trim().toLowerCase() || email;
        const idNumber = row.idNumber.trim();

        if (existingEmails.has(email) || existingUsernames.has(username)) {
          skipped.push({
            rowNumber: row.rowNumber,
            email,
            studentNumber: idNumber,
            reason: 'Email or username already exists.',
          });
          return;
        }
        if (row.role === 'student' && existingStudentIds.has(idNumber.toLowerCase())) {
          skipped.push({
            rowNumber: row.rowNumber,
            email,
            studentNumber: idNumber,
            reason: 'Student ID number already exists.',
          });
          return;
        }

        const created: DemoUser = {
          id: `usr-${Date.now()}-${index}`,
          username,
          email,
          password: row.password.trim() || idNumber,
          fullName: row.fullName.trim(),
          role: row.role,
          status: row.status,
          avatarInitials: makeInitials(row.fullName),
          titleOrSection: row.titleOrSection,
          studentId: row.role === 'student' ? idNumber : undefined,
          createdAt: now,
          lastLoginAt: 'Never',
        };
        createdUsers.push(created);
        existingEmails.add(email);
        existingUsernames.add(username);

        if (created.role === 'student') {
          existingStudentIds.add(idNumber.toLowerCase());
          createdStudents.push(
            buildNewStudentRecord(created, idNumber, settings.schoolName, settings.academicYear)
          );
        }
      });

      if (createdUsers.length > 0) {
        setUsers((prev) => {
          const next = [...createdUsers, ...prev];
          demoDataService.saveUsers(next);
          return next;
        });
      }
      if (createdStudents.length > 0) {
        setStudents((prev) => {
          const next = [...createdStudents, ...prev];
          demoDataService.saveStudents(next);
          return next;
        });
      }

      logActivity({
        activity: 'Bulk student directory imported',
        category: 'admin',
        userName: actorName,
        role: 'admin',
        details: `Imported ${createdUsers.length} account(s) from CSV/Excel, skipped ${skipped.length}.`,
        status: 'success',
      });

      return {
        createdCount: createdUsers.length,
        skippedCount: skipped.length,
        skipped,
      };
    },
    [logActivity, refreshFromServer, settings.academicYear, settings.schoolName, users]
  );

  const updateAccountAsync = useCallback(
    async (userId: string, patch: Partial<Omit<DemoUser, 'id'>>, actorName: string) => {
      if (isBackendApiEnabled()) {
        await adminApi.updateUser(userId, {
          full_name: patch.fullName?.trim(),
          username: patch.username?.trim().toLowerCase(),
          email: patch.email?.trim().toLowerCase(),
          password: patch.password && patch.password.trim() ? patch.password : undefined,
          role: patch.role,
          is_active: patch.status ? patch.status === 'active' : undefined,
          section:
            patch.role === 'student' && patch.titleOrSection
              ? extractSectionName(patch.titleOrSection)
              : undefined,
        });
        await refreshFromServer();
        return;
      }
      updateDemoUser(userId, patch, actorName);
    },
    [refreshFromServer, updateDemoUser]
  );

  const toggleAccountStatusAsync = useCallback(
    async (userId: string, actorName: string) => {
      if (isBackendApiEnabled()) {
        const target = users.find((u) => u.id === userId);
        if (!target) return;
        await adminApi.updateUser(userId, { is_active: target.status !== 'active' });
        await refreshFromServer();
        return;
      }
      toggleDemoUserStatus(userId, actorName);
    },
    [refreshFromServer, toggleDemoUserStatus, users]
  );

  return (
    <DemoDataContext.Provider
      value={{
        users,
        students,
        aptitudeQuestions,
        interestQuestions,
        schedules,
        activityLogs,
        settings,
        getStudentById,
        updateStudentPersonalInfo,
        saveAptitudeDraft,
        submitAptitudeAssessment,
        terminateAptitudeWithZero,
        saveInterestDraft,
        submitInterestAssessment,
        terminateInterestWithZero,
        savePathwayPreferences,
        addCounselorNote,
        updateConsultationStatus,
        sendRecommendationToStudent,
        sendBulkRecommendationsToStudents,
        scheduleExam,
        sendInterviewInvitation,
        deleteScheduleEvent,
        markNotificationRead,
        runBotExamBatch,
        resetBotAssessments,
        ensure100ItemAptitudeBank,
        createDemoUser,
        updateDemoUser,
        toggleDemoUserStatus,
        upsertAptitudeQuestion,
        importAptitudeQuestions,
        deleteAptitudeQuestion,
        upsertInterestQuestion,
        importInterestQuestions,
        deleteInterestQuestion,
        updateSettings,
        logActivity,
        resetDemoData,
        isSyncingFromServer,
        refreshFromServer,
        createAccountAsync,
        bulkImportAccountsAsync,
        updateAccountAsync,
        toggleAccountStatusAsync,
      }}
    >
      {children}
    </DemoDataContext.Provider>
  );
};

export function useDemoData(): DemoDataContextValue {
  const ctx = useContext(DemoDataContext);
  if (!ctx) {
    throw new Error('useDemoData must be used within DemoDataProvider');
  }
  return ctx;
}
