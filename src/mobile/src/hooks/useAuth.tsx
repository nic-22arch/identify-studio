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
import * as usersApi from "../api/users";
import type { AuthUser } from "../types/user";

const TOKEN_KEY = "identify-studio-engine:auth-token";
const USER_KEY = "identify-studio-engine:auth-user";
const ONBOARDED_KEY = "identify-studio-engine:has-onboarded";

interface AuthContextValue {
  isLoading: boolean;
  isFirstLaunch: boolean;
  token: string | null;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (params: {
    email: string;
    password: string;
    fullName: string;
    role: "student" | "parent";
    parentEmail?: string;
    parentalConsent?: boolean;
  }) => Promise<{ user: AuthUser; emailConfirmationRequired: boolean }>;
  logout: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  updateUser: (patch: usersApi.ProfilePatch) => Promise<void>;
  changePassword: (params: { currentPassword: string; newPassword: string }) => Promise<void>;
  deleteAccount: () => Promise<void>;
  uploadAvatar: (fileUri: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [isLoading, setIsLoading] = useState(true);
  const [isFirstLaunch, setIsFirstLaunch] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  const persistSession = useCallback(async (nextToken: string, nextUser: AuthUser) => {
    await AsyncStorage.multiSet([
      [TOKEN_KEY, nextToken],
      [USER_KEY, JSON.stringify(nextUser)],
    ]);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  useEffect(() => {
    (async () => {
      const [storedToken, storedUser, onboarded] = await Promise.all([
        AsyncStorage.getItem(TOKEN_KEY),
        AsyncStorage.getItem(USER_KEY),
        AsyncStorage.getItem(ONBOARDED_KEY),
      ]);

      setToken(storedToken);
      setUser(storedUser ? (JSON.parse(storedUser) as AuthUser) : null);
      setIsFirstLaunch(!onboarded);
      setIsLoading(false);

      if (storedToken) {
        // Refresh the full profile (phone, notification prefs, app lock, avatar)
        // in the background — the cached user above is enough to render immediately.
        usersApi
          .getProfile(storedToken)
          .then((profile) => persistSession(storedToken, profile))
          .catch(() => undefined);
      }
    })();
  }, [persistSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await authApi.login(email, password);
      await persistSession(response.access_token, response.user);
      return response.user;
    },
    [persistSession],
  );

  const register = useCallback(
    async (params: {
      email: string;
      password: string;
      fullName: string;
      role: "student" | "parent";
      parentEmail?: string;
      parentalConsent?: boolean;
    }) => {
      const response = await authApi.register(params);
      // Defect #73 — a fresh registration has no usable token until the
      // caller has confirmed their email (backend withholds it deliberately).
      // Don't persist an empty-string "session"; let the caller show a
      // "check your email" screen instead of navigating into the app.
      if (response.access_token) {
        await persistSession(response.access_token, response.user);
      }
      return { user: response.user, emailConfirmationRequired: !response.access_token };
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

  const applyProfile = useCallback(async (next: AuthUser) => {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(next));
    setUser(next);
  }, []);

  const updateUser = useCallback(
    async (patch: usersApi.ProfilePatch) => {
      if (!token) return;
      await applyProfile(await usersApi.updateProfile(token, patch));
    },
    [token, applyProfile],
  );

  const uploadAvatar = useCallback(
    async (fileUri: string) => {
      if (!token) return;
      await applyProfile(await usersApi.uploadAvatar(token, fileUri));
    },
    [token, applyProfile],
  );

  const changePassword = useCallback(
    async (params: { currentPassword: string; newPassword: string }) => {
      if (!token) return;
      await usersApi.changePassword(token, params);
    },
    [token],
  );

  const deleteAccount = useCallback(async () => {
    if (!token) return;
    await usersApi.deleteAccount(token);
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    setToken(null);
    setUser(null);
  }, [token]);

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
      changePassword,
      deleteAccount,
      uploadAvatar,
    }),
    [
      isLoading,
      isFirstLaunch,
      token,
      user,
      login,
      register,
      logout,
      completeOnboarding,
      updateUser,
      changePassword,
      deleteAccount,
      uploadAvatar,
    ],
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
