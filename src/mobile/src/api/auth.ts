import AsyncStorage from "@react-native-async-storage/async-storage";

import type { AuthUser, RegistrationExtras } from "../types/user";
import { apiRequest } from "./client";

interface AuthResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export async function register(params: {
  email: string;
  password: string;
  fullName: string;
  role: "student" | "parent";
  // Required for role "student" only (see app/(auth)/sign-up.tsx) —
  // RegisterRequest requires parental_consent/parent_email for that role.
  parentEmail?: string;
  parentalConsent?: boolean;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/register", {
    method: "POST",
    body: {
      email: params.email,
      password: params.password,
      full_name: params.fullName,
      role: params.role,
      ...(params.role === "student"
        ? { parental_consent: params.parentalConsent, parent_email: params.parentEmail }
        : {}),
    },
  });
}

export async function logout(token: string): Promise<void> {
  await apiRequest<void>("/auth/logout", { method: "POST", token });
}

export async function forgotPassword(email: string): Promise<void> {
  await apiRequest<void>("/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export async function resetPassword(params: {
  accessToken: string;
  refreshToken: string;
  newPassword: string;
}): Promise<void> {
  await apiRequest<void>("/auth/reset-password", {
    method: "POST",
    body: {
      access_token: params.accessToken,
      refresh_token: params.refreshToken,
      new_password: params.newPassword,
    },
  });
}

const EXTRAS_KEY_PREFIX = "identify-studio-engine:registration-extras:";

// TODO: backend doesn't persist DOB/consent yet — swap to RegisterRequest fields
// (src/backend/app/models/auth.py) once the model supports them, then drop this
// local-storage fallback.
export async function saveRegistrationExtras(
  userId: string,
  extras: RegistrationExtras,
): Promise<void> {
  await AsyncStorage.setItem(`${EXTRAS_KEY_PREFIX}${userId}`, JSON.stringify(extras));
}

export async function getRegistrationExtras(
  userId: string,
): Promise<RegistrationExtras | null> {
  const raw = await AsyncStorage.getItem(`${EXTRAS_KEY_PREFIX}${userId}`);
  return raw ? (JSON.parse(raw) as RegistrationExtras) : null;
}
