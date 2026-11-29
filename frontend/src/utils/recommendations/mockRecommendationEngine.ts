import { STRAND_DEFINITIONS } from '@/data/strands';
import type {
  AptitudeDomain,
  ExplanationFactor,
  InterestDomain,
  RecommendationLifecycleStage,
  StrandCode,
  StrandRecommendationItem,
  StudentRecommendationReport,
  StudentRecord,
  SubjectCode,
} from '@/types';
import { calculateAcademicGWA } from '@/utils/scoring/assessmentScoring';

export function isCounselorReviewed(student: StudentRecord): boolean {
  return (
    student.counselorNotes.length > 0 ||
    student.consultationStatus === 'completed' ||
    student.consultationStatus === 'scheduled'
  );
}

export function getStudentLifecycleStage(student: StudentRecord): RecommendationLifecycleStage {
  if (!student.academics || student.academics.length < 7) {
    return 'profile_pending';
  }
  const bothAssessmentsDone =
    student.aptitudeStatus === 'completed' && student.interestStatus === 'completed';
  if (!bothAssessmentsDone) {
    return 'assessment_pending';
  }
  if ((student.notifications?.length ?? 0) > 0) {
    return 'report_released';
  }
  if (isCounselorReviewed(student)) {
    return 'counselor_review';
  }
  return 'recommendation_generated';
}

interface WeightedRule {
  id: string;
  label: string;
  category: ExplanationFactor['category'];
  weight: number;
  baseline: number;
  getValue: (ctx: FeatureContext) => number;
  formatValue: (val: number) => string;
  positiveNote: string;
  negativeNote: string;
}

interface FeatureContext {
  grades: Record<SubjectCode, number>;
  gwa: number;
  academicBalanceStd: number;
  gradeBalanceScore: number;
  interestBreadthScore: number;
  aptitude: Record<AptitudeDomain, number>;
  interest: Record<InterestDomain, number>;
  sportsActivityScore: number;
}

function getGradeMap(student: StudentRecord): Record<SubjectCode, number> {
  const map: Record<SubjectCode, number> = {
    math: 82,
    science: 82,
    english: 82,
    ict: 82,
    filipino: 82,
    social_studies: 82,
    tle_business: 82,
  };
  for (const subj of student.academics) {
    map[subj.subjectCode] = subj.finalGrade;
  }
  return map;
}

function buildFeatureContext(student: StudentRecord): FeatureContext {
  const grades = getGradeMap(student);
  const gwa = calculateAcademicGWA(student.academics);

  // Measure how balanced grades are (low standard deviation = high balance)
  const gradeValues = Object.values(grades);
  const mean = gradeValues.reduce((s, v) => s + v, 0) / gradeValues.length;
  const variance =
    gradeValues.reduce((s, v) => s + (v - mean) ** 2, 0) / gradeValues.length;
  const stdDev = Math.sqrt(variance);
  const academicBalanceStd = Number(stdDev.toFixed(2));
  // Guardrail: never interpret uniformly low grades (e.g. GWA < 78, std=0) as academic strength
  const rawUniformity = Math.max(40, Math.min(98, Math.round(100 - stdDev * 4.5)));
  const gradeBalanceScore = gwa >= 80 ? rawUniformity : Math.min(rawUniformity, Math.round(gwa));

  const aptitude: Record<AptitudeDomain, number> = {
    numerical: student.aptitudeResult?.domainScores.numerical.percentage ?? 55,
    logical: student.aptitudeResult?.domainScores.logical.percentage ?? 55,
    verbal: student.aptitudeResult?.domainScores.verbal.percentage ?? 55,
    analytical: student.aptitudeResult?.domainScores.analytical.percentage ?? 55,
    scientific: student.aptitudeResult?.domainScores.scientific.percentage ?? 55,
    technical: student.aptitudeResult?.domainScores.technical.percentage ?? 55,
  };

  const interest: Record<InterestDomain, number> = {
    science_research: student.interestResult?.domainScores.science_research.normalizedScore ?? 50,
    technology_computing: student.interestResult?.domainScores.technology_computing.normalizedScore ?? 50,
    business_entrepreneurship: student.interestResult?.domainScores.business_entrepreneurship.normalizedScore ?? 50,
    social_helping: student.interestResult?.domainScores.social_helping.normalizedScore ?? 50,
    communication_language: student.interestResult?.domainScores.communication_language.normalizedScore ?? 50,
    creative_arts: student.interestResult?.domainScores.creative_arts.normalizedScore ?? 50,
    practical_handson: student.interestResult?.domainScores.practical_handson.normalizedScore ?? 50,
  };

  const interestVals = Object.values(interest);
  const domainsAbove60 = interestVals.filter((v) => v >= 60).length;
  const avgInterest = interestVals.reduce((s, v) => s + v, 0) / interestVals.length;
  const interestBreadthScore = Math.min(
    96,
    Math.round(avgInterest * 0.55 + (domainsAbove60 / 7) * 45)
  );

  const sportsActivityScore = student.physicalAthleticContext
    ? Math.round(
        student.physicalAthleticContext.physicalEngagementScore * 0.65 +
          (student.physicalAthleticContext.athleticParticipationLevel / 3) * 100 * 0.35
      )
    : (student.pathwayPreference?.sportsActivityLevel ?? 'low') === 'high'
      ? 88
      : (student.pathwayPreference?.sportsActivityLevel ?? 'low') === 'moderate'
        ? 62
        : 34;

  return {
    grades,
    gwa,
    academicBalanceStd,
    gradeBalanceScore,
    interestBreadthScore,
    aptitude,
    interest,
    sportsActivityScore,
  };
}

