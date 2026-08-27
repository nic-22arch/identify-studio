import { useState, type FormEvent } from "react";

import { EmptyState } from "../components/EmptyState";
import { createQuiz, deleteQuiz, listLessons, listProgramModules, listQuizzes } from "../api/admin";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import type { QuizQuestion, QuizQuestionType } from "../types/admin";

interface DraftQuestion {
  prompt: string;
  question_type: QuizQuestionType;
  optionsText: string;
}

function QuestionBuilder({
  questions,
  onChange,
}: {
  questions: DraftQuestion[];
  onChange: (next: DraftQuestion[]) => void;
}) {
  const update = (index: number, patch: Partial<DraftQuestion>) => {
    onChange(questions.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const remove = (index: number) => onChange(questions.filter((_, i) => i !== index));

  const add = () => onChange([...questions, { prompt: "", question_type: "short_answer", optionsText: "" }]);

  return (
    <div style={{ marginBottom: 16 }}>
      {questions.map((q, i) => (
        <div key={i} className="card" style={{ marginBottom: 12, background: "var(--color-navy-soft)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr auto", gap: 12, alignItems: "end" }}>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Prompt</label>
              <input value={q.prompt} onChange={(e) => update(i, { prompt: e.target.value })} />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Type</label>
              <select
                value={q.question_type}
                onChange={(e) => update(i, { question_type: e.target.value as QuizQuestionType })}
              >
                <option value="short_answer">Short answer</option>
                <option value="multiple_choice">Multiple choice</option>
              </select>
            </div>
            <button className="btn btn-secondary" type="button" onClick={() => remove(i)}>
              Remove
            </button>
          </div>
          {q.question_type === "multiple_choice" && (
            <div className="form-field" style={{ marginTop: 12, marginBottom: 0 }}>
              <label>Options (comma-separated)</label>
              <input
                value={q.optionsText}
                onChange={(e) => update(i, { optionsText: e.target.value })}
                placeholder="Option A, Option B, Option C"
              />
            </div>
          )}
        </div>
      ))}
      <button className="btn btn-secondary" type="button" onClick={add}>
        Add question
      </button>
    </div>
  );
}

function draftsToQuestions(drafts: DraftQuestion[]): QuizQuestion[] {
  return drafts.map((d, i) => ({
    id: `q${i + 1}`,
    prompt: d.prompt,
    question_type: d.question_type,
    options:
      d.question_type === "multiple_choice"
        ? d.optionsText
            .split(",")
            .map((label) => label.trim())
            .filter(Boolean)
            .map((label, oi) => ({ id: `o${oi + 1}`, label }))
        : null,
  }));
}

function CreateQuizForm({
  token,
  lessonId,
  onCreated,
}: {
  token: string;
  lessonId: string;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [maxAttempts, setMaxAttempts] = useState("");
  const [timeLimit, setTimeLimit] = useState("");
  const [questions, setQuestions] = useState<DraftQuestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      await createQuiz(token, {
        lesson_id: lessonId,
        title,
        instructions: instructions || undefined,
        questions: draftsToQuestions(questions),
        max_attempts: maxAttempts ? Number(maxAttempts) : null,
        time_limit_minutes: timeLimit ? Number(timeLimit) : null,
      });
      setTitle("");
      setInstructions("");
      setMaxAttempts("");
      setTimeLimit("");
      setQuestions([]);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create quiz.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="card" style={{ marginBottom: 24 }} onSubmit={handleSubmit}>
      <div className="section-heading" style={{ marginTop: 0 }}>
        Create quiz for this lesson
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 16 }}>
        <div className="form-field">
          <label htmlFor="quiz-title">Title</label>
          <input id="quiz-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="quiz-max-attempts">Max attempts (blank = unlimited)</label>
          <input
            id="quiz-max-attempts"
            type="number"
            min={1}
            value={maxAttempts}
            onChange={(e) => setMaxAttempts(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="quiz-time-limit">Time limit, minutes (blank = untimed)</label>
          <input
            id="quiz-time-limit"
            type="number"
            min={1}
            value={timeLimit}
            onChange={(e) => setTimeLimit(e.target.value)}
          />
        </div>
      </div>
      <div className="form-field">
        <label htmlFor="quiz-instructions">Instructions</label>
        <textarea
          id="quiz-instructions"
          rows={2}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
        />
      </div>
      <QuestionBuilder questions={questions} onChange={setQuestions} />
      {error && <div className="error-text">{error}</div>}
      <button className="btn btn-primary" type="submit" disabled={isSaving || !title}>
        {isSaving ? "Creating..." : "Create quiz"}
      </button>
    </form>
  );
}

export function AdminQuizzesPage() {
  const { token } = useAuth();
  const { data: modules } = useAsync(() => listProgramModules(token as string), [token]);
  const [moduleId, setModuleId] = useState("");
  const { data: lessons } = useAsync(
    () => (moduleId ? listLessons(token as string, moduleId) : Promise.resolve([])),
    [token, moduleId],
  );
  const [lessonId, setLessonId] = useState("");
  const {
    data: quizzes,
    error,
    isLoading,
    reload,
  } = useAsync(
    () => (lessonId ? listQuizzes(token as string, lessonId) : Promise.resolve([])),
    [token, lessonId],
  );

  const handleDelete = async (quizId: string) => {
    await deleteQuiz(token as string, quizId);
    reload();
  };

  return (
    <div>
      <h1 className="page-title">Quizzes</h1>

      <div className="card" style={{ marginBottom: 24, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
        <div className="form-field" style={{ marginBottom: 0 }}>
          <label htmlFor="quiz-module">Program module</label>
          <select
            id="quiz-module"
            value={moduleId}
            onChange={(e) => {
              setModuleId(e.target.value);
              setLessonId("");
            }}
          >
            <option value="">Select a module...</option>
            {modules?.map((m) => (
              <option key={m.id} value={m.id}>
                {m.module_name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field" style={{ marginBottom: 0 }}>
          <label htmlFor="quiz-lesson">Lesson</label>
          <select
            id="quiz-lesson"
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
            disabled={!moduleId}
          >
            <option value="">Select a lesson...</option>
            {lessons?.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {lessonId && (
        <>
          <CreateQuizForm token={token as string} lessonId={lessonId} onCreated={reload} />

          {isLoading && <div className="empty-state">Loading quizzes...</div>}
          {error && <div className="error-text">{error}</div>}
          {quizzes && quizzes.length === 0 && (
            <EmptyState title="No quizzes yet" body="Create the first quiz for this lesson above." />
          )}

          {quizzes && quizzes.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Questions</th>
                  <th>Max attempts</th>
                  <th>Time limit</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {quizzes.map((quiz) => (
                  <tr key={quiz.id}>
                    <td>{quiz.title}</td>
                    <td>{quiz.questions.length}</td>
                    <td>{quiz.max_attempts ?? "Unlimited"}</td>
                    <td>{quiz.time_limit_minutes ? `${quiz.time_limit_minutes} min` : "Untimed"}</td>
                    <td>
                      <button className="btn btn-secondary" type="button" onClick={() => handleDelete(quiz.id)}>
                        Delete
                      </button>
                    </td>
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
