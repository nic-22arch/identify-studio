import type { DashboardResponse } from "../types/dashboard";
import { apiRequest } from "./client";

export async function getMyDashboard(token: string): Promise<DashboardResponse> {
  return apiRequest<DashboardResponse>("/dashboard", { token });
}
