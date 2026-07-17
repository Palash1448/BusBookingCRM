import React, { createContext, useContext, useEffect, useState } from "react";
import { clientLogin, clientRegister, clientUpdateProfile } from "./bus-data";

export type UserProfile = {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  role: "user" | "agency" | "admin";
  operatorName?: string;
  isProfileComplete?: boolean;
  email?: string;
  gender?: string;
  phone?: string;
  provider?: string;
};

type AuthContextType = {
  user: UserProfile | null;
  isLoading: boolean;
  login: (data: any) => Promise<void>;
  register: (data: any) => Promise<void>;
  updateProfile: (details: Partial<UserProfile>) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load user from local storage on mount
    const storedUser = localStorage.getItem("routehop_user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse user from local storage", e);
      }
    }
    setIsLoading(false);
  }, []);

  const saveUser = (newUser: UserProfile | null) => {
    setUser(newUser);
    if (newUser) {
      localStorage.setItem("routehop_user", JSON.stringify(newUser));
    } else {
      localStorage.removeItem("routehop_user");
    }
  };

  const login = async (credentials: any) => {
    const user = await clientLogin(credentials);
    saveUser({ ...user, isProfileComplete: true } as UserProfile);
  };

  const register = async (details: any) => {
    const user = await clientRegister(details);
    saveUser({ ...user, isProfileComplete: true } as UserProfile);
  };

  const updateProfile = async (details: Partial<UserProfile>) => {
    const updated = await clientUpdateProfile({ ...details, username: user?.username });
    saveUser({ ...user, ...updated } as UserProfile);
  };

  const logout = () => {
    saveUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
