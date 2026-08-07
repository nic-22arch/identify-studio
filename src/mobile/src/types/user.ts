/** Mirrors the `user` dict returned inside AuthResponse (src/backend/app/services/auth_service.py). */
export interface AuthUser {
  id: string;
  email: string;
  full_name?: string;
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
