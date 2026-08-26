import { Navigate, Route, Routes } from "react-router-dom";

import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { AdminModulesPage } from "./pages/AdminModulesPage";
import { AdminQuestionsPage } from "./pages/AdminQuestionsPage";
import { AdminQuizzesPage } from "./pages/AdminQuizzesPage";
import { AdminSessionsPage } from "./pages/AdminSessionsPage";
import { AdminSkillsPage } from "./pages/AdminSkillsPage";
import { AdminUsersPage } from "./pages/AdminUsersPage";
import { DashboardPage } from "./pages/DashboardPage";
import { GradingPage } from "./pages/GradingPage";
import { LoginPage } from "./pages/LoginPage";
import { RoleSelectPage } from "./pages/RoleSelectPage";
import { SessionsPage } from "./pages/SessionsPage";
import { SignUpPage } from "./pages/SignUpPage";
import { StudentDetailPage } from "./pages/StudentDetailPage";
import { StudentsPage } from "./pages/StudentsPage";

/** Root ("/") lands each role on its own home rather than a shared page. */
function RoleHome() {
  const { role } = useAuth();
  if (role === "admin") return <Navigate to="/admin" replace />;
  return <DashboardPage />;
}

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<RoleSelectPage />} />
        <Route path="/login/:role" element={<LoginPage />} />
        <Route path="/signup/:role" element={<SignUpPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<RoleHome />} />

          {/* Mentor */}
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/students/:studentId" element={<StudentDetailPage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/grading" element={<GradingPage />} />

          {/* Admin */}
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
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
