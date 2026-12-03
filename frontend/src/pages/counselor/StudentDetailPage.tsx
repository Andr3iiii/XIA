import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Button from '@mui/joy/Button';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  Mail,
  MessageSquareText,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { PATHWAY_OPTIONS } from '@/data/pathways';
import { STRAND_LIST } from '@/data/strands';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import { calculateAcademicGWA } from '@/utils/scoring/assessmentScoring';
import type { ConsultationStatus, StrandCode } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import {
  getAssessmentStatusBadge,
  getConsultationBadge,
  StatusBadge,
} from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  AcademicGradesChart,
  AptitudeRadarChart,
  InterestBarChart,
} from '@/components/charts/StudentProfileCharts';
import { MockShapExplainabilityPanel } from '@/components/recommendation/MockShapExplainabilityPanel';
import { SendInvitationModal } from '@/components/counseling/SendInvitationModal';

type ProfileTab = 'overview' | 'assessments' | 'notes';

export const StudentDetailPage: React.FC = () => {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getStudentById, addCounselorNote } = useDemoData();
  const { notify } = useNotification();

  const student = studentId ? getStudentById(studentId) : undefined;
  const report = useMemo(
    () => (student ? generateMockRecommendation(student) : null),
    [student]
  );

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [selectedStrand, setSelectedStrand] = useState<StrandCode | null>(null);
  const [noteSummary, setNoteSummary] = useState('');
  const [noteStatus, setNoteStatus] = useState<ConsultationStatus>(
    student?.consultationStatus ?? 'scheduled'
  );
  const [followUpDate, setFollowUpDate] = useState('');
  const [discussedStrands, setDiscussedStrands] = useState<string[]>(['STEM']);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  const topSubject = useMemo(() => {
    if (!student || student.academics.length === 0) return null;
    return [...student.academics].sort((a, b) => b.finalGrade - a.finalGrade)[0];
  }, [student]);

  const lowestSubject = useMemo(() => {
    if (!student || student.academics.length === 0) return null;
    return [...student.academics].sort((a, b) => a.finalGrade - b.finalGrade)[0];
  }, [student]);

  const highProficiencyCount = useMemo(() => {
    if (!student) return 0;
    return student.academics.filter((s) => s.finalGrade >= 90).length;
  }, [student]);

  const topInterest = useMemo(() => {
    if (!student?.interestResult) return null;
    return Object.values(student.interestResult.domainScores).sort(
      (a, b) => b.normalizedScore - a.normalizedScore
    )[0];
  }, [student]);

  if (!student || !report) {
    return (
      <EmptyState
        title="Student record not found"
        description="The requested student ID does not exist in the Phase 1 demo dataset."
        action={
          <Button size="sm" onClick={() => navigate('/counselor/students')}>
            Return to Student Directory
          </Button>
        }
      />
    );
  }

  const activeStrand = selectedStrand ?? report.topStrand;
  const activeItem =
    report.rankedStrands.find((r) => r.strandCode === activeStrand) ?? report.rankedStrands[0];
  const gwa = calculateAcademicGWA(student.academics);

  const pathwayNames = (student.pathwayPreference?.selectedPathwayIds ?? [])
    .map((id) => PATHWAY_OPTIONS.find((p) => p.id === id)?.name)
    .filter((n): n is string => Boolean(n));

  const initials = student.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const hasInterviewInvitation = (student.notifications ?? []).some(
    (n) => n.kind === 'interview_invitation'
  );
  const needsExam = !student.aptitudeResult || !student.interestResult;

  const handleToggleDiscussed = (code: string) => {
    setDiscussedStrands((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteSummary.trim()) return;
    addCounselorNote(student.studentId, {
      counselorId: user?.id ?? 'usr-counselor-01',
      counselorName: user?.fullName ?? 'Guidance Counselor',
      status: noteStatus,
      summary: noteSummary.trim(),
      followUpDate: followUpDate || undefined,
      discussedStrands,
    });
    setNoteSummary('');
    setFollowUpDate('');
    notify('Counselor review note saved', {
      description: `Consultation status updated to ${noteStatus.replace('_', ' ')} for ${student.fullName}.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={student.fullName}
        description={`${student.studentId} • ${student.gradeLevel} — Section ${student.section} • SY ${student.academicYear}`}
        breadcrumbs={[
          { label: 'Counselor Portal', to: '/counselor/dashboard' },
          { label: 'Student Directory', to: '/counselor/students' },
          { label: student.fullName },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {getConsultationBadge(student.consultationStatus)}
            <Button
              size="sm"
              startDecorator={<Mail className="h-3.5 w-3.5" />}
              onClick={() => setInviteModalOpen(true)}
            >
              {hasInterviewInvitation ? 'Resend 1-on-1 Invitation' : 'Send 1-on-1 Invitation'}
            </Button>
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              startDecorator={<ArrowLeft className="h-3.5 w-3.5" />}
              onClick={() => navigate('/counselor/students')}
            >
              Back
            </Button>
          </div>
        }
      />

      {/* Unified Student Snapshot Strip */}
      <div className="rounded-xl border border-neutral-200 bg-white shadow-xs overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-neutral-200">
          {/* Identity & Contact */}
          <div className="lg:col-span-5 p-4 sm:p-5 flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-700 text-sm font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-semibold text-neutral-900 truncate">{student.fullName}</p>
              <p className="text-xs text-neutral-500 truncate">{student.email}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-neutral-500">
                <span>
                  Adviser: <strong className="font-medium text-neutral-700">{student.adviser}</strong>
                </span>
                <span>•</span>
                <span>
                  Guardian: <strong className="font-medium text-neutral-700">{student.guardianName}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* 4 Clean Key Metrics */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-neutral-200">
            <div className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                Academic GWA
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-red-700 tabular-nums">{gwa}</p>
              <p className="text-[11px] text-neutral-500">
                {gwa >= 90 ? 'High Honors' : gwa >= 85 ? 'Proficient' : 'Developing'}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                Aptitude Exam
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-neutral-900 tabular-nums">
                {student.aptitudeResult ? `${student.aptitudeResult.overallPercentage}%` : '—'}
              </p>
              <div className="mt-0.5">{getAssessmentStatusBadge(student.aptitudeStatus)}</div>
            </div>
            <div className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                Career Interest
              </p>
              <p className="mt-1 text-sm font-semibold text-neutral-900 truncate">
                {topInterest ? topInterest.label.split(' ')[0] : '—'}
              </p>
              <div className="mt-0.5">{getAssessmentStatusBadge(student.interestStatus)}</div>
            </div>
            <div className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                Top Strand Match
              </p>
              {report.isCompleteProfile ? (
                <>
                  <p className="mt-1 text-sm font-bold text-red-700">
                    {report.rankedStrands[0].shortName}
                  </p>
                  <p className="font-mono text-[11px] text-neutral-500 tabular-nums">
                    {report.rankedStrands[0].demoAlignmentScore}% alignment
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-1 text-sm font-semibold text-neutral-400">Pending</p>
                  <p className="text-[11px] text-neutral-400">Awaiting exams</p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Clean Tab Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-neutral-200 pb-3">
        {(
          [
            { id: 'overview', label: 'Overview & Academics' },
            { id: 'assessments', label: 'Assessments & Strand Fit' },
            { id: 'notes', label: `Counseling Notes (${student.counselorNotes.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-red-700 text-white shadow-xs'
                : 'bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & ACADEMICS */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Academic Scorecard (8 cols) */}
          <SectionCard
            className="lg:col-span-8 flex flex-col"
            title="Grade 10 Subject Performance"
            subtitle="Final subject grades compared against the 85 proficiency benchmark"
            action={
              topSubject ? (
                <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                  Highest: {topSubject.subjectName.replace(' 10', '').split(' —')[0]} ({topSubject.finalGrade})
                </span>
              ) : undefined
            }
          >
            <div className="flex flex-1 flex-col justify-between gap-4">
              <AcademicGradesChart academics={student.academics} height={295} />

              {/* Compact Academic Summary Footer Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-neutral-100 pt-4">
                <div className="rounded-lg bg-neutral-50 border border-neutral-200/70 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    Overall GWA
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-red-700 tabular-nums">
                    {gwa}
                  </p>
                </div>
                <div className="rounded-lg bg-neutral-50 border border-neutral-200/70 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    Subjects 90+
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-emerald-700 tabular-nums">
                    {highProficiencyCount} / {student.academics.length}
                  </p>
                </div>
                <div className="rounded-lg bg-neutral-50 border border-neutral-200/70 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    Strongest
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-neutral-800 truncate">
                    {topSubject
                      ? `${topSubject.subjectName.replace(' 10', '').split(' —')[0]} (${topSubject.finalGrade})`
                      : '—'}
                  </p>
                </div>
                <div className="rounded-lg bg-neutral-50 border border-neutral-200/70 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    Focus Area
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-neutral-800 truncate">
                    {lowestSubject
                      ? `${lowestSubject.subjectName.replace(' 10', '').split(' —')[0]} (${lowestSubject.finalGrade})`
                      : '—'}
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Right: Equal-Height Counseling Dossier Sidebar (4 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            {/* Top Strand Snapshot or Pending Exam Callout */}
            <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-red-50 text-red-700">
                    <Award className="h-4 w-4" />
                  </span>
                  <h3 className="text-sm font-semibold text-neutral-900">Strand Match Snapshot</h3>
                </div>
                {report.isCompleteProfile && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('assessments')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 hover:underline"
                  >
                    Details <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>

              {report.isCompleteProfile ? (
                <div className="space-y-2.5">
                  <div className="rounded-lg border border-red-200 bg-red-50/50 px-3.5 py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-red-700">
                        Rank #1 Match
                      </p>
                      <p className="text-sm font-bold text-neutral-900 truncate">
                        {report.rankedStrands[0].shortName} — {report.rankedStrands[0].strandName}
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-red-700 tabular-nums shrink-0">
                      {report.rankedStrands[0].demoAlignmentScore}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {report.rankedStrands.slice(1, 3).map((alt) => (
                      <div
                        key={alt.strandCode}
                        className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2 flex items-center justify-between gap-1.5"
                      >
                        <span className="text-xs font-semibold text-neutral-800 truncate">
                          #{alt.rank} {alt.shortName}
                        </span>
                        <span className="font-mono text-xs font-semibold text-neutral-600 tabular-nums">
                          {alt.demoAlignmentScore}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 space-y-2.5">
                  <p className="text-xs text-amber-950 leading-relaxed">
                    {needsExam
                      ? 'Student still needs to complete scheduled assessments before a strand ranking is generated.'
                      : 'Strand match pending completion.'}
                  </p>
                  <Button
                    size="sm"
                    fullWidth
                    variant="outlined"
                    color="neutral"
                    startDecorator={<CalendarDays className="h-3.5 w-3.5" />}
                    onClick={() => navigate('/counselor/schedule')}
                  >
                    Schedule Exam Window
                  </Button>
                </div>
              )}
            </div>

            {/* Career Pathways & Latest Guidance Note (fills remaining height cleanly) */}
            <div className="flex-1 rounded-xl border border-neutral-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-100 text-neutral-700">
                    <Compass className="h-4 w-4" />
                  </span>
                  <h3 className="text-sm font-semibold text-neutral-900">
                    Student Career Goals
                  </h3>
                </div>

                {student.pathwayPreference?.isUndecided ? (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 leading-relaxed">
                    Student marked as <strong>Undecided</strong> — prioritize exploratory career
                    discussion during 1-on-1 counseling.
                  </p>
                ) : pathwayNames.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {pathwayNames.map((name) => (
                      <span
                        key={name}
                        className="rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-medium text-neutral-800"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-500">
                    No college or career pathways selected yet.
                  </p>
                )}

                {student.pathwayPreference?.personalReflection && (
                  <p className="rounded-lg border border-neutral-100 bg-neutral-50/80 px-3 py-2.5 text-xs italic text-neutral-600 leading-relaxed">
                    &ldquo;{student.pathwayPreference.personalReflection}&rdquo;
                  </p>
                )}
              </div>

              {/* Compact Bottom Readiness & Latest Note Strip */}
              <div className="space-y-3 border-t border-neutral-100 pt-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-neutral-600">
                    <MessageSquareText className="h-3.5 w-3.5 text-neutral-400" />
                    Latest Counseling Note
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('notes')}
                    className="text-[11px] font-semibold text-red-700 hover:underline"
                  >
                    {student.counselorNotes.length > 0 ? 'View All' : 'Add Note'}
                  </button>
                </div>

                {student.counselorNotes.length > 0 ? (
                  <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                    {student.counselorNotes[0].summary}
                  </p>
                ) : (
                  <p className="text-xs text-neutral-400">
                    No consultation notes recorded yet.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {(
                    [
                      { label: 'Aptitude', status: student.aptitudeStatus },
                      { label: 'Interest', status: student.interestStatus },
                      { label: 'Pathways', status: student.pathwayStatus },
                    ] as const
                  ).map((item) => {
                    const done = item.status === 'completed';
                    return (
                      <span
                        key={item.label}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                          done
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-500'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {item.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ASSESSMENTS & STRAND FIT */}
      {activeTab === 'assessments' && (
        <div className="space-y-5">
          {!student.aptitudeResult && !student.interestResult ? (
            <SectionCard>
              <EmptyState
                title="Assessments Not Yet Completed"
                description="Assign an active exam schedule on the Schedule Calendar to unlock this student's assessments."
                action={
                  <Button
                    size="sm"
                    startDecorator={<CalendarDays className="h-4 w-4" />}
                    onClick={() => navigate('/counselor/schedule')}
                  >
                    Open Schedule Calendar
                  </Button>
                }
              />
            </SectionCard>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
              <SectionCard
                className="flex flex-col"
                title="Aptitude Profile"
                subtitle={
                  student.aptitudeResult
                    ? `Overall: ${student.aptitudeResult.overallPercentage}% (${student.aptitudeResult.rawScore}/${student.aptitudeResult.totalQuestions} correct)`
                    : 'Not yet completed'
                }
              >
                {student.aptitudeResult ? (
                  <div className="flex flex-1 flex-col justify-between gap-3">
                    <AptitudeRadarChart result={student.aptitudeResult} height={270} />
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-neutral-100 pt-3">
                      {Object.values(student.aptitudeResult.domainScores)
                        .sort((a, b) => b.percentage - a.percentage)
                        .slice(0, 3)
                        .map((d) => (
                          <span
                            key={d.domain}
                            className="rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-700"
                          >
                            {d.label.split(' ')[0]}:{' '}
                            <strong className="font-mono text-red-700">{d.percentage}%</strong>
                          </span>
                        ))}
                    </div>
                  </div>
                ) : (
                  <p className="py-10 text-center text-xs text-neutral-500">
                    Aptitude assessment has not been submitted yet.
                  </p>
                )}
              </SectionCard>

              <SectionCard
                className="flex flex-col"
                title="Career Interest Profile"
                subtitle={
                  student.interestResult
                    ? 'Normalized 0–100 scores across 7 interest domains'
                    : 'Not yet completed'
                }
              >
                {student.interestResult ? (
                  <InterestBarChart result={student.interestResult} height={280} />
                ) : (
                  <p className="py-10 text-center text-xs text-neutral-500">
                    Career Interest inventory has not been submitted yet.
                  </p>
                )}
              </SectionCard>
            </div>
          )}

          {report.isCompleteProfile && (
            <SectionCard
              title="Strand Fit Breakdown"
              subtitle="Select a strand to see which subjects, aptitude scores, and interests drive the match"
              action={<StatusBadge label="Demo Logic" tone="neutral" />}
            >
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {report.rankedStrands.map((item) => (
                    <button
                      key={item.strandCode}
                      type="button"
                      onClick={() => setSelectedStrand(item.strandCode)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        item.strandCode === activeItem.strandCode
                          ? 'border-red-700 bg-red-700 text-white'
                          : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      #{item.rank} {item.shortName} · {item.demoAlignmentScore}%
                    </button>
                  ))}
                </div>

                <MockShapExplainabilityPanel
                  recommendation={activeItem}
                  disclaimer={report.explanationDisclaimer}
                />
              </div>
            </SectionCard>
          )}
        </div>
      )}

      {/* TAB 3: COUNSELING REVIEW & NOTES */}
      {activeTab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <SectionCard
            className="lg:col-span-6"
            title="Record Counseling Review & Follow-Up"
            subtitle="Notes persist locally and update the student's consultation status"
          >
            <form onSubmit={handleAddNote} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Consultation Status
                  </label>
                  <select
                    value={noteStatus}
                    onChange={(e) => setNoteStatus(e.target.value as ConsultationStatus)}
                    className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-xs text-neutral-900 focus:border-red-700 focus:outline-none"
                  >
                    <option value="pending">Pending Review</option>
                    <option value="scheduled">Consultation Scheduled</option>
                    <option value="needs_followup">Needs Follow-Up</option>
                    <option value="completed">Consultation Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Follow-Up Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-xs text-neutral-900 focus:border-red-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Strands Discussed
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {STRAND_LIST.map((strand) => {
                    const active = discussedStrands.includes(strand.code);
                    return (
                      <button
                        key={strand.code}
                        type="button"
                        onClick={() => handleToggleDiscussed(strand.code)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                          active
                            ? 'border-red-700 bg-red-50 text-red-700'
                            : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                        }`}
                      >
                        {strand.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Counselor Review Note
                </label>
                <textarea
                  rows={4}
                  required
                  value={noteSummary}
                  onChange={(e) => setNoteSummary(e.target.value)}
                  placeholder="Summarize discussion points, student concerns, parent feedback, and next steps..."
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs sm:text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                size="sm"
                startDecorator={<PlusCircle className="h-4 w-4" />}
              >
                Save Counseling Note
              </Button>
            </form>
          </SectionCard>

          <SectionCard
            className="lg:col-span-6"
            title="Consultation History"
            subtitle={`${student.counselorNotes.length} consultation note(s) recorded`}
          >
            {student.counselorNotes.length === 0 ? (
              <EmptyState
                title="No consultation notes yet"
                description="Add a counselor review note on the left to document guidance sessions for this student."
              />
            ) : (
              <div className="space-y-3">
                {student.counselorNotes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-lg border border-neutral-200 p-4 bg-neutral-50/70"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-neutral-900">
                        {note.counselorName}
                      </span>
                      {getConsultationBadge(note.status)}
                    </div>
                    <p className="mt-2 text-xs sm:text-sm text-neutral-700 leading-relaxed">
                      {note.summary}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
                      <span>{new Date(note.createdAt).toLocaleString()}</span>
                      {note.followUpDate && (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                          <Calendar className="h-3 w-3" />
                          Follow-up: {note.followUpDate}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* Send 1-on-1 Interview Invitation Modal */}
      <SendInvitationModal
        open={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        targetStudents={[student]}
      />
    </div>
  );
};
