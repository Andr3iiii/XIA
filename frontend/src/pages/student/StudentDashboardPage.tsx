import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '@mui/joy/Button';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  FileText,
  TrendingUp,
} from 'lucide-react';
import { useCurrentStudent } from '@/hooks/useCurrentStudent';
import { useDemoData } from '@/context/DemoDataContext';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import { calculateAcademicGWA } from '@/utils/scoring/assessmentScoring';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatCard } from '@/components/ui/StatCard';
import { getConsultationBadge, StatusBadge } from '@/components/ui/StatusBadge';
import {
  AptitudeRadarChart,
  CompactFactorsChart,
  InterestAreaChart,
  StrandDonutChart,
} from '@/components/charts/StudentProfileCharts';
import { RecommendationReportModal } from '@/components/recommendation/RecommendationReportModal';

export const StudentDashboardPage: React.FC = () => {
  const student = useCurrentStudent();
  const { markNotificationRead } = useDemoData();
  const navigate = useNavigate();
  const [reportOpen, setReportOpen] = useState(false);

  const recommendation = useMemo(
    () => (student ? generateMockRecommendation(student) : null),
    [student]
  );

  if (!student || !recommendation) return null;

  const latestReport = student.notifications?.[0] ?? null;

  const handleOpenSentReport = () => {
    if (!latestReport) return;
    if (!latestReport.read) {
      markNotificationRead(student.studentId, latestReport.id);
    }
    setReportOpen(true);
  };

  const completedSteps = [
    student.aptitudeStatus === 'completed',
    student.interestStatus === 'completed',
    student.pathwayStatus === 'completed',
  ].filter(Boolean).length;
  const overallProgress = Math.round((completedSteps / 3) * 100);

  const nextRoute =
    student.aptitudeStatus !== 'completed'
      ? { label: 'Aptitude', to: '/student/aptitude' }
      : student.pathwayStatus !== 'completed'
      ? { label: 'Profile & Pathways', to: '/student/profile' }
      : null;

  const gwa = calculateAcademicGWA(student.academics);
  const topSubject = [...student.academics].sort((a, b) => b.finalGrade - a.finalGrade)[0];
  const topStrand = recommendation.rankedStrands[0];

  const topAptitudeDomain = student.aptitudeResult
    ? Object.values(student.aptitudeResult.domainScores).sort(
        (a, b) => b.percentage - a.percentage
      )[0]
    : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Hi, ${student.fullName.split(' ')[0]}`}
        description={`${student.studentId} • ${student.gradeLevel} — ${student.section} • SY ${student.academicYear}`}
        actions={
          <div className="flex items-center gap-2">
            {getConsultationBadge(student.consultationStatus)}
            {nextRoute ? (
              <Button
                size="sm"
                endDecorator={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate(nextRoute.to)}
              >
                Continue {nextRoute.label}
              </Button>
            ) : latestReport ? (
              <Button
                size="sm"
                startDecorator={<FileText className="h-4 w-4" />}
                onClick={handleOpenSentReport}
              >
                View Counselor Report
              </Button>
            ) : (
              <StatusBadge label="Awaiting Counselor Report" tone="warning" dot />
            )}
          </div>
        }
      />

      {/* Top KPI Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Profiling Progress"
          value={`${overallProgress}%`}
          subtext={`${completedSteps} of 3 completed`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent={overallProgress === 100 ? 'red' : 'amber'}
        />
        <StatCard
          label="Academic GWA"
          value={gwa}
          subtext={
            topSubject
              ? `Top: ${topSubject.subjectName.replace(' 10', '')} (${topSubject.finalGrade})`
              : undefined
          }
          icon={<BookOpen className="h-4 w-4" />}
          accent="slate"
        />
        <StatCard
          label="Aptitude Score"
          value={
            student.aptitudeResult ? `${student.aptitudeResult.overallPercentage}%` : 'Pending'
          }
          subtext={
            topAptitudeDomain
              ? `Peak: ${topAptitudeDomain.label
                  .replace(' Aptitude', '')
                  .replace(' Reasoning', '')} (${topAptitudeDomain.percentage}%)`
              : `${Object.keys(student.draft.aptitudeAnswers).length} draft saved`
          }
          icon={<TrendingUp className="h-4 w-4" />}
          accent="amber"
        />
        <StatCard
          label="Counselor Recommendation"
          value={
            latestReport
              ? `${latestReport.recommendedShortName} • ${latestReport.demoAlignmentScore}%`
              : 'Pending'
          }
          subtext={
            latestReport
              ? `Sent by ${latestReport.sentBy.split(',')[0]}`
              : 'Check Notifications when released'
          }
          icon={<Award className="h-4 w-4" />}
          accent="red"
        />
      </div>

      {/* Row 1: Strand Donut Chart + Aptitude Radar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SectionCard
          className="lg:col-span-6"
          title="Strand Alignment Share"
          subtitle="Donut breakdown across all 7 SHS strands (Demo Logic)"
          action={
            latestReport ? (
              <button
                type="button"
                onClick={handleOpenSentReport}
                className="text-xs font-medium text-red-700 hover:underline"
              >
                Open Report →
              </button>
            ) : undefined
          }
        >
          {recommendation.isCompleteProfile ? (
            <StrandDonutChart rankedStrands={recommendation.rankedStrands} height={275} />
          ) : (
            <div className="flex h-[275px] flex-col items-center justify-center text-center gap-3">
              <StatusBadge label="Awaiting Assessment Completion" tone="warning" />
              {nextRoute && (
                <Button size="sm" onClick={() => navigate(nextRoute.to)}>
                  Complete {nextRoute.label}
                </Button>
              )}
            </div>
          )}
        </SectionCard>

        <SectionCard
          className="lg:col-span-6"
          title="Aptitude Domain Radar"
          subtitle="6 reasoning dimensions (%)"
          action={
            <Link
              to="/student/aptitude"
              className="text-xs font-medium text-red-700 hover:underline"
            >
              {student.aptitudeResult ? 'Retake →' : 'Start →'}
            </Link>
          }
        >
          {student.aptitudeResult ? (
            <AptitudeRadarChart result={student.aptitudeResult} height={275} />
          ) : (
            <div className="flex h-[275px] flex-col items-center justify-center gap-3">
              <StatusBadge
                label={
                  student.aptitudeStatus === 'in_progress'
                    ? `${Object.keys(student.draft.aptitudeAnswers).length}/18 Draft Saved`
                    : 'Not Started'
                }
                tone="warning"
              />
              <Button size="sm" onClick={() => navigate('/student/aptitude')}>
                {student.aptitudeStatus === 'in_progress' ? 'Resume Aptitude' : 'Take Aptitude'}
              </Button>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Row 2: Career Interest Area Curve + Top Strand Factor Contributions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SectionCard
          className="lg:col-span-7"
          title="Career Interest Curve"
          subtitle="Area profile across 7 domains (0–100 normalized)"
        >
          {student.interestResult ? (
            <InterestAreaChart result={student.interestResult} height={265} />
          ) : (
            <div className="flex h-[265px] flex-col items-center justify-center gap-3">
              <StatusBadge label="Interest Profile Pending" tone="neutral" />
            </div>
          )}
        </SectionCard>

        <SectionCard
          className="lg:col-span-5"
          title={
            recommendation.isCompleteProfile
              ? `Key Factors — ${topStrand.shortName}`
              : 'Factor Impact Preview'
          }
          subtitle="Simulated SHAP • Green = positive boost, Rose = offset"
        >
          {recommendation.isCompleteProfile ? (
            <CompactFactorsChart factors={topStrand.factors} height={265} />
          ) : (
            <div className="flex h-[265px] flex-col items-center justify-center text-center gap-3">
              <StatusBadge label="Unlocks After Assessments" tone="neutral" />
              <p className="text-xs text-neutral-500 max-w-xs">
                Complete your assessment to visualize key driving factors.
              </p>
            </div>
          )}
        </SectionCard>
      </div>

      <RecommendationReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        notification={latestReport}
        student={student}
      />
    </div>
  );
};
