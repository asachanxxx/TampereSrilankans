import { CalendarX } from "lucide-react";

type EmptyStateProps = {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
};

export function EmptyState({
  title = "No events found",
  description = "There are no events to display at this time.",
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-dashed bg-surface-low px-4 py-14 text-center">
      {icon || <CalendarX className="mb-4 h-12 w-12 text-muted-foreground/50" aria-hidden="true" />}
      <h3 className="mb-2 font-display text-xl font-semibold">{title}</h3>
      <p className="max-w-md text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
