import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useDemoData } from '@/context/DemoDataContext';
import { getOverallAssessmentStatus } from '@/utils/analytics/psychometricAnalytics';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import { calculateAcademicGWA } from '@/utils/scoring/assessmentScoring';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import {
  getAssessmentStatusBadge,
  getConsultationBadge,
  StatusBadge,
} from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { TablePagination } from '@/components/tables/TablePagination';

const PAGE_SIZE = 10;

export const StudentDirectoryPage: React.FC = () => {
  const { students } = useDemoData();

  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('2025-2026');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (yearFilter !== 'all' && s.academicYear !== yearFilter) return false;
      if (sectionFilter !== 'all' && s.section !== sectionFilter) return false;
      if (statusFilter !== 'all' && getOverallAssessmentStatus(s) !== statusFilter) {
        return false;
      }
      if (
        q &&
        !s.fullName.toLowerCase().includes(q) &&
        !s.studentId.toLowerCase().includes(q) &&
        !s.section.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [students, search, sectionFilter, statusFilter, yearFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Directory"
        description="Search, filter, and open individual Grade 10 student profiles for consultation and review."
        breadcrumbs={[
          { label: 'Counselor Portal', to: '/counselor/dashboard' },
          { label: 'Student Directory' },
        ]}
      />

      <SectionCard noPadding>
        {/* Spacious Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 bg-neutral-50/50 px-6 py-4">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="h-4 w-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search student name, ID, or section..."
              className="h-9 w-full rounded-md border border-neutral-300 bg-white pl-10 pr-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-red-600 focus:outline-none"
            />
          </div>

          <select
            value={yearFilter}
            onChange={(e) => {
              setYearFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 focus:border-red-600 focus:outline-none"
          >
            <option value="all">All Academic Years</option>
            <option value="2025-2026">SY 2025–2026</option>
            <option value="2024-2025">SY 2024–2025</option>
          </select>

          <select
            value={sectionFilter}
            onChange={(e) => {
              setSectionFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 focus:border-red-600 focus:outline-none"
          >
            <option value="all">All Sections</option>
            <option value="Einstein">Section Einstein</option>
            <option value="Newton">Section Newton</option>
            <option value="Rizal">Section Rizal</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 focus:border-red-600 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="in_progress">In Progress</option>
            <option value="not_started">Not Started</option>
          </select>
        </div>

        {pageItems.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No matching students found"
              description="Try clearing your search query or adjusting the section and status filters."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th className="w-[28%] px-5 py-3.5">Student</th>
                  <th className="w-[10%] px-4 py-3.5 text-right">GWA</th>
                  <th className="w-[16%] px-4 py-3.5">Assessment</th>
                  <th className="w-[18%] px-4 py-3.5">Top Demo Strand</th>
                  <th className="w-[14%] px-4 py-3.5">Consultation</th>
                  <th className="w-[14%] px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {pageItems.map((student) => {
                  const overall = getOverallAssessmentStatus(student);
                  const rec = generateMockRecommendation(student);
                  const gwa = calculateAcademicGWA(student.academics);
                  return (
                    <tr
                      key={student.studentId}
                      className="hover:bg-red-50/30 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-neutral-900 leading-snug">
                          {student.fullName}
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          <span className="font-mono">{student.studentId}</span> •{' '}
                          {student.section} ({student.academicYear})
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-neutral-900">
                        {gwa}
                      </td>
                      <td className="px-4 py-3.5">
                        {getAssessmentStatusBadge(overall)}
                      </td>
                      <td className="px-4 py-3.5">
                        {rec.isCompleteProfile ? (
                          <StatusBadge
                            label={`${rec.rankedStrands[0].shortName} • ${rec.rankedStrands[0].demoAlignmentScore}%`}
                            tone="primary"
                          />
                        ) : (
                          <span className="text-xs text-neutral-400">Pending</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {getConsultationBadge(student.consultationStatus)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/counselor/students/${student.studentId}`}
                          className="inline-flex items-center whitespace-nowrap rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800 transition-colors"
                        >
                          View Profile
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <TablePagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </SectionCard>
    </div>
  );
};
