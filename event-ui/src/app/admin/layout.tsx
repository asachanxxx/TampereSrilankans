import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AdminGate } from "./AdminGate";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // A session only exists for organizers, moderators and admins.
  if (!(await getCurrentUser())) redirect("/auth");
  return <AdminGate>{children}</AdminGate>;
}
