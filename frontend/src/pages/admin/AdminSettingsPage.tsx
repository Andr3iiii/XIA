import React, { useState } from 'react';
import Button from '@mui/joy/Button';
import Switch from '@mui/joy/Switch';
import { RotateCcw, Save } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';

export const AdminSettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { settings, updateSettings, resetDemoData } = useDemoData();
  const { notify } = useNotification();

  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [academicYear, setAcademicYear] = useState(settings.academicYear);
  const [assessmentVersion, setAssessmentVersion] = useState(settings.assessmentVersion);
  const [allowDemoRetake, setAllowDemoRetake] = useState(settings.allowDemoRetake);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(
      {
        schoolName: schoolName.trim(),
        academicYear: academicYear.trim(),
        assessmentVersion: assessmentVersion.trim(),
        allowDemoRetake,
      },
      user?.fullName ?? 'Master Admin'
    );
    notify('Prototype settings saved', {
      description: 'Updated system configuration across all portals.',
      variant: 'success',
    });
  };

  const handleConfirmReset = () => {
    setConfirmReset(false);
    resetDemoData();
    notify('All demo state reset', {
      description: 'Restored initial Phase 1 users, students, questions, and logs.',
      variant: 'info',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings"
        description="Configure institutional labels, prototype assessment controls, and local demo persistence."
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Settings' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SectionCard className="lg:col-span-7" title="Institutional & Prototype Configuration">
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                School / Campus Display Name
              </label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Active Academic Year
                </label>
                <input
                  type="text"
                  required
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm font-mono text-neutral-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Assessment Version Tag
                </label>
                <input
                  type="text"
                  required
                  value={assessmentVersion}
                  onChange={(e) => setAssessmentVersion(e.target.value)}
                  className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm font-mono text-neutral-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
              <div>
                <p className="text-sm font-medium text-neutral-900">
                  Allow Assessment Retakes in Demo Mode
                </p>
                <p className="text-xs text-neutral-500">
                  Enables evaluators to retake Aptitude and Career Interest questionnaires.
                </p>
              </div>
              <Switch
                checked={allowDemoRetake}
                onChange={(e) => setAllowDemoRetake(e.target.checked)}
              />
            </div>

            <div className="pt-2">
              <Button type="submit" size="sm" startDecorator={<Save className="h-4 w-4" />}>
                Save Configuration
              </Button>
            </div>
          </form>
        </SectionCard>

        <div className="lg:col-span-5 space-y-5">
          <SectionCard title="Visual Theme">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-neutral-900">
                  Red, Gray & White Light Palette
                </p>
                <p className="text-xs text-neutral-500">
                  Warm Amber accent applied to secondary chart series.
                </p>
              </div>
              <StatusBadge label="Light Mode" tone="primary" dot />
            </div>
          </SectionCard>

          <SectionCard title="Reset & Clear All Data">
            <p className="text-xs text-neutral-600 leading-relaxed mb-4">
              Wipe all student aptitude exam percentages, career interest results, pathway
              preferences, counseling notes, notifications, activity logs, and uploaded aptitude
              questions so every account starts completely clean.
            </p>
            <Button
              size="sm"
              variant="outlined"
              color="danger"
              startDecorator={<RotateCcw className="h-4 w-4" />}
              onClick={() => setConfirmReset(true)}
            >
              Reset &amp; Delete All Data
            </Button>
          </SectionCard>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Delete and reset all data?"
        description="This clears every student's aptitude scores/percentages, career interest scores, counseling notes, notifications, activity logs, and uploaded aptitude questions (user login accounts remain active)."
        confirmLabel="Delete & Reset All"
        confirmColor="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
