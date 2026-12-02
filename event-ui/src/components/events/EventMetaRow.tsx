import { Calendar, Clock, MapPin, Building } from "lucide-react";
import { Event } from "@/models/event";
import { eventDateText, eventTimeText } from "@/lib/format";

type EventMetaRowProps = {
  event: Event;
};

function MetaItem({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Calendar;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-secondary">
        <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
      </div>
      <div>
        <div className="font-mono text-xs uppercase tracking-wide text-ochre">{label}</div>
        <div className="mt-0.5 text-sm text-foreground">{children}</div>
      </div>
    </div>
  );
}

export function EventMetaRow({ event }: EventMetaRowProps) {
  return (
    <div className="grid grid-cols-1 gap-5 rounded-md border bg-surface-low p-5 sm:grid-cols-2">
      <MetaItem icon={Calendar} label="Date">
        {eventDateText(event)}
      </MetaItem>

      <MetaItem icon={Clock} label="Time">
        {eventTimeText(event)}
      </MetaItem>

      <MetaItem icon={MapPin} label="Location">
        {event.locationName || event.city ? (
          <>
            {event.locationName}
            {event.locationName && event.city && <br />}
            {event.city}
          </>
        ) : (
          "To be confirmed"
        )}
      </MetaItem>

      <MetaItem icon={Building} label="Organizer">
        {event.organizerName}
      </MetaItem>
    </div>
  );
}
