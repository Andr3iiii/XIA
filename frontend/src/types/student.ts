import type {
  AptitudeResult,
  AssessmentDraft,
  AssessmentStatus,
  InterestResult,
  PathwayPreference,
} from './assessment';
import type { StrandCode } from './recommendation';

export type SubjectCode =
  | 'math'
  | 'science'
  | 'english'
  | 'ict'
  | 'filipino'
  | 'social_studies'
  | 'tle_business';

export interface SubjectGrade {
  id: string;
  subjectCode: SubjectCode;
  subjectName: string;
  academicYear: string;
  gradingPeriod: string;
  q1: number;
  q2: number;
  q3: number;
  q4: number;
  finalGrade: number;
  teacher: string;
  remarks: 'Passed' | 'With Honors' | 'With High Honors';
}

export type ConsultationStatus =
  | 'pending'
  | 'scheduled'
  | 'completed'
  | 'needs_followup';

export interface CounselorNote {
  id: string;
  studentId: string;
  counselorId: string;
  counselorName: string;
  createdAt: string;
  status: ConsultationStatus;
  summary: string;
  followUpDate?: string;
  discussedStrands: string[];
}

export interface AssessmentHistoryItem {
  id: string;
  studentId: string;
  type: 'aptitude' | 'interest' | 'pathway' | 'recommendation';
  title: string;
  completedAt: string;
  summaryMetric: string;
  status: 'Completed' | 'Updated' | 'Generated';
}

export interface StudentNotification {
  id: string;
  studentId: string;
  kind?: 'report' | 'interview_invitation' | 'exam_schedule';
  scheduleId?: string;
  title: string;
  sentBy: string;
  sentAt: string;
  read: boolean;
  recommendedStrandCode: StrandCode;
  recommendedStrandName: string;
  recommendedShortName: string;
  track: string;
  demoAlignmentScore: number;
  secondaryStrands: { shortName: string; strandName: string; score: number }[];
  simpleReason: string;
  keyHighlights: string[];
  counselorMessage: string;
  /** 1-on-1 Interview Invitation or Exam Schedule details */
  scheduledDate?: string;
  scheduledStartTime?: string;
  scheduledEndTime?: string;
  scheduledVenue?: string;
  invitationLetter?: string;
}

export interface PhysicalAthleticContext {
  athleticParticipationLevel: 0 | 1 | 2 | 3; // 0=None, 1=Recreational, 2=Varsity/Club, 3=Division/Regional+
  physicalEngagementScore: number; // 0-100 documented weekly physical engagement
  pePerformanceGrade?: number; // Optional read-only PE grade (0-100)
  updatedAt?: string;
}

export interface StudentRecord {
  id: string;
  studentId: string;
  userId?: string;
  fullName: string;
  email: string;
  gradeLevel: string;
  section: string;
  academicYear: string;
  school: string;
  adviser: string;
  assignedCounselorId: string;
  avatarInitials: string;
  contactNumber: string;
  guardianName: string;
  guardianContact: string;
  bio: string;
  academics: SubjectGrade[];
  physicalAthleticContext?: PhysicalAthleticContext;
  aptitudeStatus: AssessmentStatus;
  interestStatus: AssessmentStatus;
  pathwayStatus: AssessmentStatus;
  aptitudeResult: AptitudeResult | null;
  interestResult: InterestResult | null;
  pathwayPreference: PathwayPreference | null;
  draft: AssessmentDraft;
  consultationStatus: ConsultationStatus;
  counselorNotes: CounselorNote[];
  history: AssessmentHistoryItem[];
  notifications: StudentNotification[];
}
