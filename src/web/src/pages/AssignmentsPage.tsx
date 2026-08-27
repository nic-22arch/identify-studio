import { Link, useNavigate } from "react-router-dom";

import { EmptyState } from "../components/EmptyState";
import { listMyAssignments } from "../api/assignments";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";

export function AssignmentsPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const { data, error, isLoading } = useAsync(() => listMyAssignments(token as string), [token]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 className="page-title">Assignments</h1>
        <Link className="btn btn-primary" to="/assignments/new">
          New assignment
        </Link>
      </div>

      {isLoading && <div className="empty-state">Loading assignments...</div>}
      {error && <div className="error-text">{error}</div>}

      {data && data.length === 0 && (
        <EmptyState
          title="No assignments yet"
          body="Assignments you create for your students will show up here."
          ctaLabel="New assignment"
          onCtaClick={() => navigate("/assignments/new")}
        />
      )}

      {data && data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Due</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data
              .slice()
              .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())
              .map((assignment) => (
                <tr key={assignment.id}>
                  <td>{assignment.title}</td>
                  <td>{new Date(assignment.due_date).toLocaleString()}</td>
                  <td>
                    <Link className="btn btn-secondary" to={`/assignments/${assignment.id}`}>
                      View
                    </Link>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
