import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '@mui/joy/Button';
import { Search, Send } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { STRAND_LIST } from '@/data/strands';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PrototypeNotice } from '@/components/common/PrototypeNotice';
import { EmptyState } from '@/components/ui/EmptyState';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

export const RecommendationResultsPage: React.FC = () => {
  const { user } = useAuth();
  const { students, sendRecommendationToStudent, sendBulkRecommendationsToStudents } =
    useDemoData();
  const { notify } = useNotification();
  const [search, setSearch] = useState('');
  const [strandFilter, setStrandFilter] = useState('all');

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

  const unsentInView = records.filter((r) => (r.student.notifications?.length ?? 0) === 0);
  const pagination = useTablePagination(records, 10);

  const handleBulkSendAll = () => {
    const targets = unsentInView.length > 0 ? unsentInView : records;
    if (!targets.length) return;
    const count = sendBulkRecommendationsToStudents(
      targets.map((t) => t.student.studentId),
      user?.fullName ?? 'Dr. Elena Cruz, RGC'
    );
    notify(`Sent ${count} strand recommendation report(s) at once`, {
      description: 'All targeted students have received their formatted report notification.',
      variant: 'success',
    });
  };

  const handleQuickSend = (studentId: string, fullName: string, strandShort: string) => {
    sendRecommendationToStudent(studentId, user?.fullName ?? 'Dr. Elena Cruz, RGC');
    notify('Recommendation report sent', {
      description: `Sent ${strandShort} official report to ${fullName}'s notifications.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recommendation Results"
        description="Review prototype ranked strand recommendations and release formatted reports to students."
        breadcrumbs={[
          { label: 'Counselor Portal', to: '/counselor/dashboard' },
          { label: 'Recommendation Results' },
        ]}
        actions={
          <Button
            size="sm"
            disabled={records.length === 0}
            startDecorator={<Send className="h-4 w-4" />}
            onClick={handleBulkSendAll}
          >
            {unsentInView.length > 0
              ? `Send All Unsent (${unsentInView.length})`
              : `Resend All (${records.length})`}
          </Button>
        }
      />

      <PrototypeNotice
        compact
        title="Counselor-Controlled Release"
        message="Students receive their official formatted strand recommendation report in their Notifications bell once you click Send Report below or from their Student Detail page."
      />

      <SectionCard noPadding>
        {/* Spacious Filter Bar */}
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
                  <th className="w-[25%] px-5 py-3.5">Student</th>
                  <th className="w-[18%] px-4 py-3.5">Rank #1 Strand</th>
                  <th className="w-[17%] px-4 py-3.5">Alternative (#2)</th>
                  <th className="w-[16%] px-4 py-3.5">Delivery Status</th>
                  <th className="w-[24%] px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {pagination.paginatedItems.map(({ student, report }) => {
                  const first = report.rankedStrands[0];
                  const second = report.rankedStrands[1];
                  const alreadySent = (student.notifications?.length ?? 0) > 0;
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
                        {alreadySent ? (
                          <StatusBadge label="Sent to Student" tone="success" />
                        ) : (
                          <StatusBadge label="Not Yet Sent" tone="neutral" />
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/counselor/students/${student.studentId}`}
                            className="inline-flex items-center rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800 transition-colors"
                          >
                            Inspect
                          </Link>
                          <Button
                            size="sm"
                            variant={alreadySent ? 'outlined' : 'solid'}
                            color={alreadySent ? 'neutral' : 'primary'}
                            onClick={() =>
                              handleQuickSend(student.studentId, student.fullName, first.shortName)
                            }
                          >
                            {alreadySent ? 'Resend' : 'Send Report'}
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
    </div>
  );
};
