import type { StudentNotification, StudentRecord } from '@/types';
import { generateMockRecommendation } from '@/utils/recommendations/mockRecommendationEngine';
import { calculateAcademicGWA } from '@/utils/scoring/assessmentScoring';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Builds the exact same StudentNotification report payload shown in the Student
 * Notification Report Modal. Reuses the released notification if one exists.
 */
export function buildOfficialReportNotification(
  student: StudentRecord,
  fallbackCounselorName: string = 'Dr. Elena Cruz, RGC'
): StudentNotification | null {
  if (student.notifications && student.notifications.length > 0) {
    return student.notifications[0];
  }

  const report = generateMockRecommendation(student);
  if (!report.isCompleteProfile) {
    return null;
  }

  const top = report.rankedStrands[0];
  const topPositives = top.factors.filter((f) => f.direction === 'positive').slice(0, 3);
  const highlights =
    topPositives.length > 0
      ? topPositives.map((f) => `${f.featureName} (${f.featureValue}) — ${f.rationale}`)
      : top.factors.slice(0, 2).map((f) => `${f.featureName} (${f.featureValue})`);

  const simpleReason =
    topPositives.length >= 2
      ? `${top.shortName} is recommended for you based on your strengths in ${topPositives[0].featureName.toLowerCase()} and ${topPositives[1].featureName.toLowerCase()}, along with your overall Grade 10 assessment profile.`
      : `${top.shortName} is recommended for you based on your combined Grade 10 academic record and profiling assessment scores.`;

  const latestNote = student.counselorNotes[0];

  return {
    id: `report-preview-${student.studentId}`,
    studentId: student.studentId,
    title: 'Official SHS Strand Recommendation Report',
    sentBy: latestNote?.counselorName ?? fallbackCounselorName,
    sentAt: latestNote?.createdAt ?? report.generatedAt,
    read: true,
    recommendedStrandCode: top.strandCode,
    recommendedStrandName: top.strandName,
    recommendedShortName: top.shortName,
    track: top.track,
    demoAlignmentScore: top.demoAlignmentScore,
    secondaryStrands: report.rankedStrands.slice(1, 3).map((alt) => ({
      shortName: alt.shortName,
      strandName: alt.strandName,
      score: alt.demoAlignmentScore,
    })),
    simpleReason,
    keyHighlights: highlights,
    counselorMessage:
      latestNote?.summary ||
      'Your Guidance Counselor has reviewed your Grade 10 profile and prepared your Senior High School strand recommendation report. Please review this with your parents and bring any questions to our consultation.',
  };
}

function renderSingleReportCardHtml(
  student: StudentRecord,
  notification: StudentNotification
): string {
  const gwa = calculateAcademicGWA(student.academics);
  const issuedDate = new Date(notification.sentAt).toLocaleDateString();

  const highlightsHtml = notification.keyHighlights
    .map(
      (point) => `
      <li class="highlight-item">
        <span class="check-dot">&#10003;</span>
        <span>${escapeHtml(point)}</span>
      </li>`
    )
    .join('');

  const secondaryHtml = notification.secondaryStrands
    .map(
      (alt, i) => `
      <div class="alt-card">
        <div class="alt-text">
          <div class="alt-title">#${i + 2} ${escapeHtml(alt.shortName)}</div>
          <div class="alt-sub">${escapeHtml(alt.strandName)}</div>
        </div>
        <div class="alt-score">${alt.score}%</div>
      </div>`
    )
    .join('');

  return `
  <article class="report-sheet">
    <div class="report-header">
      <div class="header-kicker">GUIDANCE &amp; COUNSELING OFFICE</div>
      <h1 class="header-title">Senior High School Strand Recommendation Report</h1>
      <div class="header-sub">${escapeHtml(student.school)} &bull; SY ${escapeHtml(student.academicYear)}</div>
    </div>

    <div class="report-body">
      <div class="meta-grid">
        <div>
          <div class="meta-label">STUDENT NAME</div>
          <div class="meta-val bold">${escapeHtml(student.fullName)}</div>
        </div>
        <div>
          <div class="meta-label">STUDENT ID</div>
          <div class="meta-val mono">${escapeHtml(student.studentId)}</div>
        </div>
        <div>
          <div class="meta-label">GRADE &amp; SECTION</div>
          <div class="meta-val">${escapeHtml(student.gradeLevel)} &mdash; ${escapeHtml(student.section)}</div>
        </div>
        <div>
          <div class="meta-label">ACADEMIC GWA</div>
          <div class="meta-val mono crimson">${gwa} / 100</div>
        </div>
      </div>

      <div class="hero-card">
        <div class="hero-left">
          <div class="hero-badges">
            <span class="badge-primary">Recommended Strand</span>
            <span class="track-label">${escapeHtml(notification.track)}</span>
          </div>
          <h2 class="hero-strand">${escapeHtml(notification.recommendedShortName)} &mdash; ${escapeHtml(notification.recommendedStrandName)}</h2>
        </div>
        <div class="score-box">
          <div class="score-label">ALIGNMENT INDEX</div>
          <div class="score-val">${notification.demoAlignmentScore}%</div>
        </div>
      </div>

      <div class="section">
        <div class="section-heading">WHY THIS STRAND IS RECOMMENDED FOR YOU</div>
        <p class="reason-text">${escapeHtml(notification.simpleReason)}</p>
        ${highlightsHtml ? `<ul class="highlights-list">${highlightsHtml}</ul>` : ''}
      </div>

      ${
        secondaryHtml
          ? `<div class="section">
              <div class="section-heading">OTHER SUITABLE STRANDS YOU MAY CONSIDER</div>
              <div class="alt-grid">${secondaryHtml}</div>
            </div>`
          : ''
      }

      <div class="counselor-box">
        <div class="counselor-head">
          <span class="counselor-from">Message from ${escapeHtml(notification.sentBy)}</span>
          <span class="counselor-date">Issued ${escapeHtml(issuedDate)}</span>
        </div>
        <p class="counselor-msg">${escapeHtml(notification.counselorMessage)}</p>
      </div>

      <p class="disclaimer">
        Prototype Recommendation &mdash; Demo Logic. This report serves as a decision support guide for Senior High School planning and does not replace final student and parent consultation with the Guidance Office.
      </p>
    </div>
  </article>`;
}

