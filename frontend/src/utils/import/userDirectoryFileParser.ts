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

function isValidStudentIdFormat(idNumber: string): boolean {
  return /^\d{2,4}-\d{4,6}$/.test(idNumber.trim());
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

    // Ignore untouched blank template rows (even if Role/Status defaults are pre-populated)
    if (!fullName && !email && !rawUsername && !idNumber) {
      return;
    }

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

    // Rule: Password is the student's ID number (format: School Year - Student Number, e.g., 22-37962)
    if (idNumber.length < 4) {
      errors.push({
        rowNumber,
        message: `ID Number "${idNumber || '(blank)'}" is required (format: School Year - Student Number, e.g., 22-37962).`,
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

    if (role === 'student' && !isValidStudentIdFormat(idNumber)) {
      errors.push({
        rowNumber,
        message: `Invalid Student ID Number "${idNumber}". Use School Year - Student Number format (e.g., 22-37962).`,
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
  ['Maria Clara Santos', 'maria.santos@unc.edu.ph', '22-37962', 'Student', 'Grade 10 - Einstein', 'Active'],
  ['Juan Miguel Dela Cruz', 'juan.delacruz@unc.edu.ph', '22-37963', 'Student', 'Grade 10 - Einstein', 'Active'],
  ['Sofia Andrea Reyes', 'sofia.reyes@unc.edu.ph', '22-37964', 'Student', 'Grade 10 - Newton', 'Active'],
  ['Gabriel Luis Mendoza', 'gabriel.mendoza@unc.edu.ph', '22-37965', 'Student', 'Grade 10 - Rizal', 'Active'],
];

export function downloadStudentDirectoryCsvTemplate(): void {
  const escapeCsv = (val: string) =>
    /[",\r\n]/.test(val) ? `"${val.replace(/"/g, '""')}"` : val;
  const csv = [
    TEMPLATE_HEADERS.map(escapeCsv).join(','),
    ...SAMPLE_DIRECTORY_ROWS.map((r) => r.map(escapeCsv).join(',')),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'StrandPath_Student_Directory_Template.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadStudentDirectoryExcelTemplate(): void {
  const blankEntryRows = Array.from({ length: 20 }, () => ['', '', '', '', '', '']);
  const wsData = [TEMPLATE_HEADERS, ...SAMPLE_DIRECTORY_ROWS, ...blankEntryRows];
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Generous column widths so names, emails, ID numbers, and sections never look cramped
  ws['!cols'] = [
    { wch: 34 }, // User (Full Name)
    { wch: 38 }, // Email (Login Username)
    { wch: 22 }, // ID Number (Initial Password)
    { wch: 18 }, // Role
    { wch: 28 }, // Section
    { wch: 16 }, // Status
  ];

  // Comfortable row heights for header + sample rows + ready-to-fill blank rows
  ws['!rows'] = [
    { hpt: 28 },
    ...SAMPLE_DIRECTORY_ROWS.map(() => ({ hpt: 22 })),
    ...blankEntryRows.map(() => ({ hpt: 22 })),
  ];

  // Force Text format (@) on ID Number column cells so Excel never auto-converts values like 22-37962 into dates
  for (let r = 2; r <= wsData.length; r += 1) {
    const cellRef = `C${r}`;
    if (!ws[cellRef]) {
      ws[cellRef] = { t: 's', v: '', z: '@' };
    } else {
      ws[cellRef].t = 's';
      ws[cellRef].z = '@';
    }
  }

  ws['!autofilter'] = { ref: 'A1:F1' };

  const guideData = [
    ['StrandPath XAI — Student Directory Upload Guide', '', '', ''],
    ['', '', '', ''],
    ['Login Credential Rule', '', '', ''],
    ['Username', 'Automatic', 'Taken directly from the Email column.', 'maria.santos@unc.edu.ph'],
    ['Password', 'Automatic', 'Set to the ID Number (School Year - Student Number, Argon2id hashed).', '22-37962'],
    ['', '', '', ''],
    ['Column Name', 'Required', 'What to Enter', 'Example'],
    ['User', 'Yes', 'Full name of the student or staff member.', 'Maria Clara Santos'],
    ['Email', 'Yes', 'Unique valid email address (also used as login Username).', 'maria.santos@unc.edu.ph'],
    ['ID Number', 'Yes', 'School Year - Student Number format (also used as initial Password).', '22-37962'],
    ['Role', 'Optional', 'Student (default), Counselor, or Admin.', 'Student'],
    ['Section', 'Optional', 'Grade 10 section name (e.g., Grade 10 - Einstein, Newton, Rizal).', 'Grade 10 - Einstein'],
    ['Status', 'Optional', 'Active (default) or Inactive.', 'Active'],
    ['', '', '', ''],
    ['Tip', '', 'Replace the 4 sample rows on the "Student Directory" tab with your actual student list before uploading.', ''],
  ];

  const guide = XLSX.utils.aoa_to_sheet(guideData);
  guide['!cols'] = [
    { wch: 22 },
    { wch: 14 },
    { wch: 62 },
    { wch: 30 },
  ];
  guide['!rows'] = guideData.map((_, idx) => ({
    hpt: idx === 0 ? 28 : idx === 6 ? 24 : 22,
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Student Directory');
  XLSX.utils.book_append_sheet(wb, guide, 'Instructions');
  XLSX.writeFile(wb, 'StrandPath_Student_Directory_Template.xlsx');
}
