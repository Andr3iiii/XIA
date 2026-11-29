import {
  APTITUDE_DOMAINS,
  APTITUDE_DOMAIN_META,
  INTEREST_DOMAINS,
  INTEREST_DOMAIN_META,
  STRAND_LIST,
} from '@/data/strands';
import type {
  AnalyticsFilterState,
  AptitudeDomain,
  InterestDomain,
  ScoreFrequencyPoint,
  StrandCode,
  StudentRecord,
} from '@/types';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';

export function filterStudentsForAnalytics(
  students: StudentRecord[],
  filters: AnalyticsFilterState
): StudentRecord[] {
  return students.filter((s) => {
    if (filters.academicYear !== 'all' && s.academicYear !== filters.academicYear) {
      return false;
    }
    if (filters.gradeLevel !== 'all' && s.gradeLevel !== filters.gradeLevel) {
      return false;
    }
    if (filters.section !== 'all' && s.section !== filters.section) {
      return false;
    }
    if (filters.assessmentStatus !== 'all') {
      const overallStatus = getOverallAssessmentStatus(s);
      if (overallStatus !== filters.assessmentStatus) {
        return false;
      }
    }
    return true;
  });
}

export function getOverallAssessmentStatus(
  student: StudentRecord
): 'completed' | 'in_progress' | 'not_started' {
  if (
    student.aptitudeStatus === 'completed' &&
    student.interestStatus === 'completed'
  ) {
    return 'completed';
  }
  if (
    student.aptitudeStatus === 'not_started' &&
    student.interestStatus === 'not_started' &&
    student.pathwayStatus === 'not_started'
  ) {
    return 'not_started';
  }
  return 'in_progress';
}

export interface PsychometricSummaryMetrics {
  totalStudents: number;
  assessedStudents: number;
  completionRate: number;
  avgNumerical: number;
  avgLogical: number;
  avgVerbal: number;
  highestAptitudeDomain: { label: string; score: number };
  highestInterestDomain: { label: string; score: number };
  aptitudeDomainAverages: { domain: AptitudeDomain; label: string; average: number }[];
  interestDomainAverages: { domain: InterestDomain; label: string; average: number }[];
  strandDistribution: { strand: StrandCode; label: string; count: number; color: string }[];
  completionBreakdown: { status: string; count: number; color: string }[];
  scoreDistributionBuckets: { band: string; students: number }[];
}

export function computePsychometricSummary(
  students: StudentRecord[],
  selectedDomain: AptitudeDomain | 'all' = 'all'
): PsychometricSummaryMetrics {
  const totalStudents = students.length;
  const assessed = students.filter((s) => s.aptitudeResult !== null);
  const interestAssessed = students.filter((s) => s.interestResult !== null);
  const completedAll = students.filter(
    (s) => getOverallAssessmentStatus(s) === 'completed'
  );
  const inProgress = students.filter(
    (s) => getOverallAssessmentStatus(s) === 'in_progress'
  );
  const notStarted = students.filter(
    (s) => getOverallAssessmentStatus(s) === 'not_started'
  );

  const completionRate =
    totalStudents > 0 ? Math.round((completedAll.length / totalStudents) * 100) : 0;

  const aptitudeDomainAverages = APTITUDE_DOMAINS.map((domain) => {
    if (!assessed.length) {
      return { domain, label: APTITUDE_DOMAIN_META[domain].shortLabel, average: 0 };
    }
    const sum = assessed.reduce(
      (acc, s) => acc + (s.aptitudeResult?.domainScores[domain].percentage ?? 0),
      0
    );
    return {
      domain,
      label: APTITUDE_DOMAIN_META[domain].shortLabel,
      average: Math.round(sum / assessed.length),
    };
  });

  const interestDomainAverages = INTEREST_DOMAINS.map((domain) => {
    if (!interestAssessed.length) {
      return { domain, label: INTEREST_DOMAIN_META[domain].shortLabel, average: 0 };
    }
    const sum = interestAssessed.reduce(
      (acc, s) => acc + (s.interestResult?.domainScores[domain].normalizedScore ?? 0),
      0
    );
    return {
      domain,
      label: INTEREST_DOMAIN_META[domain].shortLabel,
      average: Math.round(sum / interestAssessed.length),
    };
  });

  const highestApt = [...aptitudeDomainAverages].sort((a, b) => b.average - a.average)[0] ?? {
    label: 'N/A',
    average: 0,
  };
  const highestInt = [...interestDomainAverages].sort((a, b) => b.average - a.average)[0] ?? {
    label: 'N/A',
    average: 0,
  };

  // Strand distribution from deterministic mock recommendations on completed/assessed students
  const strandCounts = new Map<StrandCode, number>();
  for (const s of STRAND_LIST) {
    strandCounts.set(s.code, 0);
  }
  for (const student of completedAll) {
    const rec = generateMockRecommendation(student);
    strandCounts.set(rec.topStrand, (strandCounts.get(rec.topStrand) ?? 0) + 1);
  }
  const strandDistribution = STRAND_LIST.map((s) => ({
    strand: s.code,
    label: s.shortName,
    count: strandCounts.get(s.code) ?? 0,
    color: s.accentColor,
  }));

  // Score distribution histogram (0-20, 21-40, 41-60, 61-80, 81-100)
  const buckets = [
    { band: '0–20%', min: 0, max: 20, students: 0 },
    { band: '21–40%', min: 21, max: 40, students: 0 },
    { band: '41–60%', min: 41, max: 60, students: 0 },
    { band: '61–80%', min: 61, max: 80, students: 0 },
    { band: '81–100%', min: 81, max: 100, students: 0 },
  ];

  for (const student of assessed) {
    const score =
      selectedDomain === 'all'
        ? student.aptitudeResult?.overallPercentage ?? 0
        : student.aptitudeResult?.domainScores[selectedDomain].percentage ?? 0;
    const match = buckets.find((b) => score >= b.min && score <= b.max);
    if (match) match.students += 1;
  }

  return {
    totalStudents,
    assessedStudents: assessed.length,
    completionRate,
    avgNumerical:
      aptitudeDomainAverages.find((d) => d.domain === 'numerical')?.average ?? 0,
    avgLogical:
      aptitudeDomainAverages.find((d) => d.domain === 'logical')?.average ?? 0,
    avgVerbal:
      aptitudeDomainAverages.find((d) => d.domain === 'verbal')?.average ?? 0,
    highestAptitudeDomain: { label: highestApt.label, score: highestApt.average },
    highestInterestDomain: { label: highestInt.label, score: highestInt.average },
    aptitudeDomainAverages,
    interestDomainAverages,
    strandDistribution,
    completionBreakdown: [
      { status: 'Completed', count: completedAll.length, color: '#059669' },
      { status: 'In Progress', count: inProgress.length, color: '#d97706' },
      { status: 'Not Started', count: notStarted.length, color: '#94a3b8' },
    ],
    scoreDistributionBuckets: buckets.map(({ band, students: count }) => ({
      band,
      students: count,
    })),
  };
}

