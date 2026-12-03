import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@mui/joy/Button';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Lock,
  MapPin,
  Save,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { INTEREST_DOMAINS, INTEREST_DOMAIN_META, LIKERT_OPTIONS } from '@/data/strands';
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

type Stage = 'intro' | 'active' | 'review' | 'completed';

export const CareerInterestAssessmentPage: React.FC = () => {
  const student = useCurrentStudent();
  const { logout } = useAuth();
  const {
    interestQuestions,
    schedules,
    saveInterestDraft,
    submitInterestAssessment,
    terminateInterestWithZero,
  } = useDemoData();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const activeQuestions = useMemo(
    () => interestQuestions.filter((q) => q.status === 'active'),
    [interestQuestions]
  );

  const groupedDomains = useMemo(() => {
    return INTEREST_DOMAINS.map((domain) => ({
      domain,
      meta: INTEREST_DOMAIN_META[domain],
      items: activeQuestions.filter((q) => q.domain === domain),
    })).filter((g) => g.items.length > 0);
  }, [activeQuestions]);

  const initialStage: Stage =
    student?.interestStatus === 'completed'
      ? 'completed'
      : student?.interestStatus === 'in_progress'
        ? 'active'
        : 'intro';

  const [stage, setStage] = useState<Stage>(initialStage);
  const [pageIndex, setPageIndex] = useState<number>(
    () => Math.min(student?.draft.interestCurrentPage ?? 0, Math.max(0, groupedDomains.length - 1))
  );
  const [responses, setResponses] = useState<Record<string, number>>(
    () => student?.draft.interestResponses ?? {}
  );
  const [confirmOpen, setConfirmOpen] = useState(false);

  const examAccess = useMemo(
    () =>
      student
        ? getStudentExamAccess(schedules, student, 'interest')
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
    student && (student.interestStatus === 'completed' || Boolean(student.interestResult))
  );
  const effectiveStage: Stage = isCompleted ? 'completed' : stage;
  const isLockedOut = !isCompleted && !examAccess.canTake;
  const isProctorArmed =
    Boolean(student) &&
    !isLockedOut &&
    !isCompleted &&
    (effectiveStage === 'active' || effectiveStage === 'review');

  useExamProctorLock({
    enabled: isProctorArmed,
    onViolation: (reason) => {
      if (!student) return;
      terminateInterestWithZero(student.studentId, student.fullName, reason);
      saveProctorViolationNotice(
        `Career Interest Assessment terminated with a score of 0. You were automatically logged out because a tab switch or window exit was detected (${reason}).`
      );
      logout();
      navigate('/login', { replace: true });
    },
  });

  if (!student) return null;

  const totalCount = activeQuestions.length;
  const answeredCount = activeQuestions.filter((q) => responses[q.id] !== undefined).length;
  const progressPct = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  if (totalCount === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Career Interest Assessment"
          description="Independent 7-domain, 5-point Likert interest inventory for SHS strand profiling."
          breadcrumbs={[
            { label: 'Student Portal', to: '/student/aptitude' },
            { label: 'Career Interest Assessment' },
          ]}
        />
        <SectionCard>
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title="No career interest statements available yet"
            description="Your Master Administrator has not activated the Career Interest Question Bank yet. Please check back once statements are published."
          />
        </SectionCard>
      </div>
    );
  }

  const currentGroup = groupedDomains[Math.min(pageIndex, groupedDomains.length - 1)];

  const handleSelectRating = (questionId: string, rating: number) => {
    if (isCompleted) return;
    const next = { ...responses, [questionId]: rating };
    setResponses(next);
    saveInterestDraft(student.studentId, next, pageIndex);
  };

  const handleSaveDraft = () => {
    if (isCompleted) return;
    saveInterestDraft(student.studentId, responses, pageIndex);
    notify('Career interest progress saved', {
      description: `${answeredCount} of ${totalCount} statements saved. You may resume anytime.`,
      variant: 'success',
    });
  };

  const handleConfirmSubmit = () => {
    if (isCompleted || totalCount === 0 || answeredCount < totalCount) {
      setConfirmOpen(false);
      if (answeredCount < totalCount) {
        notify('Complete all statements before submitting', {
          description: `You still have ${totalCount - answeredCount} unanswered statement(s).`,
          variant: 'warning',
        });
      }
      return;
    }
    disarmExamProctorForSubmission();
    setConfirmOpen(false);
    exitExamFullscreen();
    submitInterestAssessment(student.studentId, responses, student.fullName);
    setStage('completed');
    notify('Career Interest Assessment submitted', {
      description: 'Your submission has been finalized and recorded for counselor review.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Career Interest Assessment"
        description="Independent 7-domain Likert inventory measuring curiosity across academic, technical, creative, and social domains."
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/aptitude' },
          { label: 'Career Interest Assessment' },
        ]}
        actions={
          !isLockedOut && effectiveStage === 'active' ? (
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              startDecorator={<Save className="h-3.5 w-3.5" />}
              onClick={handleSaveDraft}
            >
              Save Draft
            </Button>
          ) : undefined
        }
      />

      {isLockedOut ? (
        <SectionCard>
          <div className="mx-auto max-w-lg py-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-neutral-900">
                Career Interest Assessment Locked — Outside Assigned Schedule
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                Students can only take the Career Interest Assessment during the exam window
                assigned by their Guidance Counselor.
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
                No upcoming Career Interest schedule has been assigned to you or Section{' '}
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
                Violation = Score 0 + Auto-Logout
              </span>
            </div>
          )}

          {effectiveStage !== 'completed' && examAccess.activeEvent && (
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

          {/* STAGE 1: INTRO */}
          {effectiveStage === 'intro' && (
        <SectionCard
          title="Before You Begin"
          subtitle="Rate each statement honestly from 1 (Not Interested) to 5 (Very Interested). There are no right or wrong answers."
        >
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                  Total Statements
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-neutral-900">{totalCount}</p>
              </div>
              <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                  Interest Domains
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-neutral-900">
                  {groupedDomains.length} Domains
                </p>
              </div>
              <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                  Response Scale
                </p>
                <p className="mt-1 text-sm font-semibold text-neutral-900">5-Point Likert (1–5)</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {groupedDomains.map((g) => (
                <div
                  key={g.domain}
                  className="rounded-md border border-neutral-200 bg-white px-3.5 py-2.5"
                >
                  <p className="text-xs font-semibold text-neutral-900">{g.meta.label}</p>
                  <p className="mt-0.5 text-[11px] text-neutral-500">
                    {g.items.length} statement(s)
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-xs text-red-900 leading-relaxed">
              <ShieldAlert className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Strict Exam Proctoring Notice</p>
                <p className="mt-0.5 text-red-800">
                  Once you start, opening another tab, switching tabs, minimizing, or leaving this
                  exam window will immediately finalize your Career Interest Assessment with a score
                  of <strong>0</strong> and log out your account.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-neutral-100">
              <Button
                size="sm"
                onClick={() => {
                  void requestExamFullscreen();
                  setStage('active');
                }}
              >
                {answeredCount > 0 ? 'Resume Assessment' : 'Start Career Interest Assessment'}
              </Button>
            </div>
          </div>
        </SectionCard>
      )}

      {/* STAGE 2: ACTIVE DOMAIN-BY-DOMAIN LIKERT */}
      {effectiveStage === 'active' && currentGroup && (
        <div className="space-y-4">
          <SectionCard>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-neutral-500">
                  Domain {pageIndex + 1} of {groupedDomains.length}
                </p>
                <h3 className="text-base font-semibold text-neutral-900">
                  {currentGroup.meta.label}
                </h3>
                <p className="text-xs text-neutral-500">{currentGroup.meta.description}</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-xs font-semibold text-red-700">
                  {answeredCount} / {totalCount} answered ({progressPct}%)
                </p>
                <div className="mt-1.5 h-2 w-44 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-full rounded-full bg-red-700 transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Domain Quick-Jump Tabs */}
            <div className="mt-4 flex flex-wrap gap-1.5 pt-3 border-t border-neutral-100">
              {groupedDomains.map((g, idx) => {
                const domainDone = g.items.every((item) => responses[item.id] !== undefined);
                return (
                  <button
                    key={g.domain}
                    type="button"
                    onClick={() => setPageIndex(idx)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      idx === pageIndex
                        ? 'bg-red-700 text-white'
                        : domainDone
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                          : 'bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    {idx + 1}. {g.meta.shortLabel}
                  </button>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard>
            <div className="divide-y divide-neutral-100">
              {currentGroup.items.map((item, idx) => {
                const selected = responses[item.id];
                return (
                  <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium text-neutral-900 leading-relaxed">
                        <span className="mr-2 font-mono text-xs text-neutral-400">
                          {idx + 1}.
                        </span>
                        {item.statement}
                      </p>
                      {selected !== undefined && (
                        <StatusBadge
                          label={`${selected} / 5`}
                          tone="primary"
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {LIKERT_OPTIONS.map((opt) => {
                        const isChosen = selected === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => handleSelectRating(item.id, opt.value)}
                            className={`rounded-md border px-2.5 py-2 text-left transition-colors ${
                              isChosen
                                ? 'border-red-700 bg-red-50 text-red-900'
                                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                            }`}
                          >
                            <p className="font-mono text-xs font-bold">{opt.value}</p>
                            <p className="text-[11px] leading-tight mt-0.5">{opt.label}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 pt-4 border-t border-neutral-100 flex items-center justify-between">
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                disabled={pageIndex === 0}
                startDecorator={<ChevronLeft className="h-4 w-4" />}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
              >
                Previous Domain
              </Button>

              {pageIndex < groupedDomains.length - 1 ? (
                <Button
                  size="sm"
                  endDecorator={<ChevronRight className="h-4 w-4" />}
                  onClick={() => setPageIndex((p) => Math.min(groupedDomains.length - 1, p + 1))}
                >
                  Next Domain
                </Button>
              ) : (
                <Button
                  size="sm"
                  endDecorator={<Send className="h-3.5 w-3.5" />}
                  onClick={() => setStage('review')}
                >
                  Review Responses
                </Button>
              )}
            </div>
          </SectionCard>
        </div>
      )}

      {/* STAGE 3: REVIEW */}
      {effectiveStage === 'review' && (
        <SectionCard
          title="Review Before Submission"
          subtitle="Verify all seven career interest domains are completed before finalizing this attempt."
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {groupedDomains.map((g, idx) => {
                const answeredInGroup = g.items.filter((i) => responses[i.id] !== undefined).length;
                const complete = answeredInGroup === g.items.length;
                return (
                  <button
                    key={g.domain}
                    type="button"
                    onClick={() => {
                      setPageIndex(idx);
                      setStage('active');
                    }}
                    className="text-left rounded-lg border border-neutral-200 bg-white p-3.5 hover:border-red-300 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-neutral-900">{g.meta.label}</p>
                      <StatusBadge
                        label={`${answeredInGroup}/${g.items.length}`}
                        tone={complete ? 'success' : 'warning'}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-neutral-500">
                      Click to edit responses in this domain
                    </p>
                  </button>
                );
              })}
            </div>

            {answeredCount < totalCount && (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                You have {totalCount - answeredCount} unanswered statement(s). Please answer every statement so all 7 domain scores are computed accurately.
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-neutral-100">
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                onClick={() => setStage('active')}
              >
                Back to Statements
              </Button>
              <Button
                size="sm"
                disabled={answeredCount < totalCount || totalCount === 0}
                startDecorator={<Send className="h-3.5 w-3.5" />}
                onClick={() => setConfirmOpen(true)}
              >
                Submit Career Interest Assessment
              </Button>
            </div>
          </div>
        </SectionCard>
      )}

      {/* STAGE 4: COMPLETED — Finalized, No Retakes Allowed */}
      {effectiveStage === 'completed' && (
        <SectionCard>
          <div className="py-8 text-center max-w-md mx-auto space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-neutral-900">
                Career Interest Assessment Completed
              </h3>
              {student.interestResult?.completedAt && (
                <p className="mt-1 text-xs text-neutral-500">
                  Submitted on {new Date(student.interestResult.completedAt).toLocaleString()}
                </p>
              )}
              <p className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs text-neutral-600 leading-relaxed">
                Your 7-domain Career Interest profile has been submitted and finalized for Guidance
                Counselor review. Retaking this assessment is not permitted.
              </p>
            </div>
            <div className="pt-1 flex justify-center">
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                startDecorator={<CalendarDays className="h-4 w-4" />}
                onClick={() => navigate('/student/schedule')}
              >
                Open Schedule Calendar
              </Button>
            </div>
          </div>
        </SectionCard>
      )}
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Submit Career Interest Assessment?"
        description="You have answered all statements. Once submitted, your responses are final and you will not be able to retake this assessment."
        confirmLabel="Submit Final Answers"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
