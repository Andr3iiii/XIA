import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { parseUserDirectoryFile } from '@/utils/import/userDirectoryFileParser';
import type { DemoUser } from '@/types';

function makeCsvFile(content: string, name = 'students.csv'): File {
  const bytes = new TextEncoder().encode(content);
  return {
    name,
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  } as unknown as File;
}

function makeXlsxFile(rows: unknown[][], name = 'students.xlsx'): File {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Student Directory');
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return {
    name,
    arrayBuffer: async () => out,
  } as unknown as File;
}

describe('parseUserDirectoryFile', () => {
  it('derives username from email and password from ID Number for CSV uploads', async () => {
    const csv = [
      'User,Email,ID Number,Role,Section,Status',
      'Maria Clara Santos,Maria.Santos@unc.edu.ph,2026-0101,Student,Grade 10 - Einstein,Active',
      'Juan Dela Cruz,juan.delacruz@unc.edu.ph,2026-0102,Student,Newton,Inactive',
    ].join('\n');

    const result = await parseUserDirectoryFile(makeCsvFile(csv));

    expect(result.errors).toHaveLength(0);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toMatchObject({
      fullName: 'Maria Clara Santos',
      email: 'maria.santos@unc.edu.ph',
      username: 'maria.santos@unc.edu.ph',
      idNumber: '2026-0101',
      password: '2026-0101',
      role: 'student',
      section: 'Einstein',
      titleOrSection: 'Grade 10 - Einstein',
      status: 'active',
    });
    expect(result.rows[1]).toMatchObject({
      fullName: 'Juan Dela Cruz',
      email: 'juan.delacruz@unc.edu.ph',
      username: 'juan.delacruz@unc.edu.ph',
      idNumber: '2026-0102',
      password: '2026-0102',
      section: 'Newton',
      titleOrSection: 'Grade 10 - Newton',
      status: 'inactive',
    });
  });

  it('parses Excel (.xlsx) files and flags duplicates and invalid rows', async () => {
    const existingUsers: DemoUser[] = [
      {
        id: 'u-1',
        username: 'existing@unc.edu.ph',
        email: 'existing@unc.edu.ph',
        password: '',
        fullName: 'Existing Student',
        role: 'student',
        status: 'active',
        avatarInitials: 'ES',
        titleOrSection: 'Grade 10 - Rizal',
        studentId: '2026-0001',
        createdAt: '',
        lastLoginAt: 'Never',
      },
    ];

    const file = makeXlsxFile([
      ['User', 'Email', 'ID Number', 'Role', 'Section', 'Status'],
      ['Sofia Reyes', 'sofia.reyes@unc.edu.ph', 20260103, 'Student', 'Grade 10 - Rizal', 'Active'],
      ['Duplicate Existing', 'existing@unc.edu.ph', '2026-0104', 'Student', 'Rizal', 'Active'],
      ['Duplicate ID', 'new.student@unc.edu.ph', '2026-0001', 'Student', 'Rizal', 'Active'],
      ['Short ID', 'short.id@unc.edu.ph', '12', 'Student', 'Rizal', 'Active'],
      ['Bad Email', 'invalid-email', '2026-0105', 'Student', 'Rizal', 'Active'],
    ]);

    const result = await parseUserDirectoryFile(file, existingUsers);

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].username).toBe('sofia.reyes@unc.edu.ph');
    expect(result.rows[0].password).toBe('20260103');
    expect(result.errors).toHaveLength(4);
  });

  it('accepts email placed in the Username column when Email column is omitted', async () => {
    const csv = [
      'User,Username,ID Number,Role,Section,Status',
      'Gabriel Mendoza,gabriel.mendoza@unc.edu.ph,2026-0109,Student,Grade 10 - Einstein,Active',
    ].join('\n');

    const result = await parseUserDirectoryFile(makeCsvFile(csv));

    expect(result.errors).toHaveLength(0);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].email).toBe('gabriel.mendoza@unc.edu.ph');
    expect(result.rows[0].username).toBe('gabriel.mendoza@unc.edu.ph');
    expect(result.rows[0].password).toBe('2026-0109');
  });
});
