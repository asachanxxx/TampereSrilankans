"use client";

import { useState, useEffect } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { TicketQRCode } from "@/components/events/TicketQRCode";
import { Loader2, TicketCheck, TicketX } from "lucide-react";
import { formatDateShort } from "@/lib/format";
import type { Ticket } from "@/models/ticket";

type EventSummary = {
  title: string;
  event_date: string;
  location_name?: string | null;
  city?: string | null;
};

export default function PublicTicketPage({ params }: { params: { ticketNumber: string } }) {
  const [ticket, setTicket] = useState<Pick<Ticket, "ticketNumber" | "eventId" | "issuedToName"> | null>(null);
  const [event, setEvent] = useState<EventSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/tickets?ticketNumber=${encodeURIComponent(params.ticketNumber)}`)
      .then((r) => {
        if (r.status === 404) { setNotFound(true); return null; }
        return r.json();
      })
      .then((data) => {
        if (data) {
          setTicket(data.ticket ?? null);
          setEvent(data.event ?? null);
          if (!data.ticket) setNotFound(true);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [params.ticketNumber]);

  if (loading) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-md px-4 py-16 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </PublicLayout>
    );
  }

  if (notFound || !ticket) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
          <TicketX className="h-12 w-12 text-muted-foreground mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-semibold">Ticket Not Found</h1>
          <p className="text-muted-foreground text-sm">
            No ticket was found for this link. Please check your email for the correct link,
            or contact the event organizer.
          </p>
        </div>
      </PublicLayout>
    );
  }

  const locationParts = [event?.location_name, event?.city].filter(Boolean);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-md px-4 py-12">
        {/* Confirmed banner */}
        <div className="mx-auto mb-6 flex w-fit items-center justify-center gap-2 rounded-full border border-emerald-700/30 bg-emerald-50 px-4 py-1.5 text-emerald-800">
          <TicketCheck className="h-5 w-5" aria-hidden="true" />
          <span className="text-sm font-semibold">Valid Ticket</span>
        </div>

        <Card className="rounded-md shadow-none">
          <CardHeader>
            <CardTitle className="text-center font-display text-2xl font-semibold leading-8">{event?.title ?? "Event Ticket"}</CardTitle>
            {event && (
              <p className="text-center text-sm text-muted-foreground">
                {formatDateShort(event.event_date)}
                {locationParts.length > 0 && ` · ${locationParts.join(", ")}`}
              </p>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="font-mono text-xs uppercase tracking-wide text-ochre">Ticket Number</div>
              <div className="mt-1 font-mono text-base tracking-wider">{ticket.ticketNumber}</div>
            </div>

            <Separator />

            <div>
              <div className="font-mono text-xs uppercase tracking-wide text-ochre">Issued To</div>
              <div className="text-sm mt-1">{ticket.issuedToName}</div>
            </div>

            <Separator />

            <div>
              <div className="mb-3 font-mono text-xs uppercase tracking-wide text-ochre">QR Code</div>
              <TicketQRCode ticketNumber={ticket.ticketNumber} eventId={ticket.eventId} />
              <p className="text-xs text-muted-foreground text-center mt-2">
                Show this code at the event entrance
              </p>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Keep this link safe — it is your ticket. Tampere Sri Lankans Association.
        </p>
      </div>
    </PublicLayout>
  );
}
