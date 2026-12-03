import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { PathwayMark } from "../components/PathwayMark";

type Outcome = "check" | "expired" | "failed" | "none";

function readOutcome(): Outcome {
  const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const query = new URLSearchParams(window.location.search);
  const get = (key: string) => fragment.get(key) ?? query.get(key);

  if (get("error") || get("error_code")) {
    return get("error_code") === "otp_expired" ? "expired" : "failed";
  }

  if (get("access_token") || get("code") || get("type") === "signup") {
    return "check";
  }

  return "none";
}

const COPY: Record<Outcome, { title: string; body: string }> = {
  check: {
    title: "Confirmation link processed",
    body: "You've returned from the email confirmation link. Try signing in to verify your account. If your email has not been confirmed, check your inbox or contact support.",
  },
  expired: {
    title: "Link expired",
    body: "This confirmation link has expired or has already been used. Try signing in. If you still cannot sign in, ask an administrator for help.",
  },
  failed: {
    title: "Confirmation failed",
    body: "We could not confirm your email address from this link. Try signing in. If you still cannot sign in, ask an administrator for help.",
  },
  none: {
    title: "Nothing to confirm",
    body: "Open the confirmation link from your email to confirm your address, or go straight to sign in.",
  },
};

export function AuthConfirmedPage() {
  const navigate = useNavigate();
  const [outcome] = useState<Outcome>(readOutcome);

  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const copy = COPY[outcome];

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <PathwayMark size={36} />
        </div>
        <div className="login-brand">{copy.title}</div>
        <div className="login-subtitle">{copy.body}</div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate("/login")}
        >
          Go to sign in
        </button>
      </div>
    </div>
  );
}