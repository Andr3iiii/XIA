import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Sparkles,
  BarChart3,
  MessageSquareText,
  FileBarChart2,
  Settings,
} from 'lucide-react';
import { PortalShell, type NavItem } from '@/components/layout/PortalShell';

const COUNSELOR_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/counselor/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Student Directory', to: '/counselor/students', icon: <Users className="h-4 w-4" /> },
  { label: 'Student Assessments', to: '/counselor/assessments', icon: <ClipboardCheck className="h-4 w-4" /> },
  { label: 'Recommendation Results', to: '/counselor/recommendations', icon: <Sparkles className="h-4 w-4" /> },
  { label: 'Psychometric Analytics', to: '/counselor/analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { label: 'Counseling Reviews', to: '/counselor/reviews', icon: <MessageSquareText className="h-4 w-4" /> },
  { label: 'Reports', to: '/counselor/reports', icon: <FileBarChart2 className="h-4 w-4" /> },
  { label: 'Settings', to: '/counselor/settings', icon: <Settings className="h-4 w-4" /> },
];

export const CounselorLayout: React.FC = () => {
  return (
    <PortalShell portalLabel="Guidance Counselor Portal" navItems={COUNSELOR_NAV_ITEMS}>
      <Outlet />
    </PortalShell>
  );
};
