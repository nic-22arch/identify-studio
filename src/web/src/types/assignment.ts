/** Mirrors app.models.assignment.Assignment (src/backend). */
export interface Assignment {
  id: string;
  mentor_id: string;
  title: string;
  instructions: string | null;
  rubric: string | null;
  due_date: string;
  created_at: string;
}

/** Mirrors app.models.assignment.AssignmentTarget (src/backend). */
export interface AssignmentTarget {
  id: string;
  assignment_id: string;
  student_id: string;
  created_at: string;
}

/** Mirrors app.models.assignment.AssignmentAttachment (src/backend). */
export interface AssignmentAttachment {
  id: string;
  assignment_id: string;
  file_name: string;
  content_type: string | null;
  uploaded_at: string;
  url: string;
}

/** Mirrors app.models.assignment.AssignmentDetail (src/backend). */
export interface AssignmentDetail extends Assignment {
  targets: AssignmentTarget[];
  attachments: AssignmentAttachment[];
}

/** Mirrors app.models.assignment.AssignmentSubmissionStatus (src/backend). */
export type AssignmentSubmissionStatus = "submitted" | "graded";

/** Mirrors app.models.assignment.SubmissionAttachment (src/backend). */
export interface SubmissionAttachment {
  id: string;
  submission_id: string;
  file_name: string;
  content_type: string | null;
  uploaded_at: string;
  url: string;
}

/** Mirrors app.models.assignment.AssignmentSubmission (src/backend). */
export interface AssignmentSubmission {
  id: string;
  assignment_id: string;
  student_id: string;
  status: AssignmentSubmissionStatus;
  score: number | null;
  feedback: string | null;
  graded_by: string | null;
  submitted_at: string;
  graded_at: string | null;
}
