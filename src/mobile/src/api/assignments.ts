import type {
  Assignment,
  AssignmentAttachment,
  AssignmentDetail,
  AssignmentSubmission,
  SubmissionAttachment,
} from "../types/assignment";
import { apiRequest } from "./client";

export interface CreateAssignmentBody {
  title: string;
  instructions?: string;
  rubric?: string;
  due_date: string;
  student_ids: string[];
}

export async function createAssignment(
  body: CreateAssignmentBody,
  token: string,
): Promise<AssignmentDetail> {
  return apiRequest<AssignmentDetail>("/mentor/assignments", { method: "POST", body, token });
}

export async function listMyAssignments(token: string): Promise<Assignment[]> {
  return apiRequest<Assignment[]>("/mentor/assignments", { token });
}

export async function getAssignment(assignmentId: string, token: string): Promise<AssignmentDetail> {
  return apiRequest<AssignmentDetail>(`/mentor/assignments/${assignmentId}`, { token });
}

/** `file` is a picked document: {uri, name, mimeType} from expo-document-picker. */
export async function addAssignmentAttachment(
  assignmentId: string,
  file: { uri: string; name: string; mimeType?: string | null },
  token: string,
): Promise<AssignmentAttachment> {
  const formData = new FormData();
  formData.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.mimeType ?? "application/octet-stream",
  } as unknown as Blob);

  return apiRequest<AssignmentAttachment>(`/mentor/assignments/${assignmentId}/attachments`, {
    method: "POST",
    body: formData,
    token,
  });
}

export async function deleteAssignmentAttachment(
  assignmentId: string,
  attachmentId: string,
  token: string,
): Promise<void> {
  await apiRequest<void>(`/mentor/assignments/${assignmentId}/attachments/${attachmentId}`, {
    method: "DELETE",
    token,
  });
}

export async function listAssignmentSubmissions(
  assignmentId: string,
  token: string,
): Promise<AssignmentSubmission[]> {
  return apiRequest<AssignmentSubmission[]>(`/mentor/assignments/${assignmentId}/submissions`, {
    token,
  });
}

export async function listSubmissionAttachmentsForMentor(
  submissionId: string,
  token: string,
): Promise<SubmissionAttachment[]> {
  return apiRequest<SubmissionAttachment[]>(
    `/mentor/assignment-submissions/${submissionId}/attachments`,
    { token },
  );
}

export async function gradeAssignmentSubmission(
  submissionId: string,
  body: { score: number; feedback?: string },
  token: string,
): Promise<AssignmentSubmission> {
  return apiRequest<AssignmentSubmission>(`/mentor/assignment-submissions/${submissionId}/grade`, {
    method: "POST",
    body,
    token,
  });
}

// --- Student-facing (Part 8) ---

export async function listAssignedAssignments(token: string): Promise<AssignmentDetail[]> {
  return apiRequest<AssignmentDetail[]>("/assignments/me", { token });
}

export async function getMyAssignment(assignmentId: string, token: string): Promise<AssignmentDetail> {
  return apiRequest<AssignmentDetail>(`/assignments/${assignmentId}`, { token });
}

export async function getMySubmission(
  assignmentId: string,
  token: string,
): Promise<AssignmentSubmission | null> {
  return apiRequest<AssignmentSubmission | null>(`/assignments/${assignmentId}/submission`, { token });
}

export async function submitAssignment(
  assignmentId: string,
  token: string,
): Promise<AssignmentSubmission> {
  return apiRequest<AssignmentSubmission>(`/assignments/${assignmentId}/submissions`, {
    method: "POST",
    token,
  });
}

export async function listMySubmissionAttachments(
  submissionId: string,
  token: string,
): Promise<SubmissionAttachment[]> {
  return apiRequest<SubmissionAttachment[]>(`/assignments/submissions/${submissionId}/attachments`, {
    token,
  });
}

export async function addSubmissionAttachment(
  submissionId: string,
  file: { uri: string; name: string; mimeType?: string | null },
  token: string,
): Promise<SubmissionAttachment> {
  const formData = new FormData();
  formData.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.mimeType ?? "application/octet-stream",
  } as unknown as Blob);

  return apiRequest<SubmissionAttachment>(`/assignments/submissions/${submissionId}/attachments`, {
    method: "POST",
    body: formData,
    token,
  });
}

export async function deleteSubmissionAttachment(
  submissionId: string,
  attachmentId: string,
  token: string,
): Promise<void> {
  await apiRequest<void>(`/assignments/submissions/${submissionId}/attachments/${attachmentId}`, {
    method: "DELETE",
    token,
  });
}
