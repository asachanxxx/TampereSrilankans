"use client";

import { allCategories } from "@/lib/lookups";
import { cn } from "@/lib/utils";

type CategoryFilterPillsProps = {
  selectedCategory: string;
  onCategoryChange: (categoryId: string) => void;
};

export function CategoryFilterPills({
  selectedCategory,
  onCategoryChange,
}: CategoryFilterPillsProps) {
  const categories = [{ id: "all", label: "All" }, ...allCategories];

  return (
    <div role="group" aria-label="Filter events by category" className="flex flex-wrap gap-2">
      {categories.map((category) => {
        const selected = selectedCategory === category.id;
        return (
          <button
            key={category.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onCategoryChange(category.id)}
            className={cn(
              "inline-flex items-center rounded-full border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              selected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-surface-low hover:text-foreground"
            )}
          >
            {category.label}
          </button>
        );
      })}
    </div>
  );
}
