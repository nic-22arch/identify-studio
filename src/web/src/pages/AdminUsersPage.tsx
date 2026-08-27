import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { EmptyState } from "../components/EmptyState";
import {
  approveUser,
  createUser,
  deactivateUser,
  listPendingUsers,
  listUsers,
  reactivateUser,
  updateUser,
} from "../api/admin";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import type { AdminUser, Role } from "../types/admin";

const ROLES: Role[] = ["student", "parent", "mentor", "admin"];

function CreateUserForm({ token, onCreated }: { token: string; onCreated: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<Role>("student");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      await createUser(token, { email, password, full_name: fullName, role });
      setEmail("");
      setPassword("");
      setFullName("");
      setRole("student");
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create user.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="card" style={{ marginBottom: 24 }} onSubmit={handleSubmit}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Create user
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
        <div className="form-field">
          <label htmlFor="new-user-name">Full name</label>
          <input
            id="new-user-name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="new-user-email">Email</label>
          <input
            id="new-user-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="new-user-password">Password</label>
          <input
            id="new-user-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="new-user-role">Role</label>
          <select id="new-user-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      <button className="btn btn-primary" type="submit" disabled={isSaving}>
        {isSaving ? "Creating..." : "Create user"}
      </button>
    </form>
  );
}

function EditUserRow({
  user,
  token,
  onSaved,
  onCancel,
}: {
  user: AdminUser;
  token: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [fullName, setFullName] = useState(user.full_name ?? "");
  const [role, setRole] = useState<Role>(user.role ?? "student");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await updateUser(token, user.id, { full_name: fullName, role });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update user.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <tr>
      <td>
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </td>
      <td>{user.email}</td>
      <td>
        <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </td>
      <td style={{ display: "flex", gap: 8 }}>
        <button className="btn btn-primary" type="button" disabled={isSaving} onClick={handleSave}>
          {isSaving ? "Saving..." : "Save"}
        </button>
        <button className="btn btn-secondary" type="button" onClick={onCancel}>
          Cancel
        </button>
        {error && <div className="error-text" style={{ margin: 0 }}>{error}</div>}
      </td>
    </tr>
  );
}

function PendingApprovals({ token }: { token: string }) {
  const { data, error, isLoading, reload } = useAsync(() => listPendingUsers(token), [token]);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleApprove = async (userId: string) => {
    setActionError(null);
    try {
      await approveUser(token, userId);
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not approve user.");
    }
  };

  const handleReject = async (userId: string) => {
    setActionError(null);
    try {
      await deactivateUser(token, userId);
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not reject user.");
    }
  };

  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Pending approvals
      </div>

      {isLoading && <div className="empty-state">Loading pending approvals...</div>}
      {error && <div className="error-text">{error}</div>}
      {actionError && <div className="error-text">{actionError}</div>}
      {data && data.length === 0 && (
        <EmptyState title="No pending approvals" body="Mentor and admin signups awaiting approval will show up here." />
      )}

      {data && data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((user) => (
              <tr key={user.id}>
                <td>{user.full_name ?? "—"}</td>
                <td>{user.email}</td>
                <td>{user.role ?? "—"}</td>
                <td>
                  <span className="badge badge-scheduled">Pending</span>
                </td>
                <td style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-primary" type="button" onClick={() => handleApprove(user.id)}>
                    Approve
                  </button>
                  <button className="btn btn-secondary" type="button" onClick={() => handleReject(user.id)}>
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function AdminUsersPage() {
  const { token } = useAuth();
  const [roleFilter, setRoleFilter] = useState<Role | "">("");
  const { data, error, isLoading, reload } = useAsync(
    () => listUsers(token as string, roleFilter || undefined),
    [token, roleFilter],
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleDeactivate = async (userId: string) => {
    setActionError(null);
    try {
      await deactivateUser(token as string, userId);
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not deactivate user.");
    }
  };

  const handleReactivate = async (userId: string) => {
    setActionError(null);
    try {
      await reactivateUser(token as string, userId);
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not reactivate user.");
    }
  };

  return (
    <div>
      <h1 className="page-title">Users</h1>

      <CreateUserForm token={token as string} onCreated={reload} />
      <PendingApprovals token={token as string} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div className="section-heading" style={{ margin: 0 }}>
          All users
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as Role | "")}>
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <div className="empty-state">Loading users...</div>}
      {error && <div className="error-text">{error}</div>}
      {actionError && <div className="error-text">{actionError}</div>}

      {data && data.length === 0 && (
        <EmptyState title="No users found" body="Try a different role filter, or create a user above." />
      )}

      {data && data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((user) =>
              editingId === user.id ? (
                <EditUserRow
                  key={user.id}
                  user={user}
                  token={token as string}
                  onSaved={() => {
                    setEditingId(null);
                    reload();
                  }}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <tr key={user.id}>
                  <td>{user.full_name ?? "—"}</td>
                  <td>{user.email}</td>
                  <td>{user.role ?? "—"}</td>
                  <td style={{ display: "flex", gap: 8 }}>
                    <button className="btn btn-secondary" type="button" onClick={() => setEditingId(user.id)}>
                      Edit
                    </button>
                    {user.role === "student" && (
                      <Link className="btn btn-secondary" to={`/admin/students/${user.id}/result`}>
                        View Result
                      </Link>
                    )}
                    <button
                      className="btn btn-secondary"
                      type="button"
                      onClick={() => handleDeactivate(user.id)}
                    >
                      Deactivate
                    </button>
                    <button
                      className="btn btn-secondary"
                      type="button"
                      onClick={() => handleReactivate(user.id)}
                    >
                      Reactivate
                    </button>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
