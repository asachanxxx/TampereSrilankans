"use client";

import { useEffect, useState } from "react";
import { AdminEventTable } from "@/components/admin/AdminEventTable";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Loader2, Plus } from "lucide-react";
import type { Event } from "@/models/event";

export default function AdminEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/events")
      .then((r) => r.json())
      .then(({ events: data }) => setEvents(data || []))
      .catch((err) => setError(err.message || "Failed to load events"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Events</h1>
          <p className="text-muted-foreground mt-1">
            Manage all events in the system
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/events/new"><Plus className="h-4 w-4 mr-1.5" /> Add event</Link>
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <p className="text-destructive text-sm">{error}</p>
      ) : (
        <AdminEventTable events={events} />
      )}
    </div>
  );
}
