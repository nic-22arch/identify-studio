import { useState, type FormEvent } from "react";

import { cancelSession, createSession, updateSession } from "../api/admin";
import { ApiError } from "../api/client";
import { useAuth } from "../hooks/useAuth";
import type { MentorSession } from "../types/mentor";

function CreateSessionForm({ token }: { token: string }) {
  const [mentorId, setMentorId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [venue, setVenue] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [created, setCreated] = useState<MentorSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setCreated(null);
    setIsSaving(true);
    try {
      const session = await createSession(token, {
        mentor_id: mentorId,
        student_id: studentId,
        scheduled_at: new Date(scheduledAt).toISOString(),
        venue: venue || undefined,
        duration_minutes: Number(durationMinutes) || 60,
      });
      setCreated(session);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError("That mentor or venue is already booked for an overlapping time.");
      } else {
        setError(err instanceof Error ? err.message : "Could not create session.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="card" style={{ marginBottom: 24 }} onSubmit={handleSubmit}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Schedule a session
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
        <div className="form-field">
          <label htmlFor="session-mentor">Mentor user ID</label>
          <input id="session-mentor" required value={mentorId} onChange={(e) => setMentorId(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="session-student">Student user ID</label>
          <input
            id="session-student"
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="session-when">Date and time</label>
          <input
            id="session-when"
            type="datetime-local"
            required
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="session-duration">Duration (minutes)</label>
          <input
            id="session-duration"
            type="number"
            min={1}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
          />
        </div>
        <div className="form-field" style={{ gridColumn: "span 2" }}>
          <label htmlFor="session-venue">Venue (optional)</label>
          <input id="session-venue" value={venue} onChange={(e) => setVenue(e.target.value)} />
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      {created && (
        <div style={{ color: "#14875c", fontSize: 13, marginBottom: 16 }}>
          Session {created.id} scheduled for {new Date(created.scheduled_at).toLocaleString()}.
        </div>
      )}
      <button className="btn btn-primary" type="submit" disabled={isSaving}>
        {isSaving ? "Scheduling..." : "Schedule session"}
      </button>
    </form>
  );
}

function ManageSessionForm({ token }: { token: string }) {
  const [sessionId, setSessionId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [venue, setVenue] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleUpdate = async (event: FormEvent) => {
    event.preventDefault();
    if (!sessionId) return;
    setError(null);
    setStatus(null);
    setIsSaving(true);
    try {
      const body: Parameters<typeof updateSession>[2] = {};
      if (scheduledAt) body.scheduled_at = new Date(scheduledAt).toISOString();
      if (venue) body.venue = venue;
      if (durationMinutes) body.duration_minutes = Number(durationMinutes);
      const session = await updateSession(token, sessionId, body);
      setStatus(`Session updated — now ${new Date(session.scheduled_at).toLocaleString()}.`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError("That mentor or venue is already booked for an overlapping time.");
      } else {
        setError(err instanceof Error ? err.message : "Could not update session.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = async () => {
    if (!sessionId) return;
    setError(null);
    setStatus(null);
    setIsSaving(true);
    try {
      await cancelSession(token, sessionId);
      setStatus("Session cancelled.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel session.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="card" onSubmit={handleUpdate}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Edit or cancel an existing session
      </div>
      <div className="form-field">
        <label htmlFor="manage-session-id">Session ID</label>
        <input id="manage-session-id" required value={sessionId} onChange={(e) => setSessionId(e.target.value)} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
        <div className="form-field">
          <label htmlFor="manage-session-when">New date and time (optional)</label>
          <input
            id="manage-session-when"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="manage-session-duration">New duration (optional)</label>
          <input
            id="manage-session-duration"
            type="number"
            min={1}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
          />
        </div>
        <div className="form-field" style={{ gridColumn: "span 2" }}>
          <label htmlFor="manage-session-venue">New venue (optional)</label>
          <input id="manage-session-venue" value={venue} onChange={(e) => setVenue(e.target.value)} />
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      {status && <div style={{ color: "#14875c", fontSize: 13, marginBottom: 16 }}>{status}</div>}
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn btn-primary" type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : "Save changes"}
        </button>
        <button className="btn btn-secondary" type="button" disabled={isSaving} onClick={handleCancel}>
          Cancel session
        </button>
      </div>
    </form>
  );
}

export function AdminSessionsPage() {
  const { token } = useAuth();

  return (
    <div>
      <h1 className="page-title">Sessions</h1>
      <p style={{ color: "var(--color-text-secondary)", fontSize: 13, marginTop: -12, marginBottom: 24 }}>
        There's no endpoint to list every session yet — sessions can be scheduled here, and edited or
        cancelled by ID (mentors see their own via the mentor dashboard).
      </p>
      <CreateSessionForm token={token as string} />
      <ManageSessionForm token={token as string} />
    </div>
  );
}
