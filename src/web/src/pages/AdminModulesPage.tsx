import { useState, type FormEvent } from "react";

import { EmptyState } from "../components/EmptyState";
import {
  createLesson,
  createProgramModule,
  deleteLesson,
  deleteProgramModule,
  listLessons,
  listProgramModules,
} from "../api/admin";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import { PATHWAYS, type ModuleType, type Pathway } from "../types/admin";

function CreateModuleForm({ token, onCreated }: { token: string; onCreated: () => void }) {
  const [moduleName, setModuleName] = useState("");
  const [moduleType, setModuleType] = useState<ModuleType>("mandatory");
  const [pathway, setPathway] = useState<Pathway | "">("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      await createProgramModule(token, {
        module_name: moduleName,
        module_type: moduleType,
        pathway: pathway || null,
      });
      setModuleName("");
      setModuleType("mandatory");
      setPathway("");
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create module.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="card" style={{ marginBottom: 24 }} onSubmit={handleSubmit}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Create program module
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
        <div className="form-field">
          <label htmlFor="module-name">Module name</label>
          <input id="module-name" required value={moduleName} onChange={(e) => setModuleName(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="module-type">Type</label>
          <select id="module-type" value={moduleType} onChange={(e) => setModuleType(e.target.value as ModuleType)}>
            <option value="mandatory">Mandatory</option>
            <option value="pathway">Pathway</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="module-pathway">Pathway (pathway modules only)</label>
          <select
            id="module-pathway"
            value={pathway}
            onChange={(e) => setPathway(e.target.value as Pathway | "")}
            disabled={moduleType !== "pathway"}
          >
            <option value="">—</option>
            {PATHWAYS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      <button className="btn btn-primary" type="submit" disabled={isSaving}>
        {isSaving ? "Creating..." : "Create module"}
      </button>
    </form>
  );
}

function LessonsPanel({ token, moduleId }: { token: string; moduleId: string }) {
  const { data, error, isLoading, reload } = useAsync(
    () => listLessons(token, moduleId),
    [token, moduleId],
  );
  const [title, setTitle] = useState("");
  const [contentUrl, setContentUrl] = useState("");
  const [orderIndex, setOrderIndex] = useState("0");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setIsSaving(true);
    try {
      await createLesson(token, moduleId, {
        title,
        content_url: contentUrl || undefined,
        order_index: Number(orderIndex) || 0,
      });
      setTitle("");
      setContentUrl("");
      setOrderIndex("0");
      reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create lesson.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (lessonId: string) => {
    await deleteLesson(token, lessonId);
    reload();
  };

  return (
    <div className="card" style={{ marginTop: -8, marginBottom: 24, background: "var(--color-navy-soft)" }}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Lessons
      </div>

      {isLoading && <div className="empty-state">Loading lessons...</div>}
      {error && <div className="error-text">{error}</div>}

      {data && data.length === 0 && (
        <EmptyState title="No lessons yet" body="Add the first lesson for this module below." />
      )}

      {data && data.length > 0 && (
        <table style={{ marginBottom: 16 }}>
          <thead>
            <tr>
              <th>Order</th>
              <th>Title</th>
              <th>Content URL</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data
              .slice()
              .sort((a, b) => a.order_index - b.order_index)
              .map((lesson) => (
                <tr key={lesson.id}>
                  <td>{lesson.order_index}</td>
                  <td>{lesson.title}</td>
                  <td>{lesson.content_url ?? "—"}</td>
                  <td>
                    <button
                      className="btn btn-secondary"
                      type="button"
                      onClick={() => handleDelete(lesson.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      )}

      <form onSubmit={handleCreate} style={{ display: "grid", gridTemplateColumns: "2fr 2fr 1fr auto", gap: 12, alignItems: "end" }}>
        <div className="form-field" style={{ marginBottom: 0 }}>
          <label htmlFor="lesson-title">Title</label>
          <input id="lesson-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="form-field" style={{ marginBottom: 0 }}>
          <label htmlFor="lesson-content">Content URL</label>
          <input id="lesson-content" value={contentUrl} onChange={(e) => setContentUrl(e.target.value)} />
        </div>
        <div className="form-field" style={{ marginBottom: 0 }}>
          <label htmlFor="lesson-order">Order</label>
          <input
            id="lesson-order"
            type="number"
            value={orderIndex}
            onChange={(e) => setOrderIndex(e.target.value)}
          />
        </div>
        <button className="btn btn-primary" type="submit" disabled={isSaving}>
          {isSaving ? "Adding..." : "Add lesson"}
        </button>
      </form>
      {formError && <div className="error-text" style={{ marginTop: 8 }}>{formError}</div>}
    </div>
  );
}

export function AdminModulesPage() {
  const { token } = useAuth();
  const { data, error, isLoading, reload } = useAsync(
    () => listProgramModules(token as string),
    [token],
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleDelete = async (moduleId: string) => {
    await deleteProgramModule(token as string, moduleId);
    if (expandedId === moduleId) setExpandedId(null);
    reload();
  };

  return (
    <div>
      <h1 className="page-title">Program modules</h1>

      <CreateModuleForm token={token as string} onCreated={reload} />

      {isLoading && <div className="empty-state">Loading modules...</div>}
      {error && <div className="error-text">{error}</div>}
      {data && data.length === 0 && (
        <EmptyState title="No program modules yet" body="Create the first module using the form above." />
      )}

      {data &&
        data.map((module) => (
          <div key={module.id} style={{ marginBottom: expandedId === module.id ? 0 : 12 }}>
            <div className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong>{module.module_name}</strong>
                <div style={{ color: "var(--color-text-secondary)", fontSize: 13 }}>
                  {module.module_type}
                  {module.pathway ? ` · ${module.pathway}` : ""}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => setExpandedId(expandedId === module.id ? null : module.id)}
                >
                  {expandedId === module.id ? "Hide lessons" : "Manage lessons"}
                </button>
                <button className="btn btn-secondary" type="button" onClick={() => handleDelete(module.id)}>
                  Delete
                </button>
              </div>
            </div>
            {expandedId === module.id && (
              <div style={{ marginTop: 8, marginBottom: 12 }}>
                <LessonsPanel token={token as string} moduleId={module.id} />
              </div>
            )}
          </div>
        ))}
    </div>
  );
}
