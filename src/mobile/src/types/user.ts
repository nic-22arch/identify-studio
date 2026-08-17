export interface NotificationPreferences {
  assessment_results: boolean;
  session_reminders: boolean;
  program_updates: boolean;
}

/** Mirrors the `user` dict returned inside AuthResponse (src/backend/app/services/auth_service.py). */
export interface AuthUser {
  id: string;
  email: string;
  full_name?: string;
  phone?: string;
  notification_preferences?: NotificationPreferences;
  app_lock_enabled?: boolean;
  avatar_url?: string;
  [key: string]: unknown;
}

/**
 * Sign-up fields the current backend RegisterRequest doesn't accept yet.
 * Stored locally (AsyncStorage, keyed by user id) until the backend model
 * supports them. See api/auth.ts registerLocalExtras / getLocalExtras.
 */
export interface RegistrationExtras {
  dateOfBirth: string; // ISO date, YYYY-MM-DD
  phone?: string;
  parentEmail: string;
  parentConsent: boolean;
}
