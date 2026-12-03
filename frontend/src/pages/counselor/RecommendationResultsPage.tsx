import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '@mui/joy/Button';
import { Mail, Search } from 'lucide-react';
import { useDemoData } from '@/context/DemoDataContext';
import { STRAND_LIST } from '@/data/strands';
import type { StudentRecord } from '@/types';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PrototypeNotice } from '@/components/common/PrototypeNotice';
import { EmptyState } from '@/components/ui/EmptyState';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';
import { SendInvitationModal } from '@/components/counseling/SendInvitationModal';

export const RecommendationResultsPage: React.FC = () => {
  const { students } = useDemoData();
  const [search, setSearch] = useState('');
  const [strandFilter, setStrandFilter] = useState('all');
  const [inviteTargets, setInviteTargets] = useState<StudentRecord[]>([]);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  const records = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .map((student) => ({
        student,
        report: generateMockRecommendation(student),
      }))
      .filter((entry) => entry.report.isCompleteProfile)
      .filter((entry) =>
        strandFilter === 'all' ? true : entry.report.topStrand === strandFilter
      )
      .filter((entry) =>
        q
          ? entry.student.fullName.toLowerCase().includes(q) ||
            entry.student.studentId.toLowerCase().includes(q)
          : true
      );
  }, [students, search, strandFilter]);

  const uninvitedInView = records.filter(
    (r) => !(r.student.notifications ?? []).some((n) => n.kind === 'interview_invitation')
  );
  const pagination = useTablePagination(records, 10);

  const handleBulkInvite = () => {
    const targets = uninvitedInView.length > 0 ? uninvitedInView : records;
    if (!targets.length) return;
    setInviteTargets(targets.map((t) => t.student));
    setInviteModalOpen(true);
  };

  const handleSingleInvite = (student: StudentRecord) => {
    setInviteTargets([student]);
    setInviteModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recommendation Results"
        description="Review prototype ranked strand recommendations and send scheduled 1-on-1 counseling interview invitations."
        breadcrumbs={[
          { label: 'Counselor Portal', to: '/counselor/dashboard' },
          { label: 'Recommendation Results' },
        ]}
        actions={
          <Button
            size="sm"
            disabled={records.length === 0}
            startDecorator={<Mail className="h-4 w-4" />}
            onClick={handleBulkInvite}
          >
            {uninvitedInView.length > 0
              ? `Send 1-on-1 Invitations (${uninvitedInView.length})`
              : `Resend 1-on-1 Invitations (${records.length})`}
          </Button>
        }
      />

      <PrototypeNotice
        compact
        title="1-on-1 Counseling Invitation Workflow"
        message="Click Send Invitation to write a personalized invitation letter and set an interview schedule. Invitations appear on the Schedule Calendar and in each student's Notifications bell."
      />

      <SectionCard noPadding>
        {/* Filter Bar */}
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

          <select
            value={strandFilter}
            onChange={(e) => setStrandFilter(e.target.value)}
            className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 focus:border-red-600 focus:outline-none"
          >
            <option value="all">All Top Strands ({records.length})</option>
            {STRAND_LIST.map((st) => (
              <option key={st.code} value={st.code}>
                {st.shortName}
              </option>
            ))}
          </select>
        </div>

        {records.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No recommendation results match"
              description="Adjust your search query or strand filter."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th className="w-[23%] px-5 py-3.5">Student</th>
                  <th className="w-[17%] px-4 py-3.5">Rank #1 Strand</th>
                  <th className="w-[16%] px-4 py-3.5">Alternative (#2)</th>
                  <th className="w-[16%] px-4 py-3.5">Invitation Status</th>
                  <th className="w-[28%] px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {pagination.paginatedItems.map(({ student, report }) => {
                  const first = report.rankedStrands[0];
                  const second = report.rankedStrands[1];
                  const alreadyInvited = (student.notifications ?? []).some(
                    (n) => n.kind === 'interview_invitation'
                  );
                  return (
                    <tr
                      key={student.studentId}
                      className="hover:bg-red-50/30 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-neutral-900">{student.fullName}</p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          <span className="font-mono">{student.studentId}</span> •{' '}
                          {student.section}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          label={`${first.shortName} • ${first.demoAlignmentScore}%`}
                          tone="primary"
                        />
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-neutral-600">
                        {second.shortName} ({second.demoAlignmentScore}%)
                      </td>
                      <td className="px-4 py-3.5">
                        {alreadyInvited ? (
                          <StatusBadge label="Invited" tone="success" />
                        ) : (
                          <StatusBadge label="Not Yet Invited" tone="neutral" />
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/counselor/students/${student.studentId}`}
                            className="inline-flex items-center whitespace-nowrap rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800 transition-colors"
                          >
                            View Profile
                          </Link>
                          <Button
                            size="sm"
                            variant={alreadyInvited ? 'outlined' : 'solid'}
                            color={alreadyInvited ? 'neutral' : 'primary'}
                            onClick={() => handleSingleInvite(student)}
                            sx={{ whiteSpace: 'nowrap' }}
                          >
                            {alreadyInvited ? 'Resend Invitation' : 'Send Invitation'}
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
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          onPageChange={pagination.setPage}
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
