import type { AptitudeDomain, InterestDomain, StrandCode, StrandDefinition } from '@/types';

export const APTITUDE_DOMAIN_META: Record<
  AptitudeDomain,
  { label: string; shortLabel: string; description: string }
> = {
  numerical: {
    label: 'Numerical Reasoning',
    shortLabel: 'Numerical',
    description: 'Quantitative calculation, ratios, percentages, and numerical pattern recognition.',
  },
  logical: {
    label: 'Logical Reasoning',
    shortLabel: 'Logical',
    description: 'Deductive reasoning, pattern sequences, and structured conditional inference.',
  },
  verbal: {
    label: 'Verbal Reasoning',
    shortLabel: 'Verbal',
    description: 'Reading comprehension, vocabulary relationships, and clear written reasoning.',
  },
  analytical: {
    label: 'Analytical Reasoning',
    shortLabel: 'Analytical',
    description: 'Data interpretation, comparative evaluation, and multi-step problem breakdown.',
  },
  scientific: {
    label: 'Scientific Reasoning',
    shortLabel: 'Scientific',
    description: 'Experimental inquiry, hypothesis evaluation, and core scientific concepts.',
  },
  technical: {
    label: 'Technical Aptitude',
    shortLabel: 'Technical',
    description: 'Mechanical intuition, spatial systems, troubleshooting, and practical tool logic.',
  },
};

export const APTITUDE_DOMAINS: AptitudeDomain[] = [
  'numerical',
  'logical',
  'verbal',
  'analytical',
  'scientific',
  'technical',
];

export const INTEREST_DOMAIN_META: Record<
  InterestDomain,
  { label: string; shortLabel: string; description: string }
> = {
  science_research: {
    label: 'Science and Research',
    shortLabel: 'Science',
    description: 'Investigating natural phenomena, conducting experiments, and scientific inquiry.',
  },
  technology_computing: {
    label: 'Technology and Computing',
    shortLabel: 'Technology',
    description: 'Software systems, computing hardware, troubleshooting, and digital innovation.',
  },
  business_entrepreneurship: {
    label: 'Business and Entrepreneurship',
    shortLabel: 'Business',
    description: 'Financial planning, management, marketing, and enterprise creation.',
  },
  social_helping: {
    label: 'Social and Helping',
    shortLabel: 'Social',
    description: 'Community service, mentoring, healthcare support, and understanding human behavior.',
  },
  communication_language: {
    label: 'Communication and Language',
    shortLabel: 'Communication',
    description: 'Writing, public speaking, debate, media storytelling, and literary analysis.',
  },
  creative_arts: {
    label: 'Creative Arts and Design',
    shortLabel: 'Creative',
    description: 'Visual design, multimedia production, performing arts, and aesthetic creation.',
  },
  practical_handson: {
    label: 'Practical and Hands-on',
    shortLabel: 'Practical',
    description: 'Building, repairing, operating tools, culinary/hospitality, and applied skills.',
  },
};

export const INTEREST_DOMAINS: InterestDomain[] = [
  'science_research',
  'technology_computing',
  'business_entrepreneurship',
  'social_helping',
  'communication_language',
  'creative_arts',
  'practical_handson',
];

export const LIKERT_OPTIONS = [
  { value: 1, label: 'Not Interested', shortLabel: '1' },
  { value: 2, label: 'Slightly Interested', shortLabel: '2' },
  { value: 3, label: 'Moderately Interested', shortLabel: '3' },
  { value: 4, label: 'Interested', shortLabel: '4' },
  { value: 5, label: 'Very Interested', shortLabel: '5' },
] as const;

