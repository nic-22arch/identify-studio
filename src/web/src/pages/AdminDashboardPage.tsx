import { EmptyState } from "../components/EmptyState";
import { getAdminDashboard } from "../api/admin";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";

export function AdminDashboardPage() {
  const { token } = useAuth();
  const { data, error, isLoading } = useAsync(() => getAdminDashboard(token as string), [token]);

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>

      {isLoading && <div className="empty-state">Loading summary...</div>}
      {error && <div className="error-text">{error}</div>}

      {data && (
        <>
          <div className="stat-grid">
            <div className="card stat-card">
              <div className="stat-value">{data.total_sessions}</div>
              <div className="stat-label">Total sessions</div>
            </div>
            <div className="card stat-card">
              <div className="stat-value">{data.upcoming_sessions}</div>
              <div className="stat-label">Upcoming sessions</div>
            </div>
            <div className="card stat-card">
              <div className="stat-value">{data.pending_quiz_grading}</div>
              <div className="stat-label">Pending grading</div>
            </div>
            {Object.entries(data.user_counts_by_role).map(([role, count]) => (
              <div className="card stat-card" key={role}>
                <div className="stat-value">{count}</div>
                <div className="stat-label">{role}s</div>
              </div>
            ))}
          </div>

          <h2 className="section-heading">Recent signups</h2>
          {data.recent_signups.length === 0 ? (
            <EmptyState title="No recent signups" body="New accounts will appear here as people register." />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_signups.map((u) => (
                  <tr key={u.id}>
                    <td>{u.full_name ?? "—"}</td>
                    <td>{u.email}</td>
                    <td>{u.role ? <span className="badge badge-completed">{u.role}</span> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}
