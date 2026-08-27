import { useState } from "react";

import { EmptyState } from "../components/EmptyState";
import { gradeSubmission, listGradingQueue } from "../api/mentor";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import type { QuizSubmission } from "../types/mentor";

function GradeForm({
  submission,
  token,
  onGraded,
}: {
  submission: QuizSubmission;
  token: string;
  onGraded: () => void;
}) {
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const parsedScore = Number(score);
    if (Number.isNaN(parsedScore)) {
      setError("Enter a numeric score.");
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      await gradeSubmission(token, submission.id, {
        score: parsedScore,
        feedback: feedback.trim() || undefined,
      });
      onGraded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit grade.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "flex-start" }}>
      <input
        style={{ width: 90, border: "1px solid var(--color-border)", borderRadius: 10, padding: "8px 10px" }}
        type="number"
        placeholder="Score"
        value={score}
        onChange={(e) => setScore(e.target.value)}
      />
      <input
        style={{ flex: 1, border: "1px solid var(--color-border)", borderRadius: 10, padding: "8px 10px" }}
        placeholder="Feedback (optional)"
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
      />
      <button className="btn btn-primary" type="button" disabled={isSaving || !score} onClick={handleSubmit}>
        {isSaving ? "Saving..." : "Submit grade"}
      </button>
      {error && <div className="error-text" style={{ margin: 0 }}>{error}</div>}
    </div>
  );
}

export function GradingPage() {
  const { token } = useAuth();
  const { data, error, isLoading, reload } = useAsync(
    () => listGradingQueue(token as string, "submitted"),
    [token],
  );

  return (
    <div>
      <h1 className="page-title">Grading queue</h1>

      {isLoading && <div className="empty-state">Loading submissions...</div>}
      {error && <div className="error-text">{error}</div>}

      {data && data.length === 0 && (
        <EmptyState title="Nothing to grade" body="Submitted quizzes waiting for a grade will show up here." />
      )}

      {data &&
        data.map((submission) => (
          <div className="card" key={submission.id} style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div>
                <strong>Student {submission.student_id}</strong>
                <div style={{ color: "var(--color-text-secondary)", fontSize: 13 }}>
                  Attempt #{submission.attempt_number} &middot; submitted{" "}
                  {new Date(submission.submitted_at).toLocaleString()}
                </div>
              </div>
              <span className={`badge badge-${submission.status}`}>{submission.status}</span>
            </div>
            <GradeForm submission={submission} token={token as string} onGraded={reload} />
          </div>
        ))}
    </div>
  );
}
