import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import { Activity, Cpu, GraduationCap, UserCheck, Users } from 'lucide-react';
import { useDemoData } from '@/context/DemoDataContext';
import { computePsychometricSummary } from '@/utils/analytics/psychometricAnalytics';
import { CHART_COLORS } from '@/styles/theme';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';

export const AdminDashboardPage: React.FC = () => {
  const { users, students, aptitudeQuestions, interestQuestions, activityLogs } =
    useDemoData();

  const summary = useMemo(() => computePsychometricSummary(students), [students]);
  const counselorCount = users.filter((u) => u.role === 'counselor').length;
  const activeUsers = users.filter((u) => u.status === 'active').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master Admin Dashboard"
        description="System overview of demo users, Grade 10 participation, strand distribution, and activity logs."
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Demo Accounts"
          value={users.length}
          subtext={`${activeUsers} active accounts`}
          icon={<Users className="h-4 w-4" />}
          accent="red"
        />
        <StatCard
          label="Enrolled Demo Students"
          value={students.length}
          subtext={`${summary.completionRate}% full completion`}
          icon={<GraduationCap className="h-4 w-4" />}
          accent="emerald"
        />
        <StatCard
          label="Guidance Counselors"
          value={counselorCount}
          subtext="Assigned to Grade 10 cohorts"
          icon={<UserCheck className="h-4 w-4" />}
          accent="slate"
        />
        <StatCard
          label="Active Question Items"
          value={
            aptitudeQuestions.filter((q) => q.status === 'active').length +
            interestQuestions.filter((q) => q.status === 'active').length
          }
          subtext={`${aptitudeQuestions.length} aptitude • ${interestQuestions.length} interest`}
          icon={<Activity className="h-4 w-4" />}
          accent="amber"
        />
      </div>

      {/* Charts Row: Donut + Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SectionCard
          className="lg:col-span-6"
          title="Cohort Strand Recommendation Distribution"
          subtitle="Top-ranked prototype strands across completed students"
          action={
            <Link
              to="/admin/recommendation-analytics"
              className="text-xs font-medium text-red-700 hover:underline"
            >
              Details →
            </Link>
          }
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
                  formatter={(val: number) => [`${val} student(s)`, 'Top-Ranked']}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          className="lg:col-span-6"
          title="Aptitude Population Radar"
          subtitle="Cohort mean score across all 6 aptitude domains"
          action={
            <Link
              to="/admin/psychometric-analytics"
              className="text-xs font-medium text-red-700 hover:underline"
            >
              Psychometrics →
            </Link>
          }
        >
          <div className="h-64 w-full">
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
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
                <Tooltip
                  formatter={(val: number) => [`${val}%`, 'Cohort Mean']}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Model Information Placeholder + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SectionCard
          className="lg:col-span-5"
          title="Recommendation Engine & ML Roadmap"
          subtitle="Architecture readiness placeholder (Phases 2–4)"
          action={<Cpu className="h-4 w-4 text-neutral-400" />}
        >
          <dl className="space-y-3 text-xs sm:text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-neutral-500">Active Engine (Phase 1)</dt>
              <dd>
                <StatusBadge label="Deterministic Demo Logic" tone="warning" />
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-neutral-500">Planned ML Model (Phase 4)</dt>
              <dd className="font-medium text-neutral-800">Random Forest Classifier</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-neutral-500">Explainability (Phase 4)</dt>
              <dd className="font-medium text-neutral-800">SHAP TreeExplainer</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-neutral-500">Backend & DB (Phase 2)</dt>
              <dd className="font-medium text-neutral-800">FastAPI + PostgreSQL</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-neutral-500">Psychometrics (Phase 3)</dt>
              <dd className="font-medium text-neutral-800">Reliability & Percentiles</dd>
            </div>
          </dl>
        </SectionCard>

        <SectionCard
          className="lg:col-span-7"
          title="Recent System Activity"
          action={
            <Link
              to="/admin/activity"
              className="text-xs font-medium text-red-700 hover:underline"
            >
              View full log →
            </Link>
          }
          noPadding
        >
          <div className="divide-y divide-neutral-100">
            {activityLogs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                className="flex items-start justify-between gap-3 px-5 py-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-neutral-800">
                    {log.activity}{' '}
                    <span className="font-normal text-neutral-500">by {log.userName}</span>
                  </p>
                  <p className="mt-0.5 text-neutral-500 truncate">{log.details}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-neutral-400">
                  {new Date(log.timestamp).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
