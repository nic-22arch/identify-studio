import { useEffect, useState, type FormEvent } from "react";

import { broadcastNotification, listUsers } from "../api/admin";
import { useAuth } from "../hooks/useAuth";
import type { AdminUser, Role } from "../types/admin";

type TargetMode = "everyone" | "role" | "user";

const ROLES: Role[] = ["student", "parent", "mentor", "admin"];

export function AdminAnnouncementsPage() {
  const { token } = useAuth();
  const [targetMode, setTargetMode] = useState<TargetMode>("everyone");
  const [role, setRole] = useState<Role>("student");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userId, setUserId] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!token || targetMode !== "user") return;
    listUsers(token).then(setUsers);
  }, [token, targetMode]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !message.trim()) return;
    setError(null);
    setStatus(null);
    setSending(true);
    try {
      const body =
        targetMode === "everyone"
          ? { message: message.trim() }
          : targetMode === "role"
            ? { message: message.trim(), role }
            : { message: message.trim(), user_id: userId };
      const result = await broadcastNotification(token, body);
      setStatus(`Sent to ${result.recipients_notified} recipient(s).`);
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send announcement.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <h1 className="page-title">Announcements</h1>

      <form className="card" style={{ maxWidth: 480 }} onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="target-mode">Send to</label>
          <select
            id="target-mode"
            value={targetMode}
            onChange={(e) => setTargetMode(e.target.value as TargetMode)}
          >
            <option value="everyone">Everyone</option>
            <option value="role">A role</option>
            <option value="user">One user</option>
          </select>
        </div>

        {targetMode === "role" && (
          <div className="form-field">
            <label htmlFor="target-role">Role</label>
            <select id="target-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        )}

        {targetMode === "user" && (
          <div className="form-field">
            <label htmlFor="target-user">User</label>
            <select id="target-user" value={userId} onChange={(e) => setUserId(e.target.value)} required>
              <option value="">Select a user...</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name ?? u.email}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="form-field">
          <label htmlFor="message">Message</label>
          <textarea
            id="message"
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        {status && <div style={{ color: "#14875c", fontSize: 13, marginBottom: 16 }}>{status}</div>}
        {error && <div className="error-text">{error}</div>}

        <button
          className="btn btn-primary"
          type="submit"
          disabled={sending || !message.trim() || (targetMode === "user" && !userId)}
        >
          {sending ? "Sending..." : "Send announcement"}
        </button>
      </form>
    </div>
  );
}
