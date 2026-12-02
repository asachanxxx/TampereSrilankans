"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { EventListGrid } from "@/components/events/EventListGrid";
import { CategoryFilterPills } from "@/components/events/CategoryFilterPills";
import { RatingSortDropdown, SortOption } from "@/components/events/RatingSortDropdown";
import { EmptyState } from "@/components/events/EmptyState";
import { Event } from "@/models/event";
import { ArrowRight, CheckCircle, Loader2 } from "lucide-react";

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<SortOption>("upcoming");
  const [allEvents, setAllEvents] = useState<Event[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/events")
      .then((r) => r.json())
      .then(({ events }) => setAllEvents(events || []))
      .catch(() => setAllEvents([]))
      .finally(() => setEventsLoading(false));
  }, []);

  // Real count of events that are coming up (registration open or opening soon)
  const upcomingCount = allEvents.filter(
    (e) => e.statusId === "upcoming" || e.statusId === "ongoing"
  ).length;

  // Filter events
  let filteredEvents = allEvents.filter((event) =>
    selectedCategory === "all" ? true : event.categoryId === selectedCategory
  );

  // Sort events
  filteredEvents = [...filteredEvents].sort((a, b) => {
    if (sortBy === "rating") {
      const aRating = a.rating?.average ?? 0;
      const bRating = b.rating?.average ?? 0;
      return bRating - aRating;
    } else if (sortBy === "date") {
      return new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
    } else {
      // upcoming first
      const now = new Date().getTime();
      const aDate = new Date(a.eventDate).getTime();
      const bDate = new Date(b.eventDate).getTime();
      const aDiff = aDate - now;
      const bDiff = bDate - now;

      // Show upcoming events first (positive diff), then sort by proximity
      if (aDiff >= 0 && bDiff < 0) return -1;
      if (aDiff < 0 && bDiff >= 0) return 1;
      if (aDiff >= 0 && bDiff >= 0) return aDiff - bDiff;
      return bDiff - aDiff; // both past, show most recent first
    }
  });

  const scrollToEvents = () => {
    document.getElementById("events")?.scrollIntoView({ behavior: "smooth" });
  };

  const stats = [
    { value: "300+", label: "Members" },
    { value: "10", label: "Gatherings" },
    { value: eventsLoading ? "–" : String(upcomingCount), label: "Upcoming events" },
  ];

  return (
    <PublicLayout>
      {/* Split hero */}
      <section className="mx-auto max-w-7xl px-4 py-12 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Copy */}
          <div className="flex flex-col gap-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 self-start rounded-full border bg-secondary px-3 py-1">
              <span className="h-2 w-2 rounded-full bg-gold" aria-hidden="true" />
              <span className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
                Sri Lankan community · Tampere
              </span>
            </div>

            <h1 className="font-display text-display-sm text-foreground text-balance lg:text-display-lg">
              Discover Amazing Events
            </h1>
            <p className="max-w-prose text-[17px] leading-7 text-muted-foreground text-pretty">
              Find concerts, workshops, sports events, and community gatherings near you.
              Create unforgettable memories.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={scrollToEvents} className="px-6 hover:bg-primary-hover">
                Browse Events
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Button>
              <Button size="lg" variant="outline" asChild className="border-border bg-card px-5 hover:bg-surface-low">
                <Link href="/about">About Our Association</Link>
              </Button>
            </div>

            {/* Community snapshot */}
            <dl className="mt-2 grid grid-cols-3 gap-4 border-t pt-6 sm:gap-6">
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col gap-1">
                  <dt className="order-2 text-[13px] font-medium leading-5 text-muted-foreground">{s.label}</dt>
                  <dd className="order-1 font-display text-[26px] font-medium leading-8 text-primary tabular-nums">
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Framed media */}
          <div className="lg:col-span-6">
            <figure className="rounded-md border bg-card p-2">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded bg-secondary">
                <Image
                  src="/images/about-section.jpg"
                  alt="Dancers in red and gold costumes performing outdoors in the snow, with the Sri Lankan and Finnish flags behind them"
                  fill
                  priority
                  sizes="(min-width: 1024px) 600px, 100vw"
                  className="object-cover"
                />
              </div>
            </figure>
          </div>
        </div>
      </section>

      {/* About (generic wording, details on /about) */}
      <section id="about" className="border-y bg-surface-low py-16">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="order-2 lg:order-1 lg:col-span-6">
              <div className="rounded-md border bg-card p-2">
                <div className="relative aspect-square w-full overflow-hidden rounded bg-secondary">
                  <Image
                    src="/images/about-page.jpg"
                    alt="Sri Lankan families sharing food and laughter at an outdoor table by the Tammerkoski rapids, with the Finlayson chimney and Näsinneula tower behind"
                    fill
                    sizes="(min-width: 1024px) 600px, 100vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="order-1 flex flex-col gap-6 lg:order-2 lg:col-span-6">
              <div className="flex flex-col gap-2">
                <span className="eyebrow">Our mission</span>
                <h2 className="font-display text-headline-sm text-foreground text-balance lg:text-headline-lg">
                  About Sri Lankan Association in Tampere
                </h2>
              </div>
              <p className="max-w-prose text-[17px] leading-7 text-muted-foreground text-pretty">
                We&apos;re passionate about connecting people through exceptional experiences.
                Our association makes it easy to discover, register for, and manage your event attendance.
              </p>
              <ul className="flex flex-col gap-4">
                {[
                  "Curated selection of quality events",
                  "Easy registration and ticket management",
                  "Support local organizers and communities",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="text-[15px] text-foreground">{item}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/about"
                className="inline-flex items-center gap-1 self-start rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Read more about us
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Events */}
      <section id="events" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 lg:px-8">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-1">
              <span className="eyebrow">Community calendar</span>
              <h2 className="font-display text-headline-sm text-foreground lg:text-headline-lg">Events</h2>
            </div>
            <RatingSortDropdown value={sortBy} onChange={setSortBy} />
          </div>

          <CategoryFilterPills
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
          />

          {eventsLoading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" aria-label="Loading events" />
            </div>
          ) : filteredEvents.length > 0 ? (
            <EventListGrid events={filteredEvents} />
          ) : (
            <EmptyState
              title="No events found"
              description="Try adjusting your filters to see more events."
            />
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
