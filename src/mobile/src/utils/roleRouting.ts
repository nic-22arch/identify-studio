import type { Href } from "expo-router";

import type { UserRole } from "../types/user";

/** Where each role lands right after login / on the splash redirect. */
export function getHomeRouteForRole(role?: UserRole): Href {
  switch (role) {
    case "parent":
      return "/(parent)/students";
    case "mentor":
      return "/(mentor)/students";
    case "admin":
      return "/(admin)/overview";
    case "student":
    default:
      return "/home";
  }
}
