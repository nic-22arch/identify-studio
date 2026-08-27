import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { EmptyState } from "../components/EmptyState";
import { addAssignmentAttachment, createAssignment } from "../api/assignments";
import { listMyStudents } from "../api/mentor";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";

export function NewAssignmentPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const { data: students } = useAsync(() => listMyStudents(token as string), [token]);
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [rubric, setRubric] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const toggleStudent = (studentId: string) => {
    setStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId],
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !dueDate) return;
    setError(null);
    setIsSaving(true);
    try {
      const assignment = await createAssignment(token as string, {
        title: title.trim(),
        instructions: instructions.trim() || undefined,
        rubric: rubric.trim() || undefined,
        due_date: new Date(dueDate).toISOString(),
        student_ids: studentIds,
      });

      const files = fileRef.current?.files;
      if (files) {
        // Sequential — mirrors the avatar-upload/import-questions one-request
        // shape, and keeps upload order predictable if one fails partway.
        for (const file of Array.from(files)) {
          await addAssignmentAttachment(token as string, assignment.id, file);
        }
      }

      navigate(`/assignments/${assignment.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create assignment.");
      setIsSaving(false);
    }
  };

  return (
    <div>
      <h1 className="page-title">New assignment</h1>

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="assignment-title">Title</label>
          <input id="assignment-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="form-field">
          <label htmlFor="assignment-instructions">Instructions</label>
          <textarea
            id="assignment-instructions"
            rows={3}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="assignment-rubric">Rubric</label>
          <textarea id="assignment-rubric" rows={3} value={rubric} onChange={(e) => setRubric(e.target.value)} />
        </div>

        <div className="form-field">
          <label htmlFor="assignment-due">Due date</label>
          <input
            id="assignment-due"
            type="datetime-local"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label>Students</label>
          {students && students.length === 0 && (
            <EmptyState
              title="No students yet"
              body="Students linked to your mentor account will show up here."
            />
          )}
          {students &&
            students.map((student) => (
              <label key={student.student_id} style={{ display: "block", fontWeight: 400 }}>
                <input
                  type="checkbox"
                  checked={studentIds.includes(student.student_id)}
                  onChange={() => toggleStudent(student.student_id)}
                  style={{ marginRight: 8 }}
                />
                {student.student_id}
              </label>
            ))}
        </div>

        <div className="form-field">
          <label htmlFor="assignment-files">Attachments</label>
          <input id="assignment-files" ref={fileRef} type="file" multiple />
        </div>

        {error && <div className="error-text">{error}</div>}

        <button className="btn btn-primary" type="submit" disabled={isSaving || !title.trim() || !dueDate}>
          {isSaving ? "Creating..." : "Create assignment"}
        </button>
      </form>
    </div>
  );
}
