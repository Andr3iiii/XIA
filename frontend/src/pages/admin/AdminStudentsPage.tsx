import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useDemoData } from '@/context/DemoDataContext';
import { getOverallAssessmentStatus } from '@/utils/analytics/psychometricAnalytics';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import { calculateAcademicGWA } from '@/utils/scoring/assessmentScoring';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { getAssessmentStatusBadge, StatusBadge } from '@/components/ui/StatusBadge';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

export const AdminStudentsPage: React.FC = () => {
  const { students } = useDemoData();
  const [search, setSearch] = useState('');
  const [section, setSection] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (section !== 'all' && s.section !== section) return false;
      if (q && !s.fullName.toLowerCase().includes(q) && !s.studentId.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [students, search, section]);

  const pagination = useTablePagination(filtered, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Records Overview"
        description="Administrative roster of fictional Grade 10 student profiles across academic years."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Students' },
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
              placeholder="Search student name or ID..."
              className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <select
            value={section}
            onChange={(e) => setSection(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">All Sections</option>
            <option value="Einstein">Einstein</option>
            <option value="Newton">Newton</option>
            <option value="Rizal">Rizal</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                <th className="w-[16%] px-5 py-3">Student ID</th>
                <th className="w-[24%] px-4 py-3">Full Name</th>
                <th className="w-[16%] px-4 py-3">Section / SY</th>
                <th className="w-[10%] px-4 py-3 text-right">GWA</th>
                <th className="w-[16%] px-4 py-3">Assessment Status</th>
                <th className="w-[18%] px-5 py-3">Top Demo Strand</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {pagination.paginatedItems.map((s) => {
                const status = getOverallAssessmentStatus(s);
                const rec = generateMockRecommendation(s);
                return (
                  <tr key={s.studentId}>
                    <td className="px-5 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                      {s.studentId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {s.fullName}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {s.section} • {s.academicYear}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                      {calculateAcademicGWA(s.academics)}
                    </td>
                    <td className="px-4 py-3">{getAssessmentStatusBadge(status)}</td>
                    <td className="px-5 py-3">
                      {rec.isCompleteProfile ? (
                        <StatusBadge
                          label={`${rec.rankedStrands[0].shortName} (${rec.rankedStrands[0].demoAlignmentScore}%)`}
                          tone="primary"
                        />
                      ) : (
                        <span className="text-xs text-slate-400">Incomplete</span>
                      )}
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
