import React, { useMemo } from 'react';
import { Activity, GraduationCap, UserCheck, Users } from 'lucide-react';
import { useDemoData } from '@/context/DemoDataContext';
import { computePsychometricSummary } from '@/utils/analytics/psychometricAnalytics';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { PsychometricAnalyticsView } from '@/components/charts/PsychometricAnalyticsView';

export const AdminDashboardPage: React.FC = () => {
  const { users, students, aptitudeQuestions, interestQuestions } = useDemoData();

  const summary = useMemo(() => computePsychometricSummary(students), [students]);
  const counselorCount = users.filter((u) => u.role === 'counselor').length;
  const activeUsers = users.filter((u) => u.status === 'active').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master Admin Dashboard"
        description="Institution-wide KPI overview and interactive psychometric analytics graphs."
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Accounts"
          value={users.length}
          subtext={`${activeUsers} active accounts`}
          icon={<Users className="h-4 w-4" />}
          accent="red"
        />
        <StatCard
          label="Enrolled Students"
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

      {/* Merged Psychometric Analytics Graphs (Zero Tables) */}
      <PsychometricAnalyticsView />
    </div>
  );
};
