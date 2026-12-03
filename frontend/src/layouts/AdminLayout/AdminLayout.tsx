import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  Activity,
  Bot,
  BrainCircuit,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  Layers,
  LayoutDashboard,
  ListChecks,
  PieChart,
  Settings,
  UserCheck,
  UserCog,
} from 'lucide-react';
import { PortalShell, type NavGroup } from '@/components/layout/PortalShell';

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Users & Cohorts',
    items: [
      { label: 'User Management', to: '/admin/users', icon: <UserCog className="h-4 w-4" /> },
      { label: 'Students', to: '/admin/students', icon: <GraduationCap className="h-4 w-4" /> },
      { label: 'Counselors', to: '/admin/counselors', icon: <UserCheck className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Assessments & Banks',
    items: [
      { label: 'Assessments', to: '/admin/assessments', icon: <ClipboardList className="h-4 w-4" /> },
      { label: 'Aptitude Questions', to: '/admin/aptitude-questions', icon: <BrainCircuit className="h-4 w-4" /> },
      { label: 'Interest Questions', to: '/admin/interest-questions', icon: <ListChecks className="h-4 w-4" /> },
      { label: 'Strand Framework', to: '/admin/strand-framework', icon: <Layers className="h-4 w-4" /> },
      { label: 'Bot Tester', to: '/admin/bot-tester', icon: <Bot className="h-4 w-4" />, badge: '11' },
    ],
  },
  {
    label: 'Schedule & Analytics',
    items: [
      { label: 'Schedule Calendar', to: '/admin/schedule', icon: <CalendarDays className="h-4 w-4" /> },
      { label: 'Recommendation Analytics', to: '/admin/recommendation-analytics', icon: <PieChart className="h-4 w-4" /> },
      { label: 'System Activity', to: '/admin/activity', icon: <Activity className="h-4 w-4" /> },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Settings', to: '/admin/settings', icon: <Settings className="h-4 w-4" /> },
    ],
  },
];

export const AdminLayout: React.FC = () => {
  return (
    <PortalShell portalLabel="Master Admin Portal" navGroups={ADMIN_NAV_GROUPS}>
      <Outlet />
    </PortalShell>
  );
};
