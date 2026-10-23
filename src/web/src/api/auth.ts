import type { AuthUser } from "../types/auth";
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

export async function register(body: {
  email: string;
  password: string;
  full_name: string;
  role: "student" | "mentor" | "admin";
  parent_email?: string;
  parental_consent?: boolean;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/register", { method: "POST", body });
}

export async function logout(token: string): Promise<void> {
  await apiRequest<void>("/auth/logout", { method: "POST", token });
}
