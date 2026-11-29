import { INITIAL_INTEREST_QUESTIONS } from '@/data/interestQuestions';
import type {
  AptitudeDomain,
  DemoUser,
  InterestDomain,
  StudentRecord,
  SubjectCode,
  SubjectGrade,
} from '@/types';
import { calculateInterestResult } from '@/utils/scoring/assessmentScoring';

export interface BotPersona {
  botIndex: number;
  userId: string;
  studentId: string;
  username: string;
  email: string;
  password: string;
  fullName: string;
  avatarInitials: string;
  section: string;
  guardianName: string;
  studentBio: string;
  studentReflection: string;
  archetypeLabel: string;
  behaviorSummary: string;
  /** Realistic Grade 10 probability of knowing an item per domain (0.28–0.90, never 1.0) */
  domainAccuracy: Record<AptitudeDomain, number>;
  /** Average Likert tendency (1.5–4.8) per interest domain with natural human variance */
  interestProfile: Record<InterestDomain, number>;
  /** Explicit per-domain 3-item Likert responses for their baseline dummy student profile */
  interestLikerts: Record<InterestDomain, [number, number, number]>;
  /** Careless slip rate (e.g., 0.04–0.12) & late-exam fatigue dip on long 100-item tests */
  carelessSlipRate: number;
  fatigueDip: number;
  grades: Record<SubjectCode, number>;
  preferredPathways: string[];
  isUndecided: boolean;
  sportsActivityLevel: 'low' | 'moderate' | 'high';
  /** When true, starts with blank personal/guardian/bio/interest inputs to test incomplete & undecided edge cases */
  hasBlankProfile?: boolean;
}

