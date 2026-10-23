import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { PathwayMark } from "../components/PathwayMark";
import { useAuth } from "../hooks/useAuth";

const ROLE_COPY = {
  student: {
    label: "Student",
    subtitle: "Sign in to access your assessments and payment history.",
  },
  mentor: {
    label: "Mentor",
    subtitle: "Sign in to manage your students' sessions and progress.",
  },
  admin: {
    label: "Admin",
    subtitle: "Sign in to manage users, content, and program operations.",
  },
} as const;

type AppRole = keyof typeof ROLE_COPY;

export function LoginPage() {
  const { role: roleParam } = useParams<{ role: string }>();
  const { token, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (token) return <Navigate to="/" replace />;

  if (
    roleParam !== "student" &&
    roleParam !== "mentor" &&
    roleParam !== "admin"
  ) {
    return <Navigate to="/login" replace />;
  }

  const role: AppRole = roleParam;
  const copy = ROLE_COPY[role];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password, role);
      navigate(role === "student" ? "/payments" : "/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <button
          type="button"
          className="back-link login-back"
          onClick={() => navigate("/login")}
        >
          &lsaquo; Change role
        </button>
        <div className="login-logo"><PathwayMark size={36} /></div>
        <div className="login-brand">{copy.label} sign in</div>
        <div className="login-subtitle">{copy.subtitle}</div>

        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
          />
        </div>
        <div className="form-field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
        </div>

        {error && <div className="error-text" role="alert">{error}</div>}

        <button className="btn btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>

        <div className="signup-row">
          Don't have an account?{" "}
          <a
            href={`/signup/${role}`}
            onClick={(event) => {
              event.preventDefault();
              navigate(`/signup/${role}`);
            }}
          >
            Sign up
          </a>
        </div>
      </form>
    </div>
  );
}
