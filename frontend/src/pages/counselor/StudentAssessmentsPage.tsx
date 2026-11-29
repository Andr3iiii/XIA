import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '@mui/joy/Button';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import DialogTitle from '@mui/joy/DialogTitle';
import DialogContent from '@mui/joy/DialogContent';
import DialogActions from '@mui/joy/DialogActions';
import { CheckCircle2, Search, Send } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { getAssessmentStatusBadge, StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { isCounselorReviewed } from '@/utils/recommendations/mockRecommendationEngine';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

export const StudentAssessmentsPage: React.FC = () => {
  const { user } = useAuth();
  const { students, sendBulkRecommendationsToStudents } = useDemoData();
  const { notify } = useNotification();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'incomplete'>('all');
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkScope, setBulkScope] = useState<'unsent' | 'all_completed'>('unsent');
  const [bulkMessage, setBulkMessage] = useState('');

  const completedStudents = useMemo(
    () =>
      students.filter(
        (s) => s.aptitudeStatus === 'completed' && s.interestStatus === 'completed'
      ),
    [students]
  );

  const reviewedCompletedStudents = useMemo(
    () => completedStudents.filter((s) => isCounselorReviewed(s)),
    [completedStudents]
  );

  const unsentCompletedStudents = useMemo(
    () => reviewedCompletedStudents.filter((s) => (s.notifications?.length ?? 0) === 0),
    [reviewedCompletedStudents]
  );

  const unreviewedCompletedCount = completedStudents.length - reviewedCompletedStudents.length;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const done = s.aptitudeStatus === 'completed' && s.interestStatus === 'completed';
      if (statusFilter === 'completed' && !done) return false;
      if (statusFilter === 'incomplete' && done) return false;
      if (q && !s.fullName.toLowerCase().includes(q) && !s.studentId.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [students, search, statusFilter]);

  const rowsPagination = useTablePagination(rows, 10);

  const targetStudents =
    bulkScope === 'unsent' ? unsentCompletedStudents : reviewedCompletedStudents;

  const handleOpenBulkModal = () => {
    setBulkScope(unsentCompletedStudents.length > 0 ? 'unsent' : 'all_completed');
    setBulkMessage('');
    setBulkModalOpen(true);
  };

  const handleConfirmBulkSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (targetStudents.length === 0) return;
    const count = sendBulkRecommendationsToStudents(
      targetStudents.map((s) => s.studentId),
      user?.fullName ?? 'Dr. Elena Cruz, RGC',
      bulkMessage
    );
    setBulkModalOpen(false);
    notify(`Sent ${count} recommendation report(s) at once`, {
      description: 'Students can now open their formatted SHS strand report in Notifications.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Assessments"
        description="Track Grade 10 assessment progress and send official strand recommendation reports to all completed students at once."
        breadcrumbs={[
          { label: 'Counselor Portal', to: '/counselor/dashboard' },
          { label: 'Student Assessments' },
        ]}
        actions={
          <Button
            size="sm"
            disabled={completedStudents.length === 0}
            startDecorator={<Send className="h-4 w-4" />}
            onClick={handleOpenBulkModal}
          >
            {unsentCompletedStudents.length > 0
              ? `Send All Pending Reports (${unsentCompletedStudents.length})`
              : `Send Reports to All Completed (${completedStudents.length})`}
          </Button>
        }
      />

      <SectionCard noPadding>
        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-neutral-50/50 px-6 py-4">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="h-4 w-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or ID..."
              className="h-9 w-full rounded-md border border-neutral-300 bg-white pl-10 pr-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-red-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { key: 'all', label: `All (${students.length})` },
                { key: 'completed', label: `Completed (${completedStudents.length})` },
                { key: 'incomplete', label: 'Pending / In Progress' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-red-700 text-white'
                    : 'bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No matching assessment records"
              description="Try adjusting your search query or completion filter."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th className="w-[26%] px-5 py-3.5">Student</th>
                  <th className="w-[15%] px-4 py-3.5">Aptitude</th>
                  <th className="w-[10%] px-4 py-3.5 text-right">Score</th>
                  <th className="w-[21%] px-4 py-3.5">Top Interest Domain</th>
                  <th className="w-[16%] px-4 py-3.5">Report Delivery</th>
                  <th className="w-[12%] px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {rowsPagination.paginatedItems.map((s) => {
                  const topInterest = s.interestResult
                    ? Object.values(s.interestResult.domainScores).sort(
                        (a, b) => b.normalizedScore - a.normalizedScore
                      )[0]
                    : null;
                  const reportSent = (s.notifications?.length ?? 0) > 0;
                  const isReady =
                    s.aptitudeStatus === 'completed' && s.interestStatus === 'completed';

                  return (
                    <tr key={s.studentId} className="hover:bg-red-50/30 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-neutral-900">{s.fullName}</p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          <span className="font-mono">{s.studentId}</span> • {s.section}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        {getAssessmentStatusBadge(s.aptitudeStatus)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-neutral-900">
                        {s.aptitudeResult ? `${s.aptitudeResult.overallPercentage}%` : '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        {topInterest ? (
                          <div>
                            <p className="text-xs font-medium text-neutral-800">
                              {topInterest.label}
                            </p>
                            <p className="font-mono text-[11px] text-amber-700">
                              {topInterest.normalizedScore} / 100
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-neutral-400">Not completed</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {reportSent ? (
                          <StatusBadge label="Sent to Student" tone="success" />
                        ) : isReady ? (
                          <StatusBadge label="Ready to Send" tone="warning" />
                        ) : (
                          <StatusBadge label="Awaiting Exam" tone="neutral" />
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/counselor/students/${s.studentId}`}
                          className="inline-flex items-center rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800 transition-colors"
                        >
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <TablePagination
          page={rowsPagination.page}
          totalPages={rowsPagination.totalPages}
          totalItems={rowsPagination.totalItems}
          pageSize={rowsPagination.pageSize}
          onPageChange={rowsPagination.setPage}
        />
      </SectionCard>

      {/* Bulk Send All Reports Modal */}
      <Modal open={bulkModalOpen} onClose={() => setBulkModalOpen(false)}>
        <ModalDialog variant="outlined" sx={{ maxWidth: 500, width: '92%' }}>
          <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
            Send Recommendation Reports in Bulk
          </DialogTitle>
          <DialogContent>
            <form id="bulk-send-form" onSubmit={handleConfirmBulkSend} className="space-y-4 pt-1">
              <p className="text-xs text-neutral-600 leading-relaxed">
                Release each student's individualized Senior High School Strand Recommendation
                Report directly to their Notifications bell in one action.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setBulkScope('unsent')}
                  className={`text-left rounded-lg border p-3 transition-colors ${
                    bulkScope === 'unsent'
                      ? 'border-red-700 bg-red-50/70'
                      : 'border-neutral-200 bg-white hover:bg-neutral-50'
                  }`}
                >
                  <p className="text-xs font-semibold text-neutral-900">
                    Pending / Unsent Only
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-red-700">
                    {unsentCompletedStudents.length} student(s)
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setBulkScope('all_completed')}
                  className={`text-left rounded-lg border p-3 transition-colors ${
                    bulkScope === 'all_completed'
                      ? 'border-red-700 bg-red-50/70'
                      : 'border-neutral-200 bg-white hover:bg-neutral-50'
                  }`}
                >
                  <p className="text-xs font-semibold text-neutral-900">
                    All Reviewed &amp; Completed
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-neutral-800">
                    {reviewedCompletedStudents.length} student(s)
                  </p>
                </button>
              </div>

              {unreviewedCompletedCount > 0 && (
                <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {unreviewedCompletedCount} completed student(s) are excluded from bulk release because they have not passed Counselor Review yet. Inspect their profile to record a review first.
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Shared Counselor Note (Optional)
                </label>
                <textarea
                  rows={3}
                  value={bulkMessage}
                  onChange={(e) => setBulkMessage(e.target.value)}
                  placeholder="Optional message included in every student's official strand report..."
                  className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-xs sm:text-sm text-neutral-900 focus:border-red-600 focus:outline-none"
                />
              </div>

              {targetStudents.length === 0 && (
                <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>All completed students have already received their reports!</span>
                </div>
              )}
            </form>
          </DialogContent>
          <DialogActions>
            <Button
              type="submit"
              form="bulk-send-form"
              size="sm"
              disabled={targetStudents.length === 0}
              startDecorator={<Send className="h-3.5 w-3.5" />}
            >
              Send {targetStudents.length} Report(s) Now
            </Button>
            <Button
              variant="plain"
              color="neutral"
              size="sm"
              onClick={() => setBulkModalOpen(false)}
            >
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </div>
  );
};
