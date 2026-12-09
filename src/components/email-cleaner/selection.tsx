import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

/** Selection of email ids, limited to the ids that are still present. */
export function useSelection(availableIds: string[]) {
  const [raw, setRaw] = useState<Set<string>>(new Set());
  const available = new Set(availableIds);
  const selected = new Set([...raw].filter((id) => available.has(id)));

  const toggle = (id: string) =>
    setRaw((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const setMany = (ids: string[], checked: boolean) =>
    setRaw((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  return { selected, toggle, setMany, clear: () => setRaw(new Set()) };
}

export function SelectionBar({ count, onClear, children }: { count: number; onClear: () => void; children: ReactNode }) {
  if (count === 0) return null;
  return (
    <div
      className="sticky top-16 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-2xl border bg-card shadow-soft px-4 py-2.5 shadow-sm"
      data-testid="selection-bar"
      role="status"
    >
      <span className="mr-auto text-sm font-medium">{count} selected</span>
      {children}
      <Button variant="ghost" size="sm" onClick={onClear}>Clear</Button>
    </div>
  );
}
