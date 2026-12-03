import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  Legend,
  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import { Filter, RotateCcw } from 'lucide-react';
import { APTITUDE_DOMAINS, APTITUDE_DOMAIN_META } from '@/data/strands';
import { useDemoData } from '@/context/DemoDataContext';
import type { AnalyticsFilterState, AptitudeDomain, AssessmentStatus } from '@/types';
import {
  computePsychometricSummary,
  filterStudentsForAnalytics,
} from '@/utils/analytics/psychometricAnalytics';
import { CHART_COLORS } from '@/styles/theme';
import { SectionCard } from '@/components/ui/SectionCard';

const INITIAL_FILTERS: AnalyticsFilterState = {
  academicYear: 'all',
  gradeLevel: 'all',
  section: 'all',
  aptitudeDomain: 'all',
  assessmentStatus: 'all',
};

const TOOLTIP_STYLE = {
  borderRadius: '8px',
  border: '1px solid #e4e4e7',
  backgroundColor: '#ffffff',
  fontSize: '12px',
};

export const PsychometricAnalyticsView: React.FC = () => {
  const { students } = useDemoData();
  const [filters, setFilters] = useState<AnalyticsFilterState>(INITIAL_FILTERS);

  const filteredStudents = useMemo(
    () => filterStudentsForAnalytics(students, filters),
    [students, filters]
  );

  const summary = useMemo(
    () => computePsychometricSummary(filteredStudents, filters.aptitudeDomain),
    [filteredStudents, filters.aptitudeDomain]
  );

  const strandData = summary.strandDistribution.filter((s) => s.count > 0);

  return (
    <div className="space-y-5">
      {/* Slim Inline Filter Strip */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-neutral-200 bg-white px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 mr-1">
          <Filter className="h-3.5 w-3.5 text-red-700" />
          Filter Graphs:
        </span>

        <select
          aria-label="Academic Year"
          value={filters.academicYear}
          onChange={(e) => setFilters((f) => ({ ...f, academicYear: e.target.value }))}
          className="h-8 rounded-md border border-neutral-300 bg-white px-2.5 text-xs text-neutral-800 focus:border-red-700 focus:outline-none"
        >
          <option value="all">All Years</option>
          <option value="2025-2026">SY 2025–2026</option>
          <option value="2024-2025">SY 2024–2025</option>
        </select>

        <select
          aria-label="Section"
          value={filters.section}
          onChange={(e) => setFilters((f) => ({ ...f, section: e.target.value }))}
          className="h-8 rounded-md border border-neutral-300 bg-white px-2.5 text-xs text-neutral-800 focus:border-red-700 focus:outline-none"
        >
          <option value="all">All Sections</option>
          <option value="Einstein">Einstein</option>
          <option value="Newton">Newton</option>
          <option value="Rizal">Rizal</option>
        </select>

        <select
          aria-label="Aptitude Domain"
          value={filters.aptitudeDomain}
          onChange={(e) =>
            setFilters((f) => ({ ...f, aptitudeDomain: e.target.value as 'all' | AptitudeDomain }))
          }
          className="h-8 rounded-md border border-neutral-300 bg-white px-2.5 text-xs text-neutral-800 focus:border-red-700 focus:outline-none"
        >
          <option value="all">All Domains</option>
          {APTITUDE_DOMAINS.map((d) => (
            <option key={d} value={d}>
              {APTITUDE_DOMAIN_META[d].shortLabel}
            </option>
          ))}
        </select>

        <select
          aria-label="Assessment Status"
          value={filters.assessmentStatus}
          onChange={(e) =>
            setFilters((f) => ({
              ...f,
              assessmentStatus: e.target.value as 'all' | AssessmentStatus,
            }))
          }
          className="h-8 rounded-md border border-neutral-300 bg-white px-2.5 text-xs text-neutral-800 focus:border-red-700 focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="in_progress">In Progress</option>
          <option value="not_started">Not Started</option>
        </select>

        <button
          type="button"
          onClick={() => setFilters(INITIAL_FILTERS)}
          className="ml-auto inline-flex items-center gap-1 rounded-md border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Clean 2x2 Psychometric Graphs Grid (Zero Tables) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard
          title="Strand Recommendation Distribution"
          subtitle="Completed students by Rank #1 strand alignment"
        >
          <div className="h-64 w-full">
            {strandData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                No completed recommendations yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={strandData}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="46%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2.5}
                  >
                    {strandData.map((entry) => (
                      <Cell key={entry.strand} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number) => [`${val} student(s)`, 'Top-Ranked Strand']}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>

        <SectionCard
          title="Aptitude Domain Radar"
          subtitle="Cohort mean percentage across all 6 aptitude domains"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                data={summary.aptitudeDomainAverages}
                cx="50%"
                cy="50%"
                outerRadius="74%"
              >
                <PolarGrid stroke="#d4d4d8" />
                <PolarAngleAxis dataKey="label" tick={{ fill: '#52525b', fontSize: 12 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#a1a1aa', fontSize: 10 }} />
                <Radar
                  name="Cohort Mean (%)"
                  dataKey="average"
                  stroke={CHART_COLORS.primaryDeep}
                  fill={CHART_COLORS.primary}
                  fillOpacity={0.24}
                  strokeWidth={2}
                />
                <Tooltip
                  formatter={(val: number) => [`${val}%`, 'Cohort Mean']}
                  contentStyle={TOOLTIP_STYLE}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Score Distribution Histogram"
          subtitle={`Score bands (${
            filters.aptitudeDomain === 'all'
              ? 'Overall Aptitude'
              : APTITUDE_DOMAIN_META[filters.aptitudeDomain].shortLabel
          })`}
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.scoreDistributionBuckets}
                margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
                <XAxis dataKey="band" tick={{ fill: '#52525b', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#71717a', fontSize: 11 }} />
                <Tooltip
                  formatter={(val: number) => [`${val} student(s)`, 'Cohort']}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Bar dataKey="students" fill={CHART_COLORS.blue} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Career Interest Curve"
          subtitle="Cohort mean normalized interest scores (0–100)"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={summary.interestDomainAverages}
                margin={{ top: 12, right: 16, left: -6, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="cohortInterestGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.accent} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={CHART_COLORS.accent} stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#52525b', fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#71717a', fontSize: 11 }} />
                <Tooltip
                  formatter={(val: number) => [`${val} / 100`, 'Mean Interest']}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Area
                  type="monotone"
                  dataKey="average"
                  stroke={CHART_COLORS.accent}
                  strokeWidth={2.2}
                  fill="url(#cohortInterestGold)"
                  dot={{ r: 3.5, fill: '#ffffff', stroke: CHART_COLORS.accent, strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
