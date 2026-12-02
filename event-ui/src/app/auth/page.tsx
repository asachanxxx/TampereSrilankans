"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { useSession } from "@/state/session";
import { Loader2 } from "lucide-react";

const ERRORS: Record<string, string> = {
  expired: "The sign-in took too long. Please try again.",
  failed: "Sign-in did not work. Please try again.",
  unavailable: "Sign-in is not available right now. Please try again later.",
};

export default function AuthPage() {
  return (
    <Suspense>
      <StaffSignIn />
    </Suspense>
  );
}

function StaffSignIn() {
  const error = useSearchParams().get("error");
  const { authStatus, profile } = useSession();
  const router = useRouter();

  // Redirect if already authenticated
  useEffect(() => {
    if (authStatus === "authenticated" && profile) {
      const redirectTo = profile.role === "admin" ? "/admin" : "/admin/event-management";
      router.push(redirectTo);
    }
  }, [authStatus, profile, router]);

  // Show loading state
  if (authStatus === "loading") {
    return (
      <AuthCard>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AuthCard>
    );
  }

  // Don't show auth form if already authenticated
  if (authStatus === "authenticated") {
    return null;
  }

  return (
    <AuthCard>
      <div className="space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="font-display text-xl font-semibold">
            Staff sign in
          </h1>
          <p className="text-sm text-muted-foreground">
            For organizers only. You do not need to sign in to get a ticket.
          </p>
        </div>
        
        {error && (
          <p className="text-center text-sm text-destructive">{ERRORS[error] ?? ERRORS.failed}</p>
        )}

        <Button className="w-full hover:bg-primary-hover" asChild>
          <a href="/api/auth/login">Sign in</a>
        </Button>
      </div>
    </AuthCard>
  );
}
