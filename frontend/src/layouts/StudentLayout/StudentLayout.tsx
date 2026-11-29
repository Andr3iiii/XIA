import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  BrainCircuit,
  Compass,
  History,
  Settings,
} from 'lucide-react';
import { PortalShell, type NavItem } from '@/components/layout/PortalShell';

const STUDENT_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/student/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Aptitude Assessment', to: '/student/aptitude', icon: <BrainCircuit className="h-4 w-4" /> },
  { label: 'Career Interest', to: '/student/interest', icon: <Compass className="h-4 w-4" /> },
  { label: 'Assessment History', to: '/student/history', icon: <History className="h-4 w-4" /> },
  { label: 'Settings', to: '/student/settings', icon: <Settings className="h-4 w-4" /> },
];

export const StudentLayout: React.FC = () => {
  return (
    <PortalShell portalLabel="Student Portal" navItems={STUDENT_NAV_ITEMS}>
      <Outlet />
    </PortalShell>
  );
};
