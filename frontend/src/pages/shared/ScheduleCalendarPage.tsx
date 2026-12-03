import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@mui/joy/Button';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import DialogTitle from '@mui/joy/DialogTitle';
import DialogContent from '@mui/joy/DialogContent';
import DialogActions from '@mui/joy/DialogActions';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  List,
  Mail,
  MapPin,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { useCurrentStudent } from '@/hooks/useCurrentStudent';
import type { ExamAssessmentType, ScheduleEvent, ScheduleTargetMode } from '@/types';
import {
  formatReadableDate,
  formatTime12h,
  getScheduleWindowStatus,
  isStudentTargetedBySchedule,
  parseLocalDateTime,
  toLocalDateString,
} from '@/utils/schedule/scheduleHelpers';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { SendInvitationModal } from '@/components/counseling/SendInvitationModal';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getStatusBadgeProps(event: ScheduleEvent) {
  const status = getScheduleWindowStatus(event);
  if (status === 'active') return { label: 'Active Now', tone: 'success' as const };
  if (status === 'upcoming') return { label: 'Upcoming', tone: 'warning' as const };
  return { label: 'Ended', tone: 'neutral' as const };
}

function formatAssessmentLabel(type?: ExamAssessmentType): string {
  if (type === 'aptitude') return 'Aptitude Assessment Only';
  if (type === 'interest') return 'Career Interest Only';
  return 'Aptitude + Career Interest';
}

