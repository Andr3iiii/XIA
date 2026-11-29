import React from 'react';
import { Link } from 'react-router-dom';
import { useDemoData } from '@/context/DemoDataContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

export const AdminCounselorsPage: React.FC = () => {
  const { users, students } = useDemoData();
  const counselors = users.filter((u) => u.role === 'counselor');
  const pagination = useTablePagination(counselors, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Guidance Counselor Accounts"
        description="Overview of registered guidance counselor demo accounts and assigned Grade 10 caseloads."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Counselors' },
        ]}
        actions={
          <Link
            to="/admin/users"
            className="inline-flex items-center rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Manage Accounts
          </Link>
        }
      />

      <SectionCard noPadding>
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                <th className="w-[28%] px-5 py-3">Counselor</th>
                <th className="w-[26%] px-4 py-3">Role Title</th>
                <th className="w-[16%] px-4 py-3 text-right">Assigned Students</th>
                <th className="w-[14%] px-4 py-3 text-right">Notes Logged</th>
                <th className="w-[16%] px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {pagination.paginatedItems.map((c) => {
                const assigned = students.filter((s) => s.assignedCounselorId === c.id);
                const notes = students.reduce(
                  (acc, s) => acc + s.counselorNotes.filter((n) => n.counselorId === c.id).length,
                  0
                );
                return (
                  <tr key={c.id}>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{c.fullName}</p>
                      <p className="text-xs font-mono text-slate-500">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {c.titleOrSection}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                      {assigned.length}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {notes}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge
                        label={c.status === 'active' ? 'Active' : 'Inactive'}
                        tone={c.status === 'active' ? 'success' : 'danger'}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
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
