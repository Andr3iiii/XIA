import React, { useMemo, useState } from 'react';
import Button from '@mui/joy/Button';
import { Download, Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import type { StudentNotification, StudentRecord } from '@/types';
import { calculateAcademicGWA } from '@/utils/scoring/assessmentScoring';
import {
  buildOfficialReportNotification,
  downloadOfficialReportsHtml,
} from '@/utils/reports/officialReportExporter';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { TablePagination, useTablePagination } from '@/components/tables/TablePagination';
import { RecommendationReportModal } from '@/components/recommendation/RecommendationReportModal';

export const CounselorReportsPage: React.FC = () => {
  const { user } = useAuth();
  const { students } = useDemoData();
  const { notify } = useNotification();

  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [previewTarget, setPreviewTarget] = useState<{
    student: StudentRecord;
    notification: StudentNotification;
  } | null>(null);

  const counselorName = user?.fullName ?? 'Dr. Elena Cruz, RGC';

  const reportableEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .map((student) => ({
        student,
        notification: buildOfficialReportNotification(student, counselorName),
      }))
      .filter(
        (
          item
        ): item is { student: StudentRecord; notification: StudentNotification } =>
          item.notification !== null
      )
      .filter(({ student }) =>
        sectionFilter === 'all' ? true : student.section === sectionFilter
      )
      .filter(({ student }) =>
        q
          ? student.fullName.toLowerCase().includes(q) ||
            student.studentId.toLowerCase().includes(q)
          : true
      );
  }, [students, counselorName, search, sectionFilter]);

  const pagination = useTablePagination(reportableEntries, 10);

  const handleExportSingle = (student: StudentRecord, notification: StudentNotification) => {
    downloadOfficialReportsHtml(
      [{ student, notification }],
      `SHS-Strand-Report-${student.studentId}.html`,
      `SHS Strand Recommendation Report — ${student.fullName}`
    );
    notify('Official report exported', {
      description: `Downloaded formatted report for ${student.fullName} (same format as student notification).`,
      variant: 'success',
    });
  };

  const handleExportAll = () => {
    if (reportableEntries.length === 0) return;
    downloadOfficialReportsHtml(
      reportableEntries,
      'SHS-Strand-Recommendation-Reports-Cohort.html',
      'Official SHS Strand Recommendation Reports — Cohort Export'
    );
    notify(`Exported ${reportableEntries.length} official report(s)`, {
      description:
        'Downloaded multi-page report file matching the exact student notification report layout.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Guidance Reports"
        description="Preview and export official SHS Strand Recommendation Reports using the exact same format delivered to student notifications."
        breadcrumbs={[
          { label: 'Counselor Portal', to: '/counselor/dashboard' },
          { label: 'Reports' },
        ]}
        actions={
          <Button
            size="sm"
            disabled={reportableEntries.length === 0}
            startDecorator={<Download className="h-4 w-4" />}
            onClick={handleExportAll}
          >
            Export All Reports ({reportableEntries.length})
          </Button>
        }
      />

      <SectionCard noPadding>
        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-neutral-50/50 px-5 py-3.5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or ID..."
              className="h-9 w-full rounded-md border border-neutral-300 bg-white pl-9 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-red-700 focus:outline-none"
            />
          </div>

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 focus:border-red-700 focus:outline-none"
          >
            <option value="all">All Sections</option>
            <option value="Einstein">Einstein</option>
            <option value="Newton">Newton</option>
            <option value="Rizal">Rizal</option>
          </select>
        </div>

        {reportableEntries.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No completed student reports available yet"
              description="Once students complete both their Aptitude and Career Interest assessments, their formatted Official Strand Recommendation Reports will appear here ready for preview and export."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th className="w-[26%] px-5 py-3.5">Student</th>
                  <th className="w-[10%] px-4 py-3.5 text-right">GWA</th>
                  <th className="w-[22%] px-4 py-3.5">Recommended Strand</th>
                  <th className="w-[18%] px-4 py-3.5">Status</th>
                  <th className="w-[24%] px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {pagination.paginatedItems.map(({ student, notification }) => {
                  const isSent = (student.notifications?.length ?? 0) > 0;
                  return (
                    <tr key={student.studentId} className="hover:bg-red-50/30 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-neutral-900">{student.fullName}</p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          <span className="font-mono">{student.studentId}</span> • {student.section}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-neutral-900">
                        {calculateAcademicGWA(student.academics)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          label={`${notification.recommendedShortName} • ${notification.demoAlignmentScore}%`}
                          tone="primary"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          label={isSent ? 'Sent to Student' : 'Ready to Export'}
                          tone={isSent ? 'success' : 'neutral'}
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewTarget({ student, notification })}
                            className="rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800 transition-colors"
                          >
                            Preview
                          </button>
                          <Button
                            size="sm"
                            onClick={() => handleExportSingle(student, notification)}
                          >
                            Export Report
                          </Button>
                        </div>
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
      </SectionCard>

      {/* Identical Official Notification Report Preview Modal */}
      {previewTarget && (
        <RecommendationReportModal
          open={Boolean(previewTarget)}
          onClose={() => setPreviewTarget(null)}
          notification={previewTarget.notification}
          student={previewTarget.student}
        />
      )}
    </div>
  );
};
