import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Button from '@mui/joy/Button';
import Checkbox from '@mui/joy/Checkbox';
import { Check, Lock, Save, Search, Star } from 'lucide-react';
import { PATHWAY_OPTIONS } from '@/data/pathways';
import { useCurrentStudent } from '@/hooks/useCurrentStudent';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { calculateAcademicGWA } from '@/utils/scoring/assessmentScoring';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';

const profileSchema = z.object({
  contactNumber: z.string().trim().min(7, 'Enter a valid contact number.'),
  guardianName: z.string().trim().min(3, 'Enter guardian full name.'),
  guardianContact: z.string().trim().min(7, 'Enter a valid guardian contact number.'),
  bio: z.string().trim().max(320, 'Keep summary under 320 characters.'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export const StudentProfilePage: React.FC = () => {
  const student = useCurrentStudent();
  const { updateStudentPersonalInfo, savePathwayPreferences } = useDemoData();
  const { notify } = useNotification();

  // Pathway preferences state (merged into My Profile)
  const [pathwaySearch, setPathwaySearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(
    () => student?.pathwayPreference?.selectedPathwayIds ?? []
  );
  const [primaryId, setPrimaryId] = useState<string | null>(
    () => student?.pathwayPreference?.primaryPathwayId ?? null
  );
  const [isUndecided, setIsUndecided] = useState<boolean>(
    () => student?.pathwayPreference?.isUndecided ?? false
  );
  const [sportsLevel, setSportsLevel] = useState<'low' | 'moderate' | 'high'>(
    () => student?.pathwayPreference?.sportsActivityLevel ?? 'low'
  );
  const [reflection, setReflection] = useState<string>(
    () => student?.pathwayPreference?.personalReflection ?? ''
  );

  const filteredPathways = useMemo(() => {
    const q = pathwaySearch.trim().toLowerCase();
    if (!q) return PATHWAY_OPTIONS;
    return PATHWAY_OPTIONS.filter(
      (opt) =>
        opt.name.toLowerCase().includes(q) ||
        opt.category.toLowerCase().includes(q) ||
        opt.description.toLowerCase().includes(q)
    );
  }, [pathwaySearch]);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: student
      ? {
          contactNumber: student.contactNumber,
          guardianName: student.guardianName,
          guardianContact: student.guardianContact,
          bio: student.bio,
        }
      : undefined,
  });

  if (!student) return null;

  const gwa = calculateAcademicGWA(student.academics);

  const onSubmitProfile = (values: ProfileFormValues) => {
    updateStudentPersonalInfo(student.studentId, values);
    notify('Personal information updated', {
      description: 'Changes have been saved to your demo profile.',
      variant: 'success',
    });
  };

  const togglePathway = (id: string) => {
    setIsUndecided(false);
    setSelectedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      if (exists && primaryId === id) {
        setPrimaryId(next[0] ?? null);
      } else if (!exists && !primaryId) {
        setPrimaryId(id);
      }
      return next;
    });
  };

  const handleToggleUndecided = (checked: boolean) => {
    setIsUndecided(checked);
    if (checked) {
      setSelectedIds([]);
      setPrimaryId(null);
    }
  };

  const handleSavePathways = () => {
    savePathwayPreferences(
      student.studentId,
      {
        selectedPathwayIds: isUndecided ? [] : selectedIds,
        primaryPathwayId: isUndecided ? null : primaryId,
        isUndecided,
        personalReflection: reflection.trim(),
        sportsActivityLevel: sportsLevel,
        updatedAt: new Date().toISOString(),
      },
      student.fullName
    );
    notify('Pathway preferences saved', {
      description: isUndecided
        ? 'Marked as Undecided for exploratory counseling.'
        : `Saved ${selectedIds.length} preferred pathway(s).`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Official enrollment summary, personal contact details, and College & Career Pathway preferences."
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/dashboard' },
          { label: 'My Profile' },
        ]}
      />

      {/* Full-Width Student Identity Banner */}
      <div className="rounded-lg border border-neutral-200 bg-white px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-700 text-base font-semibold text-white">
            {student.avatarInitials}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-neutral-900 truncate">
                {student.fullName}
              </h2>
              <span className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-xs font-medium text-neutral-700">
                {student.studentId}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-neutral-500 truncate">
              {student.gradeLevel} — Section {student.section} • SY {student.academicYear} •{' '}
              {student.email}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 md:gap-6 border-t md:border-t-0 border-neutral-100 pt-3 md:pt-0 shrink-0">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              Official GWA
            </p>
            <p className="font-mono text-base font-semibold text-red-700 tabular-nums">{gwa}</p>
          </div>
          <div className="h-8 w-px bg-neutral-200 hidden sm:block" />
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              Class Adviser
            </p>
            <p className="text-sm font-medium text-neutral-800">{student.adviser}</p>
          </div>
          <StatusBadge label="Verified Student" tone="primary" dot />
        </div>
      </div>

      {/* Equal-Height 2-Column Details Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Left: Official Enrollment Details */}
        <section className="flex flex-col rounded-lg border border-neutral-200 bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-5 py-3.5">
            <div>
              <h3 className="text-sm font-semibold text-neutral-900">Official School Record</h3>
              <p className="text-xs text-neutral-500">Read-only institutional enrollment fields</p>
            </div>
            <StatusBadge label="Locked" tone="neutral" />
          </div>

          <div className="flex-1 p-5 flex flex-col justify-between gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                  Student ID
                </p>
                <p className="mt-1 font-mono text-sm font-medium text-neutral-900">
                  {student.studentId}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                  Academic Year
                </p>
                <p className="mt-1 font-mono text-sm font-medium text-neutral-900">
                  SY {student.academicYear}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                  Grade & Section
                </p>
                <p className="mt-1 text-sm font-medium text-neutral-900">
                  {student.gradeLevel} — {student.section}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                  Class Adviser
                </p>
                <p className="mt-1 text-sm font-medium text-neutral-900">{student.adviser}</p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                  Institutional Email
                </p>
                <p className="mt-1 text-sm font-medium text-neutral-900 break-all">
                  {student.email}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                  General Weighted Average
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-red-700">{gwa} / 100</p>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-neutral-100">
                <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                  School Campus
                </p>
                <p className="mt-1 text-sm font-medium text-neutral-900">{student.school}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs text-neutral-600">
              <Lock className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
              <span>Official enrollment records are managed by the Registrar and cannot be edited here.</span>
            </div>
          </div>
        </section>

        {/* Right: Editable Personal & Guardian Information */}
        <section className="flex flex-col rounded-lg border border-neutral-200 bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-5 py-3.5">
            <div>
              <h3 className="text-sm font-semibold text-neutral-900">
                Personal & Guardian Details
              </h3>
              <p className="text-xs text-neutral-500">Editable contact and co-curricular info</p>
            </div>
            <StatusBadge label="Editable" tone="primary" />
          </div>

          <form
            onSubmit={handleSubmit(onSubmitProfile)}
            className="flex-1 p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                    Student Contact Number
                  </label>
                  <input
                    type="text"
                    {...register('contactNumber')}
                    className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-red-400 focus:outline-none"
                  />
                  {errors.contactNumber && (
                    <p className="mt-1 text-xs text-red-600">{errors.contactNumber.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                    Parent / Guardian Name
                  </label>
                  <input
                    type="text"
                    {...register('guardianName')}
                    className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-red-400 focus:outline-none"
                  />
                  {errors.guardianName && (
                    <p className="mt-1 text-xs text-red-600">{errors.guardianName.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                    Guardian Contact Number
                  </label>
                  <input
                    type="text"
                    {...register('guardianContact')}
                    className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-red-400 focus:outline-none"
                  />
                  {errors.guardianContact && (
                    <p className="mt-1 text-xs text-red-600">{errors.guardianContact.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                    Sports / Athletic Engagement
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 h-9">
                    {(['low', 'moderate', 'high'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setSportsLevel(lvl)}
                        className={`rounded-md border text-xs font-medium capitalize transition-colors ${
                          sportsLevel === lvl
                            ? 'border-red-400 bg-red-50 text-red-600'
                            : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Co-Curricular Activities & Bio
                </label>
                <textarea
                  rows={3}
                  {...register('bio')}
                  placeholder="Clubs, competitions, or learning preferences..."
                  className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-400 focus:outline-none resize-none"
                />
                {errors.bio && (
                  <p className="mt-1 text-xs text-red-600">{errors.bio.message}</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-neutral-100">
              <span className="text-xs text-neutral-500">
                {isDirty ? 'Unsaved changes' : 'All changes saved'}
              </span>
              <Button
                type="submit"
                size="sm"
                disabled={!isDirty}
                startDecorator={<Save className="h-3.5 w-3.5" />}
              >
                Save Personal Info
              </Button>
            </div>
          </form>
        </section>
      </div>

      {/* Merged College & Career Pathway Preferences */}
      <section className="rounded-lg border border-neutral-200 bg-white">
        {/* Aligned Toolbar Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900">
              College & Career Pathway Preferences
            </h3>
              <p className="mt-0.5 text-xs text-neutral-500">
                {isUndecided
                  ? 'Currently marked as Undecided • Counselor reference only (excluded from AI model inputs)'
                  : `${selectedIds.length} pathway(s) selected • Counselor reference only (never enters Random Forest inputs)`}
              </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-56">
              <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pathwaySearch}
                onChange={(e) => setPathwaySearch(e.target.value)}
                placeholder="Filter pathways..."
                className="h-8 w-full rounded-md border border-neutral-300 bg-white pl-8 pr-3 text-xs text-neutral-900 focus:border-red-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center h-8 rounded-md border border-neutral-200 bg-neutral-50 px-3">
              <Checkbox
                size="sm"
                label="Undecided"
                checked={isUndecided}
                onChange={(e) => handleToggleUndecided(e.target.checked)}
                sx={{ fontSize: '0.75rem', fontWeight: 500 }}
              />
            </div>

            <Button
              size="sm"
              startDecorator={<Save className="h-3.5 w-3.5" />}
              onClick={handleSavePathways}
            >
              Save Pathways
            </Button>
          </div>
        </div>

        {/* Uniform-Height Pathway Tile Grid */}
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredPathways.map((opt) => {
              const isSelected = !isUndecided && selectedIds.includes(opt.id);
              const isPrimary = !isUndecided && primaryId === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => togglePathway(opt.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      togglePathway(opt.id);
                    }
                  }}
                  className={`flex flex-col justify-between min-h-[116px] cursor-pointer rounded-lg border p-3.5 transition-colors ${
                    isSelected
                      ? 'border-red-400 bg-red-50/60'
                      : 'border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50/50'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-neutral-900 leading-snug truncate">
                          {opt.name}
                        </p>
                        <p className="text-[11px] font-medium text-neutral-500 truncate">
                          {opt.category}
                        </p>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          isSelected
                            ? 'border-red-700 bg-red-700 text-white'
                            : 'border-neutral-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                      {opt.description}
                    </p>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-neutral-100 flex items-center justify-between min-h-[22px]">
                    {isSelected ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600">
                          {isPrimary && <Star className="h-3 w-3 fill-amber-500 text-amber-500" />}
                          {isPrimary ? 'Primary' : 'Selected'}
                        </span>
                        {!isPrimary && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPrimaryId(opt.id);
                            }}
                            className="text-[11px] font-medium text-red-700 hover:underline"
                          >
                            Make primary
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="text-[11px] text-neutral-400">Click to select</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Aligned Counseling Reflection Footer Row */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-4 border-t border-neutral-100">
            <div className="flex-1">
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                Counseling Note / Pathway Reflection (Optional)
              </label>
              <input
                type="text"
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                placeholder="Share any questions or career goals you want to discuss with your counselor..."
                className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-red-400 focus:outline-none"
              />
            </div>
            <Button
              size="sm"
              sx={{ height: 36, px: 2.5, flexShrink: 0 }}
              startDecorator={<Save className="h-3.5 w-3.5" />}
              onClick={handleSavePathways}
            >
              Save Pathway Preferences
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};