const STRAND_RULES: Record<StrandCode, WeightedRule[]> = {
  STEM: [
    {
      id: 'stem-math',
      label: 'Mathematics Grade',
      category: 'Academic',
      weight: 0.2,
      baseline: 84,
      getValue: (c) => c.grades.math,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Strong Grade 10 Mathematics foundation supports STEM quantitative courses.',
      negativeNote: 'Mathematics grade is below the prototype benchmark for STEM alignment.',
    },
    {
      id: 'stem-sci-grade',
      label: 'Science Grade',
      category: 'Academic',
      weight: 0.2,
      baseline: 84,
      getValue: (c) => c.grades.science,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Consistent Science performance indicates readiness for laboratory disciplines.',
      negativeNote: 'Science grade lowered relative STEM alignment in demo rules.',
    },
    {
      id: 'stem-num-apt',
      label: 'Numerical Reasoning',
      category: 'Aptitude',
      weight: 0.17,
      baseline: 65,
      getValue: (c) => c.aptitude.numerical,
      formatValue: (v) => `${v}%`,
      positiveNote: 'High Numerical Reasoning reinforces problem-solving accuracy.',
      negativeNote: 'Lower Numerical Reasoning reduced prototype STEM weighting.',
    },
    {
      id: 'stem-log-apt',
      label: 'Logical & Scientific Reasoning',
      category: 'Aptitude',
      weight: 0.18,
      baseline: 65,
      getValue: (c) => Math.round((c.aptitude.logical + c.aptitude.scientific) / 2),
      formatValue: (v) => `${v}%`,
      positiveNote: 'Strong Logical and Scientific reasoning aligns with inquiry-driven tracks.',
      negativeNote: 'Moderate Logical/Scientific scores reduced STEM differentiation.',
    },
    {
      id: 'stem-sci-int',
      label: 'Science & Research Interest',
      category: 'Interest',
      weight: 0.15,
      baseline: 60,
      getValue: (c) => c.interest.science_research,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Expressed curiosity in experiments and scientific discovery.',
      negativeNote: 'Lower reported interest in Science and Research activities.',
    },
    {
      id: 'stem-tech-int',
      label: 'Technology & Computing Interest',
      category: 'Interest',
      weight: 0.1,
      baseline: 60,
      getValue: (c) => c.interest.technology_computing,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Interest in computing and technical systems adds alignment.',
      negativeNote: 'Limited preference for computing-focused activities.',
    },
  ],

  ABM: [
    {
      id: 'abm-math',
      label: 'Mathematics Grade',
      category: 'Academic',
      weight: 0.2,
      baseline: 83,
      getValue: (c) => c.grades.math,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Solid Mathematics performance supports accounting and finance coursework.',
      negativeNote: 'Mathematics grade slightly constrains quantitative business alignment.',
    },
    {
      id: 'abm-tle',
      label: 'Business / TLE Grade',
      category: 'Academic',
      weight: 0.18,
      baseline: 84,
      getValue: (c) => c.grades.tle_business,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Strong performance in applied business and livelihood subjects.',
      negativeNote: 'Lower applied business subject grade reduced ABM weighting.',
    },
    {
      id: 'abm-ana',
      label: 'Analytical Reasoning',
      category: 'Aptitude',
      weight: 0.2,
      baseline: 65,
      getValue: (c) => c.aptitude.analytical,
      formatValue: (v) => `${v}%`,
      positiveNote: 'Strong Analytical Reasoning supports financial and strategic decision-making.',
      negativeNote: 'Analytical score sits below the prototype ABM threshold.',
    },
    {
      id: 'abm-num',
      label: 'Numerical Reasoning',
      category: 'Aptitude',
      weight: 0.14,
      baseline: 65,
      getValue: (c) => c.aptitude.numerical,
      formatValue: (v) => `${v}%`,
      positiveNote: 'Numerical accuracy aids quantitative business analysis.',
      negativeNote: 'Numerical aptitude contributed negatively relative to baseline.',
    },
    {
      id: 'abm-bus-int',
      label: 'Business & Entrepreneurship Interest',
      category: 'Interest',
      weight: 0.28,
      baseline: 60,
      getValue: (c) => c.interest.business_entrepreneurship,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'High interest in enterprise management, budgeting, and leadership.',
      negativeNote: 'Low stated interest in business and entrepreneurship tasks.',
    },
  ],

  HUMSS: [
    {
      id: 'humss-eng',
      label: 'English Grade',
      category: 'Academic',
      weight: 0.18,
      baseline: 84,
      getValue: (c) => c.grades.english,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'High English proficiency supports critical reading and academic writing.',
      negativeNote: 'English grade is below the prototype humanities benchmark.',
    },
    {
      id: 'humss-soc',
      label: 'Social Studies & Filipino',
      category: 'Academic',
      weight: 0.18,
      baseline: 84,
      getValue: (c) => Math.round((c.grades.social_studies + c.grades.filipino) / 2),
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Strong civic, historical, and language comprehension grades.',
      negativeNote: 'Moderate Social Studies and Filipino averages lowered HUMSS lift.',
    },
    {
      id: 'humss-ver',
      label: 'Verbal Reasoning',
      category: 'Aptitude',
      weight: 0.22,
      baseline: 65,
      getValue: (c) => c.aptitude.verbal,
      formatValue: (v) => `${v}%`,
      positiveNote: 'Strong Verbal Reasoning supports argumentation and written communication.',
      negativeNote: 'Verbal Reasoning reduced relative HUMSS ranking.',
    },
    {
      id: 'humss-com-int',
      label: 'Communication & Language Interest',
      category: 'Interest',
      weight: 0.22,
      baseline: 60,
      getValue: (c) => c.interest.communication_language,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Clear preference for writing, debate, and communication activities.',
      negativeNote: 'Lower preference for language and public communication.',
    },
    {
      id: 'humss-soc-int',
      label: 'Social & Helping Interest',
      category: 'Interest',
      weight: 0.2,
      baseline: 60,
      getValue: (c) => c.interest.social_helping,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Strong motivation toward social engagement, teaching, and helping professions.',
      negativeNote: 'Lower reported engagement with social-helping activities.',
    },
  ],

  GAS: [
    {
      id: 'gas-gwa',
      label: 'Overall Academic Average (GWA)',
      category: 'Academic',
      weight: 0.24,
      baseline: 84,
      getValue: (c) => Math.round(c.gwa),
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Solid overall academic standing supports multidisciplinary electives.',
      negativeNote: 'Overall academic average slightly below benchmark.',
    },
    {
      id: 'gas-bal',
      label: 'Cross-Subject Academic Balance',
      category: 'Profile',
      weight: 0.24,
      baseline: 75,
      getValue: (c) => c.gradeBalanceScore,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Well-balanced performance across Math, Humanities, and Science subjects.',
      negativeNote: 'Highly specialized grade profile favors a narrower strand over GAS.',
    },
    {
      id: 'gas-breadth',
      label: 'Breadth of Career Interests',
      category: 'Interest',
      weight: 0.26,
      baseline: 62,
      getValue: (c) => c.interestBreadthScore,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Broad curiosity across multiple domains fits the flexible GAS curriculum.',
      negativeNote: 'Interests are concentrated in specific specialized domains.',
    },
    {
      id: 'gas-ver-ana',
      label: 'Verbal & Analytical Blend',
      category: 'Aptitude',
      weight: 0.26,
      baseline: 65,
      getValue: (c) => Math.round((c.aptitude.verbal + c.aptitude.analytical) / 2),
      formatValue: (v) => `${v}%`,
      positiveNote: 'Balanced verbal and analytical aptitude fits general academic coursework.',
      negativeNote: 'Lower combined verbal-analytical score reduced GAS score.',
    },
  ],

  TVL_ICT: [
    {
      id: 'tvl-ict',
      label: 'ICT & Applied TLE Grades',
      category: 'Academic',
      weight: 0.2,
      baseline: 83,
      getValue: (c) => Math.round((c.grades.ict + c.grades.tle_business) / 2),
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Strong ICT and applied livelihood grades support hands-on certifications.',
      negativeNote: 'Applied ICT/TLE grades were lower than the TVL-ICT reference point.',
    },
    {
      id: 'tvl-tec-apt',
      label: 'Technical Aptitude',
      category: 'Aptitude',
      weight: 0.26,
      baseline: 62,
      getValue: (c) => c.aptitude.technical,
      formatValue: (v) => `${v}%`,
      positiveNote: 'High Technical Aptitude indicates strong troubleshooting and systems logic.',
      negativeNote: 'Lower Technical Aptitude lowered TVL-ICT demo alignment.',
    },
    {
      id: 'tvl-pra-int',
      label: 'Practical and Hands-on Interest',
      category: 'Interest',
      weight: 0.3,
      baseline: 58,
      getValue: (c) => c.interest.practical_handson,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Strong preference for applied, workshop-based, and tool-oriented tasks.',
      negativeNote: 'Limited preference for hands-on technical work.',
    },
    {
      id: 'tvl-tec-int',
      label: 'Technology and Computing Interest',
      category: 'Interest',
      weight: 0.24,
      baseline: 58,
      getValue: (c) => c.interest.technology_computing,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Interest in computing tools and practical systems supports TVL-ICT.',
      negativeNote: 'Lower technology interest reduced TVL-ICT score.',
    },
  ],

  ARTS_DESIGN: [
    {
      id: 'art-cre-int',
      label: 'Creative Arts and Design Interest',
      category: 'Interest',
      weight: 0.42,
      baseline: 58,
      getValue: (c) => c.interest.creative_arts,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Strong interest in visual design, multimedia production, and artistic creation.',
      negativeNote: 'Low stated interest in creative arts and visual design.',
    },
    {
      id: 'art-com-int',
      label: 'Communication & Storytelling Interest',
      category: 'Interest',
      weight: 0.2,
      baseline: 58,
      getValue: (c) => c.interest.communication_language,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Expressive communication interest complements creative media portfolios.',
      negativeNote: 'Lower communication interest modestly reduced Arts and Design alignment.',
    },
    {
      id: 'art-pra-int',
      label: 'Practical Craft & Production Interest',
      category: 'Interest',
      weight: 0.18,
      baseline: 55,
      getValue: (c) => c.interest.practical_handson,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Hands-on building interest supports studio and design fabrication work.',
      negativeNote: 'Lower hands-on studio preference.',
    },
    {
      id: 'art-eng-ver',
      label: 'English & Verbal Expression',
      category: 'Academic',
      weight: 0.2,
      baseline: 82,
      getValue: (c) => Math.round((c.grades.english + c.aptitude.verbal) / 2),
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Strong expressive literacy aids concept presentation and critique.',
      negativeNote: 'Lower combined verbal score slightly offset alignment.',
    },
  ],

  SPORTS: [
    {
      id: 'spt-act',
      label: 'Self-Reported Athletic & Physical Engagement',
      category: 'Profile',
      weight: 0.4,
      baseline: 55,
      getValue: (c) => c.sportsActivityScore,
      formatValue: (v) => (v >= 80 ? 'High' : v >= 55 ? 'Moderate' : 'Low'),
      positiveNote: 'Active athletic and physical engagement aligns with the Sports track.',
      negativeNote: 'Low reported physical/athletic activity lowered Sports track alignment.',
    },
    {
      id: 'spt-pra',
      label: 'Practical & Kinesthetic Interest',
      category: 'Interest',
      weight: 0.24,
      baseline: 58,
      getValue: (c) => c.interest.practical_handson,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Preference for active, practical environments supports field coaching and movement.',
      negativeNote: 'Lower preference for physical hands-on environments.',
    },
    {
      id: 'spt-soc',
      label: 'Social & Team Coaching Interest',
      category: 'Interest',
      weight: 0.18,
      baseline: 58,
      getValue: (c) => c.interest.social_helping,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Team leadership and helping orientation fits coaching and fitness instruction.',
      negativeNote: 'Lower team/social interest reduced Sports alignment.',
    },
    {
      id: 'spt-sci',
      label: 'Science Foundation (Human Movement)',
      category: 'Academic',
      weight: 0.18,
      baseline: 82,
      getValue: (c) => c.grades.science,
      formatValue: (v) => `${v} / 100`,
      positiveNote: 'Science background supports anatomy, physiology, and sports safety.',
      negativeNote: 'Science average is slightly below the prototype reference.',
    },
  ],
};