export const BOT_PERSONAS: BotPersona[] = [
  {
    botIndex: 1,
    userId: 'usr-bot-01',
    studentId: 'G10-2026-B001',
    username: 'bot1.demobot',
    email: 'bot1@strandpath.demo',
    password: 'bot123',
    fullName: 'Marco Cruz',
    avatarInitials: 'MC',
    section: 'Einstein',
    guardianName: 'Roberto Cruz',
    studentBio:
      'Member of the Grade 10 Robotics and Science Quiz Bee team. Enjoys solving algebra challenges and experimenting with Arduino sensors after class.',
    studentReflection:
      'I want to study Civil or Computer Engineering in college, though I am also curious about software development.',
    archetypeLabel: 'STEM-Leaning Honor Student',
    behaviorSummary:
      'Strong in Math & Science, thoughtful on logic, slightly weaker in verbal analogies.',
    domainAccuracy: {
      numerical: 0.98,
      logical: 0.98,
      verbal: 0.98,
      analytical: 0.98,
      scientific: 0.98,
      technical: 0.98,
    },
    interestProfile: {
      science_research: 1.5,
      technology_computing: 4.5,
      business_entrepreneurship: 2.5,
      social_helping: 2.8,
      communication_language: 2.9,
      creative_arts: 2.4,
      practical_handson: 5,
    },
    interestLikerts: {
      science_research: [1, 2, 2],
      technology_computing: [5, 5, 5],
      business_entrepreneurship: [5, 2, 2],
      social_helping: [3, 3, 5],
      communication_language: [3, 3, 3],
      creative_arts: [2, 2, 3],
      practical_handson: [4, 3, 3],
    },
    carelessSlipRate: 0.04,
    fatigueDip: 0.06,
    grades: {
      math: 75,
      science: 72,
      english: 81,
      ict: 91,
      filipino: 85,
      social_studies: 90,
      tle_business: 90,
    },
    preferredPathways: ['information_technology', 'business', 'engineering', 'hospitality'],
    isUndecided: false,
    sportsActivityLevel: 'high',
  },
  {
    botIndex: 2,
    userId: 'usr-bot-02',
    studentId: 'G10-2026-B002',
    username: 'bot2.demobot',
    email: 'bot2@strandpath.demo',
    password: 'bot123',
    fullName: 'Andrea Santos',
    avatarInitials: 'AS',
    section: 'Newton',
    guardianName: 'Marites Santos',
    studentBio:
      'Class treasurer and active member of the Junior Entrepreneurs Club. Helps track weekend inventory and sales for our family bakery.',
    studentReflection:
      'I enjoy budgeting and organizing school booths, and I plan to take Accountancy or Business Management in college.',
    archetypeLabel: 'ABM Business-Minded Student',
    behaviorSummary:
      'Accurate with percentages and data comparisons; average on lab science & mechanical items.',
    domainAccuracy: {
      numerical: 0.82,
      logical: 0.72,
      verbal: 0.74,
      analytical: 0.85,
      scientific: 0.56,
      technical: 0.52,
    },
    interestProfile: {
      science_research: 2.3,
      technology_computing: 3.0,
      business_entrepreneurship: 4.8,
      social_helping: 3.4,
      communication_language: 3.9,
      creative_arts: 2.7,
      practical_handson: 2.5,
    },
    interestLikerts: {
      science_research: [2, 2, 3],
      technology_computing: [3, 3, 3],
      business_entrepreneurship: [5, 5, 5],
      social_helping: [3, 4, 3],
      communication_language: [4, 4, 4],
      creative_arts: [3, 2, 3],
      practical_handson: [2, 3, 2],
    },
    carelessSlipRate: 0.05,
    fatigueDip: 0.07,
    grades: {
      math: 90,
      science: 83,
      english: 88,
      ict: 86,
      filipino: 85,
      social_studies: 87,
      tle_business: 94,
    },
    preferredPathways: ['business', 'hospitality'],
    isUndecided: false,
    sportsActivityLevel: 'low',
  },
  {
    botIndex: 3,
    userId: 'usr-bot-03',
    studentId: 'G10-2026-B003',
    username: 'bot3.demobot',
    email: 'bot3@strandpath.demo',
    password: 'bot123',
    fullName: 'Rafael Torres',
    avatarInitials: 'RT',
    section: 'Rizal',
    guardianName: 'Eduardo Torres',
    studentBio:
      'Feature writer for the campus newspaper and varsity member of the Grade 10 Debate Society. Loves Philippine history and public speaking.',
    studentReflection:
      'I am interested in Political Science, Journalism, or Pre-Law and want a strand that develops strong writing and argumentation skills.',
    archetypeLabel: 'HUMSS Writer & Debater',
    behaviorSummary:
      'Excels in reading comprehension and language; guesses more often on gear/circuit & math problems.',
    domainAccuracy: {
      numerical: 0.5,
      logical: 0.66,
      verbal: 0.88,
      analytical: 0.72,
      scientific: 0.55,
      technical: 0.42,
    },
    interestProfile: {
      science_research: 2.2,
      technology_computing: 2.1,
      business_entrepreneurship: 2.8,
      social_helping: 4.7,
      communication_language: 4.8,
      creative_arts: 3.7,
      practical_handson: 2.0,
    },
    interestLikerts: {
      science_research: [2, 2, 2],
      technology_computing: [2, 2, 2],
      business_entrepreneurship: [3, 2, 3],
      social_helping: [5, 5, 4],
      communication_language: [5, 5, 5],
      creative_arts: [4, 4, 3],
      practical_handson: [2, 2, 2],
    },
    carelessSlipRate: 0.05,
    fatigueDip: 0.08,
    grades: {
      math: 81,
      science: 82,
      english: 94,
      ict: 83,
      filipino: 93,
      social_studies: 94,
      tle_business: 84,
    },
    preferredPathways: ['law', 'communication', 'psychology'],
    isUndecided: false,
    sportsActivityLevel: 'low',
  },
  {
    botIndex: 4,
    userId: 'usr-bot-04',
    studentId: 'G10-2026-B004',
    username: 'bot4.demobot',
    email: 'bot4@strandpath.demo',
    password: 'bot123',
    fullName: 'Camille Reyes',
    avatarInitials: 'CR',
    section: 'Einstein',
    guardianName: 'Lourdes Reyes',
    studentBio:
      'Active in student council committees and school choir. Enjoys both English essays and general science projects without strongly favoring just one subject.',
    studentReflection:
      'I have not decided on a specific college course yet, so I want to explore strands that keep several university options open.',
    archetypeLabel: 'Balanced Undecided (GAS)',
    behaviorSummary:
      'Steady mid-high Grade 10 student with even performance across all domains and broad curiosity.',
    domainAccuracy: {
      numerical: 0.7,
      logical: 0.71,
      verbal: 0.74,
      analytical: 0.73,
      scientific: 0.69,
      technical: 0.65,
    },
    interestProfile: {
      science_research: 3.6,
      technology_computing: 3.5,
      business_entrepreneurship: 3.7,
      social_helping: 3.9,
      communication_language: 3.8,
      creative_arts: 3.5,
      practical_handson: 3.3,
    },
    interestLikerts: {
      science_research: [4, 3, 4],
      technology_computing: [3, 4, 3],
      business_entrepreneurship: [4, 4, 3],
      social_helping: [4, 4, 4],
      communication_language: [4, 4, 3],
      creative_arts: [4, 3, 3],
      practical_handson: [3, 3, 4],
    },
    carelessSlipRate: 0.06,
    fatigueDip: 0.08,
    grades: {
      math: 88,
      science: 88,
      english: 89,
      ict: 87,
      filipino: 88,
      social_studies: 89,
      tle_business: 88,
    },
    preferredPathways: [],
    isUndecided: true,
    sportsActivityLevel: 'moderate',
  },
  {
    botIndex: 5,
    userId: 'usr-bot-05',
    studentId: 'G10-2026-B005',
    username: 'bot5.demobot',
    email: 'bot5@strandpath.demo',
    password: 'bot123',
    fullName: 'Jericho Bautista',
    avatarInitials: 'JB',
    section: 'Newton',
    guardianName: 'Danilo Bautista',
    studentBio:
      'Fixes desktop PCs, sets up classroom projectors, and enjoys TLE electronics labs. Prefers hands-on workshops over long written essays.',
    studentReflection:
      'I want to gain practical computer hardware and networking certifications so I can either work right away or study IT.',
    archetypeLabel: 'Hands-On TVL Builder',
    behaviorSummary:
      'Strong troubleshooting & mechanical intuition; struggles with dense vocabulary questions.',
    domainAccuracy: {
      numerical: 0.64,
      logical: 0.7,
      verbal: 0.48,
      analytical: 0.63,
      scientific: 0.62,
      technical: 0.87,
    },
    interestProfile: {
      science_research: 2.9,
      technology_computing: 4.7,
      business_entrepreneurship: 2.6,
      social_helping: 2.2,
      communication_language: 2.1,
      creative_arts: 2.8,
      practical_handson: 4.8,
    },
    interestLikerts: {
      science_research: [3, 3, 3],
      technology_computing: [5, 5, 4],
      business_entrepreneurship: [3, 2, 3],
      social_helping: [2, 2, 2],
      communication_language: [2, 2, 2],
      creative_arts: [3, 3, 2],
      practical_handson: [5, 5, 5],
    },
    carelessSlipRate: 0.07,
    fatigueDip: 0.09,
    grades: {
      math: 84,
      science: 83,
      english: 80,
      ict: 93,
      filipino: 81,
      social_studies: 81,
      tle_business: 91,
    },
    preferredPathways: ['skilled_technical', 'information_technology'],
    isUndecided: false,
    sportsActivityLevel: 'moderate',
  },
  {
    botIndex: 6,
    userId: 'usr-bot-06',
    studentId: 'G10-2026-B006',
    username: 'bot6.demobot',
    email: 'bot6@strandpath.demo',
    password: 'bot123',
    fullName: 'Trisha Mendoza',
    avatarInitials: 'TM',
    section: 'Rizal',
    guardianName: 'Clarissa Mendoza',
    studentBio:
      'Poster designer for school events and president of the Visual Arts & Photography Guild. Enjoys digital sketching and video editing.',
    studentReflection:
      'I dream of taking Multimedia Arts or Graphic Design in college and building a strong creative portfolio in Senior High.',
    archetypeLabel: 'Creative Arts and Design Student',
    behaviorSummary:
      'High visual creativity and expressive verbal scores; weaker in quantitative calculations.',
    domainAccuracy: {
      numerical: 0.46,
      logical: 0.6,
      verbal: 0.78,
      analytical: 0.58,
      scientific: 0.54,
      technical: 0.6,
    },
    interestProfile: {
      science_research: 2.1,
      technology_computing: 3.1,
      business_entrepreneurship: 2.5,
      social_helping: 3.2,
      communication_language: 4.2,
      creative_arts: 4.9,
      practical_handson: 4.1,
    },
    interestLikerts: {
      science_research: [2, 2, 2],
      technology_computing: [3, 3, 3],
      business_entrepreneurship: [2, 3, 2],
      social_helping: [3, 3, 3],
      communication_language: [4, 4, 5],
      creative_arts: [5, 5, 5],
      practical_handson: [4, 4, 4],
    },
    carelessSlipRate: 0.06,
    fatigueDip: 0.1,
    grades: {
      math: 80,
      science: 82,
      english: 91,
      ict: 88,
      filipino: 90,
      social_studies: 87,
      tle_business: 86,
    },
    preferredPathways: ['design', 'communication'],
    isUndecided: false,
    sportsActivityLevel: 'low',
  },
  {
    botIndex: 7,
    userId: 'usr-bot-07',
    studentId: 'G10-2026-B007',
    username: 'bot7.demobot',
    email: 'bot7@strandpath.demo',
    password: 'bot123',
    fullName: 'Miguel Aquino',
    avatarInitials: 'MA',
    section: 'Newton',
    guardianName: 'Ramon Aquino',
    studentBio:
      'Team captain of the junior high volleyball squad and regional track qualifier. Enjoys fitness training and helping younger teammates practice.',
    studentReflection:
      'I want to pursue Sports Science or Physical Education and stay active in athletics during Senior High School.',
    archetypeLabel: 'Varsity Athlete (Sports Track)',
    behaviorSummary:
      'Active student-athlete with solid practical instincts and moderate test endurance.',
    domainAccuracy: {
      numerical: 0.6,
      logical: 0.62,
      verbal: 0.58,
      analytical: 0.61,
      scientific: 0.66,
      technical: 0.64,
    },
    interestProfile: {
      science_research: 2.8,
      technology_computing: 2.4,
      business_entrepreneurship: 2.7,
      social_helping: 4.2,
      communication_language: 3.0,
      creative_arts: 2.4,
      practical_handson: 4.6,
    },
    interestLikerts: {
      science_research: [3, 3, 2],
      technology_computing: [2, 2, 3],
      business_entrepreneurship: [3, 2, 3],
      social_helping: [4, 4, 5],
      communication_language: [3, 3, 3],
      creative_arts: [2, 2, 3],
      practical_handson: [5, 5, 4],
    },
    carelessSlipRate: 0.08,
    fatigueDip: 0.11,
    grades: {
      math: 83,
      science: 87,
      english: 83,
      ict: 82,
      filipino: 84,
      social_studies: 84,
      tle_business: 83,
    },
    preferredPathways: ['sports_athletics', 'education'],
    isUndecided: false,
    sportsActivityLevel: 'high',
  },
  {
    botIndex: 8,
    userId: 'usr-bot-08',
    studentId: 'G10-2026-B008',
    username: 'bot8.demobot',
    email: 'bot8@strandpath.demo',
    password: 'bot123',
    fullName: 'Bea Villanueva',
    avatarInitials: 'BV',
    section: 'Rizal',
    guardianName: 'Teresita Villanueva',
    studentBio:
      'Volunteers in weekend barangay reading tutorials for elementary kids. Enjoys group work and helping classmates understand lessons.',
    studentReflection:
      'I sometimes get nervous during long timed exams, so I want guidance on whether Education or Psychology fits me best.',
    archetypeLabel: 'Typical Average Grade 10',
    behaviorSummary:
      'Representative mid-cohort student (~55–66% accuracy) who gets tired on long 100-item exams.',
    domainAccuracy: {
      numerical: 0.56,
      logical: 0.58,
      verbal: 0.64,
      analytical: 0.6,
      scientific: 0.55,
      technical: 0.52,
    },
    interestProfile: {
      science_research: 2.7,
      technology_computing: 3.1,
      business_entrepreneurship: 3.6,
      social_helping: 4.1,
      communication_language: 3.8,
      creative_arts: 3.3,
      practical_handson: 3.0,
    },
    interestLikerts: {
      science_research: [3, 2, 3],
      technology_computing: [3, 3, 3],
      business_entrepreneurship: [4, 3, 4],
      social_helping: [4, 4, 4],
      communication_language: [4, 4, 3],
      creative_arts: [3, 4, 3],
      practical_handson: [3, 3, 3],
    },
    carelessSlipRate: 0.09,
    fatigueDip: 0.14,
    grades: {
      math: 83,
      science: 84,
      english: 86,
      ict: 85,
      filipino: 87,
      social_studies: 86,
      tle_business: 85,
    },
    preferredPathways: ['education', 'psychology'],
    isUndecided: false,
    sportsActivityLevel: 'low',
  },
  {
    botIndex: 9,
    userId: 'usr-bot-09',
    studentId: 'G10-2026-B009',
    username: 'bot9.demobot',
    email: 'bot9@strandpath.demo',
    password: 'bot123',
    fullName: 'Kevin Lim',
    avatarInitials: 'KL',
    section: 'Newton',
    guardianName: 'Nelson Lim',
    studentBio:
      'Enjoys motorcycle repair with his older brother and playing computer games. Finds long written tests tiring and prefers practical demos.',
    studentReflection:
      'Not really sure what course to take yet—I just know I learn faster when doing actual hands-on tasks instead of pure memorizing.',
    archetypeLabel: 'Rushed / Struggling Test-Taker',
    behaviorSummary:
      'Low accuracy (~38–50%) with heavy guessing on hard & late items—tests low-score handling.',
    domainAccuracy: {
      numerical: 0.4,
      logical: 0.44,
      verbal: 0.42,
      analytical: 0.39,
      scientific: 0.41,
      technical: 0.54,
    },
    interestProfile: {
      science_research: 2.1,
      technology_computing: 3.8,
      business_entrepreneurship: 2.4,
      social_helping: 2.5,
      communication_language: 2.0,
      creative_arts: 2.9,
      practical_handson: 4.3,
    },
    interestLikerts: {
      science_research: [2, 2, 2],
      technology_computing: [4, 4, 4],
      business_entrepreneurship: [2, 3, 2],
      social_helping: [3, 2, 2],
      communication_language: [2, 2, 2],
      creative_arts: [3, 3, 3],
      practical_handson: [4, 5, 4],
    },
    carelessSlipRate: 0.12,
    fatigueDip: 0.16,
    grades: {
      math: 78,
      science: 79,
      english: 79,
      ict: 84,
      filipino: 80,
      social_studies: 79,
      tle_business: 83,
    },
    preferredPathways: [],
    isUndecided: true,
    sportsActivityLevel: 'moderate',
  },
  {
    botIndex: 10,
    userId: 'usr-bot-10',
    studentId: 'G10-2026-B010',
    username: 'bot10.demobot',
    email: 'bot10@strandpath.demo',
    password: 'bot123',
    fullName: 'Sofia Navarro',
    avatarInitials: 'SN',
    section: 'Einstein',
    guardianName: 'Evelyn Navarro',
    studentBio:
      'Designs promotional graphics for school fairs while also competing in math competitions. Loves combining creative branding with business strategy.',
    studentReflection:
      'I am torn between Digital Marketing/Business and Architecture or Product Design—hoping my results clarify which strand fits best.',
    archetypeLabel: 'Hybrid Analytical + Creative',
    behaviorSummary:
      'Strong in math/analytics AND visual design; tests tie-breaking between ABM, STEM & Arts.',
    domainAccuracy: {
      numerical: 0.78,
      logical: 0.76,
      verbal: 0.72,
      analytical: 0.8,
      scientific: 0.7,
      technical: 0.48,
    },
    interestProfile: {
      science_research: 3.4,
      technology_computing: 3.7,
      business_entrepreneurship: 4.2,
      social_helping: 3.1,
      communication_language: 3.8,
      creative_arts: 4.5,
      practical_handson: 3.2,
    },
    interestLikerts: {
      science_research: [3, 4, 3],
      technology_computing: [4, 4, 3],
      business_entrepreneurship: [4, 4, 5],
      social_helping: [3, 3, 3],
      communication_language: [4, 4, 4],
      creative_arts: [5, 4, 5],
      practical_handson: [3, 3, 3],
    },
    carelessSlipRate: 0.05,
    fatigueDip: 0.08,
    grades: {
      math: 91,
      science: 87,
      english: 90,
      ict: 90,
      filipino: 88,
      social_studies: 87,
      tle_business: 91,
    },
    preferredPathways: ['design', 'business'],
    isUndecided: false,
    sportsActivityLevel: 'low',
  },
  {
    botIndex: 11,
    userId: 'usr-bot-11',
    studentId: 'G10-2026-B011',
    username: 'botidiot.demo',
    email: 'botidiot@strandpath.demo',
    password: 'bot123',
    fullName: 'Kyle Soriano',
    avatarInitials: 'KS',
    section: 'Rizal',
    guardianName: '',
    studentBio: '',
    studentReflection: '',
    archetypeLabel: 'Blank-Profile / Undecided Edge-Case Student',
    behaviorSummary:
      'Zero profile inputs, completely undecided, uniformly low 75–76 grades, and pure 1-in-4 guessing across all aptitude domains.',
    domainAccuracy: {
      numerical: 0.25,
      logical: 0.26,
      verbal: 0.25,
      analytical: 0.25,
      scientific: 0.25,
      technical: 0.26,
    },
    interestProfile: {
      science_research: 2.0,
      technology_computing: 2.0,
      business_entrepreneurship: 2.0,
      social_helping: 2.0,
      communication_language: 2.0,
      creative_arts: 2.0,
      practical_handson: 2.0,
    },
    interestLikerts: {
      science_research: [2, 2, 2],
      technology_computing: [2, 2, 2],
      business_entrepreneurship: [2, 2, 2],
      social_helping: [2, 2, 2],
      communication_language: [2, 2, 2],
      creative_arts: [2, 2, 2],
      practical_handson: [2, 2, 2],
    },
    carelessSlipRate: 0.14,
    fatigueDip: 0.12,
    grades: {
      math: 75,
      science: 76,
      english: 75,
      ict: 76,
      filipino: 76,
      social_studies: 75,
      tle_business: 76,
    },
    preferredPathways: [],
    isUndecided: true,
    sportsActivityLevel: 'low',
    hasBlankProfile: true,
  },
];

