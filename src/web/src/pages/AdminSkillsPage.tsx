import { useState, type FormEvent } from "react";

import { EmptyState } from "../components/EmptyState";
import { createSkill, deleteSkill, listSkills } from "../api/admin";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import { PATHWAYS, type Pathway, type SkillType } from "../types/admin";

function CreateSkillForm({ token, onCreated }: { token: string; onCreated: () => void }) {
  const [skillName, setSkillName] = useState("");
  const [isPathwaySkill, setIsPathwaySkill] = useState(false);
  const [pathway, setPathway] = useState<Pathway>("smet");
  const [skillType, setSkillType] = useState<SkillType>("hard");
  const [orderIndex, setOrderIndex] = useState("0");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      await createSkill(token, {
        skill_name: skillName,
        order_index: Number(orderIndex) || 0,
        pathway: isPathwaySkill ? pathway : null,
        skill_type: isPathwaySkill ? skillType : null,
      });
      setSkillName("");
      setOrderIndex("0");
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create skill.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="card" style={{ marginBottom: 24 }} onSubmit={handleSubmit}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Create skill
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
        <div className="form-field">
          <label htmlFor="skill-name">Skill name</label>
          <input id="skill-name" required value={skillName} onChange={(e) => setSkillName(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="skill-order">Order</label>
          <input
            id="skill-order"
            type="number"
            value={orderIndex}
            onChange={(e) => setOrderIndex(e.target.value)}
          />
        </div>
      </div>
      <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 16, fontSize: 13 }}>
        <input
          type="checkbox"
          checked={isPathwaySkill}
          onChange={(e) => setIsPathwaySkill(e.target.checked)}
        />
        Pathway-specific skill (unchecked = core skill everyone develops)
      </label>
      {isPathwaySkill && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
          <div className="form-field">
            <label htmlFor="skill-pathway">Pathway</label>
            <select id="skill-pathway" value={pathway} onChange={(e) => setPathway(e.target.value as Pathway)}>
              {PATHWAYS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="skill-type">Hard / soft skill</label>
            <select id="skill-type" value={skillType} onChange={(e) => setSkillType(e.target.value as SkillType)}>
              <option value="hard">Hard skill</option>
              <option value="soft">Soft skill</option>
            </select>
          </div>
        </div>
      )}
      {error && <div className="error-text">{error}</div>}
      <button className="btn btn-primary" type="submit" disabled={isSaving}>
        {isSaving ? "Creating..." : "Create skill"}
      </button>
    </form>
  );
}

export function AdminSkillsPage() {
  const { token } = useAuth();
  const { data, error, isLoading, reload } = useAsync(() => listSkills(token as string), [token]);

  const handleDelete = async (skillId: string) => {
    await deleteSkill(token as string, skillId);
    reload();
  };

  return (
    <div>
      <h1 className="page-title">Skills</h1>

      <CreateSkillForm token={token as string} onCreated={reload} />

      {isLoading && <div className="empty-state">Loading skills...</div>}
      {error && <div className="error-text">{error}</div>}
      {data && data.length === 0 && (
        <EmptyState title="No skills yet" body="Add the first skill using the form above." />
      )}

      {data && data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Skill</th>
              <th>Pathway</th>
              <th>Type</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data
              .slice()
              .sort((a, b) => a.order_index - b.order_index)
              .map((skill) => (
                <tr key={skill.id}>
                  <td>{skill.order_index}</td>
                  <td>{skill.skill_name}</td>
                  <td>{skill.pathway ?? "Core"}</td>
                  <td>{skill.skill_type ?? "—"}</td>
                  <td>
                    <button className="btn btn-secondary" type="button" onClick={() => handleDelete(skill.id)}>
                      Delete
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
