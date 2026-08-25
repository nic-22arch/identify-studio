import type { AuthUser, NotificationPreferences } from "../types/user";
import { apiRequest } from "./client";

export interface ProfilePatch {
  full_name?: string;
  phone?: string;
  notification_preferences?: NotificationPreferences;
  app_lock_enabled?: boolean;
  /** Expo push token for this device. See docs/03-architecture.md ADR-012 — the
   * mobile-side permission/registration flow (expo-notifications) isn't wired up
   * yet; this field exists so the backend can be called once it is. */
  expo_push_token?: string;
  /** Gates the SHS Course Pathway assessment CTA on the home screen (#75). */
  proceeding_to_shs?: boolean;
}

export async function getProfile(token: string): Promise<AuthUser> {
  return apiRequest<AuthUser>("/users/me", { token });
}

export async function updateProfile(token: string, patch: ProfilePatch): Promise<AuthUser> {
  return apiRequest<AuthUser>("/users/me", { method: "PATCH", body: patch, token });
}

export async function changePassword(
  token: string,
  params: { currentPassword: string; newPassword: string },
): Promise<void> {
  await apiRequest<void>("/users/me/password", {
    method: "POST",
    token,
    body: { current_password: params.currentPassword, new_password: params.newPassword },
  });
}

export async function deleteAccount(token: string): Promise<void> {
  await apiRequest<void>("/users/me", { method: "DELETE", token });
}

export async function uploadAvatar(token: string, fileUri: string): Promise<AuthUser> {
  const filename = fileUri.split("/").pop() ?? "avatar.jpg";
  const extensionMatch = /\.(\w+)$/.exec(filename);
  const extension = extensionMatch ? extensionMatch[1].toLowerCase() : "jpg";

  const formData = new FormData();
  formData.append("file", {
    uri: fileUri,
    name: filename,
    type: `image/${extension === "jpg" ? "jpeg" : extension}`,
  } as unknown as Blob);

  return apiRequest<AuthUser>("/users/me/avatar", { method: "POST", body: formData, token });
}

export async function resendConsentRequest(token: string, parentEmail: string): Promise<void> {
  await apiRequest<void>("/users/me/resend-consent", {
    method: "POST",
    token,
    body: { parent_email: parentEmail },
  });
}
