import React, { useState } from 'react';
import Button from '@mui/joy/Button';
import Switch from '@mui/joy/Switch';
import { RotateCcw } from 'lucide-react';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export const StudentSettingsPage: React.FC = () => {
  const { resetDemoData } = useDemoData();
  const { notify } = useNotification();
  const [emailReminders, setEmailReminders] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleReset = () => {
    setConfirmReset(false);
    resetDemoData();
    notify('Demo data restored to defaults', {
      description: 'All Phase 1 local prototype records were reset cleanly.',
      variant: 'info',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account Settings"
        description="Manage notification preferences and Phase 1 prototype workspace controls."
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/dashboard' },
          { label: 'Settings' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard title="Preferences">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-neutral-900">
                Counseling Reminder Notifications (Prototype)
              </p>
              <p className="text-xs text-neutral-500">
                Preference placeholder for Phase 2 email/notification delivery.
              </p>
            </div>
            <Switch
              checked={emailReminders}
              onChange={(e) => {
                setEmailReminders(e.target.checked);
                notify('Preference updated (prototype only)', { variant: 'info' });
              }}
            />
          </div>
        </SectionCard>

        <SectionCard title="Prototype Demo Controls">
          <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed mb-4">
            Reset all local mock assessment drafts, results, and edits back to the original seeded
            Phase 1 demo dataset.
          </p>
          <Button
            size="sm"
            variant="outlined"
            color="danger"
            startDecorator={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={() => setConfirmReset(true)}
          >
            Reset Local Demo Data
          </Button>
        </SectionCard>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all local demo data?"
        description="This restores all mock students, assessments, counselor notes, and admin questions back to the initial Phase 1 seed dataset."
        confirmLabel="Reset Demo Data"
        confirmColor="danger"
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
