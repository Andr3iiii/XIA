import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Button from '@mui/joy/Button';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import DialogTitle from '@mui/joy/DialogTitle';
import DialogContent from '@mui/joy/DialogContent';
import DialogActions from '@mui/joy/DialogActions';
import { ArrowLeft, Calendar, PlusCircle, Send } from 'lucide-react';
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

export const StudentDetailPage: React.FC = () => {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getStudentById, addCounselorNote, sendRecommendationToStudent } = useDemoData();
  const { notify } = useNotification();

  const student = studentId ? getStudentById(studentId) : undefined;
  const report = useMemo(
    () => (student ? generateMockRecommendation(student) : null),
    [student]
  );

  const [selectedStrand, setSelectedStrand] = useState<StrandCode | null>(null);
  const [noteSummary, setNoteSummary] = useState('');
  const [noteStatus, setNoteStatus] = useState<ConsultationStatus>(
    student?.consultationStatus ?? 'scheduled'
  );
  const [followUpDate, setFollowUpDate] = useState('');
  const [discussedStrands, setDiscussedStrands] = useState<string[]>(['STEM']);
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [sendMessage, setSendMessage] = useState('');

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

  const handleSendReport = (e: React.FormEvent) => {
    e.preventDefault();
    sendRecommendationToStudent(
      student.studentId,
      user?.fullName ?? 'Dr. Elena Cruz, RGC',
      sendMessage
    );
    setSendModalOpen(false);
    setSendMessage('');
    notify('Recommendation report sent to student', {
      description: `${student.fullName} will receive a notification with their formatted ${report.rankedStrands[0].shortName} report.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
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
            {report.isCompleteProfile && (
              <Button
                size="sm"
                startDecorator={<Send className="h-3.5 w-3.5" />}
                onClick={() => setSendModalOpen(true)}
              >
                {student.notifications?.length > 0
                  ? 'Resend Report to Student'
                  : 'Send Report to Student'}
              </Button>
            )}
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

      {/* Profile Overview & Pathways */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SectionCard className="lg:col-span-5" title="Student Information">
          <dl className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-800 dark:text-slate-200">{student.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Adviser</dt>
              <dd className="font-medium text-slate-800 dark:text-slate-200">{student.adviser}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Guardian</dt>
              <dd className="font-medium text-slate-800 dark:text-slate-200">
                {student.guardianName}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Academic GWA</dt>
              <dd className="font-mono font-semibold text-blue-700 dark:text-blue-400">{gwa}</dd>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800">
              <dt className="text-slate-500">Aptitude</dt>
              <dd>{getAssessmentStatusBadge(student.aptitudeStatus)}</dd>
            </div>
            <div className="flex justify-between items-center">
              <dt className="text-slate-500">Career Interests</dt>
              <dd>{getAssessmentStatusBadge(student.interestStatus)}</dd>
            </div>
            <div className="flex justify-between items-center">
              <dt className="text-slate-500">Pathway Preferences</dt>
              <dd>{getAssessmentStatusBadge(student.pathwayStatus)}</dd>
            </div>
          </dl>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              Stated College/Career Pathways
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              {student.pathwayPreference?.isUndecided
                ? 'Student marked as Undecided — prioritize exploratory career discussion.'
                : pathwayNames.length > 0
                ? pathwayNames.join(', ')
                : 'Not yet completed.'}
            </p>
            {student.pathwayPreference?.personalReflection && (
              <p className="mt-2 italic text-slate-500">
                “{student.pathwayPreference.personalReflection}”
              </p>
            )}
          </div>
        </SectionCard>

        <SectionCard
          className="lg:col-span-7"
          title="Academic Performance Summary"
          subtitle="Synchronized with Student Portal Grade 10 mock academic records"
        >
          <AcademicGradesChart academics={student.academics} height={260} />
        </SectionCard>
      </div>

      {/* Aptitude & Interest Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard
          title="Aptitude Profile"
          subtitle={
            student.aptitudeResult
              ? `Raw score: ${student.aptitudeResult.rawScore}/${student.aptitudeResult.totalQuestions} (${student.aptitudeResult.overallPercentage}%)`
              : 'Aptitude assessment not yet completed'
          }
        >
          {student.aptitudeResult ? (
            <AptitudeRadarChart result={student.aptitudeResult} height={260} />
          ) : (
            <EmptyState
              title="Aptitude Assessment Pending"
              description="This student has not submitted the Aptitude Assessment yet."
            />
          )}
        </SectionCard>

        <SectionCard
          title="Career Interest Profile"
          subtitle={
            student.interestResult
              ? 'Normalized 0–100 Likert domain scores'
              : 'Career interest questionnaire not yet completed'
          }
        >
          {student.interestResult ? (
            <InterestBarChart result={student.interestResult} height={260} />
          ) : (
            <EmptyState
              title="Interest Questionnaire Pending"
              description="This student has not submitted the Career Interest Questionnaire yet."
            />
          )}
        </SectionCard>
      </div>

      {/* Recommendations & Simulated SHAP Explainability */}
      <SectionCard
        title="Ranked Strand Recommendations & Simulated Explanation"
        subtitle="Select any strand to inspect deterministic demo factor contributions during consultation"
        action={<StatusBadge label={report.engineBadge} tone="warning" />}
      >
        {!report.isCompleteProfile ? (
          <EmptyState
            title="Full Recommendation Pending"
            description="Complete both Aptitude and Career Interest assessments to generate the complete recommendation ranking."
          />
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {report.rankedStrands.map((item) => (
                <button
                  key={item.strandCode}
                  type="button"
                  onClick={() => setSelectedStrand(item.strandCode)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    item.strandCode === activeItem.strandCode
                      ? 'border-red-700 bg-red-700 text-white'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  #{item.rank} {item.shortName} ({item.demoAlignmentScore}%)
                </button>
              ))}
            </div>

            <MockShapExplainabilityPanel
              recommendation={activeItem}
              disclaimer={report.explanationDisclaimer}
            />
          </div>
        )}
      </SectionCard>

      {/* Counseling Review & Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SectionCard
          className="lg:col-span-6"
          title="Record Counseling Review & Follow-Up"
          subtitle="Notes persist in Phase 1 local demo state and update the student's review status"
        >
          <form onSubmit={handleAddNote} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Consultation Status
                </label>
                <select
                  value={noteStatus}
                  onChange={(e) => setNoteStatus(e.target.value as ConsultationStatus)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="pending">Pending Review</option>
                  <option value="scheduled">Consultation Scheduled</option>
                  <option value="needs_followup">Needs Follow-Up</option>
                  <option value="completed">Consultation Completed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Follow-Up Date (Optional)
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
                      className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? 'border-red-400 bg-red-50 text-red-600'
                          : 'border-neutral-200 text-neutral-600'
                      }`}
                    >
                      {strand.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Counselor Review Note
              </label>
              <textarea
                rows={4}
                required
                value={noteSummary}
                onChange={(e) => setNoteSummary(e.target.value)}
                placeholder="Summarize discussion points, student concerns, parent feedback, and next steps..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
          title="Counseling Notes & Assessment History"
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
                  className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-800/30"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {note.counselorName}
                    </span>
                    {getConsultationBadge(note.status)}
                  </div>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {note.summary}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>{new Date(note.createdAt).toLocaleString()}</span>
                    {note.followUpDate && (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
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

      {/* Send Official Recommendation Report Modal */}
      <Modal open={sendModalOpen} onClose={() => setSendModalOpen(false)}>
        <ModalDialog variant="outlined" sx={{ maxWidth: 480, width: '92%' }}>
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            Send Strand Recommendation Report
          </DialogTitle>
          <DialogContent>
            <form id="send-rec-form" onSubmit={handleSendReport} className="space-y-3 pt-1">
              <div className="rounded-lg border border-red-200 bg-red-50/60 p-3 text-xs">
                <p className="font-semibold text-neutral-900">
                  Recipient: {student.fullName} ({student.studentId})
                </p>
                <p className="mt-0.5 text-neutral-700">
                  Top Recommended Strand:{' '}
                  <strong className="text-red-600">
                    {report.rankedStrands[0].shortName} ({report.rankedStrands[0].demoAlignmentScore}%)
                  </strong>
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Personal Message to Student (Optional)
                </label>
                <textarea
                  rows={4}
                  value={sendMessage}
                  onChange={(e) => setSendMessage(e.target.value)}
                  placeholder="Write a brief encouraging note or consultation instructions that will appear inside the student's formatted report..."
                  className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-xs sm:text-sm text-neutral-900 focus:border-red-400 focus:outline-none"
                />
              </div>
            </form>
          </DialogContent>
          <DialogActions>
            <Button
              type="submit"
              form="send-rec-form"
              size="sm"
              startDecorator={<Send className="h-3.5 w-3.5" />}
            >
              Send Official Report
            </Button>
            <Button
              variant="plain"
              color="neutral"
              size="sm"
              onClick={() => setSendModalOpen(false)}
            >
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </div>
  );
};
