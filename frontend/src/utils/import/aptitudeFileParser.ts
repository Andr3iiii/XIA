import * as XLSX from 'xlsx';
import type { AptitudeDomain, AptitudeQuestion, QuestionStatus } from '@/types';

export interface ParsedImportRowError {
  rowNumber: number;
  message: string;
}

export interface AptitudeImportResult {
  questions: AptitudeQuestion[];
  errors: ParsedImportRowError[];
  totalRows: number;
}

const DOMAIN_ALIASES: Record<string, AptitudeDomain> = {
  numerical: 'numerical',
  'numerical aptitude': 'numerical',
  math: 'numerical',
  logical: 'logical',
  'logical reasoning': 'logical',
  logic: 'logical',
  verbal: 'verbal',
  'verbal aptitude': 'verbal',
  analytical: 'analytical',
  'analytical reasoning': 'analytical',
  scientific: 'scientific',
  'scientific aptitude': 'scientific',
  science: 'scientific',
  technical: 'technical',
  'technical aptitude': 'technical',
  tech: 'technical',
};

const VALID_DIFFICULTIES: Record<string, AptitudeQuestion['difficulty']> = {
  foundational: 'foundational',
  easy: 'foundational',
  moderate: 'moderate',
  medium: 'moderate',
  challenging: 'challenging',
  hard: 'challenging',
};

const VALID_STATUSES: Record<string, QuestionStatus> = {
  active: 'active',
  draft: 'draft',
  archived: 'archived',
};

