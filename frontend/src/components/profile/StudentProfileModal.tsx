import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import Button from '@mui/joy/Button';
import Checkbox from '@mui/joy/Checkbox';
import {
  ArrowLeft,
  Check,
  Compass,
  Lock,
  Pencil,
  Save,
  Search,
  Star,
  User,
} from 'lucide-react';
import { PATHWAY_OPTIONS } from '@/data/pathways';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { calculateAcademicGWA } from '@/utils/scoring/assessmentScoring';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { StudentRecord } from '@/types';

const personalInfoSchema = z.object({
  contactNumber: z.string().trim().min(7, 'Enter a valid contact number.'),
  guardianName: z.string().trim().min(3, 'Enter guardian full name.'),
  guardianContact: z.string().trim().min(7, 'Enter a valid guardian contact number.'),
  bio: z.string().trim().max(320, 'Keep summary under 320 characters.'),
});

type PersonalInfoValues = z.infer<typeof personalInfoSchema>;

interface StudentProfileModalProps {
  open: boolean;
  onClose: () => void;
  student: StudentRecord;
}

export const StudentProfileModal: React.FC<StudentProfileModalProps> = ({
  open,
  onClose,
  student,
}) => {
  const { updateStudentPersonalInfo, savePathwayPreferences } = useDemoData();
  const { notify } = useNotification();

  const [activeTab, setActiveTab] = useState<'overview' | 'pathways'>('overview');
  const [isEditingInfo, setIsEditingInfo] = useState(false);
  const [isEditingPathways, setIsEditingPathways] = useState(false);

  const [pathwaySearch, setPathwaySearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(
    student.pathwayPreference?.selectedPathwayIds ?? []
  );
  const [primaryId, setPrimaryId] = useState<string | null>(
    student.pathwayPreference?.primaryPathwayId ?? null
  );
  const [isUndecided, setIsUndecided] = useState<boolean>(
    student.pathwayPreference?.isUndecided ?? false
  );
  const [sportsLevel, setSportsLevel] = useState<'low' | 'moderate' | 'high'>(
    student.pathwayPreference?.sportsActivityLevel ?? 'low'
  );
  const [reflection, setReflection] = useState<string>(
    student.pathwayPreference?.personalReflection ?? ''
  );

  // Sync local state whenever the dialog opens or student switches
  useEffect(() => {
    if (open) {
      setIsEditingInfo(false);
      setIsEditingPathways(false);
      setPathwaySearch('');
      setSelectedIds(student.pathwayPreference?.selectedPathwayIds ?? []);
      setPrimaryId(student.pathwayPreference?.primaryPathwayId ?? null);
      setIsUndecided(student.pathwayPreference?.isUndecided ?? false);
      setSportsLevel(student.pathwayPreference?.sportsActivityLevel ?? 'low');
      setReflection(student.pathwayPreference?.personalReflection ?? '');
    }
  }, [open, student]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PersonalInfoValues>({
    resolver: zodResolver(personalInfoSchema),
    values: {
      contactNumber: student.contactNumber,
      guardianName: student.guardianName,
      guardianContact: student.guardianContact,
      bio: student.bio,
    },
  });

  const gwa = calculateAcademicGWA(student.academics);

  const selectedPathwayObjects = useMemo(
    () => PATHWAY_OPTIONS.filter((opt) => selectedIds.includes(opt.id)),
    [selectedIds]
  );

  const filteredPathways = useMemo(() => {
    const q = pathwaySearch.trim().toLowerCase();
    if (!q) return PATHWAY_OPTIONS;
    return PATHWAY_OPTIONS.filter(
      (opt) =>
        opt.name.toLowerCase().includes(q) || opt.category.toLowerCase().includes(q)
    );
  }, [pathwaySearch]);

  const handleSavePersonalInfo = (values: PersonalInfoValues) => {
    updateStudentPersonalInfo(student.studentId, values);
    // Also persist sports activity level cleanly
    savePathwayPreferences(
      student.studentId,
      {
        selectedPathwayIds: student.pathwayPreference?.selectedPathwayIds ?? [],
        primaryPathwayId: student.pathwayPreference?.primaryPathwayId ?? null,
        isUndecided: student.pathwayPreference?.isUndecided ?? false,
        personalReflection: student.pathwayPreference?.personalReflection ?? '',
        sportsActivityLevel: sportsLevel,
        updatedAt: new Date().toISOString(),
      },
      student.fullName
    );
    setIsEditingInfo(false);
    notify('Profile updated', {
      description: 'Your personal and guardian details have been saved.',
      variant: 'success',
    });
    onClose();
  };

  const handleCancelEditInfo = () => {
    reset({
      contactNumber: student.contactNumber,
      guardianName: student.guardianName,
      guardianContact: student.guardianContact,
      bio: student.bio,
    });
    setSportsLevel(student.pathwayPreference?.sportsActivityLevel ?? 'low');
    setIsEditingInfo(false);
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
    setIsEditingPathways(false);
    notify('Pathway preferences saved', {
      description: isUndecided
        ? 'Marked as Undecided for exploratory counseling.'
        : `Saved ${selectedIds.length} preferred pathway(s).`,
      variant: 'success',
    });
    onClose();
  };

  const handleCancelEditPathways = () => {
    setSelectedIds(student.pathwayPreference?.selectedPathwayIds ?? []);
    setPrimaryId(student.pathwayPreference?.primaryPathwayId ?? null);
    setIsUndecided(student.pathwayPreference?.isUndecided ?? false);
    setReflection(student.pathwayPreference?.personalReflection ?? '');
    setPathwaySearch('');
    setIsEditingPathways(false);
  };

  return (
    <Modal
      open={open}
      onClose={(_event, reason) => {
        if (reason === 'backdropClick' || reason === 'escapeKeyDown') {
          return;
        }
        onClose();
      }}
    >
      <ModalDialog
        variant="outlined"
        sx={{
          width: '94%',
          maxWidth: 700,
          maxHeight: '88vh',
          p: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '14px',
          bgcolor: '#ffffff',
          borderColor: '#e5e7eb',
        }}
      >
        {/* Top Profile Identity Header */}
        <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-6 py-4 bg-white shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-700 text-sm font-semibold text-white">
              {student.avatarInitials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-semibold text-neutral-900 truncate">
                  {student.fullName}
                </h2>
                <span className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-[11px] font-medium text-neutral-700">
                  {student.studentId}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-neutral-500 truncate">
                {student.gradeLevel} — {student.section} • SY {student.academicYear} • GWA{' '}
                <span className="font-mono font-semibold text-red-700">{gwa}</span>
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="outlined"
            color="neutral"
            startDecorator={<ArrowLeft className="h-3.5 w-3.5" />}
            onClick={onClose}
          >
            Back
          </Button>
        </div>

        {/* Clean Tab Bar */}
        <div className="flex items-center gap-1 border-b border-neutral-200 bg-neutral-50/70 px-6 py-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'overview'
                ? 'bg-red-700 text-white'
                : 'text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            Profile &amp; School Record
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pathways')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'pathways'
                ? 'bg-red-700 text-white'
                : 'text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            College &amp; Career Pathways
          </button>
        </div>

        {/* Scrollable Dialog Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* TAB 1: PROFILE & OFFICIAL RECORD */}
          {activeTab === 'overview' && (
            <>
              {/* Editable Personal & Guardian Section (View Mode vs Edit Mode) */}
              <div className="rounded-lg border border-neutral-200 bg-white">
                <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-4 py-3">
                  <div>
                    <h3 className="text-sm font-semibold text-neutral-900">
                      Personal &amp; Guardian Information
                    </h3>
                    <p className="text-[11px] text-neutral-500">
                      {isEditingInfo
                        ? 'Editing your contact details, athletic engagement, and bio'
                        : 'Click Edit to update your contact details or co-curricular bio'}
                    </p>
                  </div>
                  {!isEditingInfo && (
                    <Button
                      size="sm"
                      variant="outlined"
                      color="neutral"
                      startDecorator={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => setIsEditingInfo(true)}
                    >
                      Edit
                    </Button>
                  )}
                </div>

                {!isEditingInfo ? (
                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                          Contact Number
                        </p>
                        <p className="mt-1 text-sm font-medium text-neutral-900">
                          {student.contactNumber || (
                            <span className="text-neutral-400 italic">Not provided</span>
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                          Parent / Guardian
                        </p>
                        <p className="mt-1 text-sm font-medium text-neutral-900">
                          {student.guardianName || (
                            <span className="text-neutral-400 italic">Not provided</span>
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                          Guardian Contact
                        </p>
                        <p className="mt-1 text-sm font-medium text-neutral-900">
                          {student.guardianContact || (
                            <span className="text-neutral-400 italic">Not provided</span>
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                          Sports / Athletic Engagement
                        </p>
                        <div className="mt-1">
                          <StatusBadge
                            label={
                              sportsLevel.charAt(0).toUpperCase() + sportsLevel.slice(1)
                            }
                            tone={sportsLevel === 'high' ? 'primary' : 'neutral'}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-neutral-100">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                        Co-Curricular Activities &amp; Bio
                      </p>
                      <p className="mt-1 text-sm text-neutral-700 leading-relaxed">
                        {student.bio || (
                          <span className="text-neutral-400 italic">No bio added yet.</span>
                        )}
                      </p>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit(handleSavePersonalInfo)}
                    className="p-4 space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Student Contact Number
                        </label>
                        <input
                          type="text"
                          {...register('contactNumber')}
                          className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                        />
                        {errors.contactNumber && (
                          <p className="mt-1 text-xs text-red-700">
                            {errors.contactNumber.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Parent / Guardian Name
                        </label>
                        <input
                          type="text"
                          {...register('guardianName')}
                          className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                        />
                        {errors.guardianName && (
                          <p className="mt-1 text-xs text-red-700">
                            {errors.guardianName.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Guardian Contact Number
                        </label>
                        <input
                          type="text"
                          {...register('guardianContact')}
                          className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                        />
                        {errors.guardianContact && (
                          <p className="mt-1 text-xs text-red-700">
                            {errors.guardianContact.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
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
                                  ? 'border-red-700 bg-red-50 text-red-800'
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
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Co-Curricular Activities &amp; Bio
                      </label>
                      <textarea
                        rows={3}
                        {...register('bio')}
                        placeholder="Clubs, competitions, or learning preferences..."
                        className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-700 focus:outline-none resize-none"
                      />
                      {errors.bio && (
                        <p className="mt-1 text-xs text-red-700">{errors.bio.message}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
                      <Button
                        type="button"
                        size="sm"
                        variant="plain"
                        color="neutral"
                        onClick={handleCancelEditInfo}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        startDecorator={<Save className="h-3.5 w-3.5" />}
                      >
                        Save Changes
                      </Button>
                    </div>
                  </form>
                )}
              </div>

              {/* Read-Only Official School Record */}
              <div className="rounded-lg border border-neutral-200 bg-neutral-50/60">
                <div className="flex items-center justify-between gap-2 border-b border-neutral-200/70 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Lock className="h-3.5 w-3.5 text-neutral-500" />
                    <h3 className="text-sm font-semibold text-neutral-900">
                      Official School Record
                    </h3>
                  </div>
                  <StatusBadge label="Read-Only" tone="neutral" />
                </div>

                <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-3.5 text-sm">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                      Student ID
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-neutral-900">
                      {student.studentId}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                      Class Adviser
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-neutral-900">
                      {student.adviser}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                      Official GWA
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-red-700">
                      {gwa} / 100
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                      Institutional Email
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-neutral-800 break-all">
                      {student.email}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                      Campus
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-neutral-800 truncate">
                      {student.school}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: UNCRAMPED COLLEGE & CAREER PATHWAYS */}
          {activeTab === 'pathways' && (
            <div className="rounded-lg border border-neutral-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-4 py-3.5">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-900">
                    College &amp; Career Pathway Preferences
                  </h3>
                  <p className="mt-0.5 text-[11px] text-neutral-500">
                    Counselor reference only — never used as an AI recommendation model input.
                  </p>
                </div>
                {!isEditingPathways && (
                  <Button
                    size="sm"
                    variant="outlined"
                    color="neutral"
                    startDecorator={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => setIsEditingPathways(true)}
                  >
                    Edit Pathways
                  </Button>
                )}
              </div>

              {/* VIEW MODE: Clean, spacious summary (zero wall of cards!) */}
              {!isEditingPathways ? (
                <div className="p-5 space-y-5">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mb-2.5">
                      Selected Career &amp; College Fields
                    </p>
                    {isUndecided ? (
                      <div className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
                        Currently marked as Undecided — open to exploratory counseling
                      </div>
                    ) : selectedPathwayObjects.length === 0 ? (
                      <p className="text-sm text-neutral-400 italic">
                        No career pathways selected yet. Click Edit Pathways to choose.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {selectedPathwayObjects.map((opt) => {
                          const isPrimary = primaryId === opt.id;
                          return (
                            <span
                              key={opt.id}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
                                isPrimary
                                  ? 'border-red-300 bg-red-50 text-red-800'
                                  : 'border-neutral-200 bg-neutral-50 text-neutral-800'
                              }`}
                            >
                              {isPrimary && (
                                <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                              )}
                              {opt.name}
                              {isPrimary && (
                                <span className="ml-0.5 text-[10px] font-semibold uppercase text-red-700">
                                  Primary
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-neutral-100">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mb-1.5">
                      Counseling Reflection Note
                    </p>
                    <p className="text-sm text-neutral-700 leading-relaxed">
                      {reflection.trim() || (
                        <span className="text-neutral-400 italic">
                          No reflection note recorded yet.
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                /* EDIT MODE: Clean 2-column airy pill selector with search */
                <div className="p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={pathwaySearch}
                        onChange={(e) => setPathwaySearch(e.target.value)}
                        placeholder="Search pathways..."
                        className="h-9 w-full rounded-md border border-neutral-300 bg-white pl-8 pr-3 text-xs text-neutral-900 focus:border-red-700 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center h-9 rounded-md border border-neutral-200 bg-neutral-50 px-3">
                      <Checkbox
                        size="sm"
                        label="I am Undecided"
                        checked={isUndecided}
                        onChange={(e) => handleToggleUndecided(e.target.checked)}
                        sx={{ fontSize: '0.75rem', fontWeight: 500 }}
                      />
                    </div>
                  </div>

                  <div className="max-h-56 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredPathways.map((opt) => {
                      const isSelected = !isUndecided && selectedIds.includes(opt.id);
                      const isPrimary = !isUndecided && primaryId === opt.id;
                      return (
                        <div
                          key={opt.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => togglePathway(opt.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              togglePathway(opt.id);
                            }
                          }}
                          className={`flex items-center justify-between gap-2.5 cursor-pointer rounded-lg border px-3 py-2.5 transition-colors ${
                            isSelected
                              ? 'border-red-700 bg-red-50/70'
                              : 'border-neutral-200 bg-white hover:bg-neutral-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-neutral-900 truncate">
                              {opt.name}
                            </p>
                            <p className="text-[11px] text-neutral-500 truncate">
                              {opt.category}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isSelected && !isPrimary && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPrimaryId(opt.id);
                                }}
                                title="Set as primary pathway"
                                className="rounded px-1.5 py-0.5 text-[10px] font-medium text-red-700 hover:bg-red-100"
                              >
                                Primary
                              </button>
                            )}
                            {isPrimary && (
                              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                            )}
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded border ${
                                isSelected
                                  ? 'border-red-700 bg-red-700 text-white'
                                  : 'border-neutral-300 bg-white'
                              }`}
                            >
                              {isSelected && <Check className="h-3 w-3" />}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Counseling Reflection Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={reflection}
                      onChange={(e) => setReflection(e.target.value)}
                      placeholder="Any career goals or questions to discuss with your counselor..."
                      className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
                    <Button
                      type="button"
                      size="sm"
                      variant="plain"
                      color="neutral"
                      onClick={handleCancelEditPathways}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      startDecorator={<Save className="h-3.5 w-3.5" />}
                      onClick={handleSavePathways}
                    >
                      Save Pathways
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </ModalDialog>
    </Modal>
  );
};
