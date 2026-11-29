import type { StrandCode } from './recommendation';

export type AptitudeDomain =
  | 'numerical'
  | 'logical'
  | 'verbal'
  | 'analytical'
  | 'scientific'
  | 'technical';

export type InterestDomain =
  | 'science_research'
  | 'technology_computing'
  | 'business_entrepreneurship'
  | 'social_helping'
  | 'communication_language'
  | 'creative_arts'
  | 'practical_handson';

export type AssessmentStatus = 'not_started' | 'in_progress' | 'completed';

export type QuestionStatus = 'active' | 'draft' | 'archived';

export interface AptitudeOption {
  id: string;
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface AptitudeQuestion {
  id: string;
  domain: AptitudeDomain;
  prompt: string;
  options: AptitudeOption[];
  correctOptionId: string;
  difficulty: 'foundational' | 'moderate' | 'challenging';
  status: QuestionStatus;
  version: string;
}

export interface InterestQuestion {
  id: string;
  domain: InterestDomain;
  statement: string;
  status: QuestionStatus;
  version: string;
}

export interface AptitudeDomainScore {
  domain: AptitudeDomain;
  label: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface AptitudeResult {
  completedAt: string;
  rawScore: number;
  totalQuestions: number;
  overallPercentage: number;
  domainScores: Record<AptitudeDomain, AptitudeDomainScore>;
  answers: Record<string, string>;
}

export interface InterestDomainScore {
  domain: InterestDomain;
  label: string;
  averageLikert: number;
  normalizedScore: number;
  itemCount: number;
}

export interface InterestResult {
  completedAt: string;
  domainScores: Record<InterestDomain, InterestDomainScore>;
  responses: Record<string, number>;
}

export interface PathwayOption {
  id: string;
  name: string;
  category: string;
  description: string;
  relatedStrands: StrandCode[];
}

export interface PathwayPreference {
  selectedPathwayIds: string[];
  primaryPathwayId: string | null;
  isUndecided: boolean;
  personalReflection: string;
  sportsActivityLevel: 'low' | 'moderate' | 'high';
  updatedAt: string;
}

export interface AssessmentDraft {
  aptitudeAnswers: Record<string, string>;
  aptitudeCurrentIndex: number;
  interestResponses: Record<string, number>;
  interestCurrentPage: number;
  updatedAt: string;
}
