import { Event } from "@/models/event";
import { Badge } from "@/components/ui/badge";
import { getCategoryLabel, getStatusLabel, getVisibilityLabel } from "@/lib/lookups";
import { RatingBadge } from "./RatingBadge";

type EventDetailHeaderProps = {
  event: Event;
};

export function EventDetailHeader({ event }: EventDetailHeaderProps) {
  return (
    <div className="space-y-6">
      {/* Cover banner in a light frame (design: framed media) */}
      <div className="rounded-md border bg-card p-2">
        <div className="aspect-[16/9] max-h-[26rem] w-full overflow-hidden rounded bg-gradient-to-br from-primary/30 via-gold/15 to-secondary">
          {event.coverImageUrl ? (
            <img
              src={`${event.coverImageUrl}?v=${Date.now()}`}
              alt={event.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
              <span className="font-display text-9xl font-semibold text-primary/15">
                {event.title[0]}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Title and badges */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary" className="font-semibold">{getStatusLabel(event.statusId)}</Badge>
          <Badge variant="outline" className="bg-card">{getCategoryLabel(event.categoryId)}</Badge>
          <Badge variant="outline" className="bg-card">{getVisibilityLabel(event.visibilityId)}</Badge>
        </div>

        <h1 className="font-display text-display-sm text-foreground text-balance lg:text-headline-lg">
          {event.title}
        </h1>

        {event.subtitle && (
          <p className="text-lg text-muted-foreground">{event.subtitle}</p>
        )}

        {event.rating && (
          <div className="pt-2">
            <RatingBadge rating={event.rating} />
          </div>
        )}
      </div>
    </div>
  );
}
