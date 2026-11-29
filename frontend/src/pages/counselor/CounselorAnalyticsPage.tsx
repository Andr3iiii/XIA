import React from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { PsychometricAnalyticsView } from '@/components/charts/PsychometricAnalyticsView';

export const CounselorAnalyticsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Psychometric Analytics Dashboard"
        description="Explore population-level aptitude distributions, interest domain averages, and strand alignment summaries across Grade 10 cohorts."
        breadcrumbs={[
          { label: 'Counselor Portal', to: '/counselor/dashboard' },
          { label: 'Psychometric Analytics' },
        ]}
      />
      <PsychometricAnalyticsView />
    </div>
  );
};
