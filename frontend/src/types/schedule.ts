export type ScheduleEventType = 'exam' | 'interview';

export type ExamAssessmentType = 'aptitude' | 'interest' | 'both';

export type ScheduleTargetMode = 'individual' | 'section';

export interface ScheduleEvent {
  id: string;
  type: ScheduleEventType;
  title: string;
  /** Local date string YYYY-MM-DD */
  date: string;
  /** 24-hour time string HH:mm */
  startTime: string;
  /** 24-hour time string HH:mm */
  endTime: string;
  venue: string;
  targetMode: ScheduleTargetMode;
  /** Populated when targetMode === 'section' (e.g., 'Einstein', 'Newton', 'Rizal', or 'ALL') */
  targetSection?: string;
  /** Student IDs targeted (explicit list for individual or resolved snapshot for section) */
  targetStudentIds: string[];
  targetStudentNames: string[];
  /** Present when type === 'exam' */
  assessmentType?: ExamAssessmentType;
  /** Present when type === 'interview' */
  invitationLetter?: string;
  createdBy: string;
  createdAt: string;
  notes?: string;
}
