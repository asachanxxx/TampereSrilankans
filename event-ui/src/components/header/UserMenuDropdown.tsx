"use client";

import Link from "next/link";
import { LogOut, Settings, CalendarDays, ShieldCheck } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSession } from "@/state/session";

export function UserMenuDropdown() {
  const { profile, logout } = useSession();

  if (!profile) return null;

  const initials = profile.displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const handleLogout = async () => {
    await logout();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-full border bg-surface-low py-1 pl-1 pr-1 sm:pr-4 transition-colors hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">{initials}</AvatarFallback>
        </Avatar>
        <span className="hidden sm:inline text-sm font-medium">
          {profile.displayName}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          <div>{profile.displayName}</div>
          <div className="text-xs font-normal text-muted-foreground">{profile.email}</div>
        </DropdownMenuLabel>
        {profile.role === "admin" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground py-1">Admin</DropdownMenuLabel>
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link href="/admin">
                <ShieldCheck className="mr-2 h-4 w-4" />
                Admin Dashboard
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link href="/admin/event-management">
                <CalendarDays className="mr-2 h-4 w-4" />
                Event Management
              </Link>
            </DropdownMenuItem>
          </>
        )}
        {(profile.role === "organizer" || profile.role === "moderator") && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground py-1">Staff</DropdownMenuLabel>
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link href="/admin/event-management">
                <CalendarDays className="mr-2 h-4 w-4" />
                Event Management
              </Link>
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
