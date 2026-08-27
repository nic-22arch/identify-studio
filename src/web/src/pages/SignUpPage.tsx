import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { PathwayMark } from "../components/PathwayMark";
import * as authApi from "../api/auth";
import { ApiError } from "../api/client";
import { useAuth } from "../hooks/useAuth";

const ROLE_COPY = {
  mentor: {
    label: "Mentor",
    subtitle: "Create a mentor account. An admin will need to approve it before you can sign in.",
  },
  admin: {
    label: "Admin",
    subtitle: "Create an admin account. An existing admin will need to approve it before you can sign in.",
  },
} as const;

export function SignUpPage() {
  const { role: roleParam } = useParams<{ role: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (token) return <Navigate to="/" replace />;
  if (roleParam !== "mentor" && roleParam !== "admin") return <Navigate to="/login" replace />;

  const copy = ROLE_COPY[roleParam];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    setIsSubmitting(true);
    try {
      await authApi.register({ email, password, full_name: fullName, role: roleParam });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Sign up failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-logo">
            <PathwayMark size={36} />
          </div>
          <div className="login-brand">Account created</div>
          <div className="login-subtitle">
            Your {copy.label.toLowerCase()} account is pending admin approval. You'll be able to
            sign in once an admin approves it.
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(`/login/${roleParam}`)}
          >
            Back to sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <button type="button" className="back-link login-back" onClick={() => navigate("/login")}>
          &lsaquo; Change role
        </button>

        <div className="login-logo">
          <PathwayMark size={36} />
        </div>

        <div className="login-brand">{copy.label} sign up</div>
        <div className="login-subtitle">{copy.subtitle}</div>

        <div className="form-field">
          <label htmlFor="fullName">Full name</label>
          <input
            id="fullName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
          />
        </div>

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
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </div>

        <div className="form-field">
          <label htmlFor="confirmPassword">Confirm password</label>
          <input
            id="confirmPassword"
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
          />
        </div>

        {error && <div className="error-text">{error}</div>}

        <button className="btn btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Sign up"}
        </button>

        <div className="signup-row">
          Already have an account?{" "}
          <a href={`/login/${roleParam}`} onClick={(e) => { e.preventDefault(); navigate(`/login/${roleParam}`); }}>
            Sign in
          </a>
        </div>
      </form>
    </div>
  );
}
