import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';

export const CounselorSettingsPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Counselor Settings"
        description="View Guidance Counselor account information and workspace configuration."
        breadcrumbs={[
          { label: 'Counselor Portal', to: '/counselor/dashboard' },
          { label: 'Settings' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard title="Counselor Profile">
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Name</dt>
              <dd className="font-medium text-neutral-900">{user?.fullName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Email</dt>
              <dd className="font-mono text-xs text-neutral-700">{user?.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Role</dt>
              <dd className="font-medium text-neutral-800">Guidance Counselor</dd>
            </div>
          </dl>
        </SectionCard>

        <SectionCard title="Theme & Appearance">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-neutral-900">Institutional Light Theme</p>
              <p className="text-xs text-neutral-500">
                Crimson Red, Gray & White palette with Warm Gold data accents.
              </p>
            </div>
            <StatusBadge label="Active" tone="primary" dot />
          </div>
        </SectionCard>
      </div>
    </div>
  );
};
