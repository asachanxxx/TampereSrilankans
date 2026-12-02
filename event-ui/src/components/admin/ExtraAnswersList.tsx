import type { ExtraAnswers } from "@/models/registration";

/** Answers of a registration form design that have no column. Shows nothing when there are none. */
export function ExtraAnswersList({ answers }: { answers?: ExtraAnswers | null }) {
  const entries = answers ? Object.entries(answers) : [];
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 border-t pt-1.5 mt-1 text-xs">
      {entries.map(([key, value]) => (
        <div key={key} className="contents">
          <dt className="text-muted-foreground">{key}:</dt>
          <dd className="break-words whitespace-pre-line">
            {typeof value === "boolean" ? (value ? "Yes" : "No") : String(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
