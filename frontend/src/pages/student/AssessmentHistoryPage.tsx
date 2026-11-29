import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  History,
  MessageSquareText,
} from 'lucide-react';
import { useCurrentStudent } from '@/hooks/useCurrentStudent';
import type { AssessmentHistoryItem } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { getConsultationBadge, StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';

type HistoryFilter = 'all' | AssessmentHistoryItem['type'];

const TYPE_META: Record<AssessmentHistoryItem['type'], { label: string }> = {
  aptitude: { label: 'Aptitude' },
  interest: { label: 'Interest' },
  pathway: { label: 'Pathway' },
  recommendation: { label: 'Recommendation' },
};

export const AssessmentHistoryPage: React.FC = () => {
  const student = useCurrentStudent();
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const filteredHistory = useMemo(() => {
    if (!student) return [];
    if (filter === 'all') return student.history;
    return student.history.filter((h) => h.type === filter);
  }, [student, filter]);

  const pagination = useTablePagination(filteredHistory, 10);

  if (!student) return null;

  const latestNote = student.counselorNotes[0];
  const consultationLabel =
    student.consultationStatus === 'completed'
      ? 'Reviewed'
      : student.consultationStatus === 'scheduled'
      ? 'Scheduled'
      : student.consultationStatus === 'needs_followup'
      ? 'Follow-Up'
      : 'Pending';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assessment History"
        description="Chronological record of your assessment completions, pathway updates, and guidance consultation notes."
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/dashboard' },
          { label: 'Assessment History' },
        ]}
      />

      {/* Top 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Recorded Milestones"
          value={student.history.length}
          subtext={`SY ${student.academicYear}`}
          icon={<History className="h-4 w-4" />}
          accent="slate"
        />
        <StatCard
          label="Latest Aptitude Score"
          value={
            student.aptitudeResult
              ? `${student.aptitudeResult.overallPercentage}%`
              : 'Not Taken'
          }
          subtext={
            student.aptitudeResult
              ? `${student.aptitudeResult.rawScore} of ${student.aptitudeResult.totalQuestions} correct`
              : 'Pending completion'
          }
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="red"
        />
        <StatCard
          label="Guidance Consultation"
          value={consultationLabel}
          subtext={
            latestNote?.followUpDate
              ? `Next session: ${latestNote.followUpDate}`
              : `${student.counselorNotes.length} counselor note(s)`
          }
          icon={<MessageSquareText className="h-4 w-4" />}
          accent="amber"
        />
      </div>

      {/* Main 2-Column Aligned Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Milestone Activity Table */}
        <section className="lg:col-span-8 rounded-lg border border-neutral-200 bg-white overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900">
                Completed & Updated Milestones
              </h2>
              <p className="text-xs text-neutral-500">
                Showing {filteredHistory.length} of {student.history.length} recorded event(s)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'aptitude', label: 'Aptitude' },
                  { key: 'pathway', label: 'Pathway' },
                  { key: 'recommendation', label: 'Results' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    filter === tab.key
                      ? 'bg-red-700 text-white'
                      : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<History className="h-5 w-5" />}
                title="No matching history records"
                description="No milestones match the selected filter yet."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
                <table className="w-full table-fixed text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    <th className="w-[30%] px-5 py-3">Milestone</th>
                    <th className="w-[34%] px-4 py-3">Summary</th>
                    <th className="w-[20%] px-4 py-3">Date</th>
                    <th className="w-[16%] px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-sm">
                  {pagination.paginatedItems.map((item) => {
                    const meta = TYPE_META[item.type];
                    return (
                      <tr key={item.id} className="hover:bg-neutral-50/70 transition-colors">
                        <td className="px-5 py-3.5">
                          <p className="text-sm font-medium text-neutral-900 leading-snug">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-neutral-500">{meta.label}</p>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-neutral-700">
                          {item.summaryMetric}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-neutral-500 tabular-nums">
                          {new Date(item.completedAt).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <StatusBadge
                            label={item.status}
                            tone={item.status === 'Completed' ? 'success' : 'primary'}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <TablePagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
          />
        </section>

        {/* Right: Guidance Consultation Notes */}
        <section className="lg:col-span-4 rounded-lg border border-neutral-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900">
                Counseling Reviews
              </h2>
              <p className="text-xs text-neutral-500">Guidance office feedback</p>
            </div>
            {getConsultationBadge(student.consultationStatus)}
          </div>

          <div className="p-5">
            {student.counselorNotes.length === 0 ? (
              <div className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50/60 p-5 text-center">
                <MessageSquareText className="h-5 w-5 text-neutral-400 mx-auto mb-2" />
                <p className="text-xs font-medium text-neutral-700">No consultation notes yet</p>
                <p className="mt-1 text-[11px] text-neutral-500">
                  Notes added by your guidance counselor will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {student.counselorNotes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-neutral-900">
                          {note.counselorName}
                        </p>
                        <p className="text-[11px] font-mono text-neutral-500">
                          {new Date(note.createdAt).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                      {getConsultationBadge(note.status)}
                    </div>

                    <p className="text-xs text-neutral-700 leading-relaxed">{note.summary}</p>

                    {(note.followUpDate || note.discussedStrands.length > 0) && (
                      <div className="pt-2 border-t border-neutral-200/70 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {note.discussedStrands.map((code) => (
                            <span
                              key={code}
                              className="rounded bg-white border border-neutral-200 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-700"
                            >
                              {code}
                            </span>
                          ))}
                        </div>
                        {note.followUpDate && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                            <Calendar className="h-3 w-3" />
                            {note.followUpDate}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
