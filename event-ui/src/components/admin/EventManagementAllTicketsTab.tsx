"use client";

import { useEffect, useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Ticket,
  Search,
  Mail,
  CalendarDays,
  TicketX,
  Pencil,
  Eye,
  RefreshCw,
  BellRing,
} from "lucide-react";
import { formatTimestampDateShort } from "@/lib/format";
import { type Ticket as TicketModel, type TicketStage, deriveTicketStage } from "@/models/ticket";
import { type EventPaymentInstructions } from "@/models/event";
import ticketStatuses from "@/config/ticket-statuses.json";
import { TicketAssignDropdown } from "./TicketAssignDropdown";
import { TicketStatusControl } from "./TicketStatusControl";
import { TicketEditDialog } from "./TicketEditDialog";
import { PaymentMessageDialog } from "./PaymentMessageDialog";
import { TicketViewDialog } from "./TicketViewDialog";

interface Props {
  eventId: string;
  paymentInstructions?: EventPaymentInstructions | null;
}

function calcTicketPrice(
  ticket: TicketModel,
  instructions?: EventPaymentInstructions | null
): string | null {
  if (!instructions) return null;
  const { adultTicketPrice, childTicketPrice, currency } = instructions;
  if (adultTicketPrice === undefined && childTicketPrice === undefined) return null;
  const cur = currency ?? 'EUR';
  const adultCount = 1 + (ticket.spouseName?.trim() ? 1 : 0);
  const childCount = ticket.childrenOver7Count ?? 0;
  const total =
    (adultTicketPrice ?? 0) * adultCount +
    (childTicketPrice ?? 0) * childCount;
  return `${cur} ${total.toFixed(2)}`;
}

const STAGES: { id: TicketStage | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "new", label: "New" },
  { id: "assigned", label: "Assigned" },
  { id: "payment_sent", label: "Payment Sent" },
  { id: "paid", label: "Paid" },
  { id: "paid_bonus", label: "Paid + Bonus" },
  { id: "not_coming", label: "Not Coming" },
  { id: "boarded", label: "Boarded" },
];

const stageStyle: Record<TicketStage, string> = {
  new: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200",
  assigned: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200",
  payment_sent: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200",
  paid: "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300 border-green-200",
  paid_bonus: "bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300 border-teal-200",
  not_coming: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200",
  boarded: "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border-purple-200",
};

const stagePillActive: Record<TicketStage | "all", string> = {
  all: "bg-foreground text-background",
  new: "bg-zinc-700 text-zinc-50",
  assigned: "bg-blue-600 text-white",
  payment_sent: "bg-amber-500 text-white",
  paid: "bg-green-600 text-white",
  paid_bonus: "bg-teal-600 text-white",
  not_coming: "bg-rose-600 text-white",
  boarded: "bg-purple-600 text-white",
};

function getStageLabel(stage: TicketStage): string {
  return ticketStatuses.find((s) => s.id === stage)?.label ?? stage;
}

