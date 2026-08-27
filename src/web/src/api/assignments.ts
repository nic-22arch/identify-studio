import type {
  Assignment,
  AssignmentAttachment,
  AssignmentDetail,
  AssignmentSubmission,
  SubmissionAttachment,
} from "../types/assignment";
import { apiRequest, ApiError, API_BASE_URL } from "./client";

export interface CreateAssignmentBody {
  title: string;
  instructions?: string;
  rubric?: string;
  due_date: string;
  student_ids: string[];
}

export async function createAssignment(
  token: string,
  body: CreateAssignmentBody,
): Promise<AssignmentDetail> {
  return apiRequest<AssignmentDetail>("/mentor/assignments", { method: "POST", token, body });
}

export async function listMyAssignments(token: string): Promise<Assignment[]> {
  return apiRequest<Assignment[]>("/mentor/assignments", { token });
}

export async function getAssignment(token: string, assignmentId: string): Promise<AssignmentDetail> {
  return apiRequest<AssignmentDetail>(`/mentor/assignments/${assignmentId}`, { token });
}

// apiRequest always sets Content-Type: application/json, which breaks a FormData
// body — raw fetch mirrors importQuestions' existing workaround in api/admin.ts.
export async function addAssignmentAttachment(
  token: string,
  assignmentId: string,
  file: File,
): Promise<AssignmentAttachment> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/mentor/assignments/${assignmentId}/attachments`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!response.ok) {
    let message = response.statusText;
    try {
      const data = await response.json();
      message = data.detail ?? message;
    } catch {
      // response body wasn't JSON
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as AssignmentAttachment;
}

export async function deleteAssignmentAttachment(
  token: string,
  assignmentId: string,
  attachmentId: string,
): Promise<void> {
  await apiRequest<void>(`/mentor/assignments/${assignmentId}/attachments/${attachmentId}`, {
    method: "DELETE",
    token,
  });
}

export async function listAssignmentSubmissions(
  token: string,
  assignmentId: string,
): Promise<AssignmentSubmission[]> {
  return apiRequest<AssignmentSubmission[]>(`/mentor/assignments/${assignmentId}/submissions`, {
    token,
  });
}

export async function listSubmissionAttachmentsForMentor(
  token: string,
  submissionId: string,
): Promise<SubmissionAttachment[]> {
  return apiRequest<SubmissionAttachment[]>(
    `/mentor/assignment-submissions/${submissionId}/attachments`,
    { token },
  );
}

export async function gradeAssignmentSubmission(
  token: string,
  submissionId: string,
  body: { score: number; feedback?: string },
): Promise<AssignmentSubmission> {
  return apiRequest<AssignmentSubmission>(`/mentor/assignment-submissions/${submissionId}/grade`, {
    method: "POST",
    token,
    body,
  });
}
