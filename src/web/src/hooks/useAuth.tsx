import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";

import * as authApi from "../api/auth";
import { ApiError } from "../api/client";
import type { AuthUser } from "../types/auth";

const TOKEN_KEY = "identify-studio-engine:web:token";
const USER_KEY = "identify-studio-engine:web:user";
const ALLOWED_ROLES = new Set(["student", "mentor", "admin"]);

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  role: string | null;
  login: (
    email: string,
    password: string,
    expectedRole?: "student" | "mentor" | "admin",
  ) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<AuthUser | null>(() => readStoredUser());

  const login = useCallback(
    async (
      email: string,
      password: string,
      expectedRole?: "student" | "mentor" | "admin",
    ) => {
      const response = await authApi.login(email, password);
      const role = response.user.role;

      if (!role || !ALLOWED_ROLES.has(role)) {
        throw new ApiError(403, "This account does not have access to this application.");
      }

      if (expectedRole && role !== expectedRole) {
        throw new ApiError(
          403,
          `This account is a ${role} account, not a ${expectedRole} account.`,
        );
      }

      localStorage.setItem(TOKEN_KEY, response.access_token);
      localStorage.setItem(USER_KEY, JSON.stringify(response.user));
      setToken(response.access_token);
      setUser(response.user);
    },
    [],
  );

  const logout = useCallback(async () => {
    if (token) {
      await authApi.logout(token).catch(() => undefined);
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({ token, user, role: user?.role ?? null, login, logout }),
    [token, user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
