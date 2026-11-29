import type { AptitudeQuestion } from '@/types';

/**
 * Aptitude Question Bank starts empty by default in Phase 1.
 * Master Admins upload official test questionnaires via CSV or Excel (.xlsx)
 * in Admin Portal -> Aptitude Questions Bank.
 */
export const INITIAL_APTITUDE_QUESTIONS: AptitudeQuestion[] = [];
