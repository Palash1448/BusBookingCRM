import React, { createContext, useContext, useEffect, useState } from "react";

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
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Login failed");
    }
    const user = await res.json();
    saveUser({ ...user, isProfileComplete: true });
  };

  const register = async (details: any) => {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(details),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Registration failed");
    }
    const user = await res.json();
    saveUser({ ...user, isProfileComplete: true });
  };

  const updateProfile = async (details: Partial<UserProfile>) => {
    const res = await fetch("/api/auth/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...details, username: user?.username }),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Failed to update profile");
    }
    const updated = await res.json();
    saveUser({ ...user, ...updated });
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
