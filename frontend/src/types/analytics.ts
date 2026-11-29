import type { AptitudeDomain, AssessmentStatus } from './assessment';
import type { UserRole } from './auth';

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  activity: string;
  category: 'auth' | 'assessment' | 'counseling' | 'admin' | 'system';
  userName: string;
  role: UserRole;
  details: string;
  status: 'success' | 'info' | 'warning';
}

export interface SystemSettings {
  schoolName: string;
  academicYear: string;
  assessmentVersion: string;
  allowDemoRetake: boolean;
  showPrototypeDisclaimer: boolean;
  requireCounselorReviewNotice: boolean;
  defaultTheme: 'light' | 'dark';
}

export interface AnalyticsFilterState {
  academicYear: string;
  gradeLevel: string;
  section: string;
  aptitudeDomain: AptitudeDomain | 'all';
  assessmentStatus: AssessmentStatus | 'all';
}

export interface ScoreFrequencyPoint {
  score: number;
  label: string;
  students: number;
}