export const BOT_DEMO_USERS: DemoUser[] = BOT_PERSONAS.map((bot) => ({
  id: bot.userId,
  username: bot.username,
  email: bot.email,
  password: bot.password,
  fullName: bot.fullName,
  role: 'student',
  status: 'active',
  avatarInitials: bot.avatarInitials,
  titleOrSection: `Grade 10 - ${bot.section}`,
  studentId: bot.studentId,
  createdAt: '2026-06-16T08:00:00.000Z',
  lastLoginAt: 'Never',
}));

function buildBotAcademics(bot: BotPersona): SubjectGrade[] {
  const subjects: { code: SubjectCode; name: string; teacher: string }[] = [
    { code: 'math', name: 'Mathematics 10', teacher: 'Mr. A. Bautista' },
    { code: 'science', name: 'Science 10', teacher: 'Ms. L. Navarro' },
    { code: 'english', name: 'English 10', teacher: 'Ms. C. Aquino' },
    { code: 'ict', name: 'ICT & Computer Systems', teacher: 'Mr. J. Soriano' },
    { code: 'filipino', name: 'Filipino 10', teacher: 'Ms. M. De Leon' },
    {
      code: 'social_studies',
      name: 'Araling Panlipunan (Social Studies)',
      teacher: 'Mr. R. Mercado',
    },
    {
      code: 'tle_business',
      name: 'TLE — Entrepreneurship & Applied Skills',
      teacher: 'Ms. P. Salazar',
    },
  ];

  return subjects.map((sub, idx) => {
    const finalGrade = bot.grades[sub.code];
    const q1 = Math.max(75, Math.min(99, finalGrade - 1 + (idx % 2)));
    const q2 = finalGrade;
    const q3 = Math.max(75, Math.min(99, finalGrade + (idx % 3 === 0 ? 1 : 0)));
    const remarks: SubjectGrade['remarks'] =
      finalGrade >= 95
        ? 'With High Honors'
        : finalGrade >= 90
          ? 'With Honors'
          : 'Passed';

    return {
      id: `${bot.studentId}-${sub.code}`,
      subjectCode: sub.code,
      subjectName: sub.name,
      academicYear: '2025-2026',
      gradingPeriod: 'SY Final (Q1–Q4)',
      q1,
      q2,
      q3,
      q4: finalGrade,
      finalGrade,
      teacher: sub.teacher,
      remarks,
    };
  });
}

