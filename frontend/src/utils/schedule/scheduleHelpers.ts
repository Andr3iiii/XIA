import type { ScheduleEvent, StudentRecord } from '@/types';

export type ScheduleWindowStatus = 'active' | 'upcoming' | 'ended';

export function toLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateTime(dateStr: string, timeStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
}

export function formatTime12h(timeStr: string): string {
  const [hhRaw, mmRaw] = timeStr.split(':').map(Number);
  const hh = Number.isFinite(hhRaw) ? hhRaw : 0;
  const mm = Number.isFinite(mmRaw) ? mmRaw : 0;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${String(mm).padStart(2, '0')} ${suffix}`;
}

export function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getScheduleWindowStatus(
  event: Pick<ScheduleEvent, 'date' | 'startTime' | 'endTime'>,
  now: Date = new Date()
): ScheduleWindowStatus {
  const start = parseLocalDateTime(event.date, event.startTime);
  const end = parseLocalDateTime(event.date, event.endTime);
  if (now.getTime() < start.getTime()) return 'upcoming';
  if (now.getTime() > end.getTime()) return 'ended';
  return 'active';
}

export function isStudentTargetedBySchedule(
  event: ScheduleEvent,
  student: Pick<StudentRecord, 'studentId' | 'section'>
): boolean {
  if (event.targetMode === 'section') {
    if (event.targetSection === 'ALL') return true;
    if (event.targetSection && event.targetSection === student.section) return true;
  }
  return event.targetStudentIds.includes(student.studentId);
}

export interface StudentExamAccessResult {
  canTake: boolean;
  activeEvent: ScheduleEvent | null;
  nextEvent: ScheduleEvent | null;
  lastEndedEvent: ScheduleEvent | null;
  matchingEvents: ScheduleEvent[];
}

export function getStudentExamAccess(
  schedules: ScheduleEvent[],
  student: Pick<StudentRecord, 'studentId' | 'section'>,
  assessmentKind: 'aptitude' | 'interest',
  now: Date = new Date()
): StudentExamAccessResult {
  const matchingEvents = schedules
    .filter((ev) => {
      if (ev.type !== 'exam') return false;
      if (!isStudentTargetedBySchedule(ev, student)) return false;
      const type = ev.assessmentType ?? 'both';
      return type === 'both' || type === assessmentKind;
    })
    .sort((a, b) =>
      parseLocalDateTime(a.date, a.startTime).getTime() -
      parseLocalDateTime(b.date, b.startTime).getTime()
    );

  const activeEvent =
    matchingEvents.find((ev) => getScheduleWindowStatus(ev, now) === 'active') ?? null;

  const nextEvent =
    matchingEvents.find((ev) => getScheduleWindowStatus(ev, now) === 'upcoming') ?? null;

  const endedEvents = matchingEvents.filter(
    (ev) => getScheduleWindowStatus(ev, now) === 'ended'
  );
  const lastEndedEvent = endedEvents.length > 0 ? endedEvents[endedEvents.length - 1] : null;

  return {
    canTake: activeEvent !== null,
    activeEvent,
    nextEvent,
    lastEndedEvent,
    matchingEvents,
  };
}
