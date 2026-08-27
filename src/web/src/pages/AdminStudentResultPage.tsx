import { useState } from "react";
import { Link, useParams } from "react-router-dom";

import { getStudentDashboard, overrideAssessmentResult } from "../api/admin";
import { ApiError } from "../api/client";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import { PATHWAYS, type Pathway } from "../types/admin";
import type { StudentDashboard } from "../types/mentor";

function ResultForm({ token, dashboard }: { token: string; dashboard: StudentDashboard }) {
  const [scores, setScores] = useState<Record<Pathway, string>>(
    Object.fromEntries(
      dashboard.result.scores.map((s) => [s.pathway, String(s.percentage)]),
    ) as Record<Pathway, string>,
  );
  const [primaryPathway, setPrimaryPathway] = useState<Pathway>(
    dashboard.result.primary_pathway as Pathway,
  );
  const [secondaryStrengths, setSecondaryStrengths] = useState<Pathway[]>(
    dashboard.result.secondary_strengths as Pathway[],
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const toggleSecondary = (pathway: Pathway) => {
    setSecondaryStrengths((prev) =>
      prev.includes(pathway) ? prev.filter((p) => p !== pathway) : [...prev, pathway],
    );
  };

  const handleSave = async () => {
    setSaveError(null);
    setSaved(false);
    setSaving(true);
    try {
      await overrideAssessmentResult(token, dashboard.result.attempt_id, {
        scores: Object.fromEntries(
          PATHWAYS.map(({ value }) => [value, Number(scores[value])]),
        ) as Partial<Record<Pathway, number>>,
        primary_pathway: primaryPathway,
        secondary_strengths: secondaryStrengths,
      });
      setSaved(true);
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 480 }}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Pathway scores
      </div>
      {PATHWAYS.map(({ value, label }) => (
        <div key={value} className="form-field" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <label style={{ flex: 1, marginBottom: 0 }} htmlFor={`score-${value}`}>
            {label}
          </label>
          <input
            id={`score-${value}`}
            type="number"
            style={{ width: 100 }}
            value={scores[value]}
            onChange={(e) => setScores((prev) => ({ ...prev, [value]: e.target.value }))}
          />
        </div>
      ))}

      <div className="section-heading">Primary pathway</div>
      <select value={primaryPathway} onChange={(e) => setPrimaryPathway(e.target.value as Pathway)}>
        {PATHWAYS.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      <div className="section-heading">Secondary strengths</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        {PATHWAYS.filter((p) => p.value !== primaryPathway).map(({ value, label }) => (
          <label key={value} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={secondaryStrengths.includes(value)}
              onChange={() => toggleSecondary(value)}
            />
            {label}
          </label>
        ))}
      </div>

      {saveError && <div className="error-text">{saveError}</div>}

      <button className="btn btn-primary" type="button" disabled={saving} onClick={handleSave}>
        {saving ? "Saving..." : saved ? "Saved" : "Save changes"}
      </button>
    </div>
  );
}

export function AdminStudentResultPage() {
  const { studentId } = useParams<{ studentId: string }>();
  const { token } = useAuth();
  const { data, error, isLoading } = useAsync(
    () => getStudentDashboard(token as string, studentId as string),
    [token, studentId],
  );

  return (
    <div>
      <Link className="back-link" to="/admin/users">
        &larr; Back to users
      </Link>
      <h1 className="page-title">Assessment result</h1>

      {isLoading && <div className="empty-state">Loading student result...</div>}
      {error && <div className="error-text">{error}</div>}

      {data && <ResultForm token={token as string} dashboard={data} />}
    </div>
  );
}
