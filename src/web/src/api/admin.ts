import type {
  AdminDashboardSummary,
  AdminUser,
  Lesson,
  MentorLink,
  ParentLink,
  Pathway,
  ProgramModule,
  Question,
  QuestionImportResult,
  Quiz,
  Role,
  Skill,
} from "../types/admin";
import type { AssessmentResult, MentorSession, StudentDashboard } from "../types/mentor";
import { apiRequest, ApiError, API_BASE_URL } from "./client";

// --- Dashboard ---

export async function getAdminDashboard(token: string): Promise<AdminDashboardSummary> {
  return apiRequest<AdminDashboardSummary>("/admin/dashboard", { token });
}

// --- Users ---

export async function listUsers(token: string, role?: Role): Promise<AdminUser[]> {
  const query = role ? `?role=${encodeURIComponent(role)}` : "";
  return apiRequest<AdminUser[]>(`/admin/users${query}`, { token });
}

export async function createUser(
  token: string,
  body: { email: string; password: string; full_name: string; role: Role },
): Promise<AdminUser> {
  return apiRequest<AdminUser>("/admin/users", { method: "POST", token, body });
}

export async function updateUser(
  token: string,
  userId: string,
  body: { full_name?: string; role?: Role },
): Promise<AdminUser> {
  return apiRequest<AdminUser>(`/admin/users/${userId}`, { method: "PATCH", token, body });
}

export async function listPendingUsers(token: string): Promise<AdminUser[]> {
  return apiRequest<AdminUser[]>("/admin/users?pending=true", { token });
}

export async function approveUser(token: string, userId: string): Promise<AdminUser> {
  return apiRequest<AdminUser>(`/admin/users/${userId}/approve`, { method: "POST", token });
}

export async function deactivateUser(token: string, userId: string): Promise<void> {
  await apiRequest<void>(`/admin/users/${userId}/deactivate`, { method: "POST", token });
}

export async function reactivateUser(token: string, userId: string): Promise<void> {
  await apiRequest<void>(`/admin/users/${userId}/reactivate`, { method: "POST", token });
}

export async function createParentLink(
  token: string,
  parentId: string,
  studentId: string,
): Promise<void> {
  await apiRequest<void>("/admin/parent-links", {
    method: "POST",
    token,
    body: { parent_id: parentId, student_id: studentId },
  });
}

export async function createMentorLink(
  token: string,
  mentorId: string,
  studentId: string,
): Promise<void> {
  await apiRequest<void>("/admin/mentor-links", {
    method: "POST",
    token,
    body: { mentor_id: mentorId, student_id: studentId },
  });
}

export async function listParentLinks(token: string): Promise<ParentLink[]> {
  return apiRequest<ParentLink[]>("/admin/parent-links", { token });
}

export async function updateParentLink(
  token: string,
  linkId: string,
  studentId: string,
): Promise<ParentLink> {
  return apiRequest<ParentLink>(`/admin/parent-links/${linkId}`, {
    method: "PATCH",
    token,
    body: { student_id: studentId },
  });
}

export async function deleteParentLink(token: string, linkId: string): Promise<void> {
  await apiRequest<void>(`/admin/parent-links/${linkId}`, { method: "DELETE", token });
}

export async function listMentorLinks(token: string): Promise<MentorLink[]> {
  return apiRequest<MentorLink[]>("/admin/mentor-links", { token });
}

export async function updateMentorLink(
  token: string,
  linkId: string,
  studentId: string,
): Promise<MentorLink> {
  return apiRequest<MentorLink>(`/admin/mentor-links/${linkId}`, {
    method: "PATCH",
    token,
    body: { student_id: studentId },
  });
}

export async function deleteMentorLink(token: string, linkId: string): Promise<void> {
  await apiRequest<void>(`/admin/mentor-links/${linkId}`, { method: "DELETE", token });
}

export async function broadcastNotification(
  token: string,
  body: { message: string; user_id?: string; role?: Role },
): Promise<{ recipients_notified: number }> {
  return apiRequest<{ recipients_notified: number }>("/admin/notifications/broadcast", {
    method: "POST",
    token,
    body,
  });
}

export async function getStudentDashboard(
  token: string,
  studentId: string,
): Promise<StudentDashboard> {
  return apiRequest<StudentDashboard>(`/admin/students/${studentId}/dashboard`, { token });
}

export async function overrideAssessmentResult(
  token: string,
  attemptId: string,
  body: {
    scores?: Partial<Record<Pathway, number>>;
    primary_pathway?: Pathway;
    secondary_strengths?: Pathway[];
  },
): Promise<AssessmentResult> {
  return apiRequest<AssessmentResult>(`/admin/assessment-results/${attemptId}`, {
    method: "PATCH",
    token,
    body,
  });
}

// --- Sessions ---
// No GET /admin/sessions exists (only mentors can list their own via
// /mentor/sessions) — admin can create/edit/cancel by id but can't browse
// a live list from this dashboard yet.

export async function createSession(
  token: string,
  body: {
    mentor_id: string;
    student_id: string;
    scheduled_at: string;
    venue?: string;
    duration_minutes?: number;
  },
): Promise<MentorSession> {
  return apiRequest<MentorSession>("/admin/sessions", { method: "POST", token, body });
}

