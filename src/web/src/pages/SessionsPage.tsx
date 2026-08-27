import { useState } from "react";

import { EmptyState } from "../components/EmptyState";
import { addSessionNote, completeSession, listMySessions } from "../api/mentor";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import type { MentorSession } from "../types/mentor";

function NoteForm({
  session,
  token,
  onSaved,
}: {
  session: MentorSession;
  token: string;
  onSaved: () => void;
}) {
  const [noteText, setNoteText] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async () => {
    if (!noteText.trim()) return;
    setIsSaving(true);
    try {
      await addSessionNote(token, session.id, noteText.trim());
      setNoteText("");
      onSaved();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="session-notes">
      <input
        placeholder="Add a performance note..."
        value={noteText}
        onChange={(e) => setNoteText(e.target.value)}
      />
      <button
        className="btn btn-secondary"
        type="button"
        disabled={isSaving || !noteText.trim()}
        onClick={handleSubmit}
      >
        {isSaving ? "Saving..." : "Save note"}
      </button>
    </div>
  );
}

export function SessionsPage() {
  const { token } = useAuth();
  const { data, error, isLoading, reload } = useAsync(
    () => listMySessions(token as string),
    [token],
  );
  const [actionError, setActionError] = useState<string | null>(null);

  const handleComplete = async (sessionId: string) => {
    setActionError(null);
    try {
      await completeSession(token as string, sessionId);
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not complete session.");
    }
  };

  return (
    <div>
      <h1 className="page-title">My sessions</h1>

      {isLoading && <div className="empty-state">Loading sessions...</div>}
      {error && <div className="error-text">{error}</div>}
      {actionError && <div className="error-text">{actionError}</div>}

      {data && data.length === 0 && (
        <EmptyState title="No sessions scheduled" body="Sessions you schedule with students will appear here." />
      )}

      {data &&
        data.length > 0 &&
        data
          .slice()
          .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())
          .map((session) => (
            <div className="card" key={session.id} style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <strong>{new Date(session.scheduled_at).toLocaleString()}</strong>
                  <div style={{ color: "var(--color-text-secondary)", fontSize: 13 }}>
                    Student {session.student_id} &middot; {session.venue ?? "No venue set"} &middot;{" "}
                    {session.duration_minutes} min
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className={`badge badge-${session.status}`}>{session.status}</span>
                  {session.status === "scheduled" && (
                    <button
                      className="btn btn-primary"
                      type="button"
                      onClick={() => handleComplete(session.id)}
                    >
                      Mark complete
                    </button>
                  )}
                </div>
              </div>
              <NoteForm session={session} token={token as string} onSaved={reload} />
            </div>
          ))}
    </div>
  );
}
