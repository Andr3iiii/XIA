import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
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
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { PsychometricAnalyticsView } from '@/components/charts/PsychometricAnalyticsView';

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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Guidance Counselor Dashboard"
        description="SY 2025–2026 Grade 10 psychometric analytics, strand distributions, and cohort graphs."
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

      {/* Merged Psychometric Analytics Graphs (Zero Tables) */}
      <PsychometricAnalyticsView />
    </div>
  );
};