export function buildOfficialReportsDocumentHtml(
  entries: { student: StudentRecord; notification: StudentNotification }[],
  documentTitle: string
): string {
  const sheets = entries
    .map(({ student, notification }) => renderSingleReportCardHtml(student, notification))
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(documentTitle)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 16px;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f6f7f9;
      color: #171717;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .report-sheet {
      max-width: 720px;
      margin: 0 auto 28px auto;
      background: #ffffff;
      border: 1px solid #e4e4e7;
      border-radius: 12px;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
    }
    .report-sheet:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .report-header {
      background: #b91c1c;
      color: #ffffff;
      padding: 22px 26px;
    }
    .header-kicker {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.09em;
      color: #fee2e2;
    }
    .header-title {
      margin: 4px 0 0 0;
      font-size: 19px;
      font-weight: 700;
      line-height: 1.3;
    }
    .header-sub {
      margin-top: 4px;
      font-size: 12px;
      color: #fecaca;
    }
    .report-body {
      padding: 22px 26px 26px 26px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      border: 1px solid #e5e7eb;
      background: #fafafa;
      border-radius: 8px;
      padding: 12px 16px;
      margin-bottom: 18px;
    }
    .meta-label {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.06em;
      color: #737373;
    }
    .meta-val {
      margin-top: 3px;
      font-size: 12.5px;
      color: #171717;
    }
    .meta-val.bold { font-weight: 600; }
    .meta-val.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .meta-val.crimson { color: #b91c1c; font-weight: 700; }
    .hero-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      border: 2px solid #fecaca;
      background: #fef2f2;
      border-radius: 12px;
      padding: 18px 20px;
      margin-bottom: 20px;
    }
    .hero-badges {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .badge-primary {
      background: #b91c1c;
      color: #ffffff;
      font-size: 11px;
      font-weight: 600;
      padding: 3px 9px;
      border-radius: 6px;
    }
    .track-label {
      font-size: 12px;
      font-weight: 500;
      color: #525252;
    }
    .hero-strand {
      margin: 8px 0 0 0;
      font-size: 20px;
      font-weight: 700;
      color: #171717;
    }
    .score-box {
      flex-shrink: 0;
      border: 1px solid #fecaca;
      background: #ffffff;
      border-radius: 8px;
      padding: 10px 16px;
      text-align: center;
    }
    .score-label {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.06em;
      color: #737373;
    }
    .score-val {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 24px;
      font-weight: 700;
      color: #b91c1c;
      margin-top: 2px;
    }
    .section { margin-bottom: 18px; }
    .section-heading {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.07em;
      color: #737373;
      margin-bottom: 8px;
    }
    .reason-text {
      margin: 0 0 10px 0;
      font-size: 13.5px;
      line-height: 1.6;
      color: #404040;
    }
    .highlights-list {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .highlight-item {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 13px;
      line-height: 1.5;
      color: #404040;
      margin-bottom: 6px;
    }
    .check-dot {
      color: #b91c1c;
      font-weight: 700;
      flex-shrink: 0;
    }
    .alt-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .alt-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      border: 1px solid #e5e7eb;
      background: #fafafa;
      border-radius: 8px;
      padding: 10px 14px;
    }
    .alt-title { font-size: 12.5px; font-weight: 600; color: #171717; }
    .alt-sub { font-size: 11px; color: #737373; margin-top: 2px; }
    .alt-score {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
      font-weight: 600;
      color: #404040;
    }
    .counselor-box {
      border: 1px solid #fde68a;
      background: #fffbeb;
      border-radius: 8px;
      padding: 14px 16px;
      margin-bottom: 16px;
    }
    .counselor-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }
    .counselor-from { font-size: 12px; font-weight: 600; color: #78350f; }
    .counselor-date {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      color: #92400e;
    }
    .counselor-msg {
      margin: 0;
      font-size: 13px;
      line-height: 1.55;
      color: #404040;
    }
    .disclaimer {
      margin: 0;
      padding-top: 12px;
      border-top: 1px solid #f3f4f6;
      font-size: 11px;
      line-height: 1.5;
      color: #a3a3a3;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .report-sheet { border: none; border-radius: 0; margin: 0; max-width: none; }
    }
  </style>
</head>
<body>
  ${sheets}
</body>
</html>`;
}

export function downloadOfficialReportsHtml(
  entries: { student: StudentRecord; notification: StudentNotification }[],
  filename: string,
  title: string
): void {
  const html = buildOfficialReportsDocumentHtml(entries, title);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
