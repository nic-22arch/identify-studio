import { useState, type FormEvent } from "react";

import { EmptyState } from "../components/EmptyState";
import {
  createMentorLink,
  createParentLink,
  deleteMentorLink,
  deleteParentLink,
  listMentorLinks,
  listParentLinks,
  updateMentorLink,
  updateParentLink,
} from "../api/admin";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import type { MentorLink, ParentLink } from "../types/admin";

type LinkKind = "parent" | "mentor";

function CreateLinkForm({ token, onCreated }: { token: string; onCreated: () => void }) {
  const [kind, setKind] = useState<LinkKind>("parent");
  const [linkerId, setLinkerId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setStatus(null);
    setIsSaving(true);
    try {
      if (kind === "parent") {
        await createParentLink(token, linkerId, studentId);
      } else {
        await createMentorLink(token, linkerId, studentId);
      }
      setStatus(`Linked ${kind} to student.`);
      setLinkerId("");
      setStudentId("");
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create link.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="card" style={{ marginBottom: 24 }} onSubmit={handleSubmit}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Link a parent or mentor to a student
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, alignItems: "end" }}>
        <div className="form-field">
          <label htmlFor="link-kind">Link type</label>
          <select id="link-kind" value={kind} onChange={(e) => setKind(e.target.value as LinkKind)}>
            <option value="parent">Parent → Student</option>
            <option value="mentor">Mentor → Student</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="link-parent-id">{kind === "parent" ? "Parent user ID" : "Mentor user ID"}</label>
          <input id="link-parent-id" required value={linkerId} onChange={(e) => setLinkerId(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="link-student-id">Student user ID</label>
          <input
            id="link-student-id"
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
          />
        </div>
      </div>
      {status && <div style={{ color: "#14875c", fontSize: 13, marginBottom: 16 }}>{status}</div>}
      {error && <div className="error-text">{error}</div>}
      <button className="btn btn-primary" type="submit" disabled={isSaving}>
        {isSaving ? "Linking..." : "Create link"}
      </button>
    </form>
  );
}

function LinkRow({
  kind,
  link,
  token,
  onChanged,
}: {
  kind: LinkKind;
  link: ParentLink | MentorLink;
  token: string;
  onChanged: () => void;
}) {
  const [reassigning, setReassigning] = useState(false);
  const [studentId, setStudentId] = useState(link.student_id);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const ownerId = kind === "parent" ? (link as ParentLink).parent_id : (link as MentorLink).mentor_id;

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      if (kind === "parent") {
        await updateParentLink(token, link.id, studentId);
      } else {
        await updateMentorLink(token, link.id, studentId);
      }
      setReassigning(false);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reassign link.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setError(null);
    try {
      if (kind === "parent") {
        await deleteParentLink(token, link.id);
      } else {
        await deleteMentorLink(token, link.id);
      }
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove link.");
    }
  };

  return (
    <tr>
      <td>{ownerId}</td>
      <td>
        {reassigning ? (
          <input value={studentId} onChange={(e) => setStudentId(e.target.value)} />
        ) : (
          link.student_id
        )}
      </td>
      <td style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {reassigning ? (
          <>
            <button className="btn btn-primary" type="button" disabled={saving} onClick={handleSave}>
              {saving ? "Saving..." : "Save"}
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => {
                setReassigning(false);
                setStudentId(link.student_id);
              }}
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button className="btn btn-secondary" type="button" onClick={() => setReassigning(true)}>
              Reassign
            </button>
            <button className="btn btn-secondary" type="button" onClick={handleDelete}>
              Remove
            </button>
          </>
        )}
        {error && <div className="error-text" style={{ margin: 0 }}>{error}</div>}
      </td>
    </tr>
  );
}

function LinksTable({ kind, token }: { kind: LinkKind; token: string }) {
  const { data, error, isLoading, reload } = useAsync<(ParentLink | MentorLink)[]>(
    () => (kind === "parent" ? listParentLinks(token) : listMentorLinks(token)),
    [kind, token],
  );

  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        {kind === "parent" ? "Parent links" : "Mentor links"}
      </div>

      {isLoading && <div className="empty-state">Loading links...</div>}
      {error && <div className="error-text">{error}</div>}
      {data && data.length === 0 && (
        <EmptyState title={`No ${kind} links yet`} body={`Use the form above to link a ${kind} to a student.`} />
      )}

      {data && data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>{kind === "parent" ? "Parent" : "Mentor"}</th>
              <th>Student</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((link) => (
              <LinkRow key={link.id} kind={kind} link={link} token={token} onChanged={reload} />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function AdminLinksPage() {
  const { token } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div>
      <h1 className="page-title">Links</h1>

      <CreateLinkForm token={token as string} onCreated={() => setRefreshKey((k) => k + 1)} />

      <LinksTable key={`parent-${refreshKey}`} kind="parent" token={token as string} />
      <LinksTable key={`mentor-${refreshKey}`} kind="mentor" token={token as string} />
    </div>
  );
}
