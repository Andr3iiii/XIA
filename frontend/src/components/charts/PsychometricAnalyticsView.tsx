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
import {
  Award,
  BarChart3,
  CheckCircle2,
  Filter,
  HeartHandshake,
  RotateCcw,
  Users,
} from 'lucide-react';
import { APTITUDE_DOMAINS, APTITUDE_DOMAIN_META } from '@/data/strands';
import { useDemoData } from '@/context/DemoDataContext';
import type { AnalyticsFilterState, AptitudeDomain, AssessmentStatus } from '@/types';
import {
  computePsychometricSummary,
  FICTIONAL_SCORE_FREQUENCY_BY_DOMAIN,
  filterStudentsForAnalytics,
} from '@/utils/analytics/psychometricAnalytics';
import { CHART_COLORS } from '@/styles/theme';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { PrototypeNotice } from '@/components/common/PrototypeNotice';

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

  const scoreFrequencyData =
    FICTIONAL_SCORE_FREQUENCY_BY_DOMAIN[filters.aptitudeDomain] ??
    FICTIONAL_SCORE_FREQUENCY_BY_DOMAIN.all;

  const totalFictionalPilot = scoreFrequencyData.reduce((acc, p) => acc + p.students, 0);

  const completionColored = summary.completionBreakdown.map((item) => ({
    ...item,
    color:
      item.status === 'Completed'
        ? CHART_COLORS.emerald
        : item.status === 'In Progress'
        ? CHART_COLORS.accent
        : CHART_COLORS.sky,
  }));

  return (
    <div className="space-y-6">
      <PrototypeNotice
        compact
        title="Fictional Prototype Psychometric Analytics"
        message="Cohort metrics derive dynamically from the centralized Phase 1 demo dataset (plus a fictional 1–10 pilot score frequency distribution). Real reliability, item, and percentile engines will be built in Phase 3."
      />

      {/* Interactive Filter Toolbar */}
      <SectionCard>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 mr-1 pb-2">
            <Filter className="h-3.5 w-3.5 text-red-700" />
            <span>Cohort Filters</span>
          </div>

          <div className="min-w-[140px]">
            <label className="block text-[11px] font-medium text-neutral-500 mb-1">
              Academic Year
            </label>
            <select
              value={filters.academicYear}
              onChange={(e) => setFilters((f) => ({ ...f, academicYear: e.target.value }))}
              className="w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-800"
            >
              <option value="all">All Years</option>
              <option value="2025-2026">SY 2025–2026</option>
              <option value="2024-2025">SY 2024–2025</option>
            </select>
          </div>

          <div className="min-w-[120px]">
            <label className="block text-[11px] font-medium text-neutral-500 mb-1">Grade</label>
            <select
              value={filters.gradeLevel}
              onChange={(e) => setFilters((f) => ({ ...f, gradeLevel: e.target.value }))}
              className="w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-800"
            >
              <option value="all">All Grades</option>
              <option value="Grade 10">Grade 10</option>
            </select>
          </div>

          <div className="min-w-[130px]">
            <label className="block text-[11px] font-medium text-neutral-500 mb-1">Section</label>
            <select
              value={filters.section}
              onChange={(e) => setFilters((f) => ({ ...f, section: e.target.value }))}
              className="w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-800"
            >
              <option value="all">All Sections</option>
              <option value="Einstein">Einstein</option>
              <option value="Newton">Newton</option>
              <option value="Rizal">Rizal</option>
            </select>
          </div>

          <div className="min-w-[165px]">
            <label className="block text-[11px] font-medium text-neutral-500 mb-1">
              Aptitude Domain
            </label>
            <select
              value={filters.aptitudeDomain}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  aptitudeDomain: e.target.value as AptitudeDomain | 'all',
                }))
              }
              className="w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-800"
            >
              <option value="all">All Domains (Overall)</option>
              {APTITUDE_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {APTITUDE_DOMAIN_META[d].label}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-[145px]">
            <label className="block text-[11px] font-medium text-neutral-500 mb-1">
              Assessment Status
            </label>
            <select
              value={filters.assessmentStatus}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  assessmentStatus: e.target.value as AssessmentStatus | 'all',
                }))
              }
              className="w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-800"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="in_progress">In Progress</option>
              <option value="not_started">Not Started</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setFilters(INITIAL_FILTERS)}
            className="inline-flex items-center gap-1 rounded-md border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </SectionCard>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Assessed Students"
          value={`${summary.assessedStudents} / ${summary.totalStudents}`}
          subtext="Filtered active demo cohort"
          icon={<Users className="h-4 w-4" />}
          accent="red"
        />
        <StatCard
          label="Assessment Completion Rate"
          value={`${summary.completionRate}%`}
          subtext="Completed both aptitude & interest"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="emerald"
        />
        <StatCard
          label="Highest Mean Aptitude Domain"
          value={summary.highestAptitudeDomain.label}
          subtext={`Cohort mean: ${summary.highestAptitudeDomain.score}%`}
          icon={<Award className="h-4 w-4" />}
          accent="slate"
        />
        <StatCard
          label="Highest Mean Interest Domain"
          value={summary.highestInterestDomain.label}
          subtext={`Normalized mean: ${summary.highestInterestDomain.score}/100`}
          icon={<HeartHandshake className="h-4 w-4" />}
          accent="amber"
        />
      </div>

      {/* Core Domain Averages Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Average Numerical Reasoning"
          value={`${summary.avgNumerical}%`}
          subtext="Cohort demo mean"
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <StatCard
          label="Average Logical Reasoning"
          value={`${summary.avgLogical}%`}
          subtext="Cohort demo mean"
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <StatCard
          label="Average Verbal Reasoning"
          value={`${summary.avgVerbal}%`}
          subtext="Cohort demo mean"
          icon={<BarChart3 className="h-4 w-4" />}
        />
      </div>

      {/* Row 1: Bell-Curve Area Chart (1–10 Frequency) + Histogram Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SectionCard
          className="lg:col-span-7"
          title="Score Frequency Curve (1–10 Scale — Fictional Pilot Cohort)"
          subtitle={`Domain: ${
            filters.aptitudeDomain === 'all'
              ? 'All Aptitude Domains'
              : APTITUDE_DOMAIN_META[filters.aptitudeDomain].label
          } • N = ${totalFictionalPilot} fictional records`}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={scoreFrequencyData}
                margin={{ top: 12, right: 16, left: 0, bottom: 16 }}
              >
                <defs>
                  <linearGradient id="bellCurveRed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#52525b', fontSize: 12 }}
                  label={{
                    value: 'Score (1–10)',
                    position: 'insideBottom',
                    offset: -8,
                    fontSize: 11,
                    fill: '#71717a',
                  }}
                />
                <YAxis tick={{ fill: '#71717a', fontSize: 11 }} />
                <Tooltip
                  formatter={(val: number) => [`${val} students (fictional)`, 'Count']}
                  labelFormatter={(lbl) => `Score Band: ${lbl}`}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Area
                  type="monotone"
                  dataKey="students"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2.4}
                  fill="url(#bellCurveRed)"
                  dot={{ r: 3.5, fill: '#ffffff', stroke: CHART_COLORS.primary, strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          className="lg:col-span-5"
          title="Active Demo Cohort Histogram"
          subtitle={`Score bands (${
            filters.aptitudeDomain === 'all'
              ? 'Overall Aptitude'
              : APTITUDE_DOMAIN_META[filters.aptitudeDomain].shortLabel
          })`}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.scoreDistributionBuckets}
                margin={{ top: 10, right: 16, left: 0, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
                <XAxis dataKey="band" tick={{ fill: '#52525b', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#71717a', fontSize: 11 }} />
                <Tooltip
                  formatter={(val: number) => [`${val} student(s)`, 'Active Demo Cohort']}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Bar dataKey="students" fill={CHART_COLORS.blue} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Row 2: Aptitude Radar + Interest Area Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard
          title="Aptitude Domain Radar Comparison"
          subtitle="Cohort mean percentage across all 6 proposed aptitude domains"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={summary.aptitudeDomainAverages} cx="50%" cy="50%" outerRadius="74%">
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
          title="Interest Domain Curve"
          subtitle="Population average normalized interest scores (0–100 demo scale)"
        >
          <div className="h-72 w-full">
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

      {/* Row 3: Strand Donut + Completion Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SectionCard
          className="lg:col-span-7"
          title="Strand Recommendation Distribution"
          subtitle="Completed students by Rank #1 demo recommendation"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={summary.strandDistribution.filter((s) => s.count > 0)}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="46%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2.5}
                >
                  {summary.strandDistribution
                    .filter((s) => s.count > 0)
                    .map((entry) => (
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
          </div>
        </SectionCard>

        <SectionCard
          className="lg:col-span-5"
          title="Assessment Completion Breakdown"
          subtitle="Completed vs. In Progress vs. Not Started"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={completionColored}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="46%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {completionColored.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: number) => [`${val} student(s)`, 'Count']}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
