"use client";

import { useState, useEffect } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { EventListGrid } from "@/components/events/EventListGrid";
import { CategoryFilterPills } from "@/components/events/CategoryFilterPills";
import { RatingSortDropdown, SortOption } from "@/components/events/RatingSortDropdown";
import { EmptyState } from "@/components/events/EmptyState";
import { Loader2 } from "lucide-react";
import type { Event } from "@/models/event";

export default function EventsPage() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<SortOption>("upcoming");
  const [allEvents, setAllEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/events")
      .then((r) => r.json())
      .then(({ events }) => setAllEvents(events ?? []))
      .catch(() => setAllEvents([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = allEvents
    .filter((e) => selectedCategory === "all" || e.categoryId === selectedCategory)
    .sort((a, b) => {
      if (sortBy === "rating") {
        return (b.rating?.average ?? 0) - (a.rating?.average ?? 0);
      }
      if (sortBy === "date") {
        return new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
      }
      // upcoming
      const now = Date.now();
      const aD = new Date(a.eventDate).getTime() - now;
      const bD = new Date(b.eventDate).getTime() - now;
      if (aD >= 0 && bD < 0) return -1;
      if (aD < 0 && bD >= 0) return 1;
      if (aD >= 0 && bD >= 0) return aD - bD;
      return bD - aD;
    });

  return (
    <PublicLayout>
      {/* Page header */}
      <section className="border-b bg-surface-low">
        <div className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
          <span className="eyebrow">Community calendar</span>
          <h1 className="mt-1 font-display text-display-sm text-foreground lg:text-headline-lg">Events</h1>
          <p className="mt-2 max-w-prose text-[17px] leading-7 text-muted-foreground">
            Discover upcoming events from the Sri Lankan Association in Tampere
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
        {/* Controls */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <CategoryFilterPills
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
          />
          <RatingSortDropdown value={sortBy} onChange={setSortBy} />
        </div>

        {/* Results */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" aria-label="Loading events" />
          </div>
        ) : filtered.length > 0 ? (
          <EventListGrid events={filtered} />
        ) : (
          <EmptyState
            title="No events found"
            description="Try adjusting your filters to see more events."
          />
        )}
      </section>
    </PublicLayout>
  );
}