export const ScheduleCalendarPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentStudent = useCurrentStudent();
  const { students, schedules, scheduleExam, deleteScheduleEvent } = useDemoData();
  const { notify } = useNotification();

  const canManage = user?.role === 'counselor' || user?.role === 'admin';
  const todayStr = toLocalDateString(new Date());

  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [typeFilter, setTypeFilter] = useState<'all' | 'exam' | 'interview'>('all');
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  // Schedule Exam Modal state
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [examTitle, setExamTitle] = useState('Grade 10 Scheduled Assessment');
  const [examAssessmentType, setExamAssessmentType] = useState<ExamAssessmentType>('both');
  const [examTargetMode, setExamTargetMode] = useState<ScheduleTargetMode>('section');
  const [examSection, setExamSection] = useState('Einstein');
  const [examSelectedStudentIds, setExamSelectedStudentIds] = useState<string[]>([]);
  const [examStudentSearch, setExamStudentSearch] = useState('');
  const [examDate, setExamDate] = useState(todayStr);
  const [examStartTime, setExamStartTime] = useState('08:00');
  const [examEndTime, setExamEndTime] = useState('17:00');
  const [examVenue, setExamVenue] = useState('Online Portal / Computer Laboratory');
  const [examNotes, setExamNotes] = useState('');

  // Quick 1-on-1 Interview Invitation Picker Modal state
  const [invitePickerOpen, setInvitePickerOpen] = useState(false);
  const [inviteMode, setInviteMode] = useState<ScheduleTargetMode>('individual');
  const [inviteSection, setInviteSection] = useState('Einstein');
  const [inviteStudentIds, setInviteStudentIds] = useState<string[]>([]);
  const [inviteSearch, setInviteSearch] = useState('');
  const [inviteLetterModalOpen, setInviteLetterModalOpen] = useState(false);
  const [letterModalEvent, setLetterModalEvent] = useState<ScheduleEvent | null>(null);

  const sections = useMemo(() => {
    const set = new Set(students.map((s) => s.section));
    return Array.from(set).sort();
  }, [students]);

  const visibleSchedules = useMemo(() => {
    return schedules
      .filter((ev) => {
        if (typeFilter !== 'all' && ev.type !== typeFilter) return false;
        if (user?.role === 'student' && currentStudent) {
          return isStudentTargetedBySchedule(ev, currentStudent);
        }
        return true;
      })
      .sort(
        (a, b) =>
          parseLocalDateTime(a.date, a.startTime).getTime() -
          parseLocalDateTime(b.date, b.startTime).getTime()
      );
  }, [schedules, typeFilter, user?.role, currentStudent]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, ScheduleEvent[]> = {};
    for (const ev of visibleSchedules) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [visibleSchedules]);

  const selectedDayEvents = eventsByDate[selectedDate] ?? [];

  // Build 42-cell month calendar grid
  const calendarDays = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { dateStr: string; dayNum: number; inMonth: boolean }[] = [];

    // Leading days from previous month
    const prevMonthLast = new Date(year, month, 0).getDate();
    for (let i = firstWeekday - 1; i >= 0; i -= 1) {
      const d = new Date(year, month - 1, prevMonthLast - i);
      cells.push({ dateStr: toLocalDateString(d), dayNum: d.getDate(), inMonth: false });
    }
    // Current month days
    for (let day = 1; day <= daysInMonth; day += 1) {
      const d = new Date(year, month, day);
      cells.push({ dateStr: toLocalDateString(d), dayNum: day, inMonth: true });
    }
    // Trailing days to complete 6 rows
    let nextDay = 1;
    while (cells.length < 42) {
      const d = new Date(year, month + 1, nextDay);
      cells.push({ dateStr: toLocalDateString(d), dayNum: d.getDate(), inMonth: false });
      nextDay += 1;
    }
    return cells;
  }, [monthCursor]);

  const monthLabel = monthCursor.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const handleSetActiveNowPreset = () => {
    const now = new Date();
    const end = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    setExamDate(toLocalDateString(now));
    setExamStartTime(`${pad(now.getHours())}:${pad(now.getMinutes())}`);
    setExamEndTime(`${pad(Math.min(23, end.getHours()))}:${pad(end.getMinutes())}`);
  };

  const handleOpenExamModal = () => {
    setExamDate(selectedDate || todayStr);
    handleSetActiveNowPreset();
    setExamModalOpen(true);
  };

  const handleSubmitExamSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (examTargetMode === 'individual' && examSelectedStudentIds.length === 0) {
      notify('Select at least one student', {
        description: 'Choose individual student(s) or switch to Batch by Section.',
        variant: 'warning',
      });
      return;
    }

    const ev = scheduleExam({
      title: examTitle,
      assessmentType: examAssessmentType,
      targetMode: examTargetMode,
      targetSection: examTargetMode === 'section' ? examSection : undefined,
      targetStudentIds: examTargetMode === 'individual' ? examSelectedStudentIds : [],
      date: examDate,
      startTime: examStartTime,
      endTime: examEndTime,
      venue: examVenue,
      notes: examNotes,
      counselorName: user?.fullName ?? 'Dr. Elena Cruz, RGC',
    });

    setExamModalOpen(false);
    setSelectedDate(ev.date);
    setExamSelectedStudentIds([]);
    setExamNotes('');
    notify('Exam schedule created', {
      description: `Scheduled ${formatAssessmentLabel(ev.assessmentType)} for ${ev.targetStudentIds.length} student(s).`,
      variant: 'success',
    });
  };

  const filteredExamStudents = useMemo(() => {
    const q = examStudentSearch.trim().toLowerCase();
    return students.filter((s) =>
      q
        ? s.fullName.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q) ||
          s.section.toLowerCase().includes(q)
        : true
    );
  }, [students, examStudentSearch]);

  const filteredInviteStudents = useMemo(() => {
    const q = inviteSearch.trim().toLowerCase();
    return students.filter((s) =>
      q
        ? s.fullName.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q) ||
          s.section.toLowerCase().includes(q)
        : true
    );
  }, [students, inviteSearch]);

  const resolvedInviteTargets = useMemo(() => {
    if (inviteMode === 'section') {
      return students.filter((s) => inviteSection === 'ALL' || s.section === inviteSection);
    }
    return students.filter((s) => inviteStudentIds.includes(s.studentId));
  }, [students, inviteMode, inviteSection, inviteStudentIds]);

  const toggleId = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const renderEventCard = (ev: ScheduleEvent, showDate = false) => {
    const isExam = ev.type === 'exam';
    const badge = getStatusBadgeProps(ev);
    const status = getScheduleWindowStatus(ev);

    return (
      <div
        key={ev.id}
        className={`h-full flex flex-col justify-between rounded-xl border border-neutral-200 border-l-4 bg-white p-4 shadow-xs ${
          isExam ? 'border-l-red-700' : 'border-l-amber-500'
        }`}
      >
        <div className="space-y-3">
          {/* Card Top Row: Badges + Date + Delete */}
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge
                  label={isExam ? 'Exam Schedule' : '1-on-1 Interview'}
                  tone={isExam ? 'primary' : 'warning'}
                />
                <StatusBadge label={badge.label} tone={badge.tone} />
              </div>
              <h4 className="text-sm font-semibold text-neutral-900 leading-snug">
                {ev.title}
              </h4>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {showDate && (
                <span className="rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-semibold text-neutral-700 whitespace-nowrap">
                  {formatReadableDate(ev.date)}
                </span>
              )}
              {canManage && (
                <button
                  type="button"
                  onClick={() => {
                    deleteScheduleEvent(ev.id, user?.fullName ?? 'Counselor', user?.role);
                    notify('Schedule removed', { variant: 'info' });
                  }}
                  title="Cancel schedule"
                  className="rounded-md border border-neutral-200 bg-white p-1.5 text-neutral-500 hover:border-red-300 hover:text-red-700 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Uniform Metadata Block */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-lg border border-neutral-100 bg-neutral-50/70 px-3 py-2.5 text-xs text-neutral-700">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
              <span className="font-medium tabular-nums">
                {formatTime12h(ev.startTime)} – {formatTime12h(ev.endTime)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
              <span className="truncate">{ev.venue}</span>
            </div>
            <div className="flex items-center gap-1.5 sm:col-span-2">
              <Users className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
              <span className="truncate">
                {ev.targetMode === 'section'
                  ? ev.targetSection === 'ALL'
                    ? `Batch: All Grade 10 Sections (${ev.targetStudentIds.length} students)`
                    : `Batch: Section ${ev.targetSection} (${ev.targetStudentIds.length} students)`
                  : ev.targetStudentNames.length <= 3
                    ? `Student(s): ${ev.targetStudentNames.join(', ')}`
                    : `Individual (${ev.targetStudentNames.length} students): ${ev.targetStudentNames
                        .slice(0, 2)
                        .join(', ')} +${ev.targetStudentNames.length - 2} more`}
              </span>
            </div>
          </div>

          {/* Compact Body Details (keeps all cards uniform height) */}
          {isExam && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-red-800">
                Assessments: {formatAssessmentLabel(ev.assessmentType)}
              </p>
              {ev.notes && (
                <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">{ev.notes}</p>
              )}
            </div>
          )}

          {!isExam && ev.invitationLetter && (
            <div className="rounded-md border border-neutral-200/80 bg-neutral-50/60 px-3 py-2 text-xs text-neutral-600 line-clamp-2 leading-relaxed">
              {ev.invitationLetter}
            </div>
          )}
        </div>

        {/* Aligned Card Footer */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3">
          {user?.role === 'student' && isExam && status === 'active' ? (
            <div className="flex flex-wrap items-center gap-2">
              {(ev.assessmentType === 'aptitude' || ev.assessmentType === 'both') &&
                (currentStudent?.aptitudeStatus === 'completed' ? (
                  <StatusBadge label="Aptitude Submitted" tone="success" />
                ) : (
                  <Button size="sm" onClick={() => navigate('/student/aptitude')}>
                    Open Aptitude Assessment
                  </Button>
                ))}
              {(ev.assessmentType === 'interest' || ev.assessmentType === 'both') &&
                (currentStudent?.interestStatus === 'completed' ? (
                  <StatusBadge label="Career Interest Submitted" tone="success" />
                ) : (
                  <Button
                    size="sm"
                    variant="outlined"
                    onClick={() => navigate('/student/interest')}
                  >
                    Open Career Interest
                  </Button>
                ))}
            </div>
          ) : !isExam && ev.invitationLetter ? (
            <button
              type="button"
              onClick={() => setLetterModalEvent(ev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800 transition-colors"
            >
              <Mail className="h-3.5 w-3.5" />
              Read Full Letter
            </button>
          ) : (
            <span className="text-[11px] text-neutral-400">
              {isExam ? 'Scheduled exam session' : '1-on-1 guidance session'}
            </span>
          )}

          <span className="text-[11px] text-neutral-400 truncate">
            By {ev.createdBy}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Schedule Calendar"
        description={
          canManage
            ? 'Assign scheduled exam windows (individually or by section batch) and manage 1-on-1 counseling interview schedules.'
            : 'View your assigned Aptitude & Career Interest exam windows and 1-on-1 Guidance Counselor interview invitations.'
        }
        actions={
          canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                startDecorator={<Mail className="h-3.5 w-3.5" />}
                onClick={() => setInvitePickerOpen(true)}
              >
                Send 1-on-1 Invitation
              </Button>
              <Button
                size="sm"
                startDecorator={<Plus className="h-4 w-4" />}
                onClick={handleOpenExamModal}
              >
                Schedule Exam
              </Button>
            </div>
          ) : undefined
        }
      />

      {/* Legend + Filter + View Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-neutral-700">
            <span className="h-2.5 w-2.5 rounded-full bg-red-700" />
            Exam Schedule
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-neutral-700">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            1-on-1 Interview Invitation
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-50 p-0.5">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'exam', label: 'Exams' },
                { key: 'interview', label: 'Interviews' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setTypeFilter(tab.key)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  typeFilter === tab.key
                    ? 'bg-red-700 text-white'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                viewMode === 'calendar'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600'
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              Calendar
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                viewMode === 'list'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              All Schedules ({visibleSchedules.length})
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: INTERACTIVE MONTHLY CALENDAR + DAY DETAILS */}
      {viewMode === 'calendar' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Calendar Grid */}
          <SectionCard className="xl:col-span-8" noPadding>
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
              <h3 className="text-base font-semibold text-neutral-900">{monthLabel}</h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setMonthCursor(
                      new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1)
                    )
                  }
                  aria-label="Previous month"
                  className="rounded-md border border-neutral-200 bg-white p-1.5 text-neutral-600 hover:bg-neutral-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setMonthCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                    setSelectedDate(toLocalDateString(now));
                  }}
                  className="rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMonthCursor(
                      new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1)
                    )
                  }
                  aria-label="Next month"
                  className="rounded-md border border-neutral-200 bg-white p-1.5 text-neutral-600 hover:bg-neutral-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 border-b border-neutral-200 bg-neutral-50 text-center text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-2.5">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-neutral-100">
              {calendarDays.map((cell) => {
                const dayEvents = eventsByDate[cell.dateStr] ?? [];
                const isToday = cell.dateStr === todayStr;
                const isSelected = cell.dateStr === selectedDate;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateStr)}
                    className={`min-h-[86px] p-2 text-left align-top transition-colors flex flex-col gap-1 ${
                      isSelected
                        ? 'bg-red-50/70 ring-1 ring-inset ring-red-700'
                        : cell.inMonth
                          ? 'bg-white hover:bg-neutral-50'
                          : 'bg-neutral-50/60 text-neutral-400 hover:bg-neutral-100/60'
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                        isToday
                          ? 'bg-red-700 text-white'
                          : cell.inMonth
                            ? 'text-neutral-800'
                            : 'text-neutral-400'
                      }`}
                    >
                      {cell.dayNum}
                    </span>

                    <div className="space-y-1 w-full">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`truncate rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            ev.type === 'exam'
                              ? 'bg-red-700 text-white'
                              : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}
                        >
                          {ev.type === 'exam' ? 'Exam' : '1-on-1'} • {formatTime12h(ev.startTime)}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <p className="text-[10px] font-medium text-neutral-500 pl-1">
                          +{dayEvents.length - 2} more
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </SectionCard>

          {/* Right Panel: Selected Day Details */}
          <SectionCard
            className="xl:col-span-4"
            title={formatReadableDate(selectedDate)}
            subtitle={`${selectedDayEvents.length} scheduled item(s) on this day`}
          >
            {selectedDayEvents.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <CalendarIcon className="h-6 w-6 text-neutral-300 mx-auto" />
                <p className="text-xs font-medium text-neutral-600">
                  No exams or interviews on this date
                </p>
                {canManage && (
                  <p className="text-[11px] text-neutral-400">
                    Click &ldquo;Schedule Exam&rdquo; or &ldquo;Send 1-on-1 Invitation&rdquo; above to add one.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayEvents.map((ev) => renderEventCard(ev, false))}
              </div>
            )}
          </SectionCard>
        </div>
      ) : (
        /* VIEW 2: ALL SCHEDULES LIST */
        <SectionCard
          title="All Scheduled Exams & 1-on-1 Interviews"
          subtitle="Chronological schedule view across dates"
        >
          {visibleSchedules.length === 0 ? (
            <EmptyState
              title="No schedules created yet"
              description={
                canManage
                  ? 'Use Schedule Exam (by individual student or section batch) or Send 1-on-1 Invitation to create your first schedule.'
                  : 'Your Guidance Counselor has not assigned an exam or 1-on-1 interview schedule for you yet.'
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              {visibleSchedules.map((ev) => renderEventCard(ev, true))}
            </div>
          )}
        </SectionCard>
      )}

      {/* MODAL 1: SCHEDULE EXAM (INDIVIDUAL OR BATCH BY SECTION) */}
      <Modal
        open={examModalOpen}
        onClose={(_e, reason) => {
          if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
          setExamModalOpen(false);
        }}
      >
        <ModalDialog
          variant="outlined"
          sx={{ maxWidth: 600, width: '94%', maxHeight: '90vh', overflow: 'auto' }}
        >
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            Schedule Student Assessment Exam
          </DialogTitle>
          <DialogContent>
            <form id="schedule-exam-form" onSubmit={handleSubmitExamSchedule} className="space-y-4 pt-1">
              <p className="text-xs text-neutral-600 leading-relaxed">
                Students can only access their Aptitude and Career Interest exams during an active scheduled window assigned here.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Session Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-xs sm:text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Assessments Unlocked *
                  </label>
                  <select
                    value={examAssessmentType}
                    onChange={(e) => setExamAssessmentType(e.target.value as ExamAssessmentType)}
                    className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-xs text-neutral-800 focus:border-red-700 focus:outline-none"
                  >
                    <option value="both">Both (Aptitude + Career Interest)</option>
                    <option value="aptitude">Aptitude Assessment Only</option>
                    <option value="interest">Career Interest Assessment Only</option>
                  </select>
                </div>
              </div>

              {/* Assignment Mode: Batch by Section vs Individual */}
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-neutral-700">
                  Who Will Take This Exam? *
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setExamTargetMode('section')}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      examTargetMode === 'section'
                        ? 'border-red-700 bg-red-50/70'
                        : 'border-neutral-200 bg-white hover:bg-neutral-50'
                    }`}
                  >
                    <p className="text-xs font-semibold text-neutral-900">Batch by Section</p>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      Assign an entire Grade 10 section at once
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExamTargetMode('individual')}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      examTargetMode === 'individual'
                        ? 'border-red-700 bg-red-50/70'
                        : 'border-neutral-200 bg-white hover:bg-neutral-50'
                    }`}
                  >
                    <p className="text-xs font-semibold text-neutral-900">Individual Student(s)</p>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      Pick specific student(s) manually
                    </p>
                  </button>
                </div>

                {examTargetMode === 'section' ? (
                  <select
                    value={examSection}
                    onChange={(e) => setExamSection(e.target.value)}
                    className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-xs text-neutral-800 focus:border-red-700 focus:outline-none"
                  >
                    <option value="ALL">
                      All Grade 10 Sections ({students.length} students)
                    </option>
                    {sections.map((sec) => {
                      const cnt = students.filter((s) => s.section === sec).length;
                      return (
                        <option key={sec} value={sec}>
                          Section {sec} ({cnt} students)
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <div className="space-y-2 rounded-lg border border-neutral-200 p-3 bg-neutral-50/50">
                    <input
                      type="text"
                      value={examStudentSearch}
                      onChange={(e) => setExamStudentSearch(e.target.value)}
                      placeholder="Search student name, ID, or section..."
                      className="h-8 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-xs focus:border-red-700 focus:outline-none"
                    />
                    <div className="max-h-36 overflow-y-auto space-y-1">
                      {filteredExamStudents.map((s) => {
                        const checked = examSelectedStudentIds.includes(s.studentId);
                        return (
                          <label
                            key={s.studentId}
                            className={`flex items-center justify-between rounded px-2.5 py-1.5 text-xs cursor-pointer ${
                              checked ? 'bg-red-50 text-red-900 font-medium' : 'bg-white text-neutral-700 hover:bg-neutral-50'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  toggleId(
                                    examSelectedStudentIds,
                                    s.studentId,
                                    setExamSelectedStudentIds
                                  )
                                }
                              />
                              {s.fullName}
                            </span>
                            <span className="font-mono text-[11px] text-neutral-500">
                              {s.studentId} • {s.section}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      {examSelectedStudentIds.length} student(s) selected
                    </p>
                  </div>
                )}
              </div>

              {/* Date & Time Window */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-neutral-700">
                    Exam Date &amp; Allowed Time Window *
                  </label>
                  <button
                    type="button"
                    onClick={handleSetActiveNowPreset}
                    className="text-[11px] font-semibold text-red-700 hover:underline"
                  >
                    Set Active Now (Next 2 hrs)
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="date"
                    required
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="h-9 rounded-md border border-neutral-300 bg-white px-2.5 text-xs focus:border-red-700 focus:outline-none"
                  />
                  <input
                    type="time"
                    required
                    value={examStartTime}
                    onChange={(e) => setExamStartTime(e.target.value)}
                    className="h-9 rounded-md border border-neutral-300 bg-white px-2.5 text-xs focus:border-red-700 focus:outline-none"
                  />
                  <input
                    type="time"
                    required
                    value={examEndTime}
                    onChange={(e) => setExamEndTime(e.target.value)}
                    className="h-9 rounded-md border border-neutral-300 bg-white px-2.5 text-xs focus:border-red-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Venue / Testing Room
                </label>
                <input
                  type="text"
                  value={examVenue}
                  onChange={(e) => setExamVenue(e.target.value)}
                  className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-xs sm:text-sm focus:border-red-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Instructions / Proctor Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={examNotes}
                  onChange={(e) => setExamNotes(e.target.value)}
                  placeholder="Optional reminder sent with the schedule notification..."
                  className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-xs focus:border-red-700 focus:outline-none"
                />
              </div>
            </form>
          </DialogContent>
          <DialogActions>
            <Button type="submit" form="schedule-exam-form" size="sm">
              Create Exam Schedule
            </Button>
            <Button
              variant="plain"
              color="neutral"
              size="sm"
              onClick={() => setExamModalOpen(false)}
            >
              Back
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      {/* MODAL 2: SELECT RECIPIENTS FOR 1-ON-1 INTERVIEW INVITATION */}
      <Modal
        open={invitePickerOpen}
        onClose={(_e, reason) => {
          if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
          setInvitePickerOpen(false);
        }}
      >
        <ModalDialog variant="outlined" sx={{ maxWidth: 520, width: '94%' }}>
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            Select Student(s) for 1-on-1 Interview
          </DialogTitle>
          <DialogContent>
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInviteMode('individual')}
                  className={`rounded-md border px-3 py-2 text-xs font-medium ${
                    inviteMode === 'individual'
                      ? 'border-red-700 bg-red-50 text-red-800'
                      : 'border-neutral-200 bg-white text-neutral-700'
                  }`}
                >
                  Individual Student(s)
                </button>
                <button
                  type="button"
                  onClick={() => setInviteMode('section')}
                  className={`rounded-md border px-3 py-2 text-xs font-medium ${
                    inviteMode === 'section'
                      ? 'border-red-700 bg-red-50 text-red-800'
                      : 'border-neutral-200 bg-white text-neutral-700'
                  }`}
                >
                  Batch by Section
                </button>
              </div>

              {inviteMode === 'section' ? (
                <select
                  value={inviteSection}
                  onChange={(e) => setInviteSection(e.target.value)}
                  className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-xs"
                >
                  <option value="ALL">All Sections ({students.length} students)</option>
                  {sections.map((sec) => (
                    <option key={sec} value={sec}>
                      Section {sec} ({students.filter((s) => s.section === sec).length} students)
                    </option>
                  ))}
                </select>
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={inviteSearch}
                    onChange={(e) => setInviteSearch(e.target.value)}
                    placeholder="Search student..."
                    className="h-8 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-xs"
                  />
                  <div className="max-h-44 overflow-y-auto space-y-1 border border-neutral-200 rounded-md p-2">
                    {filteredInviteStudents.map((s) => {
                      const checked = inviteStudentIds.includes(s.studentId);
                      return (
                        <label
                          key={s.studentId}
                          className={`flex items-center justify-between rounded px-2 py-1.5 text-xs cursor-pointer ${
                            checked ? 'bg-red-50 text-red-900 font-medium' : 'hover:bg-neutral-50'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                toggleId(inviteStudentIds, s.studentId, setInviteStudentIds)
                              }
                            />
                            {s.fullName}
                          </span>
                          <span className="font-mono text-[11px] text-neutral-500">
                            {s.section}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
          <DialogActions>
            <Button
              size="sm"
              disabled={resolvedInviteTargets.length === 0}
              onClick={() => {
                setInvitePickerOpen(false);
                setInviteLetterModalOpen(true);
              }}
            >
              Continue ({resolvedInviteTargets.length} student{resolvedInviteTargets.length === 1 ? '' : 's'})
            </Button>
            <Button
              variant="plain"
              color="neutral"
              size="sm"
              onClick={() => setInvitePickerOpen(false)}
            >
              Back
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      <SendInvitationModal
        open={inviteLetterModalOpen}
        onClose={() => {
          setInviteLetterModalOpen(false);
          setInviteStudentIds([]);
        }}
        targetStudents={resolvedInviteTargets}
      />

      {/* Full Invitation Letter Viewer Modal */}
      <Modal
        open={Boolean(letterModalEvent)}
        onClose={(_e, reason) => {
          if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
          setLetterModalEvent(null);
        }}
      >
        <ModalDialog variant="outlined" sx={{ maxWidth: 560, width: '94%' }}>
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            {letterModalEvent?.title ?? '1-on-1 Interview Invitation'}
          </DialogTitle>
          <DialogContent>
            {letterModalEvent && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-neutral-400">Date</p>
                    <p className="font-semibold text-neutral-800">
                      {formatReadableDate(letterModalEvent.date)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-neutral-400">Time</p>
                    <p className="font-semibold text-neutral-800">
                      {formatTime12h(letterModalEvent.startTime)} –{' '}
                      {formatTime12h(letterModalEvent.endTime)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-neutral-400">Venue</p>
                    <p className="font-semibold text-neutral-800">{letterModalEvent.venue}</p>
                  </div>
                </div>
                <div className="rounded-lg border border-neutral-200 bg-white p-4 text-xs sm:text-sm text-neutral-700 whitespace-pre-line leading-relaxed">
                  {letterModalEvent.invitationLetter}
                </div>
              </div>
            )}
          </DialogContent>
          <DialogActions>
            <Button size="sm" onClick={() => setLetterModalEvent(null)}>
              Back
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </div>
  );
};
