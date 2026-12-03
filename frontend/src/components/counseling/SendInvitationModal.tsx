import React, { useEffect, useState } from 'react';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import DialogTitle from '@mui/joy/DialogTitle';
import DialogContent from '@mui/joy/DialogContent';
import DialogActions from '@mui/joy/DialogActions';
import Button from '@mui/joy/Button';
import { Calendar, Mail } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { toLocalDateString } from '@/utils/schedule/scheduleHelpers';
import type { StudentRecord } from '@/types';

interface SendInvitationModalProps {
  open: boolean;
  onClose: () => void;
  targetStudents: StudentRecord[];
  defaultVenue?: string;
}

function buildDefaultLetter(targetStudents: StudentRecord[], counselorName: string): string {
  const greeting =
    targetStudents.length === 1
      ? `Dear ${targetStudents[0].fullName},`
      : 'Dear Grade 10 Student,';
  return `${greeting}\n\nYou are invited to a 1-on-1 Senior High School Strand Guidance Interview at the Guidance & Counseling Office. During our session, we will review your Grade 10 academic profile, aptitude and career interest results, and explore the SHS strands that best match your strengths and goals.\n\nPlease arrive on time and bring any questions you or your parents may have.\n\nWarm regards,\n${counselorName}`;
}

export const SendInvitationModal: React.FC<SendInvitationModalProps> = ({
  open,
  onClose,
  targetStudents,
  defaultVenue = 'Guidance Office — Consultation Room 1',
}) => {
  const { user } = useAuth();
  const { sendInterviewInvitation } = useDemoData();
  const { notify } = useNotification();
  const counselorName = user?.fullName ?? 'Dr. Elena Cruz, RGC';

  const [date, setDate] = useState(() => toLocalDateString(new Date()));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('09:30');
  const [venue, setVenue] = useState(defaultVenue);
  const [letter, setLetter] = useState('');

  useEffect(() => {
    if (open) {
      setDate(toLocalDateString(new Date()));
      setStartTime('09:00');
      setEndTime('09:30');
      setVenue(defaultVenue);
      setLetter(buildDefaultLetter(targetStudents, counselorName));
    }
  }, [open, targetStudents, counselorName, defaultVenue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (targetStudents.length === 0 || !letter.trim()) return;
    const { sentCount } = sendInterviewInvitation({
      studentIds: targetStudents.map((s) => s.studentId),
      targetMode: targetStudents.length > 1 ? 'individual' : 'individual',
      counselorName,
      invitationLetter: letter.trim(),
      date,
      startTime,
      endTime,
      venue: venue.trim() || defaultVenue,
    });
    notify(`1-on-1 Interview Invitation sent to ${sentCount} student(s)`, {
      description: `Scheduled on ${date} (${startTime}–${endTime}) and added to the Schedule Calendar.`,
      variant: 'success',
    });
    onClose();
  };

  const handleModalClose = (_event: unknown, reason?: string) => {
    if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
    onClose();
  };

  return (
    <Modal open={open} onClose={handleModalClose}>
      <ModalDialog variant="outlined" sx={{ maxWidth: 580, width: '94%', maxHeight: '90vh', overflow: 'auto' }}>
        <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600 }}>
          <span className="inline-flex items-center gap-2">
            <Mail className="h-4 w-4 text-red-700" />
            Send 1-on-1 Interview Invitation
          </span>
        </DialogTitle>
        <DialogContent>
          <form id="send-invitation-form" onSubmit={handleSubmit} className="space-y-4 pt-1">
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs">
              <p className="font-semibold text-neutral-800">
                Recipient(s):{' '}
                <span className="text-red-700">
                  {targetStudents.length === 1
                    ? `${targetStudents[0].fullName} (${targetStudents[0].studentId} • ${targetStudents[0].section})`
                    : `${targetStudents.length} selected student(s)`}
                </span>
              </p>
              <p className="mt-0.5 text-neutral-500">
                This invitation letter and schedule will appear in the student&apos;s Notifications bell and on the Schedule Calendar.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Interview Date *
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-xs text-neutral-900 focus:border-red-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Start Time *
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-xs text-neutral-900 focus:border-red-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  End Time *
                </label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 text-xs text-neutral-900 focus:border-red-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Venue / Room *
              </label>
              <input
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g., Guidance Office — Consultation Room 1"
                className="h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-xs sm:text-sm text-neutral-900 focus:border-red-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                1-on-1 Interview Invitation Letter *
              </label>
              <textarea
                rows={7}
                required
                value={letter}
                onChange={(e) => setLetter(e.target.value)}
                placeholder="Write your personalized 1-on-1 counseling invitation letter..."
                className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-xs sm:text-sm text-neutral-900 leading-relaxed focus:border-red-700 focus:outline-none"
              />
            </div>
          </form>
        </DialogContent>
        <DialogActions>
          <Button
            type="submit"
            form="send-invitation-form"
            size="sm"
            disabled={targetStudents.length === 0 || !letter.trim()}
            startDecorator={<Calendar className="h-3.5 w-3.5" />}
          >
            Send Invitation &amp; Save Schedule
          </Button>
          <Button variant="plain" color="neutral" size="sm" onClick={onClose}>
            Back
          </Button>
        </DialogActions>
      </ModalDialog>
    </Modal>
  );
};
