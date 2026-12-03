import * as XLSX from 'xlsx';
import type { AccountStatus, DemoUser, UserRole } from '@/types';

export interface ParsedDirectoryUserRow {
  rowNumber: number;
  fullName: string;
  email: string;
  username: string;
  idNumber: string;
  password: string;
  role: UserRole;
  section: string;
  titleOrSection: string;
  status: AccountStatus;
}

export interface DirectoryImportRowError {
  rowNumber: number;
  message: string;
}

export interface DirectoryImportParseResult {
  rows: ParsedDirectoryUserRow[];
  errors: DirectoryImportRowError[];
  totalRows: number;
}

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

function isValidEmail(email: string): boolean {
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  return local.length >= 1 && domain.includes('.') && !domain.startsWith('.') && !domain.endsWith('.');
}

function parseRole(rawRole: string): UserRole | null {
  const cleaned = rawRole.trim().toLowerCase();
  if (!cleaned || cleaned === 'student' || cleaned === 'grade 10 student') return 'student';
  if (cleaned === 'counselor' || cleaned === 'guidance counselor' || cleaned === 'guidance') {
    return 'counselor';
  }
  if (
    cleaned === 'admin' ||
    cleaned === 'master admin' ||
    cleaned === 'administrator' ||
    cleaned === 'master administrator'
  ) {
    return 'admin';
  }
  return null;
}

function normalizeSection(rawSection: string, role: UserRole): { section: string; titleOrSection: string } {
  const cleaned = rawSection.trim();
  if (role === 'student') {
    const bare = cleaned
      .replace(/^grade\s*10\s*[-–—:]\s*/i, '')
      .replace(/^grade\s*10\s+/i, '')
      .trim();
    const sectionName = bare || 'Einstein';
    return {
      section: sectionName,
      titleOrSection: `Grade 10 - ${sectionName}`,
    };
  }
  if (role === 'counselor') {
    const title = cleaned || 'Guidance Counselor';
    return { section: title, titleOrSection: title };
  }
  const title = cleaned || 'Master Administrator';
  return { section: title, titleOrSection: title };
}

function parseStatus(rawStatus: string): AccountStatus {
  const cleaned = rawStatus.trim().toLowerCase();
  if (cleaned === 'inactive' || cleaned === 'disabled' || cleaned === 'false' || cleaned === '0') {
    return 'inactive';
  }
  return 'active';
}

export async function parseUserDirectoryFile(
  file: File,
  existingUsers: DemoUser[] = []
): Promise<DirectoryImportParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return {
      rows: [],
      errors: [{ rowNumber: 1, message: 'Workbook has no sheets.' }],
      totalRows: 0,
    };
  }

  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const existingEmails = new Set(existingUsers.map((u) => u.email.trim().toLowerCase()));
  const existingUsernames = new Set(existingUsers.map((u) => u.username.trim().toLowerCase()));
  const existingStudentIds = new Set(
    existingUsers
      .map((u) => (u.studentId ?? '').trim().toLowerCase())
      .filter((id) => id.length > 0)
  );

  const seenEmails = new Set<string>();
  const seenStudentIds = new Set<string>();

  const rows: ParsedDirectoryUserRow[] = [];
  const errors: DirectoryImportRowError[] = [];

  rawRows.forEach((rawRow, idx) => {
    const rowNumber = idx + 2;
    const normalized: Record<string, string> = {};
    let hasAnyValue = false;

    for (const [k, v] of Object.entries(rawRow)) {
      const str = String(v ?? '').trim();
      if (str) hasAnyValue = true;
      normalized[normalizeKey(k)] = str;
    }

    if (!hasAnyValue) return;

    let fullName = pickField(normalized, [
      'user',
      'fullname',
      'name',
      'studentname',
      'student',
      'completename',
    ]);
    let email = pickField(normalized, [
      'email',
      'emailaddress',
      'mail',
      'studentemail',
      'uncemail',
    ]).toLowerCase();
    const rawUsername = pickField(normalized, ['username', 'login']).toLowerCase();

    // Support combined "Name\nemail@domain.com" cell if exported directly from a table
    if (!email && fullName.includes('\n')) {
      const lines = fullName
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const emailLine = lines.find((l) => isValidEmail(l.toLowerCase()));
      if (emailLine) {
        email = emailLine.toLowerCase();
        fullName = lines.filter((l) => l !== emailLine).join(' ').trim();
      }
    }

    // Fallback: if Email column is blank but Username holds an email address, use it
    if (!email && rawUsername && isValidEmail(rawUsername)) {
      email = rawUsername;
    }

    const idNumber = pickField(normalized, [
      'idnumber',
      'studentid',
      'studentnumber',
      'id',
      'idno',
      'lrn',
      'schoolid',
      'password',
    ]);

    const rawRole = pickField(normalized, ['role', 'accountrole', 'type', 'usertype']);
    const rawSection = pickField(normalized, [
      'section',
      'sectiontitle',
      'gradeandsection',
      'gradesection',
      'titleorsection',
      'class',
      'title',
    ]);
    const rawStatus = pickField(normalized, ['status', 'accountstatus']);

    if (fullName.length < 2) {
      errors.push({ rowNumber, message: 'Missing or invalid full name in User column.' });
      return;
    }

    if (!email || !isValidEmail(email)) {
      errors.push({
        rowNumber,
        message: `Invalid or missing email address "${email || '(blank)'}". Email is required for the login username.`,
      });
      return;
    }

    // Rule: Username is taken directly from the student's email
    const username = email;
    if (username.length > 80) {
      errors.push({
        rowNumber,
        message: `Email "${email}" exceeds the 80-character username limit.`,
      });
      return;
    }

    // Rule: Password is the student's ID number
    if (idNumber.length < 4) {
      errors.push({
        rowNumber,
        message: `ID Number "${idNumber || '(blank)'}" must be at least 4 characters (used as initial password).`,
      });
      return;
    }

    if (idNumber.length > 40) {
      errors.push({
        rowNumber,
        message: `ID Number "${idNumber}" exceeds the 40-character limit.`,
      });
      return;
    }

    const role = parseRole(rawRole);
    if (!role) {
      errors.push({
        rowNumber,
        message: `Invalid role "${rawRole}". Use Student, Counselor, or Admin.`,
      });
      return;
    }

    if (seenEmails.has(email)) {
      errors.push({ rowNumber, message: `Duplicate email "${email}" found in this file.` });
      return;
    }

    if (existingEmails.has(email) || existingUsernames.has(username)) {
      errors.push({
        rowNumber,
        message: `An account with email/username "${email}" already exists.`,
      });
      return;
    }

    if (role === 'student') {
      const idKey = idNumber.toLowerCase();
      if (seenStudentIds.has(idKey)) {
        errors.push({
          rowNumber,
          message: `Duplicate ID Number "${idNumber}" found in this file.`,
        });
        return;
      }
      if (existingStudentIds.has(idKey)) {
        errors.push({
          rowNumber,
          message: `Student ID Number "${idNumber}" is already assigned to an existing account.`,
        });
        return;
      }
      seenStudentIds.add(idKey);
    }

    seenEmails.add(email);

    const { section, titleOrSection } = normalizeSection(rawSection, role);
    const status = parseStatus(rawStatus);

    rows.push({
      rowNumber,
      fullName,
      email,
      username,
      idNumber,
      password: idNumber,
      role,
      section,
      titleOrSection,
      status,
    });
  });

  return {
    rows,
    errors,
    totalRows: rawRows.length,
  };
}

