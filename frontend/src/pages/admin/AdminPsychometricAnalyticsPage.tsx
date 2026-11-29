import React from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { PsychometricAnalyticsView } from '@/components/charts/PsychometricAnalyticsView';

export const AdminPsychometricAnalyticsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Psychometric Analytics"
        description="Institution-wide prototype statistical overview across academic years, sections, aptitude domains, and interest profiles."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Psychometric Analytics' },
        ]}
      />
      <PsychometricAnalyticsView />
    </div>
  );
};
