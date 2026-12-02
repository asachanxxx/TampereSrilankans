"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { AlertCircle, CheckCircle2, Info, Loader2, Ticket } from "lucide-react";
import { TicketQRCode } from "@/components/events/TicketQRCode";
import type { RegistrationFormData } from "@/models/registration";
import type { Event } from "@/models/event";
import { getRegistrationFormComponent } from "@/forms/components";

export default function EventRegisterPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [eventLoading, setEventLoading] = useState(true);
  const [eventNotFound, setEventNotFound] = useState(false);
  const [childrenAgeThreshold, setChildrenAgeThreshold] = useState(7);
  const [ticketBaseUrl, setTicketBaseUrl] = useState("");

  // Answers last sent; the success screen shows the name and email.
  const [formData, setFormData] = useState<RegistrationFormData>({
    fullName: "",
    email: "",
    consentToStorePersonalData: false,
  });

  const [loading, setLoading] = useState(false);
  const [msgDialog, setMsgDialog] = useState<{
    open: boolean;
    type: "error" | "info" | "warning";
    title: string;
    body: string;
  } | null>(null);
  const [success, setSuccess] = useState(false);
  const [ticketNumber, setTicketNumber] = useState("");
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [ticketSaveMessage, setTicketSaveMessage] = useState("Save your ticket number — you will need it when boarding the event.");

  const showMsg = (type: "error" | "info" | "warning", title: string, body: string) => {
    setMsgDialog({ open: true, type, title, body });
  };

  useEffect(() => {
    fetch(`/api/events/${params.id}`)
      .then((r) => r.json())
      .then(({ event: fetchedEvent }) => {
        if (!fetchedEvent) setEventNotFound(true);
        else setEvent(fetchedEvent);
      })
      .catch(() => setEventNotFound(true))
      .finally(() => setEventLoading(false));
  }, [params.id]);

  useEffect(() => {
    fetch('/api/config')
      .then((r) => r.json())
      .then((config) => {
        const threshold = parseInt(config.children_age_threshold);
        if (!isNaN(threshold)) setChildrenAgeThreshold(threshold);
        if (config.ticket_base_url) setTicketBaseUrl(config.ticket_base_url);
        if (config.ticket_save_message) setTicketSaveMessage(config.ticket_save_message);
      })
      .catch(() => {/* use defaults */});
  }, []);



  if (eventLoading) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-xl px-4 py-16 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </PublicLayout>
    );
  }

  if (eventNotFound || !event) {
    notFound();
  }

  // The form design chosen for this event (src/forms); unknown ids get the default one.
  const RegistrationForm = getRegistrationFormComponent(event.registrationFormId);

  // Called by the form design with valid answers.
  const handleSubmit = async (data: RegistrationFormData) => {
    setFormData(data);
    setLoading(true);
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: params.id,
          ...data,
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Registration failed");
      }

      if (json.ticketNumber) {
        setTicketNumber(json.ticketNumber);
        setShowTicketModal(true);
      }
      setSuccess(true);
    } catch (err: any) {
      showMsg("error", "Registration Failed", err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    const ticketUrl = ticketNumber ? `/tickets/${ticketNumber}` : null;
    const ticketFullUrl = ticketNumber
      ? `${ticketBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '')}/tickets/${ticketNumber}`
      : null;

    return (
      <PublicLayout>
        {/* Ticket details modal — blocked from closing on outside click or ESC */}
        <Dialog open={showTicketModal} onOpenChange={setShowTicketModal}>
          <DialogContent
            className="max-w-md max-h-[90vh] overflow-y-auto"
            onInteractOutside={(e) => e.preventDefault()}
            onEscapeKeyDown={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                Registration Successful!
              </DialogTitle>
              <DialogDescription>
                Your registration for <strong>{event!.title}</strong> is confirmed.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              {ticketNumber && (
                <div className="rounded-lg border bg-muted/40 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Ticket className="h-4 w-4" />
                    Your Ticket
                  </div>

                  {/* QR Code — same JSON format as ticket page for boarding scan */}
                  {ticketNumber && (
                    <div className="flex flex-col items-center gap-1 py-2">
                      <TicketQRCode ticketNumber={ticketNumber} eventId={params.id} size={160} />
                      <p className="text-xs text-muted-foreground">Show this QR code at the event entrance</p>
                      <p className="text-xs text-muted-foreground">Take a screenshot to save</p>
                    </div>
                  )}

                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Ticket Number</p>
                    <p className="font-mono text-base font-bold tracking-widest">{ticketNumber}</p>
                  </div>

                  {/* Configurable save reminder */}
                  <div className="rounded-md bg-amber-50 border border-amber-200 px-3 py-2">
                    <p className="text-xs text-amber-800 font-medium">{ticketSaveMessage}</p>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Issued To</p>
                    <p className="text-sm">{formData.fullName}</p>
                    <p className="text-sm text-muted-foreground">{formData.email}</p>
                  </div>
                  {ticketUrl && (
                    <Button asChild className="w-full" size="sm">
                      <Link href={ticketUrl} target="_blank">Open Ticket Page</Link>
                    </Button>
                  )}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <Button variant="outline" size="sm" className="flex-1" asChild>
                  <Link href={`/events/${params.id}`}>Back to Event</Link>
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-6">
          <div className="flex justify-center">
            <CheckCircle2 className="h-16 w-16 text-emerald-700" aria-hidden="true" />
          </div>
          <h1 className="font-display text-headline-sm text-foreground">You&apos;re registered!</h1>
          <p className="text-muted-foreground">
            Your registration for <span className="font-medium text-foreground">{event!.title}</span> was successful.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {ticketUrl && (
              <Button asChild>
                <Link href={ticketUrl}>View My Ticket</Link>
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link href={`/events/${params.id}`}>Back to Event</Link>
            </Button>
          </div>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-2xl px-4 py-8 lg:py-12">
        {event.coverImageUrl && (
          <div className="mb-6 w-full overflow-hidden rounded-md border bg-card p-2">
            <img
              src={`${event.coverImageUrl}?v=${Date.now()}`}
              alt={event.title}
              className="h-48 w-full rounded object-cover"
            />
          </div>
        )}

        <Card className="rounded-md shadow-none">
          <CardHeader>
            <span className="eyebrow">Registration</span>
            <CardTitle className="font-display text-2xl font-semibold leading-8 text-balance">{event?.title} Registration</CardTitle>
            <CardDescription asChild>
              <div>
                <p className="whitespace-pre-line text-sm text-muted-foreground">{event.description}</p>
                <p className="mt-2 text-xs text-muted-foreground italic">No account required.</p>
              </div>
            </CardDescription>
          </CardHeader>

          <CardContent>
            {/* Message dialog — errors, warnings, info */}
            <Dialog
              open={!!msgDialog?.open}
              onOpenChange={(open) =>
                setMsgDialog((prev) => (prev ? { ...prev, open } : null))
              }
            >
              <DialogContent className="max-w-sm mx-4">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    {msgDialog?.type === "error" && (
                      <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
                    )}
                    {msgDialog?.type === "warning" && (
                      <AlertCircle className="h-5 w-5 text-amber-500 shrink-0" />
                    )}
                    {msgDialog?.type === "info" && (
                      <Info className="h-5 w-5 text-blue-500 shrink-0" />
                    )}
                    <span>{msgDialog?.title}</span>
                  </DialogTitle>
                  <DialogDescription className="pt-1 text-sm leading-relaxed">
                    {msgDialog?.body}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    className="w-full"
                    variant={
                      msgDialog?.type === "error"
                        ? "destructive"
                        : msgDialog?.type === "warning"
                        ? "outline"
                        : "default"
                    }
                    onClick={() =>
                      setMsgDialog((prev) => (prev ? { ...prev, open: false } : null))
                    }
                  >
                    OK
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <RegistrationForm
              event={event}
              childrenAgeThreshold={childrenAgeThreshold}
              submitting={loading}
              showMessage={showMsg}
              onSubmit={handleSubmit}
              onCancel={() => router.back()}
            />
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
