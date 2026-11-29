import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { useDemoData } from '@/context/DemoDataContext';
import { STRAND_LIST } from '@/data/strands';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { PrototypeNotice } from '@/components/common/PrototypeNotice';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

export const RecommendationAnalyticsPage: React.FC = () => {
  const { students } = useDemoData();

  const stats = useMemo(() => {
    const completed = students
      .map((s) => ({ student: s, rec: generateMockRecommendation(s) }))
      .filter((x) => x.rec.isCompleteProfile);

    const byStrand = STRAND_LIST.map((strand) => {
      const matched = completed.filter((c) => c.rec.topStrand === strand.code);
      const avgScore =
        matched.length > 0
          ? Math.round(
              matched.reduce((acc, m) => acc + m.rec.rankedStrands[0].demoAlignmentScore, 0) /
                matched.length
            )
          : 0;
      return {
        strand: strand.shortName,
        code: strand.code,
        count: matched.length,
        avgScore,
        color: strand.accentColor,
      };
    });

    const strongBand = completed.filter(
      (c) => c.rec.rankedStrands[0].alignmentBand === 'Strong Demo Alignment'
    ).length;
    const undecidedCount = completed.filter(
      (c) => c.student.pathwayPreference?.isUndecided
    ).length;

    return {
      totalGenerated: completed.length,
      strongBand,
      undecidedCount,
      byStrand,
    };
  }, [students]);

  const pagination = useTablePagination(stats.byStrand, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recommendation Analytics"
        description="Aggregate breakdown of Phase 1 prototype strand recommendations and alignment distributions."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Recommendation Analytics' },
        ]}
      />

      <PrototypeNotice
        compact
        title="Prototype Recommendation — Demo Logic"
        message="Statistics below summarize deterministic demo rankings across the centralized mock cohort. Model accuracy, confusion matrices, and global SHAP summary plots will be added in Phase 4."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Completed Reports Generated"
          value={stats.totalGenerated}
          subtext="Out of all enrolled mock students"
          accent="blue"
        />
        <StatCard
          label="Strong Demo Alignment (76+)"
          value={stats.strongBand}
          subtext="Top-ranked strand alignment band"
          accent="emerald"
        />
        <StatCard
          label="Undecided Pathway Flag"
          value={stats.undecidedCount}
          subtext="Students prioritizing exploratory guidance"
          accent="amber"
        />
      </div>

      <SectionCard
        title="Top-Ranked Strand Distribution & Mean Demo Alignment"
        subtitle="Count of students per Rank #1 prototype strand"
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.byStrand}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="strand" tick={{ fill: '#64748b', fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip
                formatter={(val: number) => [`${val} student(s)`, 'Top-Ranked Count']}
                contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={42}>
                {stats.byStrand.map((entry) => (
                  <Cell key={entry.code} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      <SectionCard title="Strand Breakdown Table" noPadding>
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                <th className="w-[54%] px-5 py-3">Strand</th>
                <th className="w-[23%] px-4 py-3 text-right">Rank #1 Count</th>
                <th className="w-[23%] px-5 py-3 text-right">Avg Demo Alignment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {pagination.paginatedItems.map((row) => (
                <tr key={row.code}>
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                    {row.strand}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                    {row.count}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {row.count > 0 ? `${row.avgScore} / 100` : '—'}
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
