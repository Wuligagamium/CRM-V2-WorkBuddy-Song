"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type AuthUser = {
  id: string;
  phone: string;
  name: string;
  roleId: string;
  roleName: string;
};

export type Permission = {
  page: string;
  functions: string[];
  dataScope: "全部" | "仅自己";
};

type AuthState = {
  user: AuthUser | null;
  permissions: Permission[];
  isReady: boolean;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
};

const STORAGE_KEY = "crm_auth";

const AuthContext = createContext<AuthState | null>(null);

function loadFromStorage(): { user: AuthUser; permissions: Permission[] } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveToStorage(user: AuthUser, permissions: Permission[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, permissions }));
  } catch {
    // storage full or unavailable
  }
}

function clearStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isReady, setIsReady] = useState(false);

  // 仅在客户端读取 localStorage，确保 SSR 与客户端首次渲染一致
  useEffect(() => {
    const saved = loadFromStorage();
    if (saved) {
      setUser(saved.user);
      setPermissions(saved.permissions);
    }
    setIsReady(true);
  }, []);

  const login = useCallback(async (phone: string, password: string) => {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "登录失败");
    }

    setUser(data.user);
    setPermissions(data.permissions);
    saveToStorage(data.user, data.permissions);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setPermissions([]);
    clearStorage();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        permissions,
        isReady,
        login,
        logout,
        isAuthenticated: user !== null,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
