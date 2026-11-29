import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import type { ConsultationStatus } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { getConsultationBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

export const CounselingReviewsPage: React.FC = () => {
  const { user } = useAuth();
  const { students, updateConsultationStatus } = useDemoData();
  const { notify } = useNotification();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ConsultationStatus | 'all'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => s.academicYear === '2025-2026')
      .filter((s) => (filter === 'all' ? true : s.consultationStatus === filter))
      .filter((s) =>
        q ? s.fullName.toLowerCase().includes(q) || s.studentId.toLowerCase().includes(q) : true
      );
  }, [students, search, filter]);

  const pagination = useTablePagination(filtered, 10);

  const handleQuickStatusChange = (studentId: string, name: string, status: ConsultationStatus) => {
    updateConsultationStatus(studentId, status, user?.fullName ?? 'Guidance Counselor');
    notify('Consultation status updated', {
      description: `${name} marked as ${status.replace('_', ' ')}.`,
      variant: 'info',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Counseling Reviews"
        description="Manage Grade 10 consultation statuses, follow-ups, and counselor notes."
        breadcrumbs={[
          { label: 'Counselor Portal', to: '/counselor/dashboard' },
          { label: 'Counseling Reviews' },
        ]}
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

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'needs_followup', label: 'Needs Follow-Up' },
                { key: 'pending', label: 'Pending' },
                { key: 'scheduled', label: 'Scheduled' },
                { key: 'completed', label: 'Completed' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === tab.key
                    ? 'bg-red-700 text-white'
                    : 'bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No consultation records match"
              description="Adjust your search or status filter."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th className="w-[22%] px-5 py-3.5">Student</th>
                  <th className="w-[14%] px-4 py-3.5">Status</th>
                  <th className="w-[34%] px-4 py-3.5">Latest Counselor Note</th>
                  <th className="w-[18%] px-4 py-3.5">Update Status</th>
                  <th className="w-[12%] px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {pagination.paginatedItems.map((s) => {
                  const latestNote = s.counselorNotes[0];
                  return (
                    <tr key={s.studentId} className="hover:bg-red-50/30 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-neutral-900">{s.fullName}</p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          <span className="font-mono">{s.studentId}</span> • {s.section}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        {getConsultationBadge(s.consultationStatus)}
                      </td>
                      <td className="px-4 py-3.5">
                        {latestNote ? (
                          <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                            {latestNote.summary}
                          </p>
                        ) : (
                          <span className="text-xs text-neutral-400">No note recorded yet</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={s.consultationStatus}
                          onChange={(e) =>
                            handleQuickStatusChange(
                              s.studentId,
                              s.fullName,
                              e.target.value as ConsultationStatus
                            )
                          }
                          className="h-8 w-full rounded-md border border-neutral-300 bg-white px-2 text-xs font-medium text-neutral-700 focus:border-red-600 focus:outline-none"
                        >
                          <option value="pending">Pending</option>
                          <option value="scheduled">Scheduled</option>
                          <option value="needs_followup">Needs Follow-Up</option>
                          <option value="completed">Completed</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/counselor/students/${s.studentId}`}
                          className="inline-flex items-center rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800 transition-colors"
                        >
                          Open Notes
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
