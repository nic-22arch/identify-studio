import { Navigate, useNavigate } from "react-router-dom";

import { PathwayMark } from "../components/PathwayMark";
import { useAuth } from "../hooks/useAuth";

interface RoleOption {
  key: "mentor" | "admin";
  title: string;
  description: string;
}

const OPTIONS: RoleOption[] = [
  {
    key: "mentor",
    title: "I'm a Mentor",
    description: "Manage your students' sessions, notes, and quiz grading.",
  },
  {
    key: "admin",
    title: "I'm an Admin",
    description: "Manage users, program modules, skills, quizzes, and questions.",
  },
];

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

        <h1 className="role-select-title">Staff sign in</h1>
        <p className="role-select-subtitle">Tell us who you are so we can take you to the right dashboard.</p>

        <div className="role-select-options">
          {OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              className="role-card"
              onClick={() => navigate(`/login/${option.key}`)}
            >
              <span className="role-card-icon">{option.key === "mentor" ? "M" : "A"}</span>
              <span className="role-card-text">
                <span className="role-card-title">{option.title}</span>
                <span className="role-card-description">{option.description}</span>
              </span>
              <span className="role-card-chevron" aria-hidden="true">
                &rsaquo;
              </span>
            </button>
          ))}
        </div>

        <p className="role-select-footnote">
          New mentor or admin? Choose your role above, then look for the sign-up link on the
          sign-in screen — new accounts need admin approval before they can sign in.
        </p>
      </div>
    </div>
  );
}
