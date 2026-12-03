import React, { useMemo, useRef, useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  CalendarClock,
  ChevronDown,
  LogOut,
  Mail,
  Menu,
  Settings as SettingsIcon,
  User,
  X,
} from 'lucide-react';
import uncLogo from '@/assets/unc image.png';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import {
  saveProctorViolationNotice,
  useStudentSingleTabGuard,
} from '@/hooks/useExamProctorLock';
import type { StudentNotification } from '@/types';
import { formatReadableDate, formatTime12h } from '@/utils/schedule/scheduleHelpers';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { RecommendationReportModal } from '@/components/recommendation/RecommendationReportModal';
import { StudentProfileModal } from '@/components/profile/StudentProfileModal';

export interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  badge?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

interface PortalShellProps {
  portalLabel: string;
  navItems?: NavItem[];
  navGroups?: NavGroup[];
  children: React.ReactNode;
}

export const PortalShell: React.FC<PortalShellProps> = ({
  portalLabel,
  navItems,
  navGroups,
  children,
}) => {
  const { user, logout } = useAuth();
  const { settings, students, markNotificationRead } = useDemoData();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [activeReport, setActiveReport] = useState<StudentNotification | null>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const avatarMenuRef = useRef<HTMLDivElement>(null);

  const currentStudent = useMemo(() => {
    if (!user || user.role !== 'student') return undefined;
    return students.find(
      (s) =>
        (user.studentId && s.studentId === user.studentId) ||
        s.userId === user.id ||
        s.email.toLowerCase() === user.email.toLowerCase()
    );
  }, [user, students]);

  const notifications = currentStudent?.notifications ?? [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  useStudentSingleTabGuard(user?.role === 'student', () => {
    saveProctorViolationNotice(
      'You were automatically logged out because another tab of this portal was opened. Multiple tabs are not allowed for student accounts.'
    );
    logout();
    navigate('/login', { replace: true });
  });

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(e.target as Node)) {
        setAvatarMenuOpen(false);
      }
    };
    if (notifOpen || avatarMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [notifOpen, avatarMenuOpen]);

  const handleOpenNotification = (notif: StudentNotification) => {
    if (currentStudent && !notif.read) {
      markNotificationRead(currentStudent.studentId, notif.id);
    }
    setNotifOpen(false);
    setActiveReport({ ...notif, read: true });
  };

  const handleConfirmLogout = () => {
    setLogoutDialogOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-white border-r border-neutral-200">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between px-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={uncLogo}
            alt="University of Nueva Caceres Logo"
            className="h-9 w-9 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight text-neutral-900 truncate">
              StrandPath XAI
            </p>
            <p className="text-[11px] font-medium text-neutral-500 truncate">
              {portalLabel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation items */}
      <nav aria-label={portalLabel} className="flex-1 overflow-y-auto px-3 py-4">
        {navGroups && navGroups.length > 0 ? (
          <div className="space-y-4">
            {navGroups.map((group) => (
              <div key={group.label}>
                <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-red-700 text-white shadow-xs'
                            : 'text-neutral-700 hover:bg-red-50/80 hover:text-red-800'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="shrink-0 opacity-90">{item.icon}</span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge && (
                        <span className="rounded bg-neutral-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-700">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-0.5">
            {(navItems ?? []).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-red-700 text-white shadow-xs'
                      : 'text-neutral-700 hover:bg-red-50/80 hover:text-red-800'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="shrink-0 opacity-90">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span className="rounded bg-neutral-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-700">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        )}
      </nav>

      {/* Bottom account & logout */}
      <div className="border-t border-neutral-200 p-3 space-y-2">
        {user && (
          <div className="flex items-center gap-2.5 rounded-md bg-neutral-100/80 px-2.5 py-2 border border-neutral-200/70">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-100 text-xs font-semibold text-red-600">
              {user.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-neutral-900 truncate">
                {user.fullName}
              </p>
              <p className="text-[11px] text-neutral-500 truncate">
                {user.titleOrSection}
              </p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => setLogoutDialogOpen(true)}
          className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-neutral-600 hover:bg-red-50 hover:text-red-700 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F7F9]">
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {renderSidebarContent()}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 z-50 w-64 max-w-[85vw]">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main content area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-neutral-200 bg-white/95 px-4 sm:px-6 lg:px-7 backdrop-blur">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-md p-1.5 text-neutral-600 hover:bg-neutral-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-neutral-500 truncate">
              <span className="h-2 w-2 rounded-full bg-red-600 shrink-0" />
              <span className="font-medium text-neutral-800 truncate">
                {settings.schoolName}
              </span>
              <span>•</span>
              <span className="tabular-nums">SY {settings.academicYear}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Student Notification Bell for Counselor-Sent Recommendations */}
            {user?.role === 'student' && (
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className={`relative inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    unreadCount > 0
                      ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100/70'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                  aria-label="Strand Recommendation Notifications"
                >
                  <Bell className="h-4 w-4" />
                  <span className="hidden sm:inline">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-700 px-1 text-[10px] font-bold text-white tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-neutral-200 bg-white shadow-lg z-40 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3 bg-neutral-50/80">
                      <div>
                        <p className="text-xs font-semibold text-neutral-900">
                          Guidance Office Notifications
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          Interview invitations, exam schedules, and guidance notices
                        </p>
                      </div>
                      {unreadCount > 0 && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-600">
                          {unreadCount} new
                        </span>
                      )}
                    </div>

                    {notifications.length === 0 ? (
                      <div className="px-4 py-7 text-center">
                        <Bell className="h-5 w-5 text-neutral-300 mx-auto mb-2" />
                        <p className="text-xs font-medium text-neutral-700">
                          No notifications yet
                        </p>
                        <p className="mt-1 text-[11px] text-neutral-500 leading-relaxed">
                          Scheduled exam notices and 1-on-1 counseling interview invitations from
                          your Guidance Counselor will appear here.
                        </p>
                      </div>
                    ) : (
                      <ul className="max-h-80 overflow-y-auto divide-y divide-neutral-100">
                        {notifications.map((notif) => {
                          const isInvitation = notif.kind === 'interview_invitation';
                          const isExamSchedule = notif.kind === 'exam_schedule';
                          const scheduleLine =
                            notif.scheduledDate && notif.scheduledStartTime && notif.scheduledEndTime
                              ? `${formatReadableDate(notif.scheduledDate)} • ${formatTime12h(notif.scheduledStartTime)} – ${formatTime12h(notif.scheduledEndTime)}`
                              : null;

                          return (
                            <li key={notif.id}>
                              <button
                                type="button"
                                onClick={() => handleOpenNotification(notif)}
                                className={`w-full text-left px-4 py-3 hover:bg-neutral-50 transition-colors ${
                                  !notif.read ? 'bg-red-50/40' : ''
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                                        isInvitation
                                          ? 'bg-red-100 text-red-700'
                                          : isExamSchedule
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-red-100 text-red-700'
                                      }`}
                                    >
                                      {isInvitation ? (
                                        <Mail className="h-3.5 w-3.5" />
                                      ) : isExamSchedule ? (
                                        <CalendarClock className="h-3.5 w-3.5" />
                                      ) : (
                                        <Award className="h-3.5 w-3.5" />
                                      )}
                                    </span>
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-neutral-900 truncate">
                                        {isInvitation
                                          ? '1-on-1 Counseling Invitation'
                                          : isExamSchedule
                                          ? 'Scheduled Exam Assigned'
                                          : `Recommended: ${notif.recommendedShortName}`}
                                      </p>
                                      <p className="text-[11px] text-neutral-500 truncate">
                                        {scheduleLine ?? `Sent by ${notif.sentBy}`}
                                      </p>
                                    </div>
                                  </div>
                                  {!notif.read && (
                                    <span className="mt-1 h-2 w-2 rounded-full bg-red-600 shrink-0" />
                                  )}
                                </div>
                                <p className="mt-1.5 text-[11px] text-neutral-600 line-clamp-2">
                                  {isInvitation
                                    ? notif.invitationLetter || notif.counselorMessage
                                    : notif.simpleReason}
                                </p>
                                <div className="mt-2 flex items-center justify-between text-[10px] text-neutral-400">
                                  <span>{new Date(notif.sentAt).toLocaleDateString()}</span>
                                  <span className="font-semibold text-red-700">
                                    {isInvitation
                                      ? 'Open Invitation Letter →'
                                      : isExamSchedule
                                      ? 'View Exam Details →'
                                      : 'Open Official Report →'}
                                  </span>
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* User Avatar Circle & Dropdown Menu */}
            {user && (
              <div className="relative" ref={avatarMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setAvatarMenuOpen((prev) => !prev);
                    setNotifOpen(false);
                  }}
                  aria-label="Account menu"
                  className="inline-flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 border border-neutral-200 bg-white hover:border-red-300 hover:bg-red-50/40 transition-colors"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-700 text-xs font-semibold text-white">
                    {user.avatarInitials}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
                </button>

                {avatarMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl border border-neutral-200 bg-white shadow-lg z-40 overflow-hidden">
                    <div className="border-b border-neutral-100 bg-neutral-50/80 px-4 py-3">
                      <p className="text-xs font-semibold text-neutral-900 truncate">
                        {user.fullName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-neutral-500 truncate">
                        {user.titleOrSection}
                      </p>
                    </div>

                    <div className="p-1.5 space-y-0.5">
                      {user.role === 'student' && currentStudent && (
                        <button
                          type="button"
                          onClick={() => {
                            setAvatarMenuOpen(false);
                            setProfileModalOpen(true);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-red-50 hover:text-red-800 transition-colors"
                        >
                          <User className="h-3.5 w-3.5" />
                          <span>My Profile</span>
                        </button>
                      )}

                      {user.role !== 'student' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAvatarMenuOpen(false);
                            navigate(`/${user.role}/settings`);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 transition-colors"
                        >
                          <SettingsIcon className="h-3.5 w-3.5" />
                          <span>Settings</span>
                        </button>
                      )}

                      <div className="my-1 border-t border-neutral-100" />

                      <button
                        type="button"
                        onClick={() => {
                          setAvatarMenuOpen(false);
                          setLogoutDialogOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Page canvas */}
        <main className="flex-1 w-full px-4 py-5 sm:px-6 lg:px-7">
          {children}
        </main>
      </div>

      {/* Student Official Recommendation Report Modal */}
      {currentStudent && (
        <RecommendationReportModal
          open={Boolean(activeReport)}
          onClose={() => setActiveReport(null)}
          notification={activeReport}
          student={currentStudent}
        />
      )}

      {/* Student Pop-Up My Profile Dialog */}
      {currentStudent && (
        <StudentProfileModal
          open={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          student={currentStudent}
        />
      )}

      <ConfirmDialog
        open={logoutDialogOpen}
        title="Sign out of StrandPath XAI?"
        description="Your Phase 1 demo progress and saved answers remain persisted locally in this browser until reset."
        confirmLabel="Sign Out"
        confirmColor="danger"
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutDialogOpen(false)}
      />
    </div>
  );
};
