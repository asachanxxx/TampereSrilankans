// Date formatting utilities
//
// Two kinds of values:
// - Date-only strings "YYYY-MM-DD" (eventDate). new Date("2027-05-12") is UTC midnight,
//   so these are formatted in UTC to keep the calendar day unchanged.
// - Real timestamps (startAt, endAt, registeredAt, paidAt, ...). These are shown in
//   Finnish time, set explicitly because the server runs in UTC.
export const DISPLAY_TIME_ZONE = "Europe/Helsinki";

/** Date-only value ("YYYY-MM-DD"), e.g. "May 12, 2027" */
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** Time of a timestamp in Finnish time, e.g. "8:10 AM" */
export function formatTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: DISPLAY_TIME_ZONE,
  });
}

/** Date-only value ("YYYY-MM-DD"), e.g. "May 12, 2027" (short month) */
export function formatDateShort(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Calendar day of a timestamp in Finnish time, e.g. "May 12, 2027" (short month) */
export function formatTimestampDateShort(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: DISPLAY_TIME_ZONE,
  });
}

export function formatTimeRange(startAt: string, endAt?: string): string {
  const start = formatTime(startAt);
  if (!endAt) return start;
  const end = formatTime(endAt);
  return `${start} - ${end}`;
}

// ---- Event date/time texts that respect "to be confirmed" ----
type DateTimeFields = { eventDate: string; dateTbc?: boolean; timeTbc?: boolean; startAt: string; endAt?: string };

function formatMonth(dateString: string, month: "long" | "short"): string {
  return new Date(dateString).toLocaleDateString("en-US", { month, year: "numeric", timeZone: "UTC" });
}

/** "May 12, 2027" or "May 2027 · date to be confirmed" */
export function eventDateText(e: DateTimeFields): string {
  return e.dateTbc ? `${formatMonth(e.eventDate, "long")} · date to be confirmed` : formatDate(e.eventDate);
}

/** "May 12, 2027" or "May 2027 · TBC" for small labels */
export function eventDateShortText(e: DateTimeFields): string {
  return e.dateTbc ? `${formatMonth(e.eventDate, "short")} · TBC` : formatDateShort(e.eventDate);
}

/** Time range, or "To be confirmed" when the date or time is not fixed */
export function eventTimeText(e: DateTimeFields): string {
  return e.dateTbc || e.timeTbc ? "To be confirmed" : formatTimeRange(e.startAt, e.endAt);
}

/** Start time only, or null when not fixed */
export function eventStartTimeText(e: DateTimeFields): string | null {
  return e.dateTbc || e.timeTbc || !e.startAt ? null : formatTime(e.startAt);
}