/**
 * Fictional Grade 10 Cohort Score Frequency (1–10 Scale) for Psychometric Prototype Visualization.
 * Explicit fictional demo dataset illustrating bell-curve frequency inspection (Phase 3 placeholder).
 */
export const FICTIONAL_SCORE_FREQUENCY_BY_DOMAIN: Record<
  AptitudeDomain | 'all',
  ScoreFrequencyPoint[]
> = {
  all: [
    { score: 1, label: '1', students: 12 },
    { score: 2, label: '2', students: 20 },
    { score: 3, label: '3', students: 40 },
    { score: 4, label: '4', students: 85 },
    { score: 5, label: '5', students: 130 },
    { score: 6, label: '6', students: 160 },
    { score: 7, label: '7', students: 95 },
    { score: 8, label: '8', students: 45 },
    { score: 9, label: '9', students: 12 },
    { score: 10, label: '10', students: 4 },
  ],
  numerical: [
    { score: 1, label: '1', students: 16 },
    { score: 2, label: '2', students: 26 },
    { score: 3, label: '3', students: 48 },
    { score: 4, label: '4', students: 92 },
    { score: 5, label: '5', students: 134 },
    { score: 6, label: '6', students: 142 },
    { score: 7, label: '7', students: 84 },
    { score: 8, label: '8', students: 41 },
    { score: 9, label: '9', students: 15 },
    { score: 10, label: '10', students: 5 },
  ],
  logical: [
    { score: 1, label: '1', students: 10 },
    { score: 2, label: '2', students: 18 },
    { score: 3, label: '3', students: 38 },
    { score: 4, label: '4', students: 79 },
    { score: 5, label: '5', students: 128 },
    { score: 6, label: '6', students: 164 },
    { score: 7, label: '7', students: 102 },
    { score: 8, label: '8', students: 46 },
    { score: 9, label: '9', students: 14 },
    { score: 10, label: '10', students: 4 },
  ],
  verbal: [
    { score: 1, label: '1', students: 8 },
    { score: 2, label: '2', students: 16 },
    { score: 3, label: '3', students: 34 },
    { score: 4, label: '4', students: 74 },
    { score: 5, label: '5', students: 122 },
    { score: 6, label: '6', students: 158 },
    { score: 7, label: '7', students: 112 },
    { score: 8, label: '8', students: 55 },
    { score: 9, label: '9', students: 18 },
    { score: 10, label: '10', students: 6 },
  ],
  analytical: [
    { score: 1, label: '1', students: 14 },
    { score: 2, label: '2', students: 22 },
    { score: 3, label: '3', students: 44 },
    { score: 4, label: '4', students: 88 },
    { score: 5, label: '5', students: 136 },
    { score: 6, label: '6', students: 150 },
    { score: 7, label: '7', students: 90 },
    { score: 8, label: '8', students: 42 },
    { score: 9, label: '9', students: 13 },
    { score: 10, label: '10', students: 4 },
  ],
  scientific: [
    { score: 1, label: '1', students: 11 },
    { score: 2, label: '2', students: 21 },
    { score: 3, label: '3', students: 42 },
    { score: 4, label: '4', students: 82 },
    { score: 5, label: '5', students: 129 },
    { score: 6, label: '6', students: 155 },
    { score: 7, label: '7', students: 98 },
    { score: 8, label: '8', students: 47 },
    { score: 9, label: '9', students: 13 },
    { score: 10, label: '10', students: 5 },
  ],
  technical: [
    { score: 1, label: '1', students: 15 },
    { score: 2, label: '2', students: 25 },
    { score: 3, label: '3', students: 46 },
    { score: 4, label: '4', students: 90 },
    { score: 5, label: '5', students: 132 },
    { score: 6, label: '6', students: 145 },
    { score: 7, label: '7', students: 88 },
    { score: 8, label: '8', students: 44 },
    { score: 9, label: '9', students: 14 },
    { score: 10, label: '10', students: 4 },
  ],
};
