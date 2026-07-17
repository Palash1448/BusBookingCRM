import React, { createContext, useContext, useEffect, useState } from "react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from "firebase/auth";
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc 
} from "firebase/firestore";
import { auth, db } from "./firebase";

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

const toEmail = (username: string) => {
  const clean = username.trim().toLowerCase();
  if (clean.includes("@")) return clean;
  if (clean === "admin") return "prborgave2918@gmail.com";
  if (clean === "vrl") return "vrl@routehop.com";
  if (clean === "orange") return "orange@routehop.com";
  return `${clean}@routehop.com`;
};

const isAdminEmail = (email: string | null) => {
  if (!email) return false;
  const clean = email.toLowerCase().trim();
  return (
    clean === "prborgave2918@gmail.com" ||
    clean === "admin@routehop.com" ||
    clean.startsWith("admin@") ||
    clean.includes("admin")
  );
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load local storage session immediately to avoid screen flash during initial page load
    const storedUser = localStorage.getItem("routehop_user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse user from local storage", e);
      }
    }

    // Bind Firebase auth state change listener
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // 1. Admin login bypasses Firestore check
        if (isAdminEmail(firebaseUser.email)) {
          const adminProfile: UserProfile = {
            id: firebaseUser.uid,
            username: "admin",
            firstName: "Super",
            lastName: "Admin",
            role: "admin",
            email: firebaseUser.email || "",
            isProfileComplete: true
          };
          setUser(adminProfile);
          localStorage.setItem("routehop_user", JSON.stringify(adminProfile));
          setIsLoading(false);
          return;
        }

        // 2. Customers and Agencies pull profile from Firestore
        try {
          const userDocRef = doc(db, "users", firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            const profile = userDoc.data();
            const updatedProfile: UserProfile = {
              id: firebaseUser.uid,
              username: profile.username || "",
              firstName: profile.firstName || "",
              lastName: profile.lastName || "",
              role: profile.role || "user",
              operatorName: profile.operatorName,
              email: profile.email || firebaseUser.email || "",
              gender: profile.gender,
              phone: profile.phone,
              isProfileComplete: true
            };
            setUser(updatedProfile);
            localStorage.setItem("routehop_user", JSON.stringify(updatedProfile));
          }
        } catch (e) {
          console.error("Failed to sync user profile from firestore", e);
        }
      } else {
        setUser(null);
        localStorage.removeItem("routehop_user");
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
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
    const email = toEmail(credentials.username);
    const password = credentials.password;

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      // Admin role is resolved directly from email
      if (isAdminEmail(firebaseUser.email)) {
        const adminProfile: UserProfile = {
          id: firebaseUser.uid,
          username: "admin",
          firstName: "Super",
          lastName: "Admin",
          role: "admin",
          email: firebaseUser.email || "",
          isProfileComplete: true
        };
        saveUser(adminProfile);
        return;
      }

      // Other users fetched from Firestore
      const userDocRef = doc(db, "users", firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const profile = userDoc.data();
        saveUser({
          id: firebaseUser.uid,
          username: profile.username || credentials.username.split("@")[0],
          firstName: profile.firstName || "",
          lastName: profile.lastName || "",
          role: profile.role || "user",
          operatorName: profile.operatorName,
          email: profile.email || firebaseUser.email || "",
          gender: profile.gender,
          phone: profile.phone,
          isProfileComplete: true
        });
      } else {
        // Create user document if authenticated but has no profile document
        const fallbackProfile: UserProfile = {
          id: firebaseUser.uid,
          username: credentials.username.split("@")[0],
          firstName: "",
          lastName: "",
          role: "user",
          email: firebaseUser.email || "",
          isProfileComplete: false
        };
        await setDoc(userDocRef, {
          username: fallbackProfile.username,
          firstName: fallbackProfile.firstName,
          lastName: fallbackProfile.lastName,
          role: fallbackProfile.role,
          email: fallbackProfile.email,
          createdAt: new Date().toISOString()
        });
        saveUser(fallbackProfile);
      }
    } catch (err: any) {
      // Auto-registration for seed admin and agency logins on first attempt
      if (err.code === "auth/invalid-credential" || err.code === "auth/user-not-found") {
        const username = credentials.username.toLowerCase();
        const isSeedAdmin = (username === "admin" || email === "admin@routehop.com") && password === "adminpassword";
        const isSeedAgency = 
          (username === "vrl" || email === "vrl@routehop.com" || username === "orange" || email === "orange@routehop.com") && 
          password === "operatorpassword";

        if (isSeedAdmin) {
          const userCredential = await createUserWithEmailAndPassword(auth, "admin@routehop.com", "adminpassword");
          const firebaseUser = userCredential.user;
          const profile: UserProfile = {
            id: firebaseUser.uid,
            username: "admin",
            firstName: "Super",
            lastName: "Admin",
            role: "admin",
            email: firebaseUser.email || "admin@routehop.com",
            isProfileComplete: true
          };
          saveUser(profile);
          return;
        }

        if (isSeedAgency) {
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          const firebaseUser = userCredential.user;
          
          const agencyName = username.includes("vrl") ? "VRL Travels" : "Orange Tours";
          const profile: UserProfile = {
            id: firebaseUser.uid,
            username: username.split("@")[0],
            firstName: agencyName.split(" ")[0],
            lastName: agencyName.split(" ")[1] || "",
            role: "agency",
            operatorName: agencyName,
            email: firebaseUser.email || "",
            isProfileComplete: true
          };
          
          await setDoc(doc(db, "users", firebaseUser.uid), {
            username: profile.username,
            firstName: profile.firstName,
            lastName: profile.lastName,
            role: "agency",
            operatorName: agencyName,
            email: profile.email,
            subscriptionStatus: "active",
            createdAt: new Date().toISOString()
          });
          
          saveUser(profile);
          return;
        }
      }
      
      if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
        throw new Error("Invalid email address or password");
      }
      throw err;
    }
  };

  const register = async (details: any) => {
    const email = toEmail(details.username);
    const password = details.password;

    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    const profile: UserProfile = {
      id: firebaseUser.uid,
      username: details.username.split("@")[0],
      firstName: details.firstName,
      lastName: details.lastName,
      role: "user", // Normal users sign up strictly as customers
      email: firebaseUser.email || "",
      isProfileComplete: true
    };

    await setDoc(doc(db, "users", firebaseUser.uid), {
      username: profile.username,
      firstName: details.firstName,
      lastName: details.lastName,
      role: "user",
      email: profile.email,
      createdAt: new Date().toISOString()
    });

    saveUser(profile);
  };

  const updateProfile = async (details: Partial<UserProfile>) => {
    if (!user) throw new Error("No active user session");

    // Skip Firestore update for Superadmin
    if (user.role !== "admin") {
      const userDocRef = doc(db, "users", user.id);
      const updateData: any = {};
      if (details.firstName !== undefined) updateData.firstName = details.firstName;
      if (details.lastName !== undefined) updateData.lastName = details.lastName;
      if (details.email !== undefined) updateData.email = details.email;
      if (details.gender !== undefined) updateData.gender = details.gender;
      if (details.phone !== undefined) updateData.phone = details.phone;

      await updateDoc(userDocRef, updateData);
    }

    const updatedProfile = {
      ...user,
      ...details
    };
    saveUser(updatedProfile);
  };

  const logout = async () => {
    await signOut(auth);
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
