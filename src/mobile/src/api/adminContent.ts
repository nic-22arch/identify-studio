import type { Pathway } from "../types/pathway";
import type { Lesson, ModuleTypeValue, ProgramModule } from "../types/programModule";
import type { Question, QuestionOption, QuestionType } from "../types/assessment";
import type { Quiz, QuizQuestion } from "../types/quiz";
import type { Skill, SkillType } from "../types/skills";
import { apiRequest } from "./client";

// -- Questions (no delete endpoint on the backend — create/edit only) --

export async function listQuestions(): Promise<Question[]> {
  return apiRequest<Question[]>("/assessments/questions");
}

export async function createQuestion(
  body: {
    text: string;
    question_type: QuestionType;
    pathway_weights: Partial<Record<Pathway, number>>;
    options?: QuestionOption[] | null;
  },
  token: string,
): Promise<Question> {
  return apiRequest<Question>("/admin/questions", { method: "POST", body, token });
}

export async function updateQuestion(
  questionId: string,
  body: Partial<{
    text: string;
    question_type: QuestionType;
    pathway_weights: Partial<Record<Pathway, number>>;
    options: QuestionOption[] | null;
  }>,
  token: string,
): Promise<Question> {
  return apiRequest<Question>(`/admin/questions/${questionId}`, { method: "PATCH", body, token });
}

// -- Program modules --

export async function listProgramModules(token: string): Promise<ProgramModule[]> {
  return apiRequest<ProgramModule[]>("/admin/program-modules", { token });
}

export async function createProgramModule(
  body: { pathway?: Pathway | null; module_name: string; module_type: ModuleTypeValue },
  token: string,
): Promise<ProgramModule> {
  return apiRequest<ProgramModule>("/admin/program-modules", { method: "POST", body, token });
}

export async function updateProgramModule(
  moduleId: string,
  body: { pathway?: Pathway | null; module_name: string; module_type: ModuleTypeValue },
  token: string,
): Promise<ProgramModule> {
  return apiRequest<ProgramModule>(`/admin/program-modules/${moduleId}`, {
    method: "PATCH",
    body,
    token,
  });
}

export async function deleteProgramModule(moduleId: string, token: string): Promise<void> {
  await apiRequest<void>(`/admin/program-modules/${moduleId}`, { method: "DELETE", token });
}

// -- Lessons --

export async function listLessons(moduleId: string, token: string): Promise<Lesson[]> {
  return apiRequest<Lesson[]>(`/admin/program-modules/${moduleId}/lessons`, { token });
}

export async function createLesson(
  moduleId: string,
  body: { title: string; content_url?: string | null; order_index?: number },
  token: string,
): Promise<Lesson> {
  return apiRequest<Lesson>(`/admin/program-modules/${moduleId}/lessons`, {
    method: "POST",
    body,
    token,
  });
}

export async function updateLesson(
  lessonId: string,
  body: Partial<{ title: string; content_url: string | null; order_index: number }>,
  token: string,
): Promise<Lesson> {
  return apiRequest<Lesson>(`/admin/lessons/${lessonId}`, { method: "PATCH", body, token });
}

export async function deleteLesson(lessonId: string, token: string): Promise<void> {
  await apiRequest<void>(`/admin/lessons/${lessonId}`, { method: "DELETE", token });
}

// -- Skills --

export async function listSkills(token: string): Promise<Skill[]> {
  return apiRequest<Skill[]>("/admin/skills", { token });
}

export async function createSkill(
  body: { pathway?: Pathway | null; skill_type?: SkillType | null; skill_name: string; order_index?: number },
  token: string,
): Promise<Skill> {
  return apiRequest<Skill>("/admin/skills", { method: "POST", body, token });
}

export async function updateSkill(
  skillId: string,
  body: { pathway?: Pathway | null; skill_type?: SkillType | null; skill_name: string; order_index?: number },
  token: string,
): Promise<Skill> {
  return apiRequest<Skill>(`/admin/skills/${skillId}`, { method: "PATCH", body, token });
}

export async function deleteSkill(skillId: string, token: string): Promise<void> {
  await apiRequest<void>(`/admin/skills/${skillId}`, { method: "DELETE", token });
}

// -- Quizzes --

export async function listAdminQuizzes(token: string, lessonId?: string): Promise<Quiz[]> {
  const query = lessonId ? `?lesson_id=${lessonId}` : "";
  return apiRequest<Quiz[]>(`/admin/quizzes${query}`, { token });
}

export async function createAdminQuiz(
  body: {
    lesson_id: string;
    title: string;
    instructions?: string | null;
    questions: QuizQuestion[];
    max_attempts?: number | null;
  },
  token: string,
): Promise<Quiz> {
  return apiRequest<Quiz>("/admin/quizzes", { method: "POST", body, token });
}

export async function updateAdminQuiz(
  quizId: string,
  body: Partial<{
    title: string;
    instructions: string | null;
    questions: QuizQuestion[];
    max_attempts: number | null;
  }>,
  token: string,
): Promise<Quiz> {
  return apiRequest<Quiz>(`/admin/quizzes/${quizId}`, { method: "PATCH", body, token });
}

export async function deleteAdminQuiz(quizId: string, token: string): Promise<void> {
  await apiRequest<void>(`/admin/quizzes/${quizId}`, { method: "DELETE", token });
}
