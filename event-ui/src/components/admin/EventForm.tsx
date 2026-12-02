"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import type { Event, EventPaymentInstructions } from "@/models/event";
import { allCategories, allStatuses, allVisibility } from "@/lib/lookups";
import { registrationFormDesigns, resolveRegistrationFormId } from "@/forms/registry";

const registrationForms = registrationFormDesigns.map((d) => ({ id: d.id, label: d.name }));

type Props = {
  /** Existing event to edit; leave out to create a new one. */
  event?: Event;
  /** Called with the saved event. */
  onSaved: (event: Event) => void;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** ISO date-time -> local "YYYY-MM-DD" and "HH:MM" (the staff member's own time zone). */
function splitLocal(iso?: string) {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (isNaN(d.getTime())) return { date: "", time: "" };
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

const numText = (n?: number) => (n === undefined || n === null ? "" : String(n));

export function EventForm({ event, onSaved }: Props) {
  const isNew = !event;
  const start = splitLocal(event?.startAt);
  const end = splitLocal(event?.endAt);
  const pay = event?.paymentInstructions ?? null;

  const [f, setF] = useState({
    title: event?.title ?? "",
    subtitle: event?.subtitle ?? "",
    date: event?.dateTbc ? "" : event?.eventDate ?? start.date,
    month: (event?.eventDate ?? start.date).slice(0, 7),
    startTime: event?.timeTbc || event?.dateTbc ? "" : start.time,
    endTime: event?.timeTbc || event?.dateTbc ? "" : end.time,
    locationName: event?.locationName ?? "",
    city: event?.city ?? "Tampere",
    coverImageUrl: event?.coverImageUrl ?? "",
    shortDescription: event?.shortDescription ?? "",
    description: event?.description ?? "",
    aboutSectionTitle: event?.aboutSectionTitle ?? "",
    organizerName: event?.organizerName ?? "Sri Lankan Association in Tampere",
    statusId: event?.statusId ?? "upcoming",
    categoryId: event?.categoryId ?? "community",
    visibilityId: event?.visibilityId ?? "public",
    // An unknown (removed) design shows, and is saved, as the default one
    registrationFormId: resolveRegistrationFormId(event?.registrationFormId),
    adultPrice: pay?.priceTbc ? "" : numText(pay?.adultTicketPrice ?? pay?.amountPerPerson),
    childPrice: pay?.priceTbc ? "" : numText(pay?.childTicketPrice),
    currency: pay?.currency ?? "EUR",
    bankName: pay?.bankName ?? "",
    iban: pay?.iban ?? "",
    accountHolder: pay?.accountHolder ?? "",
    referenceFormat: pay?.referenceFormat ?? "TICKET-{ticket_number}",
    deadlineDays: numText(pay?.paymentDeadlineDays ?? 7),
    notes: pay?.notes ?? "",
  });
  const [dateTbc, setDateTbc] = useState(!!event?.dateTbc);
  const [timeTbc, setTimeTbc] = useState(!!event?.timeTbc);
  const [priceTbc, setPriceTbc] = useState(!!pay?.priceTbc);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const set = (k: keyof typeof f) => (v: string) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setSaved(false);
    setError("");
  };
  const input = (k: keyof typeof f) => ({
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k)(e.target.value),
    disabled: saving,
  });

  function build(): Partial<Event> {
    if (!f.title.trim()) throw new Error("Title is required");
    // Date not fixed: only the month is known; the 1st keeps events in order.
    const eventDate = dateTbc ? (f.month ? `${f.month}-01` : "") : f.date;
    if (!eventDate) throw new Error(dateTbc ? "Month is required" : "Date is required");
    const timeKnown = !dateTbc && !timeTbc;
    if (timeKnown && !f.startTime) throw new Error("Start time is required");
    if (!f.shortDescription.trim()) throw new Error("Short description is required");
    if (!f.description.trim()) throw new Error("Description is required");
    if (!f.organizerName.trim()) throw new Error("Organizer is required");

    // The database needs a start time; noon is stored when the time is not fixed.
    const startAt = new Date(`${eventDate}T${timeKnown ? f.startTime : "12:00"}`);
    let endAt: Date | null = null;
    if (timeKnown && f.endTime) {
      endAt = new Date(`${eventDate}T${f.endTime}`);
      // An end time earlier than the start means the event runs past midnight.
      if (endAt <= startAt) endAt.setDate(endAt.getDate() + 1);
    }

    const price = (label: string, v: string) => {
      if (v.trim() === "") return undefined;
      const n = Number(v.replace(",", "."));
      if (!isFinite(n) || n < 0) throw new Error(`${label} must be a number`);
      return n;
    };
    // Price not fixed: prices are left empty and the site shows "Price to be confirmed".
    const adult = priceTbc ? undefined : price("Adult price", f.adultPrice);
    const child = priceTbc ? undefined : price("Child price", f.childPrice);
    const days = Number(f.deadlineDays || "7");
    if (!Number.isInteger(days) || days < 0) throw new Error("Payment deadline must be whole days");

    const paymentInstructions: EventPaymentInstructions = {
      ...(pay ?? {}),
      bankName: f.bankName.trim(),
      iban: f.iban.trim(),
      accountHolder: f.accountHolder.trim(),
      amountPerPerson: adult ?? 0,
      currency: f.currency.trim() || "EUR",
      referenceFormat: f.referenceFormat.trim() || "TICKET-{ticket_number}",
      paymentDeadlineDays: days,
      notes: f.notes.trim() || undefined,
      adultTicketPrice: adult,
      childTicketPrice: child,
      priceTbc: priceTbc || undefined,
    };

    // null empties a field that had a value before
    const clear = null as unknown as undefined;
    return {
      title: f.title.trim(),
      subtitle: f.subtitle.trim() || clear,
      eventDate,
      dateTbc,
      timeTbc: !timeKnown,
      startAt: startAt.toISOString(),
      endAt: endAt ? endAt.toISOString() : clear,
      locationName: f.locationName.trim() || clear,
      city: f.city.trim() || clear,
      coverImageUrl: f.coverImageUrl.trim() || clear,
      shortDescription: f.shortDescription.trim(),
      description: f.description,
      aboutSectionTitle: f.aboutSectionTitle.trim() || clear,
      organizerName: f.organizerName.trim(),
      statusId: f.statusId as Event["statusId"],
      categoryId: f.categoryId,
      visibilityId: f.visibilityId,
      registrationFormId: f.registrationFormId,
      paymentInstructions,
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(false);
    let body: Partial<Event>;
    try {
      body = build();
    } catch (err: any) {
      setError(err.message);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(isNew ? "/api/events" : `/api/events/${event!.id}`, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save the event");
      setSaved(true);
      onSaved(json.event);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  const field = (k: keyof typeof f, label: string, props: Record<string, unknown> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={`ev-${k}`}>{label}</Label>
      <Input id={`ev-${k}`} {...input(k)} {...props} />
    </div>
  );
  const tick = (checked: boolean, onChange: (v: boolean) => void, label: string) => (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      <input
        type="checkbox"
        className="h-4 w-4 accent-primary"
        checked={checked}
        disabled={saving}
        onChange={(e) => {
          onChange(e.target.checked);
          setSaved(false);
          setError("");
        }}
      />
      {label}
    </label>
  );
  const choice = (k: "statusId" | "categoryId" | "visibilityId" | "registrationFormId", label: string, items: { id: string; label: string }[]) => (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Select value={f[k]} onValueChange={set(k)} disabled={saving}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          {items.map((i) => (
            <SelectItem key={i.id} value={i.id}>{i.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Event</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {field("title", "Title *", { required: true, maxLength: 200 })}
          {field("subtitle", "Subtitle")}
          <div className="space-y-2">
            {dateTbc
              ? field("month", "Month *", { type: "month", required: true })
              : field("date", "Date *", { type: "date", required: true })}
            {tick(dateTbc, setDateTbc, "Date not fixed yet (only the month is shown)")}
          </div>
          <div className="space-y-2">
            {dateTbc || timeTbc ? (
              <div className="space-y-1.5">
                <Label>Time</Label>
                <p className="flex h-10 items-center text-sm text-muted-foreground">To be confirmed</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {field("startTime", "Starts *", { type: "time", required: true })}
                {field("endTime", "Ends", { type: "time" })}
              </div>
            )}
            {!dateTbc && tick(timeTbc, setTimeTbc, "Time not fixed yet")}
          </div>
          {field("locationName", "Place")}
          {field("city", "City")}
          {field("organizerName", "Organizer *", { required: true })}
          {field("coverImageUrl", "Cover image address (https://...)", { type: "url" })}
          {choice("statusId", "Status", allStatuses)}
          <div className="grid grid-cols-2 gap-3">
            {choice("visibilityId", "Visibility", allVisibility)}
            {choice("categoryId", "Category", allCategories)}
          </div>
          <div className="space-y-1.5">
            {choice("registrationFormId", "Registration form", registrationForms)}
            <p className="text-xs text-muted-foreground">
              {registrationFormDesigns.find((d) => d.id === f.registrationFormId)?.description}
            </p>
          </div>
          <p className="md:col-span-2 text-xs text-muted-foreground">
            Status: Upcoming = visible, registration not open. Ongoing = registration open.
            Ticket Closed = no new registrations. Archive = hidden.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Texts</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ev-short">Short description * (shown on the event list)</Label>
            <Input id="ev-short" {...input("shortDescription")} required />
          </div>
          {field("aboutSectionTitle", "Heading above the description (default: About This Event)")}
          <div className="space-y-1.5">
            <Label htmlFor="ev-desc">Description *</Label>
            <Textarea id="ev-desc" rows={10} {...input("description")} required />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Prices and payment</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            {priceTbc ? (
              <div className="space-y-1.5">
                <Label>Prices</Label>
                <p className="flex h-10 items-center text-sm text-muted-foreground">To be confirmed</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {field("adultPrice", "Adult price", { inputMode: "decimal", placeholder: "9" })}
                {field("childPrice", "Child price (over age limit)", { inputMode: "decimal", placeholder: "6" })}
                {field("currency", "Currency", { maxLength: 3 })}
              </div>
            )}
            {tick(priceTbc, setPriceTbc, "Price not fixed yet")}
          </div>
          {field("bankName", "Bank")}
          {field("iban", "IBAN")}
          {field("accountHolder", "Account holder")}
          {field("referenceFormat", "Payment reference ({ticket_number} = ticket number)")}
          {field("deadlineDays", "Days to pay", { type: "number", min: 0, max: 365 })}
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="ev-notes">Extra note in the payment message</Label>
            <Textarea id="ev-notes" rows={3} {...input("notes")} />
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive" className="py-2">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? (
            <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Saving…</>
          ) : isNew ? "Create event" : "Save changes"}
        </Button>
        {saved && (
          <span className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
            <CheckCircle2 className="h-4 w-4" /> Saved
          </span>
        )}
      </div>
    </form>
  );
}
