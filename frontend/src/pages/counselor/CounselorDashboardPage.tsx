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
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageSquareWarning,
  Users,
} from 'lucide-react';
import { useDemoData } from '@/context/DemoDataContext';
import {
  computePsychometricSummary,
  getOverallAssessmentStatus,
} from '@/utils/analytics/psychometricAnalytics';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import {
  getAssessmentStatusBadge,
  getConsultationBadge,
  StatusBadge,
} from '@/components/ui/StatusBadge';
import { CHART_COLORS } from '@/styles/theme';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

export const CounselorDashboardPage: React.FC = () => {
  const { students } = useDemoData();

  const currentYearStudents = useMemo(
    () => students.filter((s) => s.academicYear === '2025-2026'),
    [students]
  );

  const summary = useMemo(
    () => computePsychometricSummary(currentYearStudents),
    [currentYearStudents]
  );

  const completedCount = currentYearStudents.filter(
    (s) => getOverallAssessmentStatus(s) === 'completed'
  ).length;
  const pendingAssessments = currentYearStudents.length - completedCount;
  const needingConsultation = currentYearStudents.filter(
    (s) => s.consultationStatus === 'pending' || s.consultationStatus === 'needs_followup'
  ).length;

  const recentSubmissions = useMemo(() => {
    return [...currentYearStudents]
      .filter((s) => s.aptitudeResult !== null)
      .sort((a, b) => {
        const da = a.aptitudeResult?.completedAt ?? '';
        const db = b.aptitudeResult?.completedAt ?? '';
        return db.localeCompare(da);
      });
  }, [currentYearStudents]);

  const recentPagination = useTablePagination(recentSubmissions, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Guidance Counselor Dashboard"
        description="SY 2025–2026 Grade 10 assessment overview, strand distributions, and consultation queue."
        actions={
          <Link
            to="/counselor/students"
            className="inline-flex items-center gap-1.5 rounded-md bg-red-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-800 transition-colors"
          >
            Open Student Directory
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Students Assigned (SY 25–26)"
          value={currentYearStudents.length}
          subtext="Einstein, Newton & Rizal"
          icon={<Users className="h-4 w-4" />}
          accent="red"
        />
        <StatCard
          label="Assessments Completed"
          value={completedCount}
          subtext={`${summary.completionRate}% cohort completion`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="emerald"
        />
        <StatCard
          label="Pending Assessments"
          value={pendingAssessments}
          subtext="In progress or not started"
          icon={<Clock className="h-4 w-4" />}
          accent="amber"
        />
        <StatCard
          label="Needing Consultation"
          value={needingConsultation}
          subtext="Pending review or follow-up"
          icon={<MessageSquareWarning className="h-4 w-4" />}
          accent="slate"
        />
      </div>

      {/* Charts Row: Donut + Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SectionCard
          className="lg:col-span-6"
          title="Strand Alignment Distribution"
          subtitle="Top-ranked prototype recommendations (SY 2025–2026)"
          action={
            <Link
              to="/counselor/recommendations"
              className="text-xs font-medium text-red-700 hover:underline"
            >
              View all →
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
                  cy="45%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2.5}
                >
                  {summary.strandDistribution
                    .filter((s) => s.count > 0)
                    .map((item) => (
                      <Cell key={item.strand} fill={item.color} />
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
          title="Population Aptitude Radar"
          subtitle="Mean percentage score across 6 aptitude domains"
          action={
            <Link
              to="/counselor/analytics"
              className="text-xs font-medium text-red-700 hover:underline"
            >
              Full analytics →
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

      {/* Recent Assessment Submissions */}
      <SectionCard
        title="Recent Assessment Submissions"
        subtitle="Open any student profile to inspect explanations and record consultation notes"
        noPadding
      >
        <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                <th className="w-[28%] px-5 py-3.5">Student</th>
                <th className="w-[18%] px-4 py-3.5">Assessment</th>
                <th className="w-[20%] px-4 py-3.5">Top Demo Strand</th>
                <th className="w-[18%] px-4 py-3.5">Consultation</th>
                <th className="w-[16%] px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {recentPagination.paginatedItems.map((student) => {
                const status = getOverallAssessmentStatus(student);
                const rec = generateMockRecommendation(student);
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
                      {getAssessmentStatusBadge(status)}
                    </td>
                    <td className="px-4 py-3.5">
                      {rec.isCompleteProfile ? (
                        <StatusBadge
                          label={`${rec.rankedStrands[0].shortName} • ${rec.rankedStrands[0].demoAlignmentScore}%`}
                          tone="primary"
                        />
                      ) : (
                        <span className="text-xs text-neutral-400">Incomplete</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {getConsultationBadge(student.consultationStatus)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/counselor/students/${student.studentId}`}
                        className="inline-flex items-center rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800 transition-colors"
                      >
                        Review Profile
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <TablePagination
          page={recentPagination.page}
          totalPages={recentPagination.totalPages}
          totalItems={recentPagination.totalItems}
          pageSize={recentPagination.pageSize}
          onPageChange={recentPagination.setPage}
        />
      </SectionCard>
    </div>
  );
};
