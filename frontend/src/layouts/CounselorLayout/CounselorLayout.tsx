import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  BrainCircuit,
  CalendarDays,
  ClipboardCheck,
  FileBarChart2,
  LayoutDashboard,
  ListChecks,
  MessageSquareText,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { PortalShell, type NavGroup } from '@/components/layout/PortalShell';

const COUNSELOR_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/counselor/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Scheduling',
    items: [
      { label: 'Schedule Calendar', to: '/counselor/schedule', icon: <CalendarDays className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Students & Counseling',
    items: [
      { label: 'Student Directory', to: '/counselor/students', icon: <Users className="h-4 w-4" /> },
      { label: 'Student Assessments', to: '/counselor/assessments', icon: <ClipboardCheck className="h-4 w-4" /> },
      { label: 'Recommendation Results', to: '/counselor/recommendations', icon: <Sparkles className="h-4 w-4" /> },
      { label: 'Counseling Reviews', to: '/counselor/reviews', icon: <MessageSquareText className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Exam Question Banks',
    items: [
      { label: 'Aptitude Questions', to: '/counselor/aptitude-questions', icon: <BrainCircuit className="h-4 w-4" /> },
      { label: 'Interest Questions', to: '/counselor/interest-questions', icon: <ListChecks className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Reports & Account',
    items: [
      { label: 'Reports', to: '/counselor/reports', icon: <FileBarChart2 className="h-4 w-4" /> },
      { label: 'Settings', to: '/counselor/settings', icon: <Settings className="h-4 w-4" /> },
    ],
  },
];

export const CounselorLayout: React.FC = () => {
  return (
    <PortalShell portalLabel="Guidance Counselor Portal" navGroups={COUNSELOR_NAV_GROUPS}>
      <Outlet />
    </PortalShell>
  );
};
