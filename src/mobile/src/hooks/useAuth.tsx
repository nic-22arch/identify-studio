import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";

import * as authApi from "../api/auth";
import type { AuthUser } from "../types/user";

const TOKEN_KEY = "identifyhub:auth-token";
const USER_KEY = "identifyhub:auth-user";
const ONBOARDED_KEY = "identifyhub:has-onboarded";

// Dev-only bypass so the app is usable while the backend's Supabase project
// isn't configured yet (see src/backend/.env). Remove once real signup works.
const SIGN_IN_DISABLED = true;
const TEST_ACCOUNT = {
  email: "test@identifyhub.dev",
  password: "test1234",
  user: { id: "test-user", email: "test@identifyhub.dev", full_name: "Test User" },
};

interface AuthContextValue {
  isLoading: boolean;
  isFirstLaunch: boolean;
  token: string | null;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  register: (params: { email: string; password: string; fullName: string }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  updateUser: (patch: Partial<AuthUser>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [isLoading, setIsLoading] = useState(true);
  const [isFirstLaunch, setIsFirstLaunch] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    (async () => {
      const [storedToken, storedUser, onboarded] = await Promise.all([
        AsyncStorage.getItem(TOKEN_KEY),
        AsyncStorage.getItem(USER_KEY),
        AsyncStorage.getItem(ONBOARDED_KEY),
      ]);

      if (SIGN_IN_DISABLED) {
        setToken(storedToken ?? "test-token");
        setUser(storedUser ? (JSON.parse(storedUser) as AuthUser) : TEST_ACCOUNT.user);
      } else {
        setToken(storedToken);
        setUser(storedUser ? (JSON.parse(storedUser) as AuthUser) : null);
      }
      setIsFirstLaunch(!onboarded);
      setIsLoading(false);
    })();
  }, []);

  const persistSession = useCallback(async (nextToken: string, nextUser: AuthUser) => {
    await AsyncStorage.multiSet([
      [TOKEN_KEY, nextToken],
      [USER_KEY, JSON.stringify(nextUser)],
    ]);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      if (email === TEST_ACCOUNT.email && password === TEST_ACCOUNT.password) {
        await persistSession("test-token", TEST_ACCOUNT.user);
        return;
      }
      const response = await authApi.login(email, password);
      await persistSession(response.access_token, response.user);
    },
    [persistSession],
  );

  const register = useCallback(
    async (params: { email: string; password: string; fullName: string }) => {
      const response = await authApi.register(params);
      await persistSession(response.access_token, response.user);
      return response.user;
    },
    [persistSession],
  );

  const logout = useCallback(async () => {
    if (token) {
      await authApi.logout(token).catch(() => undefined);
    }
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    setToken(null);
    setUser(null);
  }, [token]);

  const completeOnboarding = useCallback(async () => {
    await AsyncStorage.setItem(ONBOARDED_KEY, "true");
    setIsFirstLaunch(false);
  }, []);

  const updateUser = useCallback(
    async (patch: Partial<AuthUser>) => {
      const next = { ...(user ?? { id: "", email: "" }), ...patch };
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(next));
      setUser(next);
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      isFirstLaunch,
      token,
      user,
      login,
      register,
      logout,
      completeOnboarding,
      updateUser,
    }),
    [isLoading, isFirstLaunch, token, user, login, register, logout, completeOnboarding, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
