import React from 'react';
import Button from '@mui/joy/Button';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useDemoData } from '@/context/DemoDataContext';
import { useNotification } from '@/context/NotificationContext';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import { calculateAcademicGWA } from '@/utils/scoring/assessmentScoring';
import { PageHeader } from '@/components/ui/PageHeader';
import { SectionCard } from '@/components/ui/SectionCard';
import { PrototypeNotice } from '@/components/common/PrototypeNotice';

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join(
    '\n'
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export const CounselorReportsPage: React.FC = () => {
  const { students } = useDemoData();
  const { notify } = useNotification();

  const exportStrandSummary = () => {
    const headers = [
      'Student ID',
      'Full Name',
      'Section',
      'Academic Year',
      'GWA',
      'Aptitude %',
      'Top Demo Strand',
      'Demo Alignment Score',
      'Consultation Status',
    ];
    const rows = students.map((s) => {
      const rec = generateMockRecommendation(s);
      return [
        s.studentId,
        s.fullName,
        s.section,
        s.academicYear,
        String(calculateAcademicGWA(s.academics)),
        s.aptitudeResult ? `${s.aptitudeResult.overallPercentage}%` : 'Pending',
        rec.isCompleteProfile ? rec.rankedStrands[0].shortName : 'Incomplete',
        rec.isCompleteProfile ? `${rec.rankedStrands[0].demoAlignmentScore}%` : '—',
        s.consultationStatus,
      ];
    });
    downloadCsv('strandpath-demo-cohort-recommendations.csv', headers, rows);
    notify('CSV report exported', {
      description: 'Downloaded Phase 1 prototype cohort summary.',
      variant: 'success',
    });
  };

  const exportConsultationLog = () => {
    const headers = ['Student ID', 'Student Name', 'Consultation Status', 'Notes Count', 'Latest Note'];
    const rows = students.map((s) => [
      s.studentId,
      s.fullName,
      s.consultationStatus,
      String(s.counselorNotes.length),
      s.counselorNotes[0]?.summary ?? 'No notes recorded',
    ]);
    downloadCsv('strandpath-demo-counseling-log.csv', headers, rows);
    notify('Counseling log exported', {
      description: 'Downloaded consultation status and notes CSV.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Guidance Reports"
        description="Export structured CSV summaries from the centralized Phase 1 demo dataset for counseling meetings."
        breadcrumbs={[
          { label: 'Counselor Portal', to: '/counselor/dashboard' },
          { label: 'Reports' },
        ]}
      />

      <PrototypeNotice
        compact
        title="Demo Export Feature"
        message="Exported CSV files contain only fictional Phase 1 prototype records. Server-generated PDF dossier reports will be integrated in Phase 2/5."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <SectionCard
          title="Cohort Strand Alignment Roster (CSV)"
          subtitle="Includes student IDs, section, GWA, aptitude percentage, Rank #1 demo strand, and consultation status."
        >
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>{students.length} fictional student records</span>
            </div>
            <Button
              size="sm"
              startDecorator={<Download className="h-4 w-4" />}
              onClick={exportStrandSummary}
            >
              Export CSV
            </Button>
          </div>
        </SectionCard>

        <SectionCard
          title="Counseling Consultation Summary (CSV)"
          subtitle="Tracks pending, scheduled, follow-up, and completed consultations alongside latest counselor notes."
        >
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <FileSpreadsheet className="h-4 w-4 text-blue-600" />
              <span>Synchronized with live notes</span>
            </div>
            <Button
              size="sm"
              variant="outlined"
              startDecorator={<Download className="h-4 w-4" />}
              onClick={exportConsultationLog}
            >
              Export CSV
            </Button>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Print Current View"
        subtitle="Use browser print preview for hardcopy counseling briefs"
      >
        <Button
          size="sm"
          variant="soft"
          color="neutral"
          startDecorator={<Printer className="h-4 w-4" />}
          onClick={() => window.print()}
        >
          Open Print Dialog
        </Button>
      </SectionCard>
    </div>
  );
};
