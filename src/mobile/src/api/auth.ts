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
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/register", {
    method: "POST",
    body: { email: params.email, password: params.password, full_name: params.fullName },
  });
}

export async function logout(token: string): Promise<void> {
  await apiRequest<void>("/auth/logout", { method: "POST", token });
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
