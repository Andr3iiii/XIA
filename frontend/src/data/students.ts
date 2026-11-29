import { INITIAL_INTEREST_QUESTIONS } from '@/data/interestQuestions';
import { APTITUDE_DOMAINS, APTITUDE_DOMAIN_META } from '@/data/strands';
import { BOT_STUDENT_RECORDS } from '@/data/botStudents';
import type {
  AptitudeDomain,
  AptitudeDomainScore,
  AptitudeResult,
  AssessmentDraft,
  InterestDomain,
  StudentNotification,
  StudentRecord,
  SubjectCode,
  SubjectGrade,
} from '@/types';
import { calculateInterestResult } from '@/utils/scoring/assessmentScoring';

function buildAcademics(
  studentKey: string,
  academicYear: string,
  grades: Record<SubjectCode, number>
): SubjectGrade[] {
  const subjects: { code: SubjectCode; name: string; teacher: string }[] = [
    { code: 'math', name: 'Mathematics 10', teacher: 'Mr. A. Bautista' },
    { code: 'science', name: 'Science 10', teacher: 'Ms. L. Navarro' },
    { code: 'english', name: 'English 10', teacher: 'Ms. C. Aquino' },
    { code: 'ict', name: 'ICT & Computer Systems', teacher: 'Mr. J. Soriano' },
    { code: 'filipino', name: 'Filipino 10', teacher: 'Ms. M. De Leon' },
    { code: 'social_studies', name: 'Araling Panlipunan (Social Studies)', teacher: 'Mr. R. Mercado' },
    { code: 'tle_business', name: 'TLE — Entrepreneurship & Applied Skills', teacher: 'Ms. P. Salazar' },
  ];

  return subjects.map((sub, idx) => {
    const finalGrade = grades[sub.code];
    const q1 = Math.max(75, Math.min(99, finalGrade - 1 + (idx % 2)));
    const q2 = Math.max(75, Math.min(99, finalGrade));
    const q3 = Math.max(75, Math.min(99, finalGrade + (idx % 3 === 0 ? 1 : 0)));
    const q4 = finalGrade;
    const remarks: SubjectGrade['remarks'] =
      finalGrade >= 95
        ? 'With High Honors'
        : finalGrade >= 90
        ? 'With Honors'
        : 'Passed';

    return {
      id: `${studentKey}-${sub.code}`,
      subjectCode: sub.code,
      subjectName: sub.name,
      academicYear,
      gradingPeriod: 'SY Final (Q1–Q4)',
      q1,
      q2,
      q3,
      q4,
      finalGrade,
      teacher: sub.teacher,
      remarks,
    };
  });
}

function buildSeededAptitudeResult(
  correctPerDomain: Record<AptitudeDomain, number>,
  completedAt: string
): AptitudeResult {
  const domainScores = {} as Record<AptitudeDomain, AptitudeDomainScore>;
  let rawScore = 0;
  const itemsPerDomain = 3;
  const totalQuestions = APTITUDE_DOMAINS.length * itemsPerDomain;

  for (const domain of APTITUDE_DOMAINS) {
    const correct = Math.max(0, Math.min(itemsPerDomain, correctPerDomain[domain]));
    rawScore += correct;
    domainScores[domain] = {
      domain,
      label: APTITUDE_DOMAIN_META[domain].label,
      correct,
      total: itemsPerDomain,
      percentage: Math.round((correct / itemsPerDomain) * 100),
    };
  }

  return {
    completedAt,
    rawScore,
    totalQuestions,
    overallPercentage: Math.round((rawScore / totalQuestions) * 100),
    domainScores,
    answers: {},
  };
}

function buildInterestResponses(
  domainLikerts: Record<InterestDomain, [number, number, number]>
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
    const idx = idxMap[q.domain];
    responses[q.id] = domainLikerts[q.domain][idx % 3];
    idxMap[q.domain] = idx + 1;
  }
  return responses;
}

