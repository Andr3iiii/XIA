import { describe, expect, it } from 'vitest';
import { INITIAL_DEMO_USERS } from '@/data/demoUsers';
import { INITIAL_INTEREST_QUESTIONS } from '@/data/interestQuestions';
import { INITIAL_STUDENTS } from '@/data/students';
import {
  APTITUDE_TEMPLATE_ROWS,
  parseAptitudeRows,
} from '@/utils/import/aptitudeFileParser';
import { getDashboardPathForRole } from '@/context/AuthContext';
import { demoDataService } from '@/services/demo/demoDataService';
import {
  calculateAptitudeResult,
  calculateInterestResult,
} from '@/utils/scoring/assessmentScoring';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import {
  computePsychometricSummary,
  filterStudentsForAnalytics,
} from '@/utils/analytics/psychometricAnalytics';

const SAMPLE_UPLOADED_QUESTIONS = parseAptitudeRows(APTITUDE_TEMPLATE_ROWS).questions;

describe('Phase 1 Workflow Integrity & Cross-Portal Consistency', () => {
  it('maps each role to its dedicated portal dashboard path', () => {
    expect(getDashboardPathForRole('student')).toBe('/student/aptitude');
    expect(getDashboardPathForRole('counselor')).toBe('/counselor/dashboard');
    expect(getDashboardPathForRole('admin')).toBe('/admin/dashboard');
  });

  it('wipes all aptitude scores, interest results, counseling notes, notifications, logs, and aptitude bank on resetAll()', () => {
    const wiped = demoDataService.resetAll();
    expect(wiped.aptitudeQuestions).toHaveLength(0);
    expect(wiped.activityLogs).toHaveLength(0);
    wiped.students.forEach((s) => {
      expect(s.aptitudeStatus).toBe('not_started');
      expect(s.aptitudeResult).toBeNull();
      expect(s.interestStatus).toBe('not_started');
      expect(s.interestResult).toBeNull();
      expect(s.pathwayStatus).toBe('not_started');
      expect(s.pathwayPreference).toBeNull();
      expect(s.consultationStatus).toBe('pending');
      expect(s.counselorNotes).toHaveLength(0);
      expect(s.history).toHaveLength(0);
      expect(s.notifications).toHaveLength(0);
    });
  });

  it('links demo student accounts to matching records in the centralized student dataset', () => {
    const demoStudents = INITIAL_DEMO_USERS.filter((u) => u.role === 'student');
    expect(demoStudents.length).toBeGreaterThanOrEqual(2);

    for (const user of demoStudents) {
      const record = INITIAL_STUDENTS.find((s) => s.studentId === user.studentId);
      expect(record).toBeDefined();
      expect(record?.fullName).toBe(user.fullName);
    }
  });

  it('completes a fresh student assessment flow using uploaded questions and produces a full recommendation report', () => {
    const carlos = INITIAL_STUDENTS.find((s) => s.studentId === 'G10-2026-0102')!;
    expect(carlos.aptitudeStatus).toBe('not_started');
    expect(generateMockRecommendation(carlos).isCompleteProfile).toBe(false);

    const aptAnswers: Record<string, string> = {};
    SAMPLE_UPLOADED_QUESTIONS.forEach((q) => {
      aptAnswers[q.id] = q.correctOptionId;
    });
    const intResponses: Record<string, number> = {};
    INITIAL_INTEREST_QUESTIONS.forEach((q) => {
      intResponses[q.id] = q.domain === 'business_entrepreneurship' ? 5 : 3;
    });

    const completedCarlos = {
      ...carlos,
      aptitudeStatus: 'completed' as const,
      interestStatus: 'completed' as const,
      aptitudeResult: calculateAptitudeResult(SAMPLE_UPLOADED_QUESTIONS, aptAnswers),
      interestResult: calculateInterestResult(INITIAL_INTEREST_QUESTIONS, intResponses),
    };

    const report = generateMockRecommendation(completedCarlos);
    expect(report.isCompleteProfile).toBe(true);
    expect(report.rankedStrands).toHaveLength(7);
    expect(report.rankedStrands[0].rank).toBe(1);
    expect(report.rankedStrands[0].demoAlignmentScore).toBeGreaterThanOrEqual(
      report.rankedStrands[1].demoAlignmentScore
    );
  });

  it('keeps pathway preferences separate from STEM/ABM/HUMSS scoring (no target leakage)', () => {
    const maya = INITIAL_STUDENTS.find((s) => s.studentId === 'G10-2026-0101')!;
    const reportOriginal = generateMockRecommendation(maya);

    const mayaChangedPathway = {
      ...maya,
      pathwayPreference: {
        selectedPathwayIds: ['law', 'communication'],
        primaryPathwayId: 'law',
        isUndecided: false,
        personalReflection: 'Changed career curiosity only',
        sportsActivityLevel: 'low' as const,
        updatedAt: new Date().toISOString(),
      },
    };
    const reportChanged = generateMockRecommendation(mayaChangedPathway);

    expect(reportChanged.topStrand).toBe(reportOriginal.topStrand);
    expect(reportChanged.rankedStrands[0].demoAlignmentScore).toBe(
      reportOriginal.rankedStrands[0].demoAlignmentScore
    );
  });

  it('filters psychometric analytics accurately by year, section, and status', () => {
    const sy2526 = filterStudentsForAnalytics(INITIAL_STUDENTS, {
      academicYear: '2025-2026',
      gradeLevel: 'all',
      section: 'all',
      aptitudeDomain: 'all',
      assessmentStatus: 'all',
    });
    expect(sy2526.length).toBe(26);

    const einsteinCompleted = filterStudentsForAnalytics(INITIAL_STUDENTS, {
      academicYear: '2025-2026',
      gradeLevel: 'Grade 10',
      section: 'Einstein',
      aptitudeDomain: 'numerical',
      assessmentStatus: 'completed',
    });
    const summary = computePsychometricSummary(einsteinCompleted, 'numerical');
    expect(summary.totalStudents).toBe(einsteinCompleted.length);
    expect(summary.completionRate).toBe(100);
  });
});
