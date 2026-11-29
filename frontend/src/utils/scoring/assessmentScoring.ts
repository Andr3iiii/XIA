import {
  APTITUDE_DOMAINS,
  APTITUDE_DOMAIN_META,
  INTEREST_DOMAINS,
  INTEREST_DOMAIN_META,
} from '@/data/strands';
import type {
  AptitudeDomain,
  AptitudeDomainScore,
  AptitudeQuestion,
  AptitudeResult,
  InterestDomain,
  InterestDomainScore,
  InterestQuestion,
  InterestResult,
  SubjectGrade,
} from '@/types';

/**
 * Deterministic Phase 1 Demo Aptitude Scoring:
 * - Correct answer = 1, Incorrect = 0
 * - Domain score = (correct / total) * 100
 * NOTE: Prototype scoring only; not psychometrically normed.
 */
export function calculateAptitudeResult(
  questions: AptitudeQuestion[],
  answers: Record<string, string>,
  completedAt: string = new Date().toISOString()
): AptitudeResult {
  const activeQuestions = questions.filter((q) => q.status === 'active');
  const domainScores = {} as Record<AptitudeDomain, AptitudeDomainScore>;

  let rawScore = 0;
  const totalQuestions = activeQuestions.length;

  for (const domain of APTITUDE_DOMAINS) {
    const domainItems = activeQuestions.filter((q) => q.domain === domain);
    let correct = 0;

    for (const item of domainItems) {
      if (answers[item.id] && answers[item.id] === item.correctOptionId) {
        correct += 1;
      }
    }

    rawScore += correct;
    const total = domainItems.length;
    const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;

    domainScores[domain] = {
      domain,
      label: APTITUDE_DOMAIN_META[domain].label,
      correct,
      total,
      percentage,
    };
  }

  const overallPercentage =
    totalQuestions > 0 ? Math.round((rawScore / totalQuestions) * 100) : 0;

  return {
    completedAt,
    rawScore,
    totalQuestions,
    overallPercentage,
    domainScores,
    answers: { ...answers },
  };
}

/**
 * Deterministic Phase 1 Demo Interest Scoring:
 * - 5-point Likert scale (1..5)
 * - Normalized Score = ((average response - 1) / 4) * 100
 * NOTE: Prototype visualization scale only; not validated psychometric scoring.
 */
export function calculateInterestResult(
  questions: InterestQuestion[],
  responses: Record<string, number>,
  completedAt: string = new Date().toISOString()
): InterestResult {
  const activeQuestions = questions.filter((q) => q.status === 'active');
  const domainScores = {} as Record<InterestDomain, InterestDomainScore>;

  for (const domain of INTEREST_DOMAINS) {
    const domainItems = activeQuestions.filter((q) => q.domain === domain);
    const values = domainItems
      .map((item) => responses[item.id])
      .filter((val): val is number => typeof val === 'number' && val >= 1 && val <= 5);

    const itemCount = values.length;
    const avg =
      itemCount > 0 ? values.reduce((sum, v) => sum + v, 0) / itemCount : 3;
    const normalizedScore = Math.round(((avg - 1) / 4) * 100);

    domainScores[domain] = {
      domain,
      label: INTEREST_DOMAIN_META[domain].label,
      averageLikert: Number(avg.toFixed(2)),
      normalizedScore,
      itemCount,
    };
  }

  return {
    completedAt,
    domainScores,
    responses: { ...responses },
  };
}

export function calculateAcademicGWA(academics: SubjectGrade[]): number {
  if (!academics.length) return 0;
  const total = academics.reduce((sum, item) => sum + item.finalGrade, 0);
  return Number((total / academics.length).toFixed(2));
}
