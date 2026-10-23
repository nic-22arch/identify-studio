import { Navigate, useNavigate } from "react-router-dom";

import { PathwayMark } from "../components/PathwayMark";
import { useAuth } from "../hooks/useAuth";

const OPTIONS = [
  {
    key: "student",
    title: "I'm a Student",
    description: "Access assessments and manage your assessment payments.",
    icon: "S",
  },
  {
    key: "mentor",
    title: "I'm a Mentor",
    description: "Manage students' sessions, notes, and quiz grading.",
    icon: "M",
  },
  {
    key: "admin",
    title: "I'm an Admin",
    description: "Manage users, program modules, skills, quizzes, and questions.",
    icon: "A",
  },
] as const;

export function RoleSelectPage() {
  const { token } = useAuth();
  const navigate = useNavigate();

  if (token) return <Navigate to="/" replace />;

  return (
    <div className="role-select-page">
      <div className="role-select-card">
        <div className="role-select-logo">
          <PathwayMark size={40} />
          <span className="role-select-wordmark">
            IDENTIFY<span className="role-select-wordmark-accent">Hub</span>
          </span>
        </div>
        <h1 className="role-select-title">Welcome to IDENTIFY Hub</h1>
        <p className="role-select-subtitle">
          Choose your role to continue to the correct sign-in page.
        </p>
        <div className="role-select-options">
          {OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              className="role-card"
              onClick={() => navigate(`/login/${option.key}`)}
            >
              <span className="role-card-icon">{option.icon}</span>
              <span className="role-card-text">
                <span className="role-card-title">{option.title}</span>
                <span className="role-card-description">{option.description}</span>
              </span>
              <span className="role-card-chevron" aria-hidden="true">&rsaquo;</span>
            </button>
          ))}
        </div>
        <p className="role-select-footnote">
          Students can create an account. New staff accounts require admin approval.
        </p>
      </div>
    </div>
  );
}