export const STRAND_DEFINITIONS: Record<StrandCode, StrandDefinition> = {
  STEM: {
    code: 'STEM',
    name: 'Science, Technology, Engineering, and Mathematics',
    shortName: 'STEM',
    track: 'Academic Track',
    description:
      'Focuses on advanced mathematics, natural sciences, inquiry-based experimentation, and engineering/computing foundations.',
    focusAreas: ['Calculus & Physics', 'Scientific Research', 'Engineering & Computing', 'Quantitative Analysis'],
    samplePathways: ['Engineering', 'Medicine and Health', 'Information Technology', 'Pure Sciences'],
    accentColor: '#dc2626',
  },
  ABM: {
    code: 'ABM',
    name: 'Accountancy, Business, and Management',
    shortName: 'ABM',
    track: 'Academic Track',
    description:
      'Develops foundational competencies in financial accounting, corporate management, applied economics, and entrepreneurship.',
    focusAreas: ['Accounting Principles', 'Business Finance', 'Organizational Management', 'Marketing Strategy'],
    samplePathways: ['Business', 'Accountancy', 'Economics & Finance', 'Hospitality Management'],
    accentColor: '#f59e0b',
  },
  HUMSS: {
    code: 'HUMSS',
    name: 'Humanities and Social Sciences',
    shortName: 'HUMSS',
    track: 'Academic Track',
    description:
      'Emphasizes critical reading, civic engagement, communication, social sciences, and understanding human culture and governance.',
    focusAreas: ['Creative Writing & Media', 'Philippine Politics', 'Psychology & Sociology', 'Public Communication'],
    samplePathways: ['Law', 'Education', 'Psychology', 'Communication'],
    accentColor: '#2563eb',
  },
  GAS: {
    code: 'GAS',
    name: 'General Academic Strand',
    shortName: 'GAS',
    track: 'Academic Track',
    description:
      'Provides a flexible multidisciplinary curriculum for students with balanced strengths across humanities, business, and applied sciences.',
    focusAreas: ['Interdisciplinary Electives', 'Applied Economics', 'Disaster Readiness', 'Organization & Humanities'],
    samplePathways: ['Education', 'Multidisciplinary Studies', 'Public Administration', 'Undecided / Exploratory'],
    accentColor: '#06b6d4',
  },
  TVL_ICT: {
    code: 'TVL_ICT',
    name: 'Technical-Vocational-Livelihood — Information and Communications Technology',
    shortName: 'TVL-ICT',
    track: 'Technical-Vocational-Livelihood Track',
    description:
      'Builds job-ready computing, networking, software development, and applied technical competencies aligned with TESDA certifications.',
    focusAreas: ['ICT & Computer Systems', 'Applied Technical Skills', 'Troubleshooting & Networking', 'Hands-on Prototyping'],
    samplePathways: ['Information Technology', 'Skilled Technical Careers', 'Computer Systems Servicing', 'Digital Media'],
    accentColor: '#f97316',
  },
  ARTS_DESIGN: {
    code: 'ARTS_DESIGN',
    name: 'Arts and Design',
    shortName: 'Arts and Design',
    track: 'Arts and Design Track',
    description:
      'Cultivates visual, media, literary, and performing arts skills alongside creative production and portfolio development.',
    focusAreas: ['Visual & Graphic Design', 'Multimedia Production', 'Creative Industries', 'Portfolio Development'],
    samplePathways: ['Design', 'Architecture & Interior Design', 'Multimedia Arts', 'Communication'],
    accentColor: '#8b5cf6',
  },
  SPORTS: {
    code: 'SPORTS',
    name: 'Sports',
    shortName: 'Sports',
    track: 'Sports Track',
    description:
      'Combines human movement science, athletic coaching, sports officiating, physical fitness, and recreational leadership.',
    focusAreas: ['Human Movement Science', 'Coaching & Officiating', 'Fitness Leadership', 'Sports Safety & First Aid'],
    samplePathways: ['Sports Science & Physical Education', 'Athletic Coaching', 'Physical Therapy Foundation', 'Recreation Management'],
    accentColor: '#10b981',
  },
};

export const STRAND_LIST: StrandDefinition[] = Object.values(STRAND_DEFINITIONS);
