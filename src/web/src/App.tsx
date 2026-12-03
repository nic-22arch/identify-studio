import { Navigate, Route, Routes } from "react-router-dom";

import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { AdminAnnouncementsPage } from "./pages/AdminAnnouncementsPage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { AdminLinksPage } from "./pages/AdminLinksPage";
import { AdminModulesPage } from "./pages/AdminModulesPage";
import { AdminQuestionsPage } from "./pages/AdminQuestionsPage";
import { AdminQuizzesPage } from "./pages/AdminQuizzesPage";
import { AdminSessionsPage } from "./pages/AdminSessionsPage";
import { AdminSkillsPage } from "./pages/AdminSkillsPage";
import { AdminStudentResultPage } from "./pages/AdminStudentResultPage";
import { AdminUsersPage } from "./pages/AdminUsersPage";
import { AssignmentDetailPage } from "./pages/AssignmentDetailPage";
import { AssignmentsPage } from "./pages/AssignmentsPage";
import { AuthConfirmedPage } from "./pages/AuthConfirmedPage";
import { DashboardPage } from "./pages/DashboardPage";
import { GradingPage } from "./pages/GradingPage";
import { LoginPage } from "./pages/LoginPage";
import { NewAssignmentPage } from "./pages/NewAssignmentPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { PaymentsPage } from "./pages/PaymentsPage";
import { RoleSelectPage } from "./pages/RoleSelectPage";
import { SessionsPage } from "./pages/SessionsPage";
import { SignUpPage } from "./pages/SignUpPage";
import { StudentDetailPage } from "./pages/StudentDetailPage";
import { StudentsPage } from "./pages/StudentsPage";

function RoleHome() {
  const { role } = useAuth();
  if (role === "admin") return <Navigate to="/admin" replace />;
  if (role === "student") return <Navigate to="/payments" replace />;
  return <DashboardPage />;
}

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<RoleSelectPage />} />
        <Route path="/login/:role" element={<LoginPage />} />
        <Route path="/signup/:role" element={<SignUpPage />} />
        <Route path="/auth/confirmed" element={<AuthConfirmedPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<RoleHome />} />
          <Route path="/payments" element={<PaymentsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          {/* Mentor */}
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/students/:studentId" element={<StudentDetailPage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/grading" element={<GradingPage />} />
          <Route path="/assignments" element={<AssignmentsPage />} />
          <Route path="/assignments/new" element={<NewAssignmentPage />} />
          <Route path="/assignments/:assignmentId" element={<AssignmentDetailPage />} />

          {/* Admin */}
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/links" element={<AdminLinksPage />} />
          <Route path="/admin/students/:studentId/result" element={<AdminStudentResultPage />} />
          <Route path="/admin/announcements" element={<AdminAnnouncementsPage />} />
          <Route path="/admin/sessions" element={<AdminSessionsPage />} />
          <Route path="/admin/modules" element={<AdminModulesPage />} />
          <Route path="/admin/skills" element={<AdminSkillsPage />} />
          <Route path="/admin/quizzes" element={<AdminQuizzesPage />} />
          <Route path="/admin/questions" element={<AdminQuestionsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
