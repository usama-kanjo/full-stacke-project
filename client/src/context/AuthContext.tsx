"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useEffect,
  useState,
} from "react";
import { type AuthResponse, authService } from "@/services/authService";

type User = {
  id: number;
  email: string;
  isVerified: boolean;
  isProfileComplete: boolean;
  role: "DENTIST" | "LAB_TECHNICIAN" | null;
};

type AuthContextValue = {
  user: User | null;
  isAuthenticated: boolean;
  isRestoring: boolean;
  login: (email: string, password: string) => Promise<AuthResponse>;
  register: (email: string, password: string) => Promise<AuthResponse>;
  verifyEmail: (email: string, code: string) => Promise<AuthResponse>;
  resendCode: (email: string) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let active = true;

    authService
      .me()
      .then((res) => {
        const u = res.data.data.user;
        if (active && u) {
          setUser({
            id: u.id,
            email: u.email,
            isVerified: u.isVerified,
            isProfileComplete: u.isProfileComplete,
            role: u.role,
          });
        }
      })
      .catch(() => {
        // Guest: no valid session to restore.
      })
      .finally(() => {
        if (active) {
          setIsRestoring(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authService.login({ email, password });
    const u = res.data.data.user;
    if (u) {
      setUser({
        id: u.id,
        email: u.email,
        isVerified: u.isVerified,
        isProfileComplete: u.isProfileComplete,
        role: u.role,
      });
    }
    return res.data;
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    const res = await authService.register({ email, password });
    return res.data;
  }, []);

  const verifyEmail = useCallback(async (email: string, code: string) => {
    const res = await authService.verifyEmail({
      email,
      verificationCode: code,
    });
    const u = res.data.data.user;
    if (u) {
      setUser({
        id: u.id,
        email: u.email,
        isVerified: u.isVerified,
        isProfileComplete: u.isProfileComplete,
        role: u.role,
      });
    }
    return res.data;
  }, []);

  const resendCode = useCallback(async (email: string) => {
    const res = await authService.resendCode({ email });
    return res.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      router.push("/");
    }
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isRestoring,
        login,
        register,
        verifyEmail,
        resendCode,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
