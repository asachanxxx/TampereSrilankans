"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EventForm } from "@/components/admin/EventForm";

export default function NewEventPage() {
  const router = useRouter();
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link href="/admin/events" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
          <ArrowLeft className="h-4 w-4" /> Events
        </Link>
        <h1 className="text-3xl font-bold tracking-tight mt-2">Add event</h1>
        <p className="text-muted-foreground mt-1">
          Tip: create it as <b>Upcoming</b>, check it, then change it to <b>Ongoing</b> to open registration.
        </p>
      </div>
      <EventForm onSaved={(e) => router.push(`/admin/events/${e.id}`)} />
    </div>
  );
}
