"use client";

import Image from "next/image";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ReactNode } from "react";

type AuthCardProps = {
  children: ReactNode;
};

export function AuthCard({ children }: AuthCardProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-low px-4 py-12">
      <Card className="w-full max-w-md rounded-md shadow-none">
        <CardHeader className="space-y-2 text-center">
          <div className="mb-2 flex justify-center">
            <Link
              href="/"
              className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Image
                src="/images/logo.png"
                alt="Sri Lankan Association in Tampere – back to home"
                width={56}
                height={56}
                className="rounded-md"
              />
            </Link>
          </div>
          <CardTitle className="font-display text-2xl font-semibold">Welcome back</CardTitle>
          <CardDescription>Sri Lankan Association in Tampere</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {children}
        </CardContent>
      </Card>
    </div>
  );
}
