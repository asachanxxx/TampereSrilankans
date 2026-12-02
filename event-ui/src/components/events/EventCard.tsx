import Link from "next/link";
import { Event } from "@/models/event";
import { getCategoryLabel, getStatusLabel } from "@/lib/lookups";
import { eventDateShortText, eventStartTimeText } from "@/lib/format";
import { RatingBadge } from "./RatingBadge";
import { ArrowRight, MapPin } from "lucide-react";

type EventCardProps = {
  event: Event;
  href: string;
};

function formatPrice(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-IE", {
      style: "currency",
      currency,
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

/** Price line from the event's own payment settings, or null when none is set. */
function priceLabel(event: Event): string | null {
  const p = event.paymentInstructions;
  if (!p) return null;
  if (p.priceTbc) return "Price to be confirmed";
  const currency = p.currency || "EUR";
  const parts: string[] = [];
  if (typeof p.adultTicketPrice === "number") parts.push(`Adult ${formatPrice(p.adultTicketPrice, currency)}`);
  if (typeof p.childTicketPrice === "number") parts.push(`Child ${formatPrice(p.childTicketPrice, currency)}`);
  if (parts.length === 0 && typeof p.amountPerPerson === "number" && p.amountPerPerson > 0) {
    parts.push(`${formatPrice(p.amountPerPerson, currency)} / person`);
  }
  return parts.length ? parts.join(" · ") : null;
}

export function EventCard({ event, href }: EventCardProps) {
  const location = [event.locationName, event.city].filter(Boolean).join(" · ");
  const price = priceLabel(event);

  return (
    <Link
      href={href}
      className="group block h-full rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <article className="flex h-full flex-col overflow-hidden rounded-md border bg-card text-card-foreground transition-colors duration-200 group-hover:border-input">
        {/* Cover image or gradient */}
        <div className="aspect-video w-full overflow-hidden bg-gradient-to-br from-primary/25 via-gold/15 to-secondary">
          {event.coverImageUrl ? (
            <img
              src={`${event.coverImageUrl}?v=${Date.now()}`}
              alt={event.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-display text-6xl font-semibold text-primary/20" aria-hidden="true">
              {event.title[0]}
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2 p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs uppercase tracking-wide text-primary tabular-nums">
              {eventDateShortText(event)}
              {eventStartTimeText(event) && ` · ${eventStartTimeText(event)}`}
            </span>
            <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
              {getCategoryLabel(event.categoryId)}
            </span>
          </div>

          <h3 className="font-display text-xl font-semibold leading-7 text-foreground line-clamp-2 group-hover:text-primary transition-colors">
            {event.title}
          </h3>

          {location && (
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{location}</span>
            </p>
          )}

          <p className="text-[15px] leading-6 text-muted-foreground line-clamp-2">
            {event.shortDescription}
          </p>

          {event.rating && (
            <div className="pt-1">
              <RatingBadge rating={event.rating} />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/60 px-6 pb-5 pt-3">
          <span className="font-mono text-xs text-foreground tabular-nums">
            {price ?? getStatusLabel(event.statusId)}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors group-hover:bg-primary-hover">
            View event
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </article>
    </Link>
  );
}
