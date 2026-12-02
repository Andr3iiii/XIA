import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from '@/context/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';

import { LoginPage } from '@/pages/auth/LoginPage';
import { UnauthorizedPage } from '@/pages/auth/UnauthorizedPage';

import { StudentLayout } from '@/layouts/StudentLayout/StudentLayout';
import { AptitudeAssessmentPage } from '@/pages/student/AptitudeAssessmentPage';
import { CareerInterestAssessmentPage } from '@/pages/student/CareerInterestAssessmentPage';
import { StudentSettingsPage } from '@/pages/student/StudentSettingsPage';

import { CounselorLayout } from '@/layouts/CounselorLayout/CounselorLayout';
import { CounselorDashboardPage } from '@/pages/counselor/CounselorDashboardPage';
import { StudentDirectoryPage } from '@/pages/counselor/StudentDirectoryPage';
import { StudentDetailPage } from '@/pages/counselor/StudentDetailPage';
import { StudentAssessmentsPage } from '@/pages/counselor/StudentAssessmentsPage';
import { RecommendationResultsPage } from '@/pages/counselor/RecommendationResultsPage';
import { CounselingReviewsPage } from '@/pages/counselor/CounselingReviewsPage';
import { CounselorReportsPage } from '@/pages/counselor/CounselorReportsPage';
import { CounselorSettingsPage } from '@/pages/counselor/CounselorSettingsPage';

import { AdminLayout } from '@/layouts/AdminLayout/AdminLayout';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { UserManagementPage } from '@/pages/admin/UserManagementPage';
import { AdminStudentsPage } from '@/pages/admin/AdminStudentsPage';
import { AdminCounselorsPage } from '@/pages/admin/AdminCounselorsPage';
import { AssessmentsOverviewPage } from '@/pages/admin/AssessmentsOverviewPage';
import { AptitudeQuestionsPage } from '@/pages/admin/AptitudeQuestionsPage';
import { InterestQuestionsPage } from '@/pages/admin/InterestQuestionsPage';
import { BotTesterPage } from '@/pages/admin/BotTesterPage';
import { StrandFrameworkPage } from '@/pages/admin/StrandFrameworkPage';
import { RecommendationAnalyticsPage } from '@/pages/admin/RecommendationAnalyticsPage';
import { SystemActivityPage } from '@/pages/admin/SystemActivityPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { ScheduleCalendarPage } from '@/pages/shared/ScheduleCalendarPage';

const RootRedirect: React.FC = () => {
  const { isAuthenticated, session } = useAuth();
  if (isAuthenticated && session) {
    return <Navigate to={getDashboardPathForRole(session.role)} replace />;
  }
  return <Navigate to="/login" replace />;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Protected Portals */}
        <Route element={<ProtectedRoute />}>
          {/* Student Portal */}
          <Route element={<RoleRoute allowedRoles={['student']} />}>
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<Navigate to="aptitude" replace />} />
              <Route path="dashboard" element={<Navigate to="/student/aptitude" replace />} />
              <Route path="profile" element={<Navigate to="/student/aptitude" replace />} />
              <Route path="aptitude" element={<AptitudeAssessmentPage />} />
              <Route path="interest" element={<CareerInterestAssessmentPage />} />
              <Route path="schedule" element={<ScheduleCalendarPage />} />
              <Route path="pathways" element={<Navigate to="/student/aptitude" replace />} />
              <Route path="recommendations" element={<Navigate to="/student/aptitude" replace />} />
              <Route path="history" element={<Navigate to="/student/aptitude" replace />} />
              <Route path="settings" element={<StudentSettingsPage />} />
            </Route>
          </Route>

          {/* Guidance Counselor Portal */}
          <Route element={<RoleRoute allowedRoles={['counselor']} />}>
            <Route path="/counselor" element={<CounselorLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<CounselorDashboardPage />} />
              <Route path="schedule" element={<ScheduleCalendarPage />} />
              <Route path="students" element={<StudentDirectoryPage />} />
              <Route path="students/:studentId" element={<StudentDetailPage />} />
              <Route path="assessments" element={<StudentAssessmentsPage />} />
              <Route path="recommendations" element={<RecommendationResultsPage />} />
              <Route path="analytics" element={<Navigate to="/counselor/dashboard" replace />} />
              <Route path="reviews" element={<CounselingReviewsPage />} />
              <Route path="aptitude-questions" element={<AptitudeQuestionsPage />} />
              <Route path="interest-questions" element={<InterestQuestionsPage />} />
              <Route path="reports" element={<CounselorReportsPage />} />
              <Route path="settings" element={<CounselorSettingsPage />} />
            </Route>
          </Route>

          {/* Master Admin Portal */}
          <Route element={<RoleRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="schedule" element={<ScheduleCalendarPage />} />
              <Route path="users" element={<UserManagementPage />} />
              <Route path="students" element={<AdminStudentsPage />} />
              <Route path="counselors" element={<AdminCounselorsPage />} />
              <Route path="assessments" element={<AssessmentsOverviewPage />} />
              <Route path="aptitude-questions" element={<AptitudeQuestionsPage />} />
              <Route path="interest-questions" element={<InterestQuestionsPage />} />
              <Route path="bot-tester" element={<BotTesterPage />} />
              <Route path="strand-framework" element={<StrandFrameworkPage />} />
              <Route path="psychometric-analytics" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="recommendation-analytics" element={<RecommendationAnalyticsPage />} />
              <Route path="activity" element={<SystemActivityPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Catch-all fallback */}
        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </BrowserRouter>
  );
};
