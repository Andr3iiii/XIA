import type { DemoUser } from '@/types';
import { BOT_DEMO_USERS } from './botStudents';

/**
 * Phase 1 Demo Users (Fictional identities for role-based prototype simulation).
 * IMPORTANT: In Phase 2, authentication moves to FastAPI + PostgreSQL with
 * hashed passwords and server-enforced JWT/session RBAC.
 */
const CORE_DEMO_USERS: DemoUser[] = [
  {
    id: 'usr-student-01',
    username: 'student.demo',
    email: 'student@strandpath.demo',
    password: 'student123',
    fullName: 'Maya Santos',
    role: 'student',
    status: 'active',
    avatarInitials: 'MS',
    titleOrSection: 'Grade 10 - Einstein',
    studentId: 'G10-2026-0101',
    createdAt: '2026-06-15T08:00:00.000Z',
    lastLoginAt: '2026-11-23T14:20:00.000Z',
  },
  {
    id: 'usr-student-02',
    username: 'carlos.reyes',
    email: 'student2@strandpath.demo',
    password: 'student123',
    fullName: 'Carlos Reyes',
    role: 'student',
    status: 'active',
    avatarInitials: 'CR',
    titleOrSection: 'Grade 10 - Newton',
    studentId: 'G10-2026-0102',
    createdAt: '2026-06-15T08:05:00.000Z',
    lastLoginAt: '2026-11-22T10:15:00.000Z',
  },
  {
    id: 'usr-counselor-01',
    username: 'counselor.demo',
    email: 'counselor@strandpath.demo',
    password: 'counselor123',
    fullName: 'Dr. Elena Cruz, RGC',
    role: 'counselor',
    status: 'active',
    avatarInitials: 'EC',
    titleOrSection: 'Lead Guidance Counselor',
    createdAt: '2026-06-01T07:30:00.000Z',
    lastLoginAt: '2026-11-24T08:05:00.000Z',
  },
  {
    id: 'usr-counselor-02',
    username: 'r.mendoza',
    email: 'rmendoza@strandpath.demo',
    password: 'counselor123',
    fullName: 'Rafael Mendoza, RGC',
    role: 'counselor',
    status: 'active',
    avatarInitials: 'RM',
    titleOrSection: 'Grade 10 Guidance Counselor',
    createdAt: '2026-06-02T07:45:00.000Z',
    lastLoginAt: '2026-11-23T16:40:00.000Z',
  },
  {
    id: 'usr-admin-01',
    username: 'admin.demo',
    email: 'admin@strandpath.demo',
    password: 'admin123',
    fullName: 'Prof. Marco Villanueva',
    role: 'admin',
    status: 'active',
    avatarInitials: 'MV',
    titleOrSection: 'Master System Administrator',
    createdAt: '2026-05-20T08:00:00.000Z',
    lastLoginAt: '2026-11-24T09:10:00.000Z',
  },
];

export const INITIAL_DEMO_USERS: DemoUser[] = [
  ...CORE_DEMO_USERS,
  ...BOT_DEMO_USERS,
];
