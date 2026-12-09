import { Bookmark, BookmarkCheck, Inbox, SearchX, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { EmailMessage } from "@/lib/email-data";
import { cn } from "@/lib/utils";

interface EmailListProps {
  emails: EmailMessage[];
  selectedIds: Set<string>;
  searchActive: boolean;
  onToggleAll: () => void;
  onToggleOne: (id: string) => void;
  onToggleKept: (email: EmailMessage) => void;
  onNotSpam: (email: EmailMessage) => void;
  onClearSearch: () => void;
}

const categoryLabels = {
  priority: "Priority",
  promotions: "Promotions",
  spam: "Spam",
};

function initials(sender: string) {
  return sender
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function EmailList({
  emails,
  selectedIds,
  searchActive,
  onToggleAll,
  onToggleOne,
  onToggleKept,
  onNotSpam,
  onClearSearch,
}: EmailListProps) {
  const allSelected = emails.length > 0 && emails.every((email) => selectedIds.has(email.id));

  if (emails.length === 0) {
    return (
      <div className="flex min-h-72 flex-col items-center justify-center px-6 py-14 text-center">
        {searchActive ? (
          <SearchX className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
        ) : (
          <Inbox className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
        )}
        <h3 className="mt-4 text-sm font-medium">{searchActive ? "No matching emails" : "This category is clear"}</h3>
        <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
          {searchActive ? "Try another sender or subject." : "There are no emails to review here right now."}
        </p>
        {searchActive && (
          <Button variant="outline" size="sm" className="mt-5" onClick={onClearSearch}>
            Clear search
          </Button>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex h-12 items-center gap-3 border-b px-4 sm:px-5">
        <Checkbox
          checked={allSelected}
          onCheckedChange={onToggleAll}
          aria-label={allSelected ? "Deselect all visible emails" : "Select all visible emails"}
        />
        <span className="text-xs text-muted-foreground">{emails.length} {emails.length === 1 ? "email" : "emails"}</span>
      </div>

      <ul>
        {emails.map((email) => (
          <li
            key={email.id}
            className={cn(
              "grid grid-cols-[auto_1fr_auto] gap-x-3 gap-y-3 border-b px-4 py-4 last:border-b-0 sm:px-5 lg:grid-cols-[auto_36px_minmax(0,1fr)_auto_auto] lg:items-center lg:gap-x-4",
              email.unread ? "bg-card" : "bg-background/45",
              selectedIds.has(email.id) && "bg-accent",
            )}
          >
            <div className="pt-1 lg:pt-0">
              <Checkbox
                checked={selectedIds.has(email.id)}
                onCheckedChange={() => onToggleOne(email.id)}
                aria-label={`Select email from ${email.sender}`}
              />
            </div>

            <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-secondary text-xs font-medium text-secondary-foreground lg:flex" aria-hidden="true">
              {initials(email.sender)}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {email.unread && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" aria-label="Unread" />}
                <span className={cn("truncate text-sm", email.unread ? "font-semibold" : "font-medium")}>{email.sender}</span>
                <span className="truncate text-xs text-muted-foreground sm:hidden">{email.receivedAt}</span>
              </div>
              <p className={cn("mt-1 truncate text-sm", email.unread ? "font-medium" : "text-foreground")}>{email.subject}</p>
              <p className="mt-1 truncate text-sm text-muted-foreground">{email.snippet}</p>
              <div className="mt-2 flex items-center gap-2 lg:hidden">
                <CategoryBadge category={email.category} />
                {email.kept && <KeptBadge />}
              </div>
            </div>

            <div className="col-start-3 row-start-1 flex items-center gap-2 lg:col-start-auto lg:row-start-auto">
              <div className="hidden items-center gap-2 lg:flex">
                <CategoryBadge category={email.category} />
                {email.kept && <KeptBadge />}
              </div>
              <span className="hidden whitespace-nowrap text-xs text-muted-foreground sm:inline">{email.receivedAt}</span>
            </div>

            <div className="col-span-2 col-start-2 flex justify-end lg:col-span-1 lg:col-start-auto">
              {email.category === "promotions" && (
                <Button
                  variant={email.kept ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => onToggleKept(email)}
                  aria-pressed={email.kept}
                >
                  {email.kept ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
                  {email.kept ? "Kept" : "Keep"}
                </Button>
              )}
              {email.category === "spam" && (
                <Button variant="outline" size="sm" onClick={() => onNotSpam(email)}>
                  <ShieldCheck aria-hidden="true" />
                  Not spam
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CategoryBadge({ category }: { category: EmailMessage["category"] }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2 py-0.5 text-xs font-medium",
        category === "spam" ? "bg-destructive-soft text-destructive" : "bg-secondary text-secondary-foreground",
      )}
    >
      {categoryLabels[category]}
    </span>
  );
}

function KeptBadge() {
  return <span className="inline-flex rounded-md bg-success-soft px-2 py-0.5 text-xs font-medium text-success">Kept</span>;
}