function buildBotInterestResponses(
  likerts: Record<InterestDomain, [number, number, number]>
): Record<string, number> {
  const responses: Record<string, number> = {};
  const idxMap: Record<InterestDomain, number> = {
    science_research: 0,
    technology_computing: 0,
    business_entrepreneurship: 0,
    social_helping: 0,
    communication_language: 0,
    creative_arts: 0,
    practical_handson: 0,
  };

  for (const q of INITIAL_INTEREST_QUESTIONS) {
    const i = idxMap[q.domain];
    responses[q.id] = likerts[q.domain][i % 3];
    idxMap[q.domain] = i + 1;
  }
  return responses;
}

export const BOT_STUDENT_RECORDS: StudentRecord[] = BOT_PERSONAS.map((bot) => {
  const profileDate = '2026-11-25T09:00:00.000Z';
  const isBlank = Boolean(bot.hasBlankProfile);
  const interestResponses = isBlank ? {} : buildBotInterestResponses(bot.interestLikerts);
  const interestResult = isBlank
    ? null
    : calculateInterestResult(
      INITIAL_INTEREST_QUESTIONS,
      interestResponses,
      profileDate
    );
  const topInterest = interestResult
    ? Object.values(interestResult.domainScores).sort(
      (a, b) => b.normalizedScore - a.normalizedScore
    )[0]
    : null;

  const pathwayPreference = {
    selectedPathwayIds: bot.isUndecided ? [] : [...bot.preferredPathways],
    primaryPathwayId: bot.isUndecided ? null : (bot.preferredPathways[0] ?? null),
    isUndecided: bot.isUndecided,
    personalReflection: bot.studentReflection,
    sportsActivityLevel: bot.sportsActivityLevel,
    updatedAt: profileDate,
  };

  return {
    id: `stu-bot-${bot.botIndex}`,
    studentId: bot.studentId,
    userId: bot.userId,
    fullName: bot.fullName,
    email: bot.email,
    gradeLevel: 'Grade 10',
    section: bot.section,
    academicYear: '2025-2026',
    school: 'San Isidro National High School (Demo Campus)',
    adviser:
      bot.section === 'Einstein'
        ? 'Ms. L. Navarro'
        : bot.section === 'Newton'
          ? 'Mr. A. Bautista'
          : 'Ms. C. Aquino',
    assignedCounselorId: 'usr-counselor-01',
    avatarInitials: bot.avatarInitials,
    contactNumber: isBlank ? '' : `0917-888-00${String(bot.botIndex).padStart(2, '0')}`,
    guardianName: bot.guardianName,
    guardianContact: isBlank ? '' : `0918-888-00${String(bot.botIndex).padStart(2, '0')}`,
    bio: bot.studentBio,
    academics: buildBotAcademics(bot),
    aptitudeStatus: 'not_started',
    interestStatus: isBlank ? 'not_started' : 'completed',
    pathwayStatus: isBlank ? 'not_started' : 'completed',
    aptitudeResult: null,
    interestResult,
    pathwayPreference,
    draft: {
      aptitudeAnswers: {},
      aptitudeCurrentIndex: 0,
      interestResponses,
      interestCurrentPage: 0,
      updatedAt: profileDate,
    },
    consultationStatus: 'pending',
    counselorNotes: [],
    history: isBlank
      ? []
      : [
        {
          id: `hist-bot-path-${bot.botIndex}`,
          studentId: bot.studentId,
          type: 'pathway',
          title: 'College & Career Pathway Preferences Saved',
          completedAt: profileDate,
          summaryMetric: pathwayPreference.isUndecided
            ? 'Marked as Undecided'
            : `${pathwayPreference.selectedPathwayIds.length} pathway(s) selected`,
          status: 'Updated',
        },
        ...(topInterest
          ? [
            {
              id: `hist-bot-int-${bot.botIndex}`,
              studentId: bot.studentId,
              type: 'interest' as const,
              title: 'Career Interest Profile Recorded',
              completedAt: profileDate,
              summaryMetric: `Top: ${topInterest.label} (${topInterest.normalizedScore}/100)`,
              status: 'Completed' as const,
            },
          ]
          : []),
      ],
    notifications: [],
  };
});
