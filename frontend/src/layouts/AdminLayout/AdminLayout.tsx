import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCog,
  GraduationCap,
  UserCheck,
  ClipboardList,
  BrainCircuit,
  ListChecks,
  Layers,
  BarChart3,
  PieChart,
  Activity,
  Bot,
  Settings,
} from 'lucide-react';
import { PortalShell, type NavItem } from '@/components/layout/PortalShell';

const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'User Management', to: '/admin/users', icon: <UserCog className="h-4 w-4" /> },
  { label: 'Students', to: '/admin/students', icon: <GraduationCap className="h-4 w-4" /> },
  { label: 'Counselors', to: '/admin/counselors', icon: <UserCheck className="h-4 w-4" /> },
  { label: 'Assessments', to: '/admin/assessments', icon: <ClipboardList className="h-4 w-4" /> },
  { label: 'Aptitude Questions', to: '/admin/aptitude-questions', icon: <BrainCircuit className="h-4 w-4" /> },
  { label: 'Interest Questions', to: '/admin/interest-questions', icon: <ListChecks className="h-4 w-4" /> },
  { label: 'Bot Tester', to: '/admin/bot-tester', icon: <Bot className="h-4 w-4" />, badge: '10' },
  { label: 'Strand Framework', to: '/admin/strand-framework', icon: <Layers className="h-4 w-4" /> },
  { label: 'Psychometric Analytics', to: '/admin/psychometric-analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { label: 'Recommendation Analytics', to: '/admin/recommendation-analytics', icon: <PieChart className="h-4 w-4" /> },
  { label: 'System Activity', to: '/admin/activity', icon: <Activity className="h-4 w-4" /> },
  { label: 'Settings', to: '/admin/settings', icon: <Settings className="h-4 w-4" /> },
];

export const AdminLayout: React.FC = () => {
  return (
    <PortalShell portalLabel="Master Admin Portal" navItems={ADMIN_NAV_ITEMS}>
      <Outlet />
    </PortalShell>
  );
};