const TEMPLATE_HEADERS = ['User', 'Email', 'ID Number', 'Role', 'Section', 'Status'];

const SAMPLE_DIRECTORY_ROWS = [
  ['Maria Clara Santos', 'maria.santos@unc.edu.ph', '2026-0101', 'Student', 'Grade 10 - Einstein', 'Active'],
  ['Juan Miguel Dela Cruz', 'juan.delacruz@unc.edu.ph', '2026-0102', 'Student', 'Grade 10 - Einstein', 'Active'],
  ['Sofia Andrea Reyes', 'sofia.reyes@unc.edu.ph', '2026-0103', 'Student', 'Grade 10 - Newton', 'Active'],
  ['Gabriel Luis Mendoza', 'gabriel.mendoza@unc.edu.ph', '2026-0104', 'Student', 'Grade 10 - Rizal', 'Active'],
];

export function downloadStudentDirectoryCsvTemplate(): void {
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const csv = [
    TEMPLATE_HEADERS.map(escapeCsv).join(','),
    ...SAMPLE_DIRECTORY_ROWS.map((r) => r.map(escapeCsv).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'StrandPath_Student_Directory_Template.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadStudentDirectoryExcelTemplate(): void {
  const wsData = [TEMPLATE_HEADERS, ...SAMPLE_DIRECTORY_ROWS];
  const ws = XLSX.utils.aoa_to_sheet(wsData);
  ws['!cols'] = [
    { wch: 26 },
    { wch: 30 },
    { wch: 16 },
    { wch: 12 },
    { wch: 22 },
    { wch: 12 },
  ];

  const guide = XLSX.utils.aoa_to_sheet([
    ['StrandPath XAI — Student Directory Bulk Upload Guide'],
    [''],
    ['Automatic Login Credentials:'],
    ['- Username: Automatically taken from the Email column (students sign in with their email).'],
    ['- Password: Automatically set to the ID Number column (minimum 4 characters, securely hashed).'],
    [''],
    ['Columns:'],
    ['1. User: Full Name of the student (required).'],
    ['2. Email: Valid email address (required, must be unique; also used as Username).'],
    ['3. ID Number: Official Student ID / LRN (required, min. 4 chars; also used as Password).'],
    ['4. Role: Student (default), Counselor, or Admin.'],
    ['5. Section: Grade 10 section (e.g., Grade 10 - Einstein, Grade 10 - Newton, Grade 10 - Rizal).'],
    ['6. Status: Active (default) or Inactive.'],
  ]);
  guide['!cols'] = [{ wch: 88 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Student Directory');
  XLSX.utils.book_append_sheet(wb, guide, 'Instructions');
  XLSX.writeFile(wb, 'StrandPath_Student_Directory_Template.xlsx');
}
