import { describe, expect, it } from 'vitest';
import type { ScheduleEvent } from '@/types';
import {
  formatTime12h,
  getScheduleWindowStatus,
  getStudentExamAccess,
  isStudentTargetedBySchedule,
} from '@/utils/schedule/scheduleHelpers';
import { parseInterestQuestionnaireFile } from '@/utils/import/interestFileParser';

const makeExamEvent = (overrides: Partial<ScheduleEvent> = {}): ScheduleEvent => ({
  id: 'sch-1',
  type: 'exam',
  title: 'Grade 10 Scheduled Assessment',
  assessmentType: 'both',
  date: '2026-12-10',
  startTime: '09:00',
  endTime: '11:00',
  venue: 'Computer Lab 1',
  targetMode: 'section',
  targetSection: 'Einstein',
  targetStudentIds: [],
  targetStudentNames: [],
  createdBy: 'Dr. Elena Cruz, RGC',
  createdAt: '2026-12-01T08:00:00.000Z',
  ...overrides,
});

describe('scheduleHelpers — scheduled exam access gate & targeting', () => {
  const einsteinStudent = { studentId: 'STU-2026-001', section: 'Einstein' };
  const newtonStudent = { studentId: 'STU-2026-002', section: 'Newton' };

  it('locks exam access when no schedules exist', () => {
    const access = getStudentExamAccess(
      [],
      einsteinStudent,
      'aptitude',
      new Date(2026, 11, 10, 10, 0)
    );
    expect(access.canTake).toBe(false);
    expect(access.activeEvent).toBeNull();
    expect(access.nextEvent).toBeNull();
  });

  it('locks access before start time and exposes upcoming nextEvent', () => {
    const ev = makeExamEvent();
    const beforeStart = new Date(2026, 11, 10, 8, 30);
    const access = getStudentExamAccess([ev], einsteinStudent, 'aptitude', beforeStart);
    expect(getScheduleWindowStatus(ev, beforeStart)).toBe('upcoming');
    expect(access.canTake).toBe(false);
    expect(access.nextEvent?.id).toBe('sch-1');
  });

  it('unlocks access during active window for targeted section batch and blocks other sections', () => {
    const ev = makeExamEvent({ targetMode: 'section', targetSection: 'Einstein' });
    const during = new Date(2026, 11, 10, 10, 0);

    const einsteinAccess = getStudentExamAccess([ev], einsteinStudent, 'aptitude', during);
    expect(einsteinAccess.canTake).toBe(true);
    expect(einsteinAccess.activeEvent?.id).toBe('sch-1');

    const newtonAccess = getStudentExamAccess([ev], newtonStudent, 'aptitude', during);
    expect(newtonAccess.canTake).toBe(false);
  });

  it('supports ALL sections batch and individual student targeting', () => {
    const allBatch = makeExamEvent({ id: 'sch-all', targetMode: 'section', targetSection: 'ALL' });
    expect(isStudentTargetedBySchedule(allBatch, newtonStudent)).toBe(true);

    const individual = makeExamEvent({
      id: 'sch-ind',
      targetMode: 'individual',
      targetSection: undefined,
      targetStudentIds: ['STU-2026-002'],
    });
    expect(isStudentTargetedBySchedule(individual, einsteinStudent)).toBe(false);
    expect(isStudentTargetedBySchedule(individual, newtonStudent)).toBe(true);
  });

  it('respects assessmentType separation (aptitude vs interest vs both) and locks after end time', () => {
    const aptitudeOnly = makeExamEvent({ id: 'sch-apt', assessmentType: 'aptitude' });
    const during = new Date(2026, 11, 10, 10, 0);
    const afterEnd = new Date(2026, 11, 10, 11, 15);

    expect(getStudentExamAccess([aptitudeOnly], einsteinStudent, 'aptitude', during).canTake).toBe(true);
    expect(getStudentExamAccess([aptitudeOnly], einsteinStudent, 'interest', during).canTake).toBe(false);
    expect(getStudentExamAccess([aptitudeOnly], einsteinStudent, 'aptitude', afterEnd).canTake).toBe(false);
  });

  it('ignores 1-on-1 interview events when evaluating exam unlock access', () => {
    const interview = makeExamEvent({ id: 'sch-int', type: 'interview' });
    const during = new Date(2026, 11, 10, 10, 0);
    expect(getStudentExamAccess([interview], einsteinStudent, 'aptitude', during).canTake).toBe(false);
    expect(formatTime12h('13:30')).toBe('1:30 PM');
  });
});

describe('interestFileParser — CSV questionnaire import', () => {
  it('parses valid career interest statements and reports invalid rows', async () => {
    const csv = [
      'Item ID,Interest Domain,Statement,Status',
      'INT-001,Science and Research,"I enjoy conducting laboratory experiments.",active',
      'INT-002,technology_computing,"I enjoy building web applications and solving coding bugs.",active',
      'INT-003,UnknownDomain,"This row has an invalid domain.",active',
      'INT-004,Creative Arts and Design,"",active',
    ].join('\n');

    const file = new File([csv], 'career_interest.csv', { type: 'text/csv' });
    const result = await parseInterestQuestionnaireFile(file);

    expect(result.questions).toHaveLength(2);
    expect(result.questions[0].domain).toBe('science_research');
    expect(result.questions[1].domain).toBe('technology_computing');
    expect(result.errors).toHaveLength(2);
  });
});
