import { Link } from "react-router-dom";

import { EmptyState } from "../components/EmptyState";
import { listMyStudents } from "../api/mentor";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";

export function StudentsPage() {
  const { token } = useAuth();
  const { data, error, isLoading } = useAsync(() => listMyStudents(token as string), [token]);

  return (
    <div>
      <h1 className="page-title">My students</h1>

      {isLoading && <div className="empty-state">Loading students...</div>}
      {error && <div className="error-text">{error}</div>}

      {data && data.length === 0 && (
        <EmptyState
          title="No students yet"
          body="Students linked to your mentor account will show up here."
        />
      )}

      {data && data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Linked since</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((student) => (
              <tr key={student.student_id}>
                <td>{student.student_id}</td>
                <td>{new Date(student.linked_at).toLocaleDateString()}</td>
                <td>
                  <Link className="btn btn-secondary" to={`/students/${student.student_id}`}>
                    View dashboard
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
