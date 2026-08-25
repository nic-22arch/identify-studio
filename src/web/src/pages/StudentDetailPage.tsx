import { Link, useParams } from "react-router-dom";

import { getStudentDashboard } from "../api/mentor";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import { pathwayColors, pathwayLabels } from "../theme/tokens";

export function StudentDetailPage() {
  const { studentId } = useParams<{ studentId: string }>();
  const { token } = useAuth();
  const { data, error, isLoading } = useAsync(
    () => getStudentDashboard(token as string, studentId as string),
    [token, studentId],
  );

  return (
    <div>
      <Link className="back-link" to="/students">
        &larr; Back to students
      </Link>
      <h1 className="page-title">Student dashboard</h1>

      {isLoading && <div className="empty-state">Loading student dashboard...</div>}
      {error && <div className="error-text">{error}</div>}

      {data && (
        <>
          <div className="card">
            <span
              className="pathway-pill"
              style={{ background: pathwayColors[data.result.primary_pathway] ?? "#0b1550" }}
            >
              {pathwayLabels[data.result.primary_pathway] ?? data.result.primary_pathway}
            </span>
            <p style={{ color: "var(--color-text-secondary)", marginTop: 12 }}>
              Secondary strengths:{" "}
              {data.result.secondary_strengths.length > 0
                ? data.result.secondary_strengths
                    .map((p) => pathwayLabels[p] ?? p)
                    .join(", ")
                : "None"}
            </p>

            <div className="section-heading">Overall progress</div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${Math.round(data.progress_percentage)}%` }}
              />
            </div>
            <p style={{ color: "var(--color-text-secondary)" }}>
              {Math.round(data.progress_percentage)}% complete
            </p>
          </div>

          <div className="section-heading">Enrollment modules</div>
          <table>
            <thead>
              <tr>
                <th>Module</th>
                <th>Type</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.enrollment.modules.map((mod) => (
                <tr key={mod.id}>
                  <td>{mod.module_name}</td>
                  <td>{mod.module_type}</td>
                  <td>
                    <span className={`badge badge-${mod.status === "completed" ? "completed" : "submitted"}`}>
                      {mod.status.replace("_", " ")}
                    </span>
                  </td>
                </tr>
              ))}
              {data.enrollment.modules.length === 0 && (
                <tr>
                  <td colSpan={3} className="empty-state">
                    No modules enrolled yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