function getAlignmentBand(score: number): StrandRecommendationItem['alignmentBand'] {
  if (score >= 76) return 'Strong Demo Alignment';
  if (score >= 62) return 'Moderate Demo Alignment';
  return 'Exploratory Demo Alignment';
}

/**
 * Deterministic Phase 1 Mock Strand Recommendation Engine.
 * Produces ranked strand recommendations and deterministic simulated feature contributions
 * (structured to be swapped seamlessly with Random Forest + SHAP outputs in Phase 4).
 *
 * IMPORTANT: Pathway preferences are intentionally NOT used to leak target strands;
 * only academic performance, aptitude scores, interest scores, and general activity level
 * inform the demo scoring.
 */
export function generateMockRecommendation(
  student: StudentRecord
): StudentRecommendationReport {
  const ctx = buildFeatureContext(student);
  const strandCodes = Object.keys(STRAND_RULES) as StrandCode[];

  const scoredItems: StrandRecommendationItem[] = strandCodes.map((code) => {
    const rules = STRAND_RULES[code];
    const definition = STRAND_DEFINITIONS[code];

    let weightedTotal = 0;
    const factors: ExplanationFactor[] = rules.map((rule) => {
      const value = rule.getValue(ctx);
      weightedTotal += value * rule.weight;

      // Deterministic signed contribution relative to rule baseline
      const rawContribution = (value - rule.baseline) * rule.weight * 0.85;
      const contribution = Number(rawContribution.toFixed(1));
      const direction: ExplanationFactor['direction'] =
        contribution > 0.4 ? 'positive' : contribution < -0.4 ? 'negative' : 'neutral';

      return {
        id: rule.id,
        featureName: rule.label,
        category: rule.category,
        featureValue: rule.formatValue(value),
        numericValue: value,
        contribution,
        direction,
        rationale: direction === 'negative' ? rule.negativeNote : rule.positiveNote,
      };
    });

    // Sort factors by absolute impact descending for clean SHAP-style waterfall display
    factors.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));

    const demoAlignmentScore = Math.max(25, Math.min(97, Math.round(weightedTotal)));
    const topPositives = factors
      .filter((f) => f.direction === 'positive')
      .slice(0, 2)
      .map((f) => f.featureName);

    const summaryExplanation =
      topPositives.length > 0
        ? `Prototype rule-based weighting ranked ${definition.shortName} primarily due to ${topPositives.join(
            ' and '
          )}. Review all top options together with a guidance counselor.`
        : `Prototype rule-based weighting indicates balanced baseline indicators for ${definition.shortName}. Consider exploring multiple strands during counseling.`;

    return {
      strandCode: code,
      strandName: definition.name,
      shortName: definition.shortName,
      track: definition.track,
      rank: 0,
      demoAlignmentScore,
      alignmentBand: getAlignmentBand(demoAlignmentScore),
      summaryExplanation,
      factors,
      suggestedPathways: definition.samplePathways,
    };
  });

  scoredItems.sort((a, b) => {
    if (b.demoAlignmentScore !== a.demoAlignmentScore) {
      return b.demoAlignmentScore - a.demoAlignmentScore;
    }
    return a.strandCode.localeCompare(b.strandCode);
  });

  scoredItems.forEach((item, index) => {
    item.rank = index + 1;
  });

  const sortedSubjects = [...student.academics]
    .sort((a, b) => b.finalGrade - a.finalGrade)
    .slice(0, 3)
    .map((s) => `${s.subjectName} (${s.finalGrade})`);

  const isCompleteProfile =
    student.aptitudeStatus === 'completed' && student.interestStatus === 'completed';

  const latestDate =
    student.aptitudeResult?.completedAt ||
    student.interestResult?.completedAt ||
    '2026-11-18T09:00:00.000Z';

  return {
    id: `rec-${student.studentId}`,
    studentId: student.studentId,
    generatedAt: latestDate,
    explanationSource: 'simulated_demo_rule',
    engineBadge: 'Prototype Recommendation — Demo Logic',
    explanationDisclaimer:
      'Simulated explanation — actual SHAP analysis will be integrated in Phase 4.',
    topStrand: scoredItems[0].strandCode,
    rankedStrands: scoredItems,
    academicAverage: ctx.gwa,
    academicBalanceStd: ctx.academicBalanceStd,
    topAcademicSubjects: sortedSubjects,
    isCompleteProfile,
  };
}
