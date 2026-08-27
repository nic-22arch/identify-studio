import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { EmptyState } from "../components/EmptyState";
import {
  addAssignmentAttachment,
  deleteAssignmentAttachment,
  getAssignment,
  gradeAssignmentSubmission,
  listAssignmentSubmissions,
  listSubmissionAttachmentsForMentor,
} from "../api/assignments";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import type { AssignmentSubmission, SubmissionAttachment } from "../types/assignment";

function SubmissionGrader({
  submission,
  token,
  onGraded,
}: {
  submission: AssignmentSubmission;
  token: string;
  onGraded: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [attachments, setAttachments] = useState<SubmissionAttachment[]>([]);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isGraded = submission.status === "graded";

  const toggle = () => {
    if (expanded) {
      setExpanded(false);
      return;
    }
    setExpanded(true);
    listSubmissionAttachmentsForMentor(token, submission.id).then(setAttachments);
  };

  const handleGrade = async () => {
    const parsedScore = Number(score);
    if (Number.isNaN(parsedScore)) {
      setError("Enter a numeric score.");
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      await gradeAssignmentSubmission(token, submission.id, {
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
    <div style={{ marginBottom: 12 }}>
      <div
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}
        onClick={toggle}
      >
        <span>{submission.student_id}</span>
        <span className={`badge badge-${submission.status}`}>{submission.status}</span>
      </div>

      {expanded && (
        <div style={{ marginTop: 8, paddingLeft: 12, borderLeft: "2px solid var(--color-border)" }}>
          {attachments.length === 0 ? (
            <div style={{ color: "var(--color-text-secondary)", fontSize: 13 }}>No files submitted.</div>
          ) : (
            attachments.map((attachment) => (
              <div key={attachment.id}>
                <a href={attachment.url} target="_blank" rel="noreferrer">
                  {attachment.file_name}
                </a>
              </div>
            ))
          )}

          {isGraded ? (
            <div style={{ marginTop: 8, fontSize: 13 }}>
              Score: {submission.score} &middot; {submission.feedback || "No feedback"}
            </div>
          ) : (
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
              <button className="btn btn-primary" type="button" disabled={isSaving || !score} onClick={handleGrade}>
                {isSaving ? "Saving..." : "Submit grade"}
              </button>
              {error && <div className="error-text" style={{ margin: 0 }}>{error}</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function AssignmentDetailPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const { token } = useAuth();
  const {
    data: assignment,
    error,
    isLoading,
    reload,
  } = useAsync(() => getAssignment(token as string, assignmentId as string), [token, assignmentId]);
  const { data: submissions, reload: reloadSubmissions } = useAsync(
    () => listAssignmentSubmissions(token as string, assignmentId as string),
    [token, assignmentId],
  );

  const fileRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleUpload = async () => {
    const files = fileRef.current?.files;
    if (!files || files.length === 0) return;
    setActionError(null);
    setIsUploading(true);
    try {
      for (const file of Array.from(files)) {
        await addAssignmentAttachment(token as string, assignmentId as string, file);
      }
      if (fileRef.current) fileRef.current.value = "";
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not upload the file.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (attachmentId: string) => {
    setActionError(null);
    try {
      await deleteAssignmentAttachment(token as string, assignmentId as string, attachmentId);
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not remove the file.");
    }
  };

  return (
    <div>
      <Link className="back-link" to="/assignments">
        &larr; Back to assignments
      </Link>
      <h1 className="page-title">Assignment</h1>

      {isLoading && <div className="empty-state">Loading assignment...</div>}
      {error && <div className="error-text">{error}</div>}

      {assignment && (
        <>
          <div className="card">
            <strong>{assignment.title}</strong>
            <div style={{ color: "var(--color-text-secondary)", fontSize: 13, marginTop: 4 }}>
              Due {new Date(assignment.due_date).toLocaleString()}
            </div>
            {assignment.instructions && (
              <p style={{ marginTop: 12 }}>{assignment.instructions}</p>
            )}
            {assignment.rubric && (
              <>
                <div className="section-heading">Rubric</div>
                <p>{assignment.rubric}</p>
              </>
            )}
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <div className="section-heading" style={{ marginTop: 0 }}>
              Students ({assignment.targets.length})
            </div>
            {assignment.targets.length === 0 && (
              <div className="empty-state">No students assigned yet.</div>
            )}
            {assignment.targets.map((target) => (
              <div key={target.id}>{target.student_id}</div>
            ))}
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <div className="section-heading" style={{ marginTop: 0 }}>
              Attachments
            </div>
            {assignment.attachments.length === 0 && (
              <div className="empty-state">No attachments.</div>
            )}
            {assignment.attachments.map((attachment) => (
              <div
                key={attachment.id}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}
              >
                <a href={attachment.url} target="_blank" rel="noreferrer">
                  {attachment.file_name}
                </a>
                <button className="btn btn-secondary" type="button" onClick={() => handleDelete(attachment.id)}>
                  Remove
                </button>
              </div>
            ))}
            <div className="form-field" style={{ marginTop: 12 }}>
              <input ref={fileRef} type="file" multiple />
            </div>
            {actionError && <div className="error-text">{actionError}</div>}
            <button className="btn btn-primary" type="button" disabled={isUploading} onClick={handleUpload}>
              {isUploading ? "Uploading..." : "Upload file"}
            </button>
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <div className="section-heading" style={{ marginTop: 0 }}>
              Submissions ({submissions?.length ?? 0})
            </div>
            {submissions && submissions.length === 0 && (
              <EmptyState title="No submissions yet" body="Student submissions will appear here." />
            )}
            {submissions &&
              submissions.map((submission) => (
                <SubmissionGrader
                  key={submission.id}
                  submission={submission}
                  token={token as string}
                  onGraded={reloadSubmissions}
                />
              ))}
          </div>
        </>
      )}
    </div>
  );
}
