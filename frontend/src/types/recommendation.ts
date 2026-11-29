export type StrandCode =
  | 'STEM'
  | 'ABM'
  | 'HUMSS'
  | 'GAS'
  | 'TVL_ICT'
  | 'ARTS_DESIGN'
  | 'SPORTS';

export type RecommendationLifecycleStage =
  | 'profile_pending'
  | 'assessment_pending'
  | 'assessment_completed'
  | 'recommendation_generated'
  | 'counselor_review'
  | 'report_released';

export interface StrandDefinition {
  code: StrandCode;
  name: string;
  shortName: string;
  track: 'Academic Track' | 'Technical-Vocational-Livelihood Track' | 'Arts and Design Track' | 'Sports Track';
  description: string;
  focusAreas: string[];
  samplePathways: string[];
  accentColor: string;
}

export interface ExplanationFactor {
  id: string;
  featureKey?: string;
  featureName: string;
  category: 'Academic' | 'Aptitude' | 'Interest' | 'Profile';
  featureValue: string;
  numericValue: number;
  contribution: number;
  shapValue?: number;
  importance?: number;
  direction: 'positive' | 'negative' | 'neutral';
  rationale: string;
}

export interface StrandRecommendationItem {
  strandCode: StrandCode;
  strandName: string;
  shortName: string;
  track: StrandDefinition['track'];
  rank: number;
  demoAlignmentScore: number;
  modelScore?: number;
  baseValue?: number;
  alignmentBand:
    | 'Strong Demo Alignment'
    | 'Moderate Demo Alignment'
    | 'Exploratory Demo Alignment'
    | 'High Model Alignment'
    | 'Moderate Model Alignment'
    | 'Exploratory Model Alignment';
  summaryExplanation: string;
  factors: ExplanationFactor[];
  suggestedPathways: string[];
}

export interface StudentRecommendationReport {
  id: string;
  studentId: string;
  generatedAt: string;
  modelVersion?: string;
  explanationSource?: 'simulated_demo_rule' | 'shap_tree_explainer';
  engineBadge:
    | 'Prototype Recommendation — Demo Logic'
    | 'Random Forest Model — Estimated Alignment Score';
  explanationDisclaimer: string;
  topStrand: StrandCode;
  rankedStrands: StrandRecommendationItem[];
  academicAverage: number;
  academicBalanceStd?: number;
  topAcademicSubjects: string[];
  isCompleteProfile: boolean;
}
