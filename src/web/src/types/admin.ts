export type Role = "student" | "parent" | "mentor" | "admin";

export interface AdminUser {
  id: string;
  email: string;
  full_name: string | null;
  role: Role | null;
  approved: boolean;
}

export interface AdminDashboardSummary {
  user_counts_by_role: Record<string, number>;
  total_sessions: number;
  upcoming_sessions: number;
  pending_quiz_grading: number;
  recent_signups: AdminUser[];
}

export interface ParentLink {
  id: string;
  parent_id: string;
  student_id: string;
  created_at: string;
}

export interface MentorLink {
  id: string;
  mentor_id: string;
  student_id: string;
  created_at: string;
}

export type Pathway = "smet" | "music_and_movement" | "academia" | "creative_art";

export const PATHWAYS: { value: Pathway; label: string }[] = [
  { value: "smet", label: "SMET" },
  { value: "music_and_movement", label: "Music and Movement" },
  { value: "academia", label: "Academia" },
  { value: "creative_art", label: "Creative Art" },
];

export type ModuleType = "pathway" | "mandatory";

export interface ProgramModule {
  id: string;
  pathway: Pathway | null;
  module_name: string;
  module_type: ModuleType;
}

export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  content_url: string | null;
  order_index: number;
}

export type SkillType = "hard" | "soft";

export interface Skill {
  id: string;
  pathway: Pathway | null;
  skill_type: SkillType | null;
  skill_name: string;
  order_index: number;
}

export interface QuizQuestionOption {
  id: string;
  label: string;
}

export type QuizQuestionType = "short_answer" | "multiple_choice";

export interface QuizQuestion {
  id: string;
  prompt: string;
  question_type: QuizQuestionType;
  options: QuizQuestionOption[] | null;
}

export interface Quiz {
  id: string;
  lesson_id: string;
  title: string;
  instructions: string | null;
  questions: QuizQuestion[];
  max_attempts: number | null;
  time_limit_minutes: number | null;
  created_at: string;
}

export type QuestionType = "likert" | "multiple_choice";

export interface QuestionOption {
  id: string;
  label: string;
  pathway_weights: Record<Pathway, number>;
}

export interface Question {
  id: string;
  text: string;
  question_type: QuestionType;
  pathway_weights: Record<Pathway, number>;
  options: QuestionOption[] | null;
}

export interface QuestionImportRowError {
  row: number;
  message: string;
}

export interface QuestionImportResult {
  created: number;
  errors: QuestionImportRowError[];
}
