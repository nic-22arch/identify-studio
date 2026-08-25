import { getMentorDashboard } from "../api/mentor";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";

export function DashboardPage() {
  const { token } = useAuth();
  const { data, error, isLoading } = useAsync(
    () => getMentorDashboard(token as string),
    [token],
  );

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>

      {isLoading && <div className="empty-state">Loading summary...</div>}
      {error && <div className="error-text">{error}</div>}

      {data && (
        <div className="stat-grid">
          <div className="card stat-card">
            <div className="stat-value">{data.managed_student_count}</div>
            <div className="stat-label">Managed students</div>
          </div>
          <div className="card stat-card">
            <div className="stat-value">{data.pending_grading_count}</div>
            <div className="stat-label">Pending grading</div>
          </div>
          <div className="card stat-card">
            <div className="stat-value">{data.upcoming_session_count}</div>
            <div className="stat-label">Upcoming sessions</div>
          </div>
        </div>
      )}
    </div>
  );
}