function normalizeHeader(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function getField(row: Record<string, string>, keys: string[]): string {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
}

/**
 * Validates and converts normalized spreadsheet rows into typed AptitudeQuestion items.
 */
export function parseAptitudeRows(
  rawRows: Record<string, unknown>[],
  versionLabel = 'v1.1-upload'
): AptitudeImportResult {
  const questions: AptitudeQuestion[] = [];
  const errors: ParsedImportRowError[] = [];
  const timestamp = Date.now().toString().slice(-5);

  rawRows.forEach((rawRow, index) => {
    const rowNumber = index + 2; // Row 1 is the header row
    const normalized: Record<string, string> = {};

    for (const [k, v] of Object.entries(rawRow)) {
      const nk = normalizeHeader(k);
      normalized[nk] = v === null || v === undefined ? '' : String(v).trim();
    }

    // Skip completely blank lines
    const hasAnyContent = Object.values(normalized).some((val) => val.length > 0);
    if (!hasAnyContent) return;

    const rawDomain = getField(normalized, [
      'aptitude_domain',
      'domain',
      'category',
    ]).toLowerCase();
    const domain = DOMAIN_ALIASES[rawDomain];
    if (!domain) {
      errors.push({
        rowNumber,
        message: `Invalid or missing Aptitude Domain "${rawDomain || '(empty)'}". Allowed: Numerical, Logical, Verbal, Analytical, Scientific, or Technical.`,
      });
      return;
    }

    const prompt = getField(normalized, [
      'question_prompt',
      'prompt',
      'question',
      'item',
    ]);
    if (!prompt) {
      errors.push({ rowNumber, message: 'Missing Question Prompt.' });
      return;
    }

    const optA = getField(normalized, ['choice_a', 'option_a', 'a']);
    const optB = getField(normalized, ['choice_b', 'option_b', 'b']);
    const optC = getField(normalized, ['choice_c', 'option_c', 'c']);
    const optD = getField(normalized, ['choice_d', 'option_d', 'd']);

    if (!optA || !optB || !optC || !optD) {
      errors.push({
        rowNumber,
        message: 'All four answer choices (Choice A, Choice B, Choice C, Choice D) are required.',
      });
      return;
    }

    const rawKey = getField(normalized, [
      'correct_answer',
      'correct_option',
      'answer',
      'answer_key',
      'key',
    ]).toLowerCase();

    if (!['a', 'b', 'c', 'd'].includes(rawKey)) {
      errors.push({
        rowNumber,
        message: `Invalid Correct Answer "${rawKey || '(empty)'}". Must be A, B, C, or D.`,
      });
      return;
    }

    const rawDiff = getField(normalized, ['difficulty', 'level']).toLowerCase();
    const difficulty = VALID_DIFFICULTIES[rawDiff] ?? 'moderate';

    const rawStatus = getField(normalized, ['status']).toLowerCase();
    const status = VALID_STATUSES[rawStatus] ?? 'active';

    const explicitId = getField(normalized, ['question_id', 'id', 'item_id']);
    const id = explicitId || `apt-imp-${domain.slice(0, 3)}-${timestamp}-${index + 1}`;
    const version = getField(normalized, ['version']) || versionLabel;

    questions.push({
      id,
      domain,
      prompt,
      options: [
        { id: 'a', label: 'A', text: optA },
        { id: 'b', label: 'B', text: optB },
        { id: 'c', label: 'C', text: optC },
        { id: 'd', label: 'D', text: optD },
      ],
      correctOptionId: rawKey,
      difficulty,
      status,
      version,
    });
  });

  return {
    questions,
    errors,
    totalRows: rawRows.length,
  };
}

/**
 * Parses an uploaded .csv, .xlsx, or .xls File in the browser via SheetJS.
 */
export async function parseAptitudeQuestionnaireFile(
  file: File
): Promise<AptitudeImportResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const targetSheetName =
    workbook.SheetNames.find((name) => name.toLowerCase().includes('question')) ??
    workbook.SheetNames[0];

  if (!targetSheetName) {
    return {
      questions: [],
      errors: [{ rowNumber: 1, message: 'The uploaded spreadsheet contains no sheets.' }],
      totalRows: 0,
    };
  }
  const sheet = workbook.Sheets[targetSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  return parseAptitudeRows(rows);
}

export const APTITUDE_TEMPLATE_HEADERS = [
  'Question ID',
  'Aptitude Domain',
  'Question Prompt',
  'Choice A',
  'Choice B',
  'Choice C',
  'Choice D',
  'Correct Answer',
  'Difficulty',
  'Status',
] as const;

export const APTITUDE_TEMPLATE_ROWS: Record<string, string>[] = [
  {
    'Question ID': 'APT-NUM-101',
    'Aptitude Domain': 'Numerical',
    'Question Prompt':
      'A student saves PHP 250 each week. How much will they have saved after 12 weeks?',
    'Choice A': 'PHP 2,500',
    'Choice B': 'PHP 2,750',
    'Choice C': 'PHP 3,000',
    'Choice D': 'PHP 3,250',
    'Correct Answer': 'C',
    Difficulty: 'Foundational',
    Status: 'Active',
  },
  {
    'Question ID': 'APT-LOG-102',
    'Aptitude Domain': 'Logical',
    'Question Prompt': 'Which number correctly completes the pattern: 3, 6, 12, 24, ...?',
    'Choice A': '36',
    'Choice B': '42',
    'Choice C': '48',
    'Choice D': '54',
    'Correct Answer': 'C',
    Difficulty: 'Foundational',
    Status: 'Active',
  },
  {
    'Question ID': 'APT-VER-103',
    'Aptitude Domain': 'Verbal',
    'Question Prompt':
      'Select the pair that shares the same relationship as AUTHOR : MANUSCRIPT.',
    'Choice A': 'Painter : Canvas',
    'Choice B': 'Composer : Symphony',
    'Choice C': 'Library : Shelf',
    'Choice D': 'Reader : Chapter',
    'Correct Answer': 'B',
    Difficulty: 'Moderate',
    Status: 'Active',
  },
  {
    'Question ID': 'APT-ANA-104',
    'Aptitude Domain': 'Analytical',
    'Question Prompt':
      'Club membership grew from 40 to 50 students in Semester 2. What was the percentage increase?',
    'Choice A': '10%',
    'Choice B': '20%',
    'Choice C': '25%',
    'Choice D': '30%',
    'Correct Answer': 'C',
    Difficulty: 'Moderate',
    Status: 'Active',
  },
  {
    'Question ID': 'APT-SCI-105',
    'Aptitude Domain': 'Scientific',
    'Question Prompt':
      'Which cell organelle is primarily responsible for producing cellular energy (ATP)?',
    'Choice A': 'Nucleus',
    'Choice B': 'Mitochondria',
    'Choice C': 'Ribosome',
    'Choice D': 'Golgi apparatus',
    'Correct Answer': 'B',
    Difficulty: 'Foundational',
    Status: 'Active',
  },
  {
    'Question ID': 'APT-TEC-106',
    'Aptitude Domain': 'Technical',
    'Question Prompt':
      'Which instrument is used to measure electrical resistance in a circuit?',
    'Choice A': 'Ammeter',
    'Choice B': 'Ohmmeter',
    'Choice C': 'Barometer',
    'Choice D': 'Anemometer',
    'Correct Answer': 'B',
    Difficulty: 'Moderate',
    Status: 'Active',
  },
];

const INSTRUCTIONS_ROWS = [
  ['StrandPath XAI — Aptitude Questionnaire Upload Guide', '', ''],
  ['', '', ''],
  ['Column Name', 'Required?', 'Allowed Values / Format'],
  ['Question ID', 'Optional', 'Unique code such as APT-NUM-101. Auto-generated if left blank.'],
  [
    'Aptitude Domain',
    'Required',
    'Numerical | Logical | Verbal | Analytical | Scientific | Technical',
  ],
  ['Question Prompt', 'Required', 'Full multiple-choice question text.'],
  ['Choice A', 'Required', 'Answer choice A text.'],
  ['Choice B', 'Required', 'Answer choice B text.'],
  ['Choice C', 'Required', 'Answer choice C text.'],
  ['Choice D', 'Required', 'Answer choice D text.'],
  ['Correct Answer', 'Required', 'Single letter: A, B, C, or D (case-insensitive).'],
  ['Difficulty', 'Optional', 'Foundational | Moderate | Challenging (defaults to Moderate).'],
  ['Status', 'Optional', 'Active | Draft | Archived (defaults to Active).'],
  ['', '', ''],
  ['Tips:', '', ''],
  ['1. Keep Row 1 column headers unchanged in the "Aptitude Questions" sheet.', '', ''],
  ['2. Replace the 6 sample rows with your official test items or add rows below them.', '', ''],
  ['3. Save as .xlsx or .csv and upload in Admin Portal > Aptitude Questions Bank.', '', ''],
];

function escapeCsvCell(value: string): string {
  const needsQuotes = /[",\r\n]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

/**
 * Generates a clean UTF-8 (with BOM) RFC-4180 CSV template so Excel opens it with proper columns & encoding.
 */
export function downloadAptitudeCsvTemplate(): void {
  const headerLine = APTITUDE_TEMPLATE_HEADERS.map(escapeCsvCell).join(',');
  const dataLines = APTITUDE_TEMPLATE_ROWS.map((row) =>
    APTITUDE_TEMPLATE_HEADERS.map((header) => escapeCsvCell(row[header] ?? '')).join(',')
  );
  // Prepend UTF-8 BOM (\uFEFF) so Microsoft Excel renders characters & columns cleanly
  const csvContent = '\uFEFF' + [headerLine, ...dataLines].join('\r\n') + '\r\n';
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'StrandPath_Aptitude_Questionnaire_Template.csv';
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Generates a cleanly formatted 2-sheet Excel (.xlsx) workbook with tuned column widths,
 * row heights, AutoFilter headers, and a dedicated Instructions & Valid Values reference tab.
 */
export function downloadAptitudeExcelTemplate(): void {
  const questionsSheet = XLSX.utils.json_to_sheet(APTITUDE_TEMPLATE_ROWS, {
    header: [...APTITUDE_TEMPLATE_HEADERS],
  });

  // Set generous column widths so nothing is cramped or clipped in Excel
  questionsSheet['!cols'] = [
    { wch: 15 }, // Question ID
    { wch: 18 }, // Aptitude Domain
    { wch: 62 }, // Question Prompt
    { wch: 22 }, // Choice A
    { wch: 22 }, // Choice B
    { wch: 22 }, // Choice C
    { wch: 22 }, // Choice D
    { wch: 16 }, // Correct Answer
    { wch: 15 }, // Difficulty
    { wch: 12 }, // Status
  ];

  // Comfortable row heights (header + 6 sample rows)
  questionsSheet['!rows'] = [
    { hpt: 26 },
    ...APTITUDE_TEMPLATE_ROWS.map(() => ({ hpt: 28 })),
  ];

  // Enable Excel AutoFilter on the header row
  questionsSheet['!autofilter'] = {
    ref: `A1:J${APTITUDE_TEMPLATE_ROWS.length + 1}`,
  };

  // Build Sheet 2: Instructions & Valid Values
  const instructionsSheet = XLSX.utils.aoa_to_sheet(INSTRUCTIONS_ROWS);
  instructionsSheet['!cols'] = [
    { wch: 24 },
    { wch: 14 },
    { wch: 74 },
  ];
  instructionsSheet['!rows'] = [
    { hpt: 26 },
    { hpt: 12 },
    { hpt: 22 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, questionsSheet, 'Aptitude Questions');
  XLSX.utils.book_append_sheet(workbook, instructionsSheet, 'Instructions');
  XLSX.writeFile(workbook, 'StrandPath_Aptitude_Questionnaire_Template.xlsx');
}
