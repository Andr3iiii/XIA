import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BrainCircuit, ListChecks } from 'lucide-react';
import {
  APTITUDE_DOMAINS,
  APTITUDE_DOMAIN_META,
  INTEREST_DOMAINS,
  INTEREST_DOMAIN_META,
} from '@/data/strands';
import { useDemoData } from '@/context/DemoDataContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';

export const AssessmentsOverviewPage: React.FC = () => {
  const { aptitudeQuestions, interestQuestions, settings } = useDemoData();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assessment Management"
        description="Inspect domain coverage, item counts, and prototype versioning across Aptitude and Career Interest instruments."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Assessments' },
        ]}
        actions={<StatusBadge label={`Version: ${settings.assessmentVersion}`} tone="primary" />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Aptitude Domains */}
        <SectionCard
          title="Aptitude Assessment Instrument"
          subtitle={`${aptitudeQuestions.length} total items (${
            aptitudeQuestions.filter((q) => q.status === 'active').length
          } active)`}
          action={
            <Link
              to="/admin/aptitude-questions"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
            >
              Manage Questions
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="space-y-2.5">
            {APTITUDE_DOMAINS.map((domain) => {
              const items = aptitudeQuestions.filter((q) => q.domain === domain);
              const activeCount = items.filter((q) => q.status === 'active').length;
              return (
                <div
                  key={domain}
                  className="flex items-center justify-between rounded-md border border-slate-200 dark:border-slate-800 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BrainCircuit className="h-4 w-4 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {APTITUDE_DOMAIN_META[domain].label}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {APTITUDE_DOMAIN_META[domain].description}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0 ml-2">
                    {activeCount}/{items.length} active
                  </span>
                </div>
              );
            })}
          </div>
        </SectionCard>

        {/* Interest Domains */}
        <SectionCard
          title="Career Interest Instrument (5-Point Likert)"
          subtitle={`${interestQuestions.length} total statements (${
            interestQuestions.filter((q) => q.status === 'active').length
          } active)`}
          action={
            <Link
              to="/admin/interest-questions"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
            >
              Manage Statements
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="space-y-2.5">
            {INTEREST_DOMAINS.map((domain) => {
              const items = interestQuestions.filter((q) => q.domain === domain);
              const activeCount = items.filter((q) => q.status === 'active').length;
              return (
                <div
                  key={domain}
                  className="flex items-center justify-between rounded-md border border-slate-200 dark:border-slate-800 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ListChecks className="h-4 w-4 text-teal-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {INTEREST_DOMAIN_META[domain].label}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {INTEREST_DOMAIN_META[domain].description}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0 ml-2">
                    {activeCount}/{items.length} active
                  </span>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
