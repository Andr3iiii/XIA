import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@mui/joy/Button';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  Lock,
  MapPin,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { APTITUDE_DOMAINS, APTITUDE_DOMAIN_META } from '@/data/strands';
import { useCurrentStudent } from '@/hooks/useCurrentStudent';
import {
  disarmExamProctorForSubmission,
  exitExamFullscreen,
  requestExamFullscreen,
  saveProctorViolationNotice,
  useExamProctorLock,
} from '@/hooks/useExamProctorLock';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import {
  formatReadableDate,
  formatTime12h,
  getStudentExamAccess,
} from '@/utils/schedule/scheduleHelpers';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';

type ViewMode = 'intro' | 'taking' | 'review' | 'results';

export const AptitudeAssessmentPage: React.FC = () => {
  const student = useCurrentStudent();
  const { logout } = useAuth();
  const {
    aptitudeQuestions,
    schedules,
    saveAptitudeDraft,
    submitAptitudeAssessment,
    terminateAptitudeWithZero,
  } = useDemoData();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const activeQuestions = useMemo(
    () => aptitudeQuestions.filter((q) => q.status === 'active'),
    [aptitudeQuestions]
  );

  const initialMode: ViewMode = student?.aptitudeResult ? 'results' : 'intro';
  const [mode, setMode] = useState<ViewMode>(initialMode);
  const [answers, setAnswers] = useState<Record<string, string>>(
    () => student?.draft.aptitudeAnswers ?? {}
  );
  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    Math.min(student?.draft.aptitudeCurrentIndex ?? 0, Math.max(0, activeQuestions.length - 1))
  );
  const [confirmOpen, setConfirmOpen] = useState(false);

  const examAccess = useMemo(
    () =>
      student
        ? getStudentExamAccess(schedules, student, 'aptitude')
        : {
            canTake: false,
            activeEvent: null,
            nextEvent: null,
            lastEndedEvent: null,
            matchingEvents: [],
          },
    [schedules, student]
  );

  const isCompleted = Boolean(
    student && (student.aptitudeStatus === 'completed' || Boolean(student.aptitudeResult))
  );
  const effectiveMode: ViewMode = isCompleted ? 'results' : mode;
  const isLockedOut = !isCompleted && !examAccess.canTake;
  const isProctorArmed =
    Boolean(student) &&
    !isLockedOut &&
    !isCompleted &&
    (effectiveMode === 'taking' || effectiveMode === 'review');

  useExamProctorLock({
    enabled: isProctorArmed,
    onViolation: (reason) => {
      if (!student) return;
      terminateAptitudeWithZero(student.studentId, student.fullName, reason);
      saveProctorViolationNotice(
        `Aptitude Assessment terminated with a score of 0%. You were automatically logged out because a tab switch or window exit was detected (${reason}).`
      );
      logout();
      navigate('/login', { replace: true });
    },
  });

  if (!student) return null;

  const answeredCount = activeQuestions.filter((q) => Boolean(answers[q.id])).length;
  const unansweredCount = Math.max(0, activeQuestions.length - answeredCount);
  const allAnswered = activeQuestions.length > 0 && unansweredCount === 0;
  const progressPct =
    activeQuestions.length > 0 ? Math.round((answeredCount / activeQuestions.length) * 100) : 0;
  const currentQuestion = activeQuestions[currentIndex];

  const handleSelectOption = (questionId: string, optionId: string) => {
    if (isCompleted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleSaveProgress = () => {
    if (isCompleted) return;
    saveAptitudeDraft(student.studentId, answers, currentIndex);
    notify('Draft progress saved', {
      description: `${answeredCount} of ${activeQuestions.length} aptitude answers stored locally.`,
      variant: 'info',
    });
  };

  const handleSubmitFinal = () => {
    if (isCompleted || !allAnswered) {
      setConfirmOpen(false);
      if (!allAnswered) {
        notify('Complete all questions before submitting', {
          description: `You still have ${unansweredCount} unanswered question(s).`,
          variant: 'warning',
        });
      }
      return;
    }
    disarmExamProctorForSubmission();
    setConfirmOpen(false);
    exitExamFullscreen();
    submitAptitudeAssessment(student.studentId, answers, student.fullName);
    setMode('results');
    notify('Aptitude Assessment submitted', {
      description: 'Your submission has been finalized and recorded for counselor review.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Aptitude Assessment"
        description="Evaluate reasoning across 6 proposed domains to support Senior High School strand exploration."
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/aptitude' },
          { label: 'Aptitude Assessment' },
        ]}
      />

      {/* SCHEDULED ACCESS GATE */}
      {isLockedOut ? (
        <SectionCard>
          <div className="mx-auto max-w-lg py-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-neutral-900">
                Aptitude Assessment Locked — Outside Assigned Schedule
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                Students can only take the Aptitude Assessment during the exam window assigned by
                their Guidance Counselor.
              </p>
            </div>

            {examAccess.nextEvent ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4 text-left text-xs space-y-1.5">
                <p className="font-semibold text-amber-900">
                  Upcoming Scheduled Exam: {examAccess.nextEvent.title}
                </p>
                <p className="flex items-center gap-1.5 text-neutral-700">
                  <CalendarDays className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                  <span>{formatReadableDate(examAccess.nextEvent.date)}</span>
                </p>
                <p className="flex items-center gap-1.5 text-neutral-700">
                  <Clock className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                  <span>
                    {formatTime12h(examAccess.nextEvent.startTime)} –{' '}
                    {formatTime12h(examAccess.nextEvent.endTime)}
                  </span>
                </p>
                <p className="flex items-center gap-1.5 text-neutral-700">
                  <MapPin className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                  <span>{examAccess.nextEvent.venue}</span>
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-xs text-neutral-600">
                No upcoming Aptitude Assessment schedule has been assigned to you or Section{' '}
                <strong>{student.section}</strong> yet. Please check with your Guidance Counselor.
              </div>
            )}

            <div className="pt-1 flex justify-center">
              <Button
                size="sm"
                startDecorator={<CalendarDays className="h-4 w-4" />}
                onClick={() => navigate('/student/schedule')}
              >
                Open Schedule Calendar
              </Button>
            </div>
          </div>
        </SectionCard>
      ) : (
        <>
          {isProctorArmed && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-900">
              <span className="inline-flex items-center gap-2 font-semibold">
                <ShieldAlert className="h-4 w-4 text-red-700 shrink-0" />
                Exam Lock Active — Do not open a new tab, switch tabs, leave this window, or exit fullscreen.
              </span>
              <span className="font-semibold text-red-700">
                Violation = Score 0% + Auto-Logout
              </span>
            </div>
          )}

          {effectiveMode !== 'results' && examAccess.activeEvent && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-900">
              <span className="font-semibold">
                Active Exam Schedule: {examAccess.activeEvent.title}
              </span>
              <span className="font-mono text-[11px]">
                Open until {formatTime12h(examAccess.activeEvent.endTime)} •{' '}
                {examAccess.activeEvent.venue}
              </span>
            </div>
          )}

          {/* INTRO VIEW */}
          {effectiveMode === 'intro' &&
        (activeQuestions.length === 0 ? (
          <EmptyState
            title="No Aptitude Questionnaire Uploaded Yet"
            description="Your school administrator has not uploaded the aptitude test questionnaire yet. Once the CSV/Excel exam file is uploaded, your questions will appear here automatically."
            action={
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                onClick={() => navigate('/student/interest')}
              >
                Go to Career Interest
              </Button>
            }
          />
        ) : (
          <SectionCard
            title="Before You Begin"
            subtitle={`${activeQuestions.length} multiple-choice questions across ${APTITUDE_DOMAINS.length} domains`}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
              {APTITUDE_DOMAINS.map((domain) => {
                const meta = APTITUDE_DOMAIN_META[domain];
                const count = activeQuestions.filter((q) => q.domain === domain).length;
                return (
                  <div
                    key={domain}
                    className="rounded-lg border border-neutral-200 p-3.5 bg-neutral-50/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-neutral-900">{meta.label}</p>
                      <span className="font-mono text-[11px] text-neutral-500">{count} items</span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">{meta.description}</p>
                  </div>
                );
              })}
            </div>

            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-xs text-red-900 leading-relaxed">
              <ShieldAlert className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Strict Exam Proctoring Notice</p>
                <p className="mt-0.5 text-red-800">
                  Once you start, opening another tab, switching tabs, minimizing, or leaving this
                  exam window will immediately finalize your Aptitude Assessment with a score of{' '}
                  <strong>0%</strong> and log out your account.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
              <div className="text-xs text-neutral-600">
                {answeredCount > 0 ? (
                  <span>
                    Draft found: <strong>{answeredCount}</strong> of {activeQuestions.length} items
                    already answered.
                  </span>
                ) : (
                  <span>
                    Select one best answer for each question. All items must be answered before
                    submitting.
                  </span>
                )}
              </div>
              <Button
                size="sm"
                endDecorator={<ArrowRight className="h-4 w-4" />}
                onClick={() => {
                  void requestExamFullscreen();
                  setMode('taking');
                }}
              >
                {answeredCount > 0 ? 'Resume Assessment' : 'Start Assessment'}
              </Button>
            </div>
          </SectionCard>
        ))}

      {/* TAKING VIEW */}
      {effectiveMode === 'taking' && currentQuestion && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-4">
            {/* Progress header */}
            <div className="rounded-lg border border-neutral-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                <div className="flex items-center gap-2">
                  <StatusBadge
                    label={APTITUDE_DOMAIN_META[currentQuestion.domain].label}
                    tone="primary"
                  />
                  <span className="font-mono text-neutral-500">
                    Question {currentIndex + 1} of {activeQuestions.length}
                  </span>
                </div>
                <span className="font-mono text-neutral-600 tabular-nums">
                  {answeredCount}/{activeQuestions.length} answered ({progressPct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-neutral-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-red-700 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Active Question Card */}
            <SectionCard>
              <p className="text-sm sm:text-base font-medium leading-relaxed text-neutral-900">
                {currentIndex + 1}. {currentQuestion.prompt}
              </p>

              <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Answer choices">
                {currentQuestion.options.map((option) => {
                  const selected = answers[currentQuestion.id] === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelectOption(currentQuestion.id, option.id)}
                      className={`w-full text-left flex items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-colors ${
                        selected
                          ? 'border-red-400 bg-red-50/70 text-red-700'
                          : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${
                          selected
                            ? 'bg-red-700 text-white'
                            : 'bg-neutral-100 text-neutral-600'
                        }`}
                      >
                        {option.label}
                      </span>
                      <span>{option.text}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-4">
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outlined"
                    color="neutral"
                    disabled={currentIndex === 0}
                    startDecorator={<ArrowLeft className="h-3.5 w-3.5" />}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="soft"
                    color="neutral"
                    startDecorator={<Save className="h-3.5 w-3.5" />}
                    onClick={handleSaveProgress}
                  >
                    Save Demo Progress
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  {currentIndex < activeQuestions.length - 1 ? (
                    <Button
                      size="sm"
                      endDecorator={<ArrowRight className="h-3.5 w-3.5" />}
                      onClick={() =>
                        setCurrentIndex((i) => Math.min(activeQuestions.length - 1, i + 1))
                      }
                    >
                      Next Question
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      startDecorator={<ClipboardCheck className="h-4 w-4" />}
                      onClick={() => setMode('review')}
                    >
                      Review Answers
                    </Button>
                  )}
                </div>
              </div>
            </SectionCard>
          </div>

          {/* Right Question Navigator */}
          <SectionCard
            className="lg:col-span-4 h-fit"
            title="Question Navigator"
            subtitle="Jump to any item or review before submitting"
          >
            <div className="grid grid-cols-6 gap-1.5">
              {activeQuestions.map((q, idx) => {
                const isAnswered = Boolean(answers[q.id]);
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-8 rounded-md text-xs font-mono font-medium transition-colors border ${
                      isCurrent
                        ? 'border-red-700 bg-red-700 text-white'
                        : isAnswered
                        ? 'border-amber-200 bg-amber-50 text-amber-900'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-neutral-100 space-y-2">
              <div className="flex items-center justify-between text-xs text-neutral-500">
                <span>Answered</span>
                <span className="font-mono font-semibold text-neutral-800">
                  {answeredCount} / {activeQuestions.length}
                </span>
              </div>
              <Button
                size="sm"
                fullWidth
                variant="outlined"
                onClick={() => setMode('review')}
              >
                Review & Submit ({answeredCount}/{activeQuestions.length})
              </Button>
            </div>
          </SectionCard>
        </div>
      )}

      {/* REVIEW VIEW */}
      {effectiveMode === 'review' && (
        <SectionCard
          title="Review Your Aptitude Responses"
          subtitle={`You have answered ${answeredCount} of ${activeQuestions.length} questions.`}
          action={
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              onClick={() => setMode('taking')}
            >
              Back to Questions
            </Button>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mb-6">
            {activeQuestions.map((q, idx) => {
              const selectedOpt = q.options.find((o) => o.id === answers[q.id]);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setMode('taking');
                  }}
                  className="text-left rounded-lg border border-neutral-200 p-3 hover:border-red-400 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-neutral-800">
                      Q{idx + 1} • {APTITUDE_DOMAIN_META[q.domain].shortLabel}
                    </span>
                    {selectedOpt ? (
                      <StatusBadge label={`Choice ${selectedOpt.label}`} tone="success" />
                    ) : (
                      <StatusBadge label="Unanswered" tone="warning" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-neutral-500 line-clamp-1">{q.prompt}</p>
                </button>
              );
            })}
          </div>

          {!allAnswered && (
            <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              You have <strong>{unansweredCount}</strong> unanswered question(s). All questions must
              be answered before you can submit — click any unanswered item above to jump directly to it.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
            <p className="text-xs text-neutral-600">
              {!allAnswered
                ? `${unansweredCount} question(s) remaining. Complete every item to enable submission.`
                : 'All questions answered. Once submitted, this assessment is final and cannot be retaken.'}
            </p>
            <Button
              size="sm"
              disabled={!allAnswered}
              startDecorator={<CheckCircle2 className="h-4 w-4" />}
              onClick={() => setConfirmOpen(true)}
            >
              Submit Assessment
            </Button>
          </div>
        </SectionCard>
      )}

      {/* COMPLETED VIEW — Finalized, No Retakes Allowed */}
      {effectiveMode === 'results' && student.aptitudeResult && (
        <div className="flex min-h-[55vh] items-center justify-center">
          <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-900">
              Aptitude Assessment Completed
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Submitted on {new Date(student.aptitudeResult.completedAt).toLocaleString()}
            </p>
            <p className="mt-4 font-mono text-3xl font-semibold text-red-700 tabular-nums">
              {student.aptitudeResult.overallPercentage}%
            </p>
            <p className="mt-0.5 text-xs text-neutral-500 font-mono">
              {student.aptitudeResult.rawScore} / {student.aptitudeResult.totalQuestions} items
            </p>

            <p className="mt-4 rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs text-neutral-600 leading-relaxed">
              Your Aptitude Assessment submission is final and recorded for Guidance Counselor
              review. Retaking this assessment is not permitted.
            </p>

            <div className="mt-5 flex flex-col items-center gap-2.5">
              <Button
                size="sm"
                fullWidth
                startDecorator={<Compass className="h-4 w-4" />}
                onClick={() => navigate('/student/interest')}
              >
                Go to Career Interest
              </Button>
              <Button
                size="sm"
                fullWidth
                variant="outlined"
                color="neutral"
                startDecorator={<CalendarDays className="h-4 w-4" />}
                onClick={() => navigate('/student/schedule')}
              >
                Open Schedule Calendar
              </Button>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Submit Aptitude Assessment?"
        description={`You have answered all ${activeQuestions.length} questions. Once submitted, your answers are final and you will not be able to retake this assessment.`}
        confirmLabel="Submit Final Answers"
        onConfirm={handleSubmitFinal}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
