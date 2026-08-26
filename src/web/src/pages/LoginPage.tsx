import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { PathwayMark } from "../components/PathwayMark";
import { useAuth } from "../hooks/useAuth";

const ROLE_COPY = {
  mentor: {
    label: "Mentor",
    subtitle: "Sign in to manage your students' sessions and progress.",
  },
  admin: {
    label: "Admin",
    subtitle: "Sign in to manage users, content, and program operations.",
  },
} as const;

export function LoginPage() {
  const { role: roleParam } = useParams<{ role: string }>();
  const { token, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (token) return <Navigate to="/" replace />;
  if (roleParam !== "mentor" && roleParam !== "admin") return <Navigate to="/login" replace />;

  const copy = ROLE_COPY[roleParam];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password, roleParam);
      navigate("/", { replace: true });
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

        <div className="login-logo">
          <PathwayMark size={36} />
        </div>

        <div className="login-brand">{copy.label} sign in</div>
        <div className="login-subtitle">{copy.subtitle}</div>

        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>

        {error && <div className="error-text">{error}</div>}

        <button className="btn btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>

        <div className="signup-row">
          Don't have an account?{" "}
          <a
            href={`/signup/${roleParam}`}
            onClick={(e) => {
              e.preventDefault();
              navigate(`/signup/${roleParam}`);
            }}
          >
            Sign up
          </a>
        </div>
      </form>
    </div>
  );
}
