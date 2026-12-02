import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  BrainCircuit,
  CalendarDays,
  Compass,
  Settings,
} from 'lucide-react';
import { PortalShell, type NavGroup } from '@/components/layout/PortalShell';

const STUDENT_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Assessments',
    items: [
      { label: 'Aptitude Assessment', to: '/student/aptitude', icon: <BrainCircuit className="h-4 w-4" /> },
      { label: 'Career Interest', to: '/student/interest', icon: <Compass className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Schedule',
    items: [
      { label: 'Schedule Calendar', to: '/student/schedule', icon: <CalendarDays className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Account',
    items: [
      { label: 'Settings', to: '/student/settings', icon: <Settings className="h-4 w-4" /> },
    ],
  },
];

export const StudentLayout: React.FC = () => {
  return (
    <PortalShell portalLabel="Student Portal" navGroups={STUDENT_NAV_GROUPS}>
      <Outlet />
    </PortalShell>
  );
};