export function EventManagementAllTicketsTab({ eventId, paymentInstructions }: Props) {
  const [tickets, setTickets] = useState<TicketModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<TicketStage | "all">("all");
  const [editTarget, setEditTarget] = useState<TicketModel | null>(null);
  const [viewTarget, setViewTarget] = useState<TicketModel | null>(null);
  const [paymentMessages, setPaymentMessages] = useState<{
    whatsappMessage: string;
    emailMessage: string;
    emailSubject: string;
    whatsappNumber?: string | null;
  } | null>(null);
  const [previewLoading, setPreviewLoading] = useState<string | null>(null);
  const [reminderMessages, setReminderMessages] = useState<{
    whatsappMessage: string;
    emailMessage: string;
    emailSubject: string;
    whatsappNumber?: string | null;
    ticketId?: string;
  } | null>(null);
  const [reminderLoading, setReminderLoading] = useState<string | null>(null);

  const handlePreview = async (ticketId: string, whatsappNumber?: string | null) => {
    setPreviewLoading(ticketId);
    try {
      const res = await fetch(`/api/tickets/${ticketId}/payment-preview`);
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
      const data = await res.json();
      setPaymentMessages({ ...data, whatsappNumber });
    } catch (e: any) {
      alert(e.message);
    } finally {
      setPreviewLoading(null);
    }
  };

  const handleReminder = async (ticketId: string, whatsappNumber?: string | null) => {
    setReminderLoading(ticketId);
    try {
      const res = await fetch(`/api/tickets/${ticketId}/reminder-preview`);
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
      const data = await res.json();
      setReminderMessages({ ...data, whatsappNumber, ticketId });
    } catch (e: any) {
      alert(e.message);
    } finally {
      setReminderLoading(null);
    }
  };

  const handleReminderSent = async (ticketId: string) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}/reminder-sent`, { method: 'POST' });
      if (!res.ok) return;
      const { reminderCount } = await res.json();
      setTickets((prev) =>
        prev.map((t) => t.id === ticketId ? { ...t, reminderCount } : t)
      );
    } catch {}
  };

  const load = () => {
    setLoading(true);
    fetch(`/api/admin/events/${eventId}/tickets`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setTickets(data.tickets ?? []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [eventId]);

  const handleTicketUpdate = (updated: TicketModel) => {
    setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const stageCounts = useMemo(() => {
    const counts: Record<TicketStage | "all", number> = {
      all: tickets.length,
      new: 0, assigned: 0, payment_sent: 0, paid: 0, paid_bonus: 0, not_coming: 0, boarded: 0,
    };
    tickets.forEach((t) => { counts[deriveTicketStage(t)]++; });
    return counts;
  }, [tickets]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return tickets.filter((t) => {
      const matchesSearch =
        !q ||
        t.ticketNumber.toLowerCase().includes(q) ||
        t.issuedToName.toLowerCase().includes(q) ||
        t.issuedToEmail.toLowerCase().includes(q);
      const matchesStage = stageFilter === "all" || deriveTicketStage(t) === stageFilter;
      return matchesSearch && matchesStage;
    });
  }, [tickets, search, stageFilter]);

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/50 bg-destructive/5 p-6 text-center">
        <p className="text-sm text-destructive">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Stage filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {STAGES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setStageFilter(id)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
              stageFilter === id
                ? stagePillActive[id]
                : "bg-muted text-muted-foreground border-border hover:bg-muted/80"
            }`}
          >
            {label}
            <span className="ml-1.5 opacity-70">({stageCounts[id]})</span>
          </button>
        ))}
      </div>

      {/* Search + Refresh */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search tickets…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button variant="outline" size="icon" onClick={load} disabled={loading} title="Refresh">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
          <TicketX className="h-8 w-8 opacity-30" />
          <p className="text-sm">{search ? "No matches" : "No tickets yet"}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((ticket) => {
            const stage = deriveTicketStage(ticket);
            return (
              <Card key={ticket.id}>
                <CardContent className="p-3 space-y-2">
                  {/* Row 1: stage | name + ticket# + email | price | actions */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-2">
                      <Badge variant="outline" className={`text-xs shrink-0 ${stageStyle[stage]}`}>
                        {getStageLabel(stage)}
                      </Badge>
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{ticket.issuedToName}</p>
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <span className="font-mono">{ticket.ticketNumber}</span>
                          <span className="opacity-40">·</span>
                          <Mail className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">{ticket.issuedToEmail}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(() => {
                        const price = calcTicketPrice(ticket, paymentInstructions);
                        return price ? (
                          <span className="text-sm font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">
                            {price}
                          </span>
                        ) : null;
                      })()}
                      <div className="flex items-center gap-0.5">
                        <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground"
                        title="Show ticket"
                        onClick={() => setViewTarget(ticket)}
                      >
                        <Ticket className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground"
                        title="Preview payment message"
                        disabled={previewLoading === ticket.id}
                        onClick={() => handlePreview(ticket.id, ticket.whatsappNumber)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        title="Edit ticket"
                        onClick={() => setEditTarget(ticket)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      {deriveTicketStage(ticket) === "payment_sent" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-amber-600"
                          title={`Send payment reminder${ticket.reminderCount > 0 ? ` (sent ${ticket.reminderCount}x)` : ''}`}
                          disabled={reminderLoading === ticket.id}
                          onClick={() => handleReminder(ticket.id, ticket.whatsappNumber)}
                        >
                          <BellRing className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      </div>
                    </div>
                  </div>

                  {/* Assignment + Stage in one row */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-muted-foreground shrink-0">Assign</span>
                      <TicketAssignDropdown
                        ticketId={ticket.id}
                        currentAssignedId={ticket.assignedToId}
                        onAssigned={handleTicketUpdate}
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-muted-foreground shrink-0">Stage</span>
                      <TicketStatusControl
                        eventId={eventId}
                        ticket={ticket}
                        onUpdated={handleTicketUpdate}
                      />
                    </div>
                  </div>

                  {/* Timestamps */}
                  {(ticket.assignedAt || ticket.paymentSentAt || ticket.paidAt || ticket.boardedAt) && (
                    <div className="text-[11px] text-muted-foreground flex flex-wrap gap-x-3 gap-y-0.5 pt-1 border-t">
                      {ticket.assignedAt && (
                        <span className="flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" />
                          Assigned {formatTimestampDateShort(ticket.assignedAt)}
                        </span>
                      )}
                      {ticket.paymentSentAt && <span>Sent {formatTimestampDateShort(ticket.paymentSentAt)}</span>}
                      {ticket.paidAt && <span>Paid {formatTimestampDateShort(ticket.paidAt)}</span>}
                      {ticket.boardedAt && <span>Boarded {formatTimestampDateShort(ticket.boardedAt)}</span>}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {editTarget && (
        <TicketEditDialog
          eventId={eventId}
          ticket={editTarget}
          open={!!editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={(updated) => {
            handleTicketUpdate(updated);
            setEditTarget(null);
          }}
        />
      )}

      <TicketViewDialog
        ticket={viewTarget}
        onClose={() => setViewTarget(null)}
      />

      {paymentMessages && (
        <PaymentMessageDialog
          whatsappMessage={paymentMessages.whatsappMessage}
          emailMessage={paymentMessages.emailMessage}
          emailSubject={paymentMessages.emailSubject}
          whatsappNumber={paymentMessages.whatsappNumber}
          open={!!paymentMessages}
          onClose={() => setPaymentMessages(null)}
        />
      )}

      {reminderMessages && (
        <PaymentMessageDialog
          title="Payment Reminder"
          whatsappMessage={reminderMessages.whatsappMessage}
          emailMessage={reminderMessages.emailMessage}
          emailSubject={reminderMessages.emailSubject}
          whatsappNumber={reminderMessages.whatsappNumber}
          onReminderSent={reminderMessages.ticketId ? () => handleReminderSent(reminderMessages.ticketId!) : undefined}
          open={!!reminderMessages}
          onClose={() => setReminderMessages(null)}
        />
      )}
    </div>
  );
}
