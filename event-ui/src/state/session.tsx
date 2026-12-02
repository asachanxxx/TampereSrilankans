"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { AppUser } from "@/models/user";

type AuthStatus = "loading" | "authenticated" | "anonymous";

type SessionContextType = {
  authStatus: AuthStatus;
  profile: AppUser | null;
  currentUser: AppUser | null;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");
  const [profile, setProfile] = useState<AppUser | null>(null);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/me");
      const { user } = await res.json();
      setProfile(user ?? null);
      setAuthStatus(user ? "authenticated" : "anonymous");
    } catch (error) {
      console.error("Error loading profile:", error);
      setProfile(null);
      setAuthStatus("anonymous");
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const logout = async () => {
    let target = "/";
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      const { logoutUrl } = await res.json();
      if (logoutUrl) target = logoutUrl;
    } catch (error) {
      console.error("Error signing out:", error);
    }
    // Full page load: also ends the Keycloak session.
    window.location.assign(target);
  };

  return (
    <SessionContext.Provider
      value={{ authStatus, profile, currentUser: profile, logout, refreshProfile }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return context;
}

// Backward compatibility helpers
export function useCurrentUser() {
  const { profile } = useSession();
  return profile;
}
