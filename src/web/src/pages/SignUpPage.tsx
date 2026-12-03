import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { PathwayMark } from "../components/PathwayMark";
import * as authApi from "../api/auth";
import { ApiError } from "../api/client";
import { useAuth } from "../hooks/useAuth";

const ROLE_COPY = {
  student: {
    label: "Student",
    subtitle: "Create your student account to access assessment services.",
  },
  mentor: {
    label: "Mentor",
    subtitle: "Create a mentor account. An admin must approve it before you can sign in.",
  },
  admin: {
    label: "Admin",
    subtitle: "Create an admin account. An existing admin must approve it before you can sign in.",
  },
} as const;

type AppRole = keyof typeof ROLE_COPY;

export function SignUpPage() {
  const { role: roleParam } = useParams<{ role: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [parentalConsent, setParentalConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (token) return <Navigate to="/" replace />;

  if (
    roleParam !== "student" &&
    roleParam !== "mentor" &&
    roleParam !== "admin"
  ) {
    return <Navigate to="/login" replace />;
  }

  const role: AppRole = roleParam;
  const isStudent = role === "student";
  const copy = ROLE_COPY[role];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    if (isStudent && !parentalConsent) {
      setError("Please confirm that you have parental or guardian consent.");
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.register({
        email,
        password,
        full_name: fullName,
        role,
        ...(isStudent
          ? { parent_email: parentEmail.trim(), parental_consent: parentalConsent }
          : {}),
      });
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
          <div className="login-logo"><PathwayMark size={36} /></div>
          <div className="login-brand">
            {isStudent ? "Registration submitted" : "Account created"}
          </div>
          <div className="login-subtitle">
            {isStudent
              ? "Your registration was submitted. We sent a confirmation link to your email. Open it to confirm your address, then return here to sign in."
              : `Your ${copy.label.toLowerCase()} account has been created. Confirm your email using the link we sent you. An admin must also approve it before you can sign in.`}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(`/login/${role}`)}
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
        <button
          type="button"
          className="back-link login-back"
          onClick={() => navigate("/login")}
        >
          &lsaquo; Change role
        </button>
        <div className="login-logo"><PathwayMark size={36} /></div>
        <div className="login-brand">{copy.label} sign up</div>
        <div className="login-subtitle">{copy.subtitle}</div>

        <div className="form-field">
          <label htmlFor="fullName">Full name</label>
          <input
            id="fullName"
            type="text"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            autoComplete="name"
          />
        </div>
        <div className="form-field">
          <label htmlFor="signupEmail">Email</label>
          <input
            id="signupEmail"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
        </div>

        {isStudent && (
          <>
            <div className="form-field">
              <label htmlFor="parentEmail">Parent or guardian email</label>
              <input
                id="parentEmail"
                type="email"
                required
                value={parentEmail}
                onChange={(event) => setParentEmail(event.target.value)}
                autoComplete="email"
              />
            </div>
            <div className="form-field">
              <label>
                <input
                  type="checkbox"
                  required
                  checked={parentalConsent}
                  onChange={(event) => setParentalConsent(event.target.checked)}
                />{" "}
                I confirm that I have parental or guardian consent to register.
              </label>
            </div>
          </>
        )}

        <div className="form-field">
          <label htmlFor="signupPassword">Password (at least 8 characters)</label>
          <input
            id="signupPassword"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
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
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
          />
        </div>

        {error && <div className="error-text" role="alert">{error}</div>}

        <button className="btn btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Sign up"}
        </button>
        <div className="signup-row">
          Already have an account?{" "}
          <a
            href={`/login/${role}`}
            onClick={(event) => {
              event.preventDefault();
              navigate(`/login/${role}`);
            }}
          >
            Sign in
          </a>
        </div>
      </form>
    </div>
  );
}
