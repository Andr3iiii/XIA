import { describe, expect, it } from 'vitest';
import { INITIAL_INTEREST_QUESTIONS } from '@/data/interestQuestions';
import { INITIAL_STUDENTS } from '@/data/students';
import {
  APTITUDE_TEMPLATE_ROWS,
  parseAptitudeRows,
} from '@/utils/import/aptitudeFileParser';
import {
  calculateAcademicGWA,
  calculateAptitudeResult,
  calculateInterestResult,
} from '@/utils/scoring/assessmentScoring';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import { computePsychometricSummary } from '@/utils/analytics/psychometricAnalytics';

const SAMPLE_UPLOADED_QUESTIONS = parseAptitudeRows(APTITUDE_TEMPLATE_ROWS).questions;

describe('Phase 1 Demo Scoring & Recommendation Engine', () => {
  it('scores aptitude questions accurately (1 per correct, 0 per incorrect)', () => {
    const allCorrect: Record<string, string> = {};
    for (const q of SAMPLE_UPLOADED_QUESTIONS) {
      allCorrect[q.id] = q.correctOptionId;
    }
    const perfect = calculateAptitudeResult(SAMPLE_UPLOADED_QUESTIONS, allCorrect);
    expect(perfect.rawScore).toBe(SAMPLE_UPLOADED_QUESTIONS.length);
    expect(perfect.overallPercentage).toBe(100);
    expect(perfect.domainScores.numerical.percentage).toBe(100);

    const noneCorrect: Record<string, string> = {};
    const zero = calculateAptitudeResult(SAMPLE_UPLOADED_QUESTIONS, noneCorrect);
    expect(zero.rawScore).toBe(0);
    expect(zero.overallPercentage).toBe(0);
  });

  it('normalizes 5-point Likert interest scores via ((avg - 1) / 4) * 100', () => {
    const allFives: Record<string, number> = {};
    const allThrees: Record<string, number> = {};
    const allOnes: Record<string, number> = {};

    for (const q of INITIAL_INTEREST_QUESTIONS) {
      allFives[q.id] = 5;
      allThrees[q.id] = 3;
      allOnes[q.id] = 1;
    }

    expect(
      calculateInterestResult(INITIAL_INTEREST_QUESTIONS, allFives).domainScores.science_research
        .normalizedScore
    ).toBe(100);
    expect(
      calculateInterestResult(INITIAL_INTEREST_QUESTIONS, allThrees).domainScores.science_research
        .normalizedScore
    ).toBe(50);
    expect(
      calculateInterestResult(INITIAL_INTEREST_QUESTIONS, allOnes).domainScores.science_research
        .normalizedScore
    ).toBe(0);
  });

  it('produces deterministic recommendations and simulated explanations across repeated runs', () => {
    const maya = INITIAL_STUDENTS.find((s) => s.studentId === 'G10-2026-0101')!;
    const run1 = generateMockRecommendation(maya);
    const run2 = generateMockRecommendation(maya);

    expect(run1).toEqual(run2);
    expect(run1.topStrand).toBe('STEM');
    expect(run1.rankedStrands).toHaveLength(7);
    expect(run1.rankedStrands[0].factors.length).toBeGreaterThan(0);
    expect(run1.engineBadge).toBe('Prototype Recommendation — Demo Logic');
    expect(run1.explanationDisclaimer).toContain('Simulated explanation');
  });

  it('ranks varied student profiles across distinct strands (STEM, ABM, HUMSS, TVL_ICT, ARTS_DESIGN, SPORTS)', () => {
    const byId = (id: string) =>
      generateMockRecommendation(INITIAL_STUDENTS.find((s) => s.studentId === id)!).topStrand;

    expect(byId('G10-2026-0101')).toBe('STEM');
    expect(byId('G10-2026-0103')).toBe('ABM');
    expect(byId('G10-2026-0104')).toBe('HUMSS');
    expect(byId('G10-2026-0105')).toBe('TVL_ICT');
    expect(byId('G10-2026-0106')).toBe('ARTS_DESIGN');
    expect(byId('G10-2026-0107')).toBe('SPORTS');
  });

  it('derives psychometric analytics consistently from the centralized student dataset', () => {
    const summary = computePsychometricSummary(INITIAL_STUDENTS);
    expect(summary.totalStudents).toBe(INITIAL_STUDENTS.length);
    const sumBreakdown = summary.completionBreakdown.reduce((s, b) => s + b.count, 0);
    expect(sumBreakdown).toBe(INITIAL_STUDENTS.length);
    expect(calculateAcademicGWA(INITIAL_STUDENTS[0].academics)).toBeGreaterThan(80);
  });
});