export async function updateSession(
  token: string,
  sessionId: string,
  body: { scheduled_at?: string; venue?: string; duration_minutes?: number },
): Promise<MentorSession> {
  return apiRequest<MentorSession>(`/admin/sessions/${sessionId}`, {
    method: "PATCH",
    token,
    body,
  });
}

export async function cancelSession(token: string, sessionId: string): Promise<void> {
  await apiRequest<void>(`/admin/sessions/${sessionId}`, { method: "DELETE", token });
}

// --- Program modules & lessons ---

export async function listProgramModules(token: string): Promise<ProgramModule[]> {
  return apiRequest<ProgramModule[]>("/admin/program-modules", { token });
}

export async function createProgramModule(
  token: string,
  body: { pathway?: string | null; module_name: string; module_type: string },
): Promise<ProgramModule> {
  return apiRequest<ProgramModule>("/admin/program-modules", { method: "POST", token, body });
}

export async function updateProgramModule(
  token: string,
  moduleId: string,
  body: { pathway?: string | null; module_name: string; module_type: string },
): Promise<ProgramModule> {
  return apiRequest<ProgramModule>(`/admin/program-modules/${moduleId}`, {
    method: "PATCH",
    token,
    body,
  });
}

export async function deleteProgramModule(token: string, moduleId: string): Promise<void> {
  await apiRequest<void>(`/admin/program-modules/${moduleId}`, { method: "DELETE", token });
}

export async function listLessons(token: string, moduleId: string): Promise<Lesson[]> {
  return apiRequest<Lesson[]>(`/admin/program-modules/${moduleId}/lessons`, { token });
}

export async function createLesson(
  token: string,
  moduleId: string,
  body: { title: string; content_url?: string; order_index?: number },
): Promise<Lesson> {
  return apiRequest<Lesson>(`/admin/program-modules/${moduleId}/lessons`, {
    method: "POST",
    token,
    body,
  });
}

export async function updateLesson(
  token: string,
  lessonId: string,
  body: { title?: string; content_url?: string; order_index?: number },
): Promise<Lesson> {
  return apiRequest<Lesson>(`/admin/lessons/${lessonId}`, { method: "PATCH", token, body });
}

export async function deleteLesson(token: string, lessonId: string): Promise<void> {
  await apiRequest<void>(`/admin/lessons/${lessonId}`, { method: "DELETE", token });
}

// --- Skills ---

export async function listSkills(token: string): Promise<Skill[]> {
  return apiRequest<Skill[]>("/admin/skills", { token });
}

export async function createSkill(
  token: string,
  body: { pathway?: string | null; skill_type?: string | null; skill_name: string; order_index?: number },
): Promise<Skill> {
  return apiRequest<Skill>("/admin/skills", { method: "POST", token, body });
}

export async function updateSkill(
  token: string,
  skillId: string,
  body: { pathway?: string | null; skill_type?: string | null; skill_name: string; order_index?: number },
): Promise<Skill> {
  return apiRequest<Skill>(`/admin/skills/${skillId}`, { method: "PATCH", token, body });
}

export async function deleteSkill(token: string, skillId: string): Promise<void> {
  await apiRequest<void>(`/admin/skills/${skillId}`, { method: "DELETE", token });
}

// --- Quizzes ---

export async function listQuizzes(token: string, lessonId?: string): Promise<Quiz[]> {
  const query = lessonId ? `?lesson_id=${encodeURIComponent(lessonId)}` : "";
  return apiRequest<Quiz[]>(`/admin/quizzes${query}`, { token });
}

export async function createQuiz(
  token: string,
  body: {
    lesson_id: string;
    title: string;
    instructions?: string;
    questions?: Quiz["questions"];
    max_attempts?: number | null;
    time_limit_minutes?: number | null;
  },
): Promise<Quiz> {
  return apiRequest<Quiz>("/admin/quizzes", { method: "POST", token, body });
}

export async function updateQuiz(
  token: string,
  quizId: string,
  body: {
    title?: string;
    instructions?: string;
    questions?: Quiz["questions"];
    max_attempts?: number | null;
    time_limit_minutes?: number | null;
  },
): Promise<Quiz> {
  return apiRequest<Quiz>(`/admin/quizzes/${quizId}`, { method: "PATCH", token, body });
}

export async function deleteQuiz(token: string, quizId: string): Promise<void> {
  await apiRequest<void>(`/admin/quizzes/${quizId}`, { method: "DELETE", token });
}

// --- Assessment questions ---

export async function listQuestions(token: string): Promise<Question[]> {
  return apiRequest<Question[]>("/assessments/questions", { token });
}

export async function createQuestion(
  token: string,
  body: {
    text: string;
    question_type: string;
    pathway_weights: Record<string, number>;
    options?: Question["options"];
  },
): Promise<Question> {
  return apiRequest<Question>("/admin/questions", { method: "POST", token, body });
}

export async function updateQuestion(
  token: string,
  questionId: string,
  body: {
    text?: string;
    question_type?: string;
    pathway_weights?: Record<string, number>;
    options?: Question["options"];
  },
): Promise<Question> {
  return apiRequest<Question>(`/admin/questions/${questionId}`, { method: "PATCH", token, body });
}

export async function importQuestions(token: string, file: File): Promise<QuestionImportResult> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/admin/questions/import`, {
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

  return (await response.json()) as QuestionImportResult;
}
