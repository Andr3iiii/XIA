import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '@mui/joy/Button';
import { CalendarDays, Mail, Search } from 'lucide-react';
import { useDemoData } from '@/context/DemoDataContext';
import type { StudentRecord } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { getAssessmentStatusBadge, StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';
import { SendInvitationModal } from '@/components/counseling/SendInvitationModal';

export const StudentAssessmentsPage: React.FC = () => {
  const { students } = useDemoData();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'incomplete'>('all');
  const [inviteTargets, setInviteTargets] = useState<StudentRecord[]>([]);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  const completedStudents = useMemo(
    () =>
      students.filter(
        (s) => s.aptitudeStatus === 'completed' && s.interestStatus === 'completed'
      ),
    [students]
  );

  const uninvitedCompletedStudents = useMemo(
    () =>
      completedStudents.filter(
        (s) => !(s.notifications ?? []).some((n) => n.kind === 'interview_invitation')
      ),
    [completedStudents]
  );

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

  const handleOpenBulkInvite = () => {
    const targets =
      uninvitedCompletedStudents.length > 0 ? uninvitedCompletedStudents : completedStudents;
    if (targets.length === 0) return;
    setInviteTargets(targets);
    setInviteModalOpen(true);
  };

  const handleInviteStudent = (student: StudentRecord) => {
    setInviteTargets([student]);
    setInviteModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Assessments"
        description="Track Grade 10 assessment progress, schedule exam sessions, and send 1-on-1 counseling interview invitations."
        breadcrumbs={[
          { label: 'Counselor Portal', to: '/counselor/dashboard' },
          { label: 'Student Assessments' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              startDecorator={<CalendarDays className="h-4 w-4" />}
              onClick={() => navigate('/counselor/schedule')}
            >
              Schedule Exam
            </Button>
            <Button
              size="sm"
              disabled={completedStudents.length === 0}
              startDecorator={<Mail className="h-4 w-4" />}
              onClick={handleOpenBulkInvite}
            >
              {uninvitedCompletedStudents.length > 0
                ? `Send 1-on-1 Invitations (${uninvitedCompletedStudents.length})`
                : `Resend 1-on-1 Invitations (${completedStudents.length})`}
            </Button>
          </div>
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
                  <th className="w-[22%] px-5 py-3.5">Student</th>
                  <th className="w-[12%] px-4 py-3.5">Aptitude</th>
                  <th className="w-[8%] px-4 py-3.5 text-right">Score</th>
                  <th className="w-[18%] px-4 py-3.5">Top Interest Domain</th>
                  <th className="w-[14%] px-4 py-3.5">Invitation Status</th>
                  <th className="w-[26%] px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {rowsPagination.paginatedItems.map((s) => {
                  const topInterest = s.interestResult
                    ? Object.values(s.interestResult.domainScores).sort(
                        (a, b) => b.normalizedScore - a.normalizedScore
                      )[0]
                    : null;
                  const invited = (s.notifications ?? []).some(
                    (n) => n.kind === 'interview_invitation'
                  );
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
                        {invited ? (
                          <StatusBadge label="Invited" tone="success" />
                        ) : isReady ? (
                          <StatusBadge label="Ready to Invite" tone="warning" />
                        ) : (
                          <StatusBadge label="Awaiting Exam" tone="neutral" />
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/counselor/students/${s.studentId}`}
                            className="inline-flex items-center whitespace-nowrap rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800 transition-colors"
                          >
                            View Profile
                          </Link>
                          <Button
                            size="sm"
                            variant={invited ? 'outlined' : 'solid'}
                            color={invited ? 'neutral' : 'primary'}
                            onClick={() => handleInviteStudent(s)}
                            sx={{ whiteSpace: 'nowrap' }}
                          >
                            {invited ? 'Resend Invitation' : 'Send Invitation'}
                          </Button>
                        </div>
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

      <SendInvitationModal
        open={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        targetStudents={inviteTargets}
      />
    </div>
  );
};
