import { useRef, useState, type FormEvent } from "react";

import { EmptyState } from "../components/EmptyState";
import { createQuestion, importQuestions, listQuestions } from "../api/admin";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import { PATHWAYS, type Pathway, type QuestionImportResult, type QuestionType } from "../types/admin";

function CreateQuestionForm({ token, onCreated }: { token: string; onCreated: () => void }) {
  const [text, setText] = useState("");
  const [questionType, setQuestionType] = useState<QuestionType>("likert");
  const [weights, setWeights] = useState<Record<Pathway, string>>({
    smet: "",
    music_and_movement: "",
    academia: "",
    creative_art: "",
  });
  const [optionsText, setOptionsText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      if (questionType === "likert") {
        const pathwayWeights: Record<string, number> = {};
        for (const p of PATHWAYS) {
          const raw = weights[p.value];
          if (raw) pathwayWeights[p.value] = Number(raw);
        }
        await createQuestion(token, { text, question_type: "likert", pathway_weights: pathwayWeights });
      } else {
        const options = optionsText
          .split(",")
          .map((label) => label.trim())
          .filter(Boolean)
          .map((label, i) => ({ id: `opt${i + 1}`, label, pathway_weights: {} as Record<Pathway, number> }));
        await createQuestion(token, {
          text,
          question_type: "multiple_choice",
          pathway_weights: {},
          options,
        });
      }
      setText("");
      setWeights({ smet: "", music_and_movement: "", academia: "", creative_art: "" });
      setOptionsText("");
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create question.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="card" style={{ marginBottom: 24 }} onSubmit={handleSubmit}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Create question
      </div>
      <div className="form-field">
        <label htmlFor="question-text">Question text</label>
        <textarea id="question-text" required rows={2} value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <div className="form-field">
        <label htmlFor="question-type">Type</label>
        <select
          id="question-type"
          value={questionType}
          onChange={(e) => setQuestionType(e.target.value as QuestionType)}
        >
          <option value="likert">Likert (1-5 scale)</option>
          <option value="multiple_choice">Multiple choice</option>
        </select>
      </div>

      {questionType === "likert" ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
          {PATHWAYS.map((p) => (
            <div className="form-field" key={p.value}>
              <label htmlFor={`weight-${p.value}`}>{p.label} weight</label>
              <input
                id={`weight-${p.value}`}
                type="number"
                step="0.1"
                value={weights[p.value]}
                onChange={(e) => setWeights((w) => ({ ...w, [p.value]: e.target.value }))}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="form-field">
          <label htmlFor="question-options">Options (comma-separated)</label>
          <input
            id="question-options"
            value={optionsText}
            onChange={(e) => setOptionsText(e.target.value)}
            placeholder="Option A, Option B, Option C"
          />
        </div>
      )}

      {error && <div className="error-text">{error}</div>}
      <button className="btn btn-primary" type="submit" disabled={isSaving || !text}>
        {isSaving ? "Creating..." : "Create question"}
      </button>
    </form>
  );
}

function ImportQuestionsForm({ token, onImported }: { token: string; onImported: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<QuestionImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    setError(null);
    setResult(null);
    setIsSaving(true);
    try {
      const importResult = await importQuestions(token, file);
      setResult(importResult);
      if (fileRef.current) fileRef.current.value = "";
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not import questions.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="card" style={{ marginBottom: 24 }} onSubmit={handleSubmit}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Bulk import from .docx
      </div>
      <p style={{ color: "var(--color-text-secondary)", fontSize: 13 }}>
        A single Word table: a "Question" column plus one column per pathway (SMET, Music and
        Movement, Academia, Creative Art). Each row becomes a LIKERT question.
      </p>
      <div className="form-field">
        <input ref={fileRef} type="file" accept=".docx" required />
      </div>
      {error && <div className="error-text">{error}</div>}
      {result && (
        <div style={{ marginBottom: 16, fontSize: 13 }}>
          <div style={{ color: "#14875c" }}>{result.created} question(s) created.</div>
          {result.errors.length > 0 && (
            <ul style={{ color: "var(--color-coral)", margin: "4px 0 0", paddingLeft: 18 }}>
              {result.errors.map((e, i) => (
                <li key={i}>
                  Row {e.row}: {e.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <button className="btn btn-primary" type="submit" disabled={isSaving}>
        {isSaving ? "Importing..." : "Import"}
      </button>
    </form>
  );
}

export function AdminQuestionsPage() {
  const { token } = useAuth();
  const { data, error, isLoading, reload } = useAsync(() => listQuestions(token as string), [token]);

  return (
    <div>
      <h1 className="page-title">Assessment questions</h1>

      <CreateQuestionForm token={token as string} onCreated={reload} />
      <ImportQuestionsForm token={token as string} onImported={reload} />

      {isLoading && <div className="empty-state">Loading questions...</div>}
      {error && <div className="error-text">{error}</div>}
      {data && data.length === 0 && (
        <EmptyState title="No questions yet" body="Create one above, or bulk import from a .docx file." />
      )}

      {data && data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Text</th>
              <th>Type</th>
            </tr>
          </thead>
          <tbody>
            {data.map((q) => (
              <tr key={q.id}>
                <td>{q.text}</td>
                <td>{q.question_type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
