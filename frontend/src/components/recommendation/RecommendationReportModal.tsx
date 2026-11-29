import React from 'react';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import Button from '@mui/joy/Button';
import {
  Award,
  CheckCircle2,
  Compass,
  Printer,
  UserCheck,
  X,
} from 'lucide-react';
import type { StudentNotification, StudentRecord } from '@/types';
import { calculateAcademicGWA } from '@/utils/scoring/assessmentScoring';

interface RecommendationReportModalProps {
  open: boolean;
  onClose: () => void;
  notification: StudentNotification | null;
  student: StudentRecord;
}

/**
 * Formatted Official Strand Recommendation Report Modal.
 * Opened when a student clicks a recommendation notification sent by their Guidance Counselor.
 */
export const RecommendationReportModal: React.FC<RecommendationReportModalProps> = ({
  open,
  onClose,
  notification,
  student,
}) => {
  if (!notification) return null;

  const gwa = calculateAcademicGWA(student.academics);

  return (
    <Modal open={open} onClose={onClose}>
      <ModalDialog
        variant="outlined"
        sx={{
          maxWidth: 680,
          width: '94%',
          maxHeight: '90vh',
          p: 0,
          overflow: 'hidden',
          borderRadius: '12px',
          bgcolor: '#ffffff',
          borderColor: '#e4e4e7',
        }}
      >
        {/* Institutional Crimson Report Header */}
        <div className="bg-red-700 px-6 py-5 text-white flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15 border border-white/20">
              <Compass className="h-5 w-5 text-amber-200" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-red-100">
                Guidance & Counseling Office
              </p>
              <h2 className="text-lg font-semibold leading-snug">
                Senior High School Strand Recommendation Report
              </h2>
              <p className="mt-0.5 text-xs text-red-100/90">
                {student.school} • SY {student.academicYear}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-red-100 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close report"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Report Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-5">
          {/* Student Metadata Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-xs">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                Student Name
              </p>
              <p className="mt-0.5 font-semibold text-neutral-900">{student.fullName}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                Student ID
              </p>
              <p className="mt-0.5 font-mono font-medium text-neutral-800">{student.studentId}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                Grade & Section
              </p>
              <p className="mt-0.5 font-medium text-neutral-800">
                {student.gradeLevel} — {student.section}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                Academic GWA
              </p>
              <p className="mt-0.5 font-mono font-semibold text-red-700">{gwa} / 100</p>
            </div>
          </div>

          {/* Primary Recommended Strand Card */}
          <div className="rounded-xl border-2 border-red-200 bg-red-50/50 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-red-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                    <Award className="h-3 w-3" />
                    Recommended Strand
                  </span>
                  <span className="text-xs font-medium text-neutral-600">
                    {notification.track}
                  </span>
                </div>
                <h3 className="mt-2 text-xl font-bold text-neutral-900">
                  {notification.recommendedShortName} — {notification.recommendedStrandName}
                </h3>
              </div>
              <div className="shrink-0 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  Alignment Index
                </p>
                <p className="font-mono text-2xl font-bold text-red-700 tabular-nums">
                  {notification.demoAlignmentScore}%
                </p>
              </div>
            </div>
          </div>

          {/* Simple Explanation — Why This Strand Is Recommended */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Why This Strand Is Recommended For You
            </h4>
            <p className="text-sm text-neutral-700 leading-relaxed">
              {notification.simpleReason}
            </p>

            {notification.keyHighlights.length > 0 && (
              <ul className="space-y-2 pt-1">
                {notification.keyHighlights.map((point, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-neutral-700"
                  >
                    <CheckCircle2 className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Secondary / Alternative Strands */}
          {notification.secondaryStrands.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Other Suitable Strands You May Consider
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {notification.secondaryStrands.map((alt, i) => (
                  <div
                    key={alt.shortName}
                    className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-neutral-900">
                        #{i + 2} {alt.shortName}
                      </p>
                      <p className="text-[11px] text-neutral-500 truncate">{alt.strandName}</p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-neutral-700 tabular-nums shrink-0">
                      {alt.score}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Guidance Counselor Personal Note */}
          <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <UserCheck className="h-3.5 w-3.5 text-amber-700" />
                Message from {notification.sentBy}
              </span>
              <span className="font-mono text-[11px] text-amber-800/80">
                Issued {new Date(notification.sentAt).toLocaleDateString()}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
              {notification.counselorMessage}
            </p>
          </div>

          {/* Prototype Disclaimer */}
          <p className="text-[11px] text-neutral-400 leading-relaxed border-t border-neutral-100 pt-3">
            Prototype Recommendation — Demo Logic (Phase 1). This report serves as a decision
            support guide for Senior High School planning and does not replace final student and
            parent consultation with the Guidance Office.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-6 py-3">
          <Button
            size="sm"
            variant="outlined"
            color="neutral"
            startDecorator={<Printer className="h-3.5 w-3.5" />}
            onClick={() => window.print()}
          >
            Print Report
          </Button>
          <Button size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </ModalDialog>
    </Modal>
  );
};