interface StudentSeedSpec {
  id: string;
  studentId: string;
  userId?: string;
  fullName: string;
  email: string;
  section: string;
  academicYear: string;
  adviser: string;
  avatarInitials: string;
  grades: Record<SubjectCode, number>;
  aptitudeCorrect?: Record<AptitudeDomain, number>;
  interestLikerts?: Record<InterestDomain, [number, number, number]>;
  pathways?: string[];
  primaryPathway?: string | null;
  isUndecided?: boolean;
  sportsLevel?: 'low' | 'moderate' | 'high';
  aptStatus: 'completed' | 'in_progress' | 'not_started';
  intStatus: 'completed' | 'in_progress' | 'not_started';
  pathStatus: 'completed' | 'in_progress' | 'not_started';
  consultationStatus: StudentRecord['consultationStatus'];
  completedDate: string;
  bio: string;
}

const SEEDS: StudentSeedSpec[] = [
  {
    id: 'stu-01',
    studentId: 'G10-2026-0101',
    userId: 'usr-student-01',
    fullName: 'Maya Santos',
    email: 'student@strandpath.demo',
    section: 'Einstein',
    academicYear: '2025-2026',
    adviser: 'Ms. L. Navarro',
    avatarInitials: 'MS',
    grades: { math: 95, science: 94, english: 89, ict: 93, filipino: 87, social_studies: 88, tle_business: 86 },
    aptitudeCorrect: { numerical: 3, logical: 3, verbal: 2, analytical: 3, scientific: 3, technical: 2 },
    interestLikerts: {
      science_research: [5, 5, 4],
      technology_computing: [5, 4, 4],
      business_entrepreneurship: [3, 2, 3],
      social_helping: [3, 3, 2],
      communication_language: [3, 3, 4],
      creative_arts: [2, 3, 2],
      practical_handson: [4, 3, 3],
    },
    pathways: ['engineering', 'information_technology'],
    primaryPathway: 'engineering',
    sportsLevel: 'low',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'scheduled',
    completedDate: '2026-11-20T10:30:00.000Z',
    bio: 'Member of the school science research club and robotics workshop volunteer.',
  },
  {
    id: 'stu-02',
    studentId: 'G10-2026-0102',
    userId: 'usr-student-02',
    fullName: 'Carlos Reyes',
    email: 'student2@strandpath.demo',
    section: 'Newton',
    academicYear: '2025-2026',
    adviser: 'Mr. A. Bautista',
    avatarInitials: 'CR',
    grades: { math: 88, science: 85, english: 86, ict: 91, filipino: 84, social_studies: 85, tle_business: 92 },
    aptStatus: 'not_started',
    intStatus: 'not_started',
    pathStatus: 'not_started',
    consultationStatus: 'pending',
    completedDate: '2026-11-21T09:15:00.000Z',
    bio: 'Active in campus entrepreneurship fair and student cooperative.',
  },
  {
    id: 'stu-03',
    studentId: 'G10-2026-0103',
    fullName: 'Sofia Mendoza',
    email: 'sofia.mendoza@strandpath.demo',
    section: 'Einstein',
    academicYear: '2025-2026',
    adviser: 'Ms. L. Navarro',
    avatarInitials: 'SM',
    grades: { math: 91, science: 84, english: 88, ict: 86, filipino: 86, social_studies: 87, tle_business: 95 },
    aptitudeCorrect: { numerical: 3, logical: 2, verbal: 2, analytical: 3, scientific: 2, technical: 2 },
    interestLikerts: {
      science_research: [2, 3, 3],
      technology_computing: [3, 3, 2],
      business_entrepreneurship: [5, 5, 5],
      social_helping: [3, 4, 3],
      communication_language: [4, 4, 3],
      creative_arts: [3, 2, 2],
      practical_handson: [2, 3, 2],
    },
    pathways: ['business', 'hospitality'],
    primaryPathway: 'business',
    sportsLevel: 'low',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'completed',
    completedDate: '2026-11-18T13:45:00.000Z',
    bio: 'Treasurer of the Grade 10 student council and junior enterprise lead.',
  },
  {
    id: 'stu-04',
    studentId: 'G10-2026-0104',
    fullName: 'Liam Villanueva',
    email: 'liam.villanueva@strandpath.demo',
    section: 'Rizal',
    academicYear: '2025-2026',
    adviser: 'Ms. C. Aquino',
    avatarInitials: 'LV',
    grades: { math: 82, science: 83, english: 95, ict: 84, filipino: 93, social_studies: 94, tle_business: 85 },
    aptitudeCorrect: { numerical: 2, logical: 2, verbal: 3, analytical: 3, scientific: 2, technical: 1 },
    interestLikerts: {
      science_research: [2, 2, 3],
      technology_computing: [2, 2, 2],
      business_entrepreneurship: [3, 2, 3],
      social_helping: [5, 5, 5],
      communication_language: [5, 5, 5],
      creative_arts: [4, 3, 3],
      practical_handson: [2, 2, 2],
    },
    pathways: ['law', 'communication', 'psychology'],
    primaryPathway: 'law',
    sportsLevel: 'low',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'completed',
    completedDate: '2026-11-17T11:20:00.000Z',
    bio: 'Varsity debater and editor-in-chief of the junior high school newsletter.',
  },
  {
    id: 'stu-05',
    studentId: 'G10-2026-0105',
    fullName: 'Noah Pascual',
    email: 'noah.pascual@strandpath.demo',
    section: 'Newton',
    academicYear: '2025-2026',
    adviser: 'Mr. A. Bautista',
    avatarInitials: 'NP',
    grades: { math: 84, science: 83, english: 81, ict: 94, filipino: 82, social_studies: 81, tle_business: 91 },
    aptitudeCorrect: { numerical: 2, logical: 2, verbal: 1, analytical: 2, scientific: 2, technical: 3 },
    interestLikerts: {
      science_research: [3, 2, 3],
      technology_computing: [5, 5, 5],
      business_entrepreneurship: [2, 2, 3],
      social_helping: [2, 2, 2],
      communication_language: [2, 2, 2],
      creative_arts: [3, 2, 3],
      practical_handson: [5, 5, 5],
    },
    pathways: ['skilled_technical', 'information_technology'],
    primaryPathway: 'skilled_technical',
    sportsLevel: 'moderate',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'needs_followup',
    completedDate: '2026-11-19T14:00:00.000Z',
    bio: 'Enjoys building PC rigs, Arduino circuits, and troubleshooting hardware.',
  },
  {
    id: 'stu-06',
    studentId: 'G10-2026-0106',
    fullName: 'Chloe Dizon',
    email: 'chloe.dizon@strandpath.demo',
    section: 'Rizal',
    academicYear: '2025-2026',
    adviser: 'Ms. C. Aquino',
    avatarInitials: 'CD',
    grades: { math: 82, science: 83, english: 92, ict: 89, filipino: 90, social_studies: 88, tle_business: 86 },
    aptitudeCorrect: { numerical: 1, logical: 2, verbal: 3, analytical: 2, scientific: 2, technical: 2 },
    interestLikerts: {
      science_research: [2, 2, 2],
      technology_computing: [3, 3, 2],
      business_entrepreneurship: [2, 2, 3],
      social_helping: [3, 3, 3],
      communication_language: [4, 4, 5],
      creative_arts: [5, 5, 5],
      practical_handson: [4, 4, 4],
    },
    pathways: ['design', 'communication'],
    primaryPathway: 'design',
    sportsLevel: 'low',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'scheduled',
    completedDate: '2026-11-16T15:10:00.000Z',
    bio: 'Digital illustrator and layout designer for the school art guild.',
  },
  {
    id: 'stu-07',
    studentId: 'G10-2026-0107',
    fullName: 'Ethan Ramos',
    email: 'ethan.ramos@strandpath.demo',
    section: 'Newton',
    academicYear: '2025-2026',
    adviser: 'Mr. A. Bautista',
    avatarInitials: 'ER',
    grades: { math: 84, science: 88, english: 84, ict: 82, filipino: 85, social_studies: 84, tle_business: 83 },
    aptitudeCorrect: { numerical: 2, logical: 2, verbal: 2, analytical: 2, scientific: 2, technical: 2 },
    interestLikerts: {
      science_research: [3, 3, 2],
      technology_computing: [2, 2, 2],
      business_entrepreneurship: [2, 2, 3],
      social_helping: [4, 4, 4],
      communication_language: [3, 3, 3],
      creative_arts: [2, 2, 2],
      practical_handson: [5, 5, 4],
    },
    pathways: ['sports_athletics', 'education'],
    primaryPathway: 'sports_athletics',
    sportsLevel: 'high',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'pending',
    completedDate: '2026-11-20T08:45:00.000Z',
    bio: 'Captain of the junior high track-and-field and basketball intramural teams.',
  },
  {
    id: 'stu-08',
    studentId: 'G10-2026-0108',
    fullName: 'Hannah Lim',
    email: 'hannah.lim@strandpath.demo',
    section: 'Einstein',
    academicYear: '2025-2026',
    adviser: 'Ms. L. Navarro',
    avatarInitials: 'HL',
    grades: { math: 89, science: 88, english: 90, ict: 88, filipino: 89, social_studies: 90, tle_business: 88 },
    aptitudeCorrect: { numerical: 2, logical: 2, verbal: 3, analytical: 3, scientific: 2, technical: 2 },
    interestLikerts: {
      science_research: [4, 3, 4],
      technology_computing: [3, 4, 3],
      business_entrepreneurship: [4, 3, 4],
      social_helping: [4, 4, 4],
      communication_language: [4, 4, 4],
      creative_arts: [4, 3, 3],
      practical_handson: [3, 3, 3],
    },
    pathways: [],
    primaryPathway: null,
    isUndecided: true,
    sportsLevel: 'moderate',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'needs_followup',
    completedDate: '2026-11-19T16:25:00.000Z',
    bio: 'Well-rounded student exploring multiple college options before specializing.',
  },
  {
    id: 'stu-09',
    studentId: 'G10-2026-0109',
    fullName: 'Gabriel Torres',
    email: 'gabriel.torres@strandpath.demo',
    section: 'Einstein',
    academicYear: '2025-2026',
    adviser: 'Ms. L. Navarro',
    avatarInitials: 'GT',
    grades: { math: 93, science: 95, english: 88, ict: 90, filipino: 86, social_studies: 87, tle_business: 85 },
    aptitudeCorrect: { numerical: 3, logical: 3, verbal: 2, analytical: 2, scientific: 3, technical: 2 },
    interestLikerts: {
      science_research: [5, 5, 5],
      technology_computing: [4, 4, 3],
      business_entrepreneurship: [2, 2, 2],
      social_helping: [4, 4, 3],
      communication_language: [3, 3, 3],
      creative_arts: [2, 2, 2],
      practical_handson: [3, 3, 3],
    },
    pathways: ['medicine_health', 'engineering'],
    primaryPathway: 'medicine_health',
    sportsLevel: 'low',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'completed',
    completedDate: '2026-11-15T10:00:00.000Z',
    bio: 'Interested in biology lab work and community health volunteerism.',
  },
  {
    id: 'stu-10',
    studentId: 'G10-2026-0110',
    fullName: 'Isabella Flores',
    email: 'isabella.flores@strandpath.demo',
    section: 'Rizal',
    academicYear: '2025-2026',
    adviser: 'Ms. C. Aquino',
    avatarInitials: 'IF',
    grades: { math: 89, science: 84, english: 89, ict: 86, filipino: 87, social_studies: 88, tle_business: 93 },
    aptitudeCorrect: { numerical: 2, logical: 2, verbal: 3, analytical: 3, scientific: 2, technical: 1 },
    interestLikerts: {
      science_research: [2, 2, 2],
      technology_computing: [3, 2, 2],
      business_entrepreneurship: [5, 5, 4],
      social_helping: [3, 4, 3],
      communication_language: [4, 4, 4],
      creative_arts: [3, 3, 2],
      practical_handson: [2, 2, 3],
    },
    pathways: ['business'],
    primaryPathway: 'business',
    sportsLevel: 'low',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'completed',
    completedDate: '2026-11-14T14:20:00.000Z',
    bio: 'Helps manage family retail inventory and enjoys economics case studies.',
  },
  {
    id: 'stu-11',
    studentId: 'G10-2026-0111',
    fullName: 'Daniel Castro',
    email: 'daniel.castro@strandpath.demo',
    section: 'Newton',
    academicYear: '2025-2026',
    adviser: 'Mr. A. Bautista',
    avatarInitials: 'DC',
    grades: { math: 85, science: 86, english: 83, ict: 92, filipino: 82, social_studies: 83, tle_business: 90 },
    aptitudeCorrect: { numerical: 2, logical: 3, verbal: 2, analytical: 2, scientific: 2, technical: 3 },
    interestLikerts: {
      science_research: [3, 3, 3],
      technology_computing: [5, 5, 4],
      business_entrepreneurship: [3, 2, 2],
      social_helping: [2, 2, 2],
      communication_language: [2, 2, 2],
      creative_arts: [3, 3, 2],
      practical_handson: [5, 4, 5],
    },
    pathways: ['information_technology', 'skilled_technical'],
    primaryPathway: 'information_technology',
    sportsLevel: 'low',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'scheduled',
    completedDate: '2026-11-18T11:10:00.000Z',
    bio: 'Enjoys web development tutorials and practical hardware labs.',
  },
  {
    id: 'stu-12',
    studentId: 'G10-2026-0112',
    fullName: 'Bea Navarro',
    email: 'bea.navarro@strandpath.demo',
    section: 'Rizal',
    academicYear: '2025-2026',
    adviser: 'Ms. C. Aquino',
    avatarInitials: 'BN',
    grades: { math: 81, science: 82, english: 93, ict: 84, filipino: 94, social_studies: 92, tle_business: 84 },
    aptitudeCorrect: { numerical: 1, logical: 2, verbal: 3, analytical: 2, scientific: 2, technical: 1 },
    interestLikerts: {
      science_research: [2, 2, 2],
      technology_computing: [2, 2, 2],
      business_entrepreneurship: [2, 3, 2],
      social_helping: [5, 5, 4],
      communication_language: [5, 4, 5],
      creative_arts: [4, 4, 3],
      practical_handson: [2, 2, 2],
    },
    pathways: ['education', 'psychology'],
    primaryPathway: 'education',
    sportsLevel: 'low',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'pending',
    completedDate: '2026-11-21T13:30:00.000Z',
    bio: 'Peer tutor in Filipino and English literacy outreach.',
  },
  {
    id: 'stu-13',
    studentId: 'G10-2026-0113',
    fullName: 'Miguel Aquino',
    email: 'miguel.aquino@strandpath.demo',
    section: 'Newton',
    academicYear: '2025-2026',
    adviser: 'Mr. A. Bautista',
    avatarInitials: 'MA',
    grades: { math: 90, science: 91, english: 85, ict: 89, filipino: 84, social_studies: 85, tle_business: 86 },
    aptitudeCorrect: { numerical: 3, logical: 2, verbal: 2, analytical: 3, scientific: 3, technical: 3 },
    interestLikerts: {
      science_research: [4, 5, 4],
      technology_computing: [5, 5, 4],
      business_entrepreneurship: [2, 3, 2],
      social_helping: [2, 2, 2],
      communication_language: [2, 3, 2],
      creative_arts: [3, 2, 3],
      practical_handson: [4, 4, 4],
    },
    pathways: ['engineering', 'information_technology'],
    primaryPathway: 'engineering',
    sportsLevel: 'moderate',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'completed',
    completedDate: '2026-11-16T09:50:00.000Z',
    bio: 'Interested in mechanical design and computer-aided drafting.',
  },
  {
    id: 'stu-14',
    studentId: 'G10-2026-0114',
    fullName: 'Althea Soriano',
    email: 'althea.soriano@strandpath.demo',
    section: 'Rizal',
    academicYear: '2025-2026',
    adviser: 'Ms. C. Aquino',
    avatarInitials: 'AS',
    grades: { math: 83, science: 84, english: 90, ict: 86, filipino: 89, social_studies: 88, tle_business: 86 },
    aptitudeCorrect: { numerical: 2, logical: 2, verbal: 3, analytical: 2, scientific: 2, technical: 2 },
    aptStatus: 'completed',
    intStatus: 'in_progress',
    pathStatus: 'not_started',
    consultationStatus: 'pending',
    completedDate: '2026-11-22T15:00:00.000Z',
    bio: 'Student theater member and creative photography enthusiast.',
  },
  {
    id: 'stu-15',
    studentId: 'G10-2026-0115',
    fullName: 'Joshua Bautista',
    email: 'joshua.bautista@strandpath.demo',
    section: 'Einstein',
    academicYear: '2025-2026',
    adviser: 'Ms. L. Navarro',
    avatarInitials: 'JB',
    grades: { math: 86, science: 87, english: 85, ict: 88, filipino: 84, social_studies: 85, tle_business: 87 },
    aptStatus: 'not_started',
    intStatus: 'not_started',
    pathStatus: 'not_started',
    consultationStatus: 'pending',
    completedDate: '2026-11-22T08:00:00.000Z',
    bio: 'Newly enrolled transferee scheduled for Grade 10 strand orientation.',
  },
  {
    id: 'stu-16',
    studentId: 'G10-2025-0084',
    fullName: 'Katrina Mercado',
    email: 'katrina.mercado@strandpath.demo',
    section: 'Einstein',
    academicYear: '2024-2025',
    adviser: 'Ms. L. Navarro',
    avatarInitials: 'KM',
    grades: { math: 94, science: 92, english: 90, ict: 91, filipino: 88, social_studies: 89, tle_business: 88 },
    aptitudeCorrect: { numerical: 3, logical: 3, verbal: 2, analytical: 3, scientific: 3, technical: 2 },
    interestLikerts: {
      science_research: [5, 4, 5],
      technology_computing: [4, 5, 4],
      business_entrepreneurship: [3, 3, 2],
      social_helping: [3, 3, 3],
      communication_language: [3, 3, 3],
      creative_arts: [2, 2, 2],
      practical_handson: [3, 3, 3],
    },
    pathways: ['information_technology', 'engineering'],
    primaryPathway: 'information_technology',
    sportsLevel: 'low',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'completed',
    completedDate: '2025-03-10T10:00:00.000Z',
    bio: 'SY 2024–2025 archive cohort record (STEM profile).',
  },
  {
    id: 'stu-17',
    studentId: 'G10-2025-0085',
    fullName: 'Paolo De Leon',
    email: 'paolo.deleon@strandpath.demo',
    section: 'Newton',
    academicYear: '2024-2025',
    adviser: 'Mr. A. Bautista',
    avatarInitials: 'PD',
    grades: { math: 88, science: 84, english: 87, ict: 86, filipino: 85, social_studies: 86, tle_business: 93 },
    aptitudeCorrect: { numerical: 2, logical: 2, verbal: 2, analytical: 3, scientific: 2, technical: 2 },
    interestLikerts: {
      science_research: [2, 2, 3],
      technology_computing: [3, 3, 2],
      business_entrepreneurship: [5, 4, 5],
      social_helping: [3, 3, 3],
      communication_language: [4, 3, 4],
      creative_arts: [2, 2, 2],
      practical_handson: [3, 3, 2],
    },
    pathways: ['business'],
    primaryPathway: 'business',
    sportsLevel: 'low',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'completed',
    completedDate: '2025-03-11T11:30:00.000Z',
    bio: 'SY 2024–2025 archive cohort record (ABM profile).',
  },
  {
    id: 'stu-18',
    studentId: 'G10-2025-0086',
    fullName: 'Tricia Salazar',
    email: 'tricia.salazar@strandpath.demo',
    section: 'Rizal',
    academicYear: '2024-2025',
    adviser: 'Ms. C. Aquino',
    avatarInitials: 'TS',
    grades: { math: 83, science: 84, english: 94, ict: 85, filipino: 92, social_studies: 93, tle_business: 86 },
    aptitudeCorrect: { numerical: 2, logical: 2, verbal: 3, analytical: 2, scientific: 2, technical: 1 },
    interestLikerts: {
      science_research: [2, 2, 2],
      technology_computing: [2, 2, 2],
      business_entrepreneurship: [3, 2, 3],
      social_helping: [5, 4, 5],
      communication_language: [5, 5, 4],
      creative_arts: [4, 3, 4],
      practical_handson: [2, 2, 2],
    },
    pathways: ['communication', 'law'],
    primaryPathway: 'communication',
    sportsLevel: 'low',
    aptStatus: 'completed',
    intStatus: 'completed',
    pathStatus: 'completed',
    consultationStatus: 'completed',
    completedDate: '2025-03-12T09:40:00.000Z',
    bio: 'SY 2024–2025 archive cohort record (HUMSS profile).',
  },
];

