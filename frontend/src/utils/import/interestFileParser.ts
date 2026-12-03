import * as XLSX from 'xlsx';
import type { InterestDomain, InterestQuestion, QuestionStatus } from '@/types';

export interface InterestImportRowError {
  rowNumber: number;
  message: string;
}

export interface InterestImportResult {
  questions: InterestQuestion[];
  errors: InterestImportRowError[];
  totalRows: number;
}

const DOMAIN_ALIASES: Record<string, InterestDomain> = {
  science_research: 'science_research',
  'science and research': 'science_research',
  'science & research': 'science_research',
  science: 'science_research',
  technology_computing: 'technology_computing',
  'technology and computing': 'technology_computing',
  'technology & computing': 'technology_computing',
  technology: 'technology_computing',
  computing: 'technology_computing',
  business_entrepreneurship: 'business_entrepreneurship',
  'business and entrepreneurship': 'business_entrepreneurship',
  'business & entrepreneurship': 'business_entrepreneurship',
  business: 'business_entrepreneurship',
  social_helping: 'social_helping',
  'social and helping': 'social_helping',
  'social & helping': 'social_helping',
  social: 'social_helping',
  communication_language: 'communication_language',
  'communication and language': 'communication_language',
  'communication & language': 'communication_language',
  communication: 'communication_language',
  creative_arts: 'creative_arts',
  'creative arts and design': 'creative_arts',
  'creative arts & design': 'creative_arts',
  creative: 'creative_arts',
  arts: 'creative_arts',
  practical_handson: 'practical_handson',
  'practical and hands-on': 'practical_handson',
  'practical & hands-on': 'practical_handson',
  practical: 'practical_handson',
};

function normalizeKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

function pickField(row: Record<string, string>, aliases: string[]): string {
  for (const key of aliases) {
    if (row[key] !== undefined && row[key].trim() !== '') {
      return row[key].trim();
    }
  }
  return '';
}

export async function parseInterestQuestionnaireFile(
  file: File
): Promise<InterestImportResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return { questions: [], errors: [{ rowNumber: 1, message: 'Workbook has no sheets.' }], totalRows: 0 };
  }

  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const questions: InterestQuestion[] = [];
  const errors: InterestImportRowError[] = [];
  const seenStatements = new Set<string>();

  rawRows.forEach((rawRow, idx) => {
    const rowNumber = idx + 2;
    const normalized: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawRow)) {
      normalized[normalizeKey(k)] = String(v ?? '').trim();
    }

    const rawDomain = pickField(normalized, ['interestdomain', 'domain', 'category']);
    const statement = pickField(normalized, ['statement', 'likertstatement', 'question', 'prompt', 'item']);
    const rawStatus = pickField(normalized, ['status']).toLowerCase();
    const id =
      pickField(normalized, ['itemid', 'questionid', 'id', 'code']) ||
      `int-imp-${String(idx + 1).padStart(3, '0')}`;

    const domain = DOMAIN_ALIASES[rawDomain.toLowerCase()];
    if (!domain) {
      errors.push({ rowNumber, message: `Invalid interest domain "${rawDomain || '(blank)'}".` });
      return;
    }

    if (statement.length < 5) {
      errors.push({ rowNumber, message: 'Likert statement is empty or too short.' });
      return;
    }

    const dedupeKey = statement.toLowerCase().replace(/\s+/g, ' ');
    if (seenStatements.has(dedupeKey)) {
      errors.push({ rowNumber, message: 'Duplicate interest statement detected.' });
      return;
    }
    seenStatements.add(dedupeKey);

    const status: QuestionStatus =
      rawStatus === 'draft' || rawStatus === 'archived' ? rawStatus : 'active';

    questions.push({
      id,
      domain,
      statement,
      status,
      version: 'v1.0-upload',
    });
  });

  return { questions, errors, totalRows: rawRows.length };
}

const SAMPLE_INTEREST_ROWS = [
  ['INT-001', 'Science and Research', 'Conduct laboratory experiments to test scientific hypotheses.', 'active'],
  ['INT-002', 'Technology and Computing', 'Write code, configure software, or troubleshoot computer systems.', 'active'],
  ['INT-003', 'Business and Entrepreneurship', 'Plan budgets, track finances, or organize a student enterprise.', 'active'],
  ['INT-004', 'Social and Helping', 'Mentor classmates, volunteer in community outreach, or support peers.', 'active'],
  ['INT-005', 'Communication and Language', 'Write articles, lead debates, or deliver persuasive speeches.', 'active'],
  ['INT-006', 'Creative Arts and Design', 'Create digital graphics, visual art, photography, or multimedia.', 'active'],
  ['INT-007', 'Practical and Hands-on', 'Build prototypes, repair tools, or engage in active field work.', 'active'],
];

export function downloadInterestCsvTemplate(): void {
  const headers = ['Item ID', 'Interest Domain', 'Likert Statement', 'Status'];
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const csv = [
    headers.map(escapeCsv).join(','),
    ...SAMPLE_INTEREST_ROWS.map((r) => r.map(escapeCsv).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'StrandPath_Career_Interest_Template.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadInterestExcelTemplate(): void {
  const headers = ['Item ID', 'Interest Domain', 'Likert Statement', 'Status'];
  const wsData = [headers, ...SAMPLE_INTEREST_ROWS];
  const ws = XLSX.utils.aoa_to_sheet(wsData);
  ws['!cols'] = [{ wch: 12 }, { wch: 30 }, { wch: 64 }, { wch: 12 }];

  const guide = XLSX.utils.aoa_to_sheet([
    ['StrandPath XAI — Career Interest Upload Guide'],
    ['Allowed Interest Domains (7 Canonical Domains):'],
    ['1. Science and Research'],
    ['2. Technology and Computing'],
    ['3. Business and Entrepreneurship'],
    ['4. Social and Helping'],
    ['5. Communication and Language'],
    ['6. Creative Arts and Design'],
    ['7. Practical and Hands-on'],
    [''],
    ['Response Scale: Students rate each statement from 1 (Not Interested) to 5 (Very Interested).'],
  ]);
  guide['!cols'] = [{ wch: 80 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Interest Statements');
  XLSX.utils.book_append_sheet(wb, guide, 'Instructions');
  XLSX.writeFile(wb, 'StrandPath_Career_Interest_Template.xlsx');
}
