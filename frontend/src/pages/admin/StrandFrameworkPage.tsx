import React from 'react';
import { STRAND_LIST } from '@/data/strands';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PrototypeNotice } from '@/components/common/PrototypeNotice';

export const StrandFrameworkPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Senior High School Strand Framework"
        description="Reference definitions of the 7 DepEd Senior High School strands modeled in the decision support prototype."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Strand Framework' },
        ]}
      />

      <PrototypeNotice
        compact
        title="Model & Weighting Transparency"
        message="In Phase 1, strand rankings use deterministic rule-based weights across grades, aptitude, and interests. Phase 4 will replace these rules with a trained Random Forest classifier and SHAP TreeExplainer."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {STRAND_LIST.map((strand) => (
          <SectionCard
            key={strand.code}
            title={`${strand.shortName} — ${strand.name}`}
            subtitle={strand.track}
            action={<StatusBadge label={strand.code} tone="primary" />}
          >
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {strand.description}
            </p>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
              <div>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Core Focus Areas:{' '}
                </span>
                <span className="text-slate-600 dark:text-slate-400">
                  {strand.focusAreas.join(' • ')}
                </span>
              </div>
              <div>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Sample Pathways:{' '}
                </span>
                <span className="text-slate-600 dark:text-slate-400">
                  {strand.samplePathways.join(', ')}
                </span>
              </div>
            </div>
          </SectionCard>
        ))}
      </div>
    </div>
  );
};