const CORE_INITIAL_STUDENTS: StudentRecord[] = SEEDS.map((seed) => {
  const aptitudeResult =
    seed.aptStatus === 'completed' && seed.aptitudeCorrect
      ? buildSeededAptitudeResult(seed.aptitudeCorrect, seed.completedDate)
      : null;

  const interestResult =
    seed.intStatus === 'completed' && seed.interestLikerts
      ? calculateInterestResult(
          INITIAL_INTEREST_QUESTIONS,
          buildInterestResponses(seed.interestLikerts),
          seed.completedDate
        )
      : null;

  const pathwayPreference =
    seed.pathStatus === 'completed'
      ? {
          selectedPathwayIds: seed.pathways ?? [],
          primaryPathwayId: seed.primaryPathway ?? null,
          isUndecided: Boolean(seed.isUndecided),
          personalReflection: seed.isUndecided
            ? 'Still comparing multiple college tracks and planning to discuss options with a counselor.'
            : 'Aligned with subjects and co-curricular clubs I have enjoyed in Junior High School.',
          sportsActivityLevel: seed.sportsLevel ?? 'low',
          updatedAt: seed.completedDate,
        }
      : null;

  const history: StudentRecord['history'] = [];
  if (aptitudeResult) {
    history.push({
      id: `hist-${seed.id}-apt`,
      studentId: seed.studentId,
      type: 'aptitude',
      title: 'Aptitude Assessment (v1.0-proto)',
      completedAt: aptitudeResult.completedAt,
      summaryMetric: `${aptitudeResult.rawScore}/${aptitudeResult.totalQuestions} (${aptitudeResult.overallPercentage}%)`,
      status: 'Completed',
    });
  }
  if (interestResult) {
    const topInterest = Object.values(interestResult.domainScores).sort(
      (a, b) => b.normalizedScore - a.normalizedScore
    )[0];
    history.push({
      id: `hist-${seed.id}-int`,
      studentId: seed.studentId,
      type: 'interest',
      title: 'Career Interest Questionnaire',
      completedAt: interestResult.completedAt,
      summaryMetric: `Top: ${topInterest.label} (${topInterest.normalizedScore}/100)`,
      status: 'Completed',
    });
  }
  if (pathwayPreference) {
    history.push({
      id: `hist-${seed.id}-path`,
      studentId: seed.studentId,
      type: 'pathway',
      title: 'College & Career Pathway Preferences',
      completedAt: pathwayPreference.updatedAt,
      summaryMetric: pathwayPreference.isUndecided
        ? 'Marked as Undecided'
        : `${pathwayPreference.selectedPathwayIds.length} pathway(s) selected`,
      status: 'Updated',
    });
  }
  if (aptitudeResult && interestResult) {
    history.push({
      id: `hist-${seed.id}-rec`,
      studentId: seed.studentId,
      type: 'recommendation',
      title: 'Prototype Strand Recommendation Generated',
      completedAt: seed.completedDate,
      summaryMetric: 'Demo Logic v1.0',
      status: 'Generated',
    });
  }

  const counselorNotes: StudentRecord['counselorNotes'] = [];
  if (seed.studentId === 'G10-2026-0101') {
    counselorNotes.push({
      id: 'note-01',
      studentId: seed.studentId,
      counselorId: 'usr-counselor-01',
      counselorName: 'Dr. Elena Cruz, RGC',
      createdAt: '2026-11-21T14:15:00.000Z',
      status: 'scheduled',
      summary:
        'Strong academic consistency in Mathematics and Science matches top STEM prototype alignment. Consultation scheduled with parent to compare Engineering vs. IT college tracks.',
      followUpDate: '2026-11-28',
      discussedStrands: ['STEM', 'TVL-ICT'],
    });
  } else if (seed.studentId === 'G10-2026-0103') {
    counselorNotes.push({
      id: 'note-02',
      studentId: seed.studentId,
      counselorId: 'usr-counselor-01',
      counselorName: 'Dr. Elena Cruz, RGC',
      createdAt: '2026-11-19T11:00:00.000Z',
      status: 'completed',
      summary:
        'Reviewed ABM alignment and discussed Accountancy vs. Business Management prerequisites. Student is confident pursuing ABM.',
      discussedStrands: ['ABM', 'GAS'],
    });
  } else if (seed.studentId === 'G10-2026-0108') {
    counselorNotes.push({
      id: 'note-03',
      studentId: seed.studentId,
      counselorId: 'usr-counselor-01',
      counselorName: 'Dr. Elena Cruz, RGC',
      createdAt: '2026-11-20T16:40:00.000Z',
      status: 'needs_followup',
      summary:
        'Student marked pathway as Undecided and shows balanced profile across STEM, HUMSS, and GAS. Follow-up career exploration session recommended.',
      followUpDate: '2026-12-02',
      discussedStrands: ['GAS', 'HUMSS', 'STEM'],
    });
  }

  const draft: AssessmentDraft = {
    aptitudeAnswers: {},
    aptitudeCurrentIndex: 0,
    interestResponses: {},
    interestCurrentPage: 0,
    updatedAt: seed.completedDate,
  };

  const notifications: StudentNotification[] = [];
  if (seed.studentId === 'G10-2026-0101') {
    notifications.push({
      id: 'notif-maya-01',
      studentId: seed.studentId,
      title: 'Official SHS Strand Recommendation Report',
      sentBy: 'Dr. Elena Cruz, RGC',
      sentAt: '2026-11-21T14:20:00.000Z',
      read: false,
      recommendedStrandCode: 'STEM',
      recommendedStrandName: 'Science, Technology, Engineering, and Mathematics',
      recommendedShortName: 'STEM',
      track: 'Academic Track',
      demoAlignmentScore: 92,
      secondaryStrands: [
        { shortName: 'GAS', strandName: 'General Academic Strand', score: 84 },
        { shortName: 'TVL-ICT', strandName: 'Technical-Vocational-Livelihood — Information and Communications Technology', score: 78 },
      ],
      simpleReason:
        'STEM is recommended for you because you consistently perform strongly in Mathematics and Science, scored high in Numerical, Logical, and Scientific reasoning, and showed strong curiosity in scientific research and technology.',
      keyHighlights: [
        'Strong Grade 10 Mathematics (95) and Science (94) performance.',
        'High Numerical (100%), Logical (100%), and Scientific (100%) aptitude scores.',
        'High interest in Science & Research (92/100) and Technology & Computing (83/100).',
      ],
      counselorMessage:
        'Hi Maya! Your academic foundation and assessment results align very well with STEM. Please review this report with your parents before our scheduled consultation so we can also discuss Engineering vs. IT college tracks.',
    });
  } else if (seed.studentId === 'G10-2026-0103') {
    notifications.push({
      id: 'notif-sofia-01',
      studentId: seed.studentId,
      title: 'Official SHS Strand Recommendation Report',
      sentBy: 'Dr. Elena Cruz, RGC',
      sentAt: '2026-11-19T11:10:00.000Z',
      read: true,
      recommendedStrandCode: 'ABM',
      recommendedStrandName: 'Accountancy, Business, and Management',
      recommendedShortName: 'ABM',
      track: 'Academic Track',
      demoAlignmentScore: 93,
      secondaryStrands: [
        { shortName: 'GAS', strandName: 'General Academic Strand', score: 80 },
        { shortName: 'HUMSS', strandName: 'Humanities and Social Sciences', score: 76 },
      ],
      simpleReason:
        'ABM is recommended because of your strong Mathematics and Entrepreneurship grades, high Analytical reasoning, and clear interest in business management and financial planning.',
      keyHighlights: [
        'Top grades in TLE Entrepreneurship (95) and Mathematics (91).',
        'Strong Numerical (100%) and Analytical (100%) reasoning scores.',
        'Very high interest in Business & Entrepreneurship (100/100).',
      ],
      counselorMessage:
        'Great job on your profiling, Sofia! ABM matches both your strengths and leadership experience in student council.',
    });
  }

  return {
    id: seed.id,
    studentId: seed.studentId,
    userId: seed.userId,
    fullName: seed.fullName,
    email: seed.email,
    gradeLevel: 'Grade 10',
    section: seed.section,
    academicYear: seed.academicYear,
    school: 'San Isidro National High School (Demo Campus)',
    adviser: seed.adviser,
    assignedCounselorId: 'usr-counselor-01',
    avatarInitials: seed.avatarInitials,
    contactNumber: '0917-555-01' + seed.studentId.slice(-2),
    guardianName: `Parent/Guardian of ${seed.fullName.split(' ')[0]}`,
    guardianContact: '0918-555-02' + seed.studentId.slice(-2),
    bio: seed.bio,
    academics: buildAcademics(seed.id, seed.academicYear, seed.grades),
    aptitudeStatus: seed.aptStatus,
    interestStatus: seed.intStatus,
    pathwayStatus: seed.pathStatus,
    aptitudeResult,
    interestResult,
    pathwayPreference,
    draft,
    consultationStatus: seed.consultationStatus,
    counselorNotes,
    history,
    notifications,
  };
});

export const INITIAL_STUDENTS: StudentRecord[] = [
  ...CORE_INITIAL_STUDENTS,
  ...BOT_STUDENT_RECORDS,
];
