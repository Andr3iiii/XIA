import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useDemoData } from '@/context/DemoDataContext';
import type { ActivityLogEntry, UserRole } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

export const SystemActivityPage: React.FC = () => {
  const { activityLogs } = useDemoData();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityLogEntry['category']>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activityLogs.filter((entry) => {
      if (roleFilter !== 'all' && entry.role !== roleFilter) return false;
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (
        q &&
        !entry.activity.toLowerCase().includes(q) &&
        !entry.userName.toLowerCase().includes(q) &&
        !entry.details.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activityLogs, search, roleFilter, categoryFilter]);

  const pagination = useTablePagination(filtered, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Activity Log"
        description="Chronological audit trail of Phase 1 demo authentications, assessment submissions, counseling reviews, and admin changes."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'System Activity' },
        ]}
      />

      <SectionCard noPadding>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 dark:border-slate-800 p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search activity, user, or details..."
              className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">All Roles</option>
            <option value="student">Student</option>
            <option value="counselor">Counselor</option>
            <option value="admin">Master Admin</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'all' | ActivityLogEntry['category'])
            }
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">All Categories</option>
            <option value="auth">Authentication</option>
            <option value="assessment">Assessments</option>
            <option value="counseling">Counseling</option>
            <option value="admin">Administration</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                <th className="w-[38%] px-5 py-3">Activity</th>
                <th className="w-[20%] px-4 py-3">User</th>
                <th className="w-[12%] px-4 py-3">Role</th>
                <th className="w-[18%] px-4 py-3">Date / Time</th>
                <th className="w-[12%] px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {pagination.paginatedItems.map((log) => (
                <tr key={log.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{log.activity}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{log.details}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {log.userName}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={
                        log.role === 'admin'
                          ? 'Admin'
                          : log.role === 'counselor'
                          ? 'Counselor'
                          : 'Student'
                      }
                      tone={
                        log.role === 'admin'
                          ? 'indigo'
                          : log.role === 'counselor'
                          ? 'primary'
                          : 'neutral'
                      }
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge
                      label={log.status}
                      tone={
                        log.status === 'success'
                          ? 'success'
                          : log.status === 'warning'
                          ? 'warning'
                          : 'primary'
                      }
                    />
                  </td>
                </tr>
              ))}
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
