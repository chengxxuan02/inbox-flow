import { useState } from "react";
import { Archive, ChevronDown, ChevronUp, Trash2 } from "lucide-react";

import { EmailRow } from "@/components/email-cleaner/email-row";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cleanupSuggestions, emailsFromSenders, potentialSavingsKb, type CleanupSuggestion } from "@/lib/cleanup-logic";
import type { EmailMessage } from "@/lib/email-data";
import { topSenders } from "@/lib/insights-logic";
import { formatSize, totalSizeKb } from "@/lib/smart-inbox";

const PREVIEW_COUNT = 8;

interface CleanupViewProps {
  emails: EmailMessage[];
  onOpenEmail: (id: string) => void;
  onTrash: (ids: string[]) => void;
  onArchive: (ids: string[]) => void;
}

export function CleanupView({ emails, onOpenEmail, onTrash, onArchive }: CleanupViewProps) {
  const [pending, setPending] = useState<CleanupSuggestion | null>(null);
  const [senders, setSenders] = useState<Set<string>>(new Set());
  const byId = new Map(emails.map((email) => [email.id, email]));
  const suggestions = cleanupSuggestions(emails);
  const senderOptions = topSenders(emails, 12);
  const fromSenders = emailsFromSenders(emails, senders);

  const senderSuggestion: CleanupSuggestion = {
    id: "selected-senders",
    title: "Clean emails from selected senders",
    description: "Choose the senders whose emails you no longer need. Kept promotions and emails waiting for a reply are left alone.",
    emailIds: fromSenders.map((email) => email.id),
    savingsKb: totalSizeKb(fromSenders),
    action: "trash",
  };

  const toggleSender = (sender: string) =>
    setSenders((current) => {
      const next = new Set(current);
      if (next.has(sender)) next.delete(sender);
      else next.add(sender);
      return next;
    });

  const confirm = () => {
    if (!pending) return;
    if (pending.action === "archive") onArchive(pending.emailIds);
    else onTrash(pending.emailIds);
    if (pending.id === "selected-senders") setSenders(new Set());
    setPending(null);
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Clean Up</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        Suggested ways to clear clutter. Preview the emails first; nothing is ever deleted permanently for you. Cleaned emails go to
        Trash or the archive, and you can undo straight away.
      </p>
      <p className="mt-4 rounded-lg border bg-card px-4 py-3 text-sm" role="status">
        Together these suggestions could free <span className="font-medium">{formatSize(potentialSavingsKb(emails))}</span> of storage.
      </p>

      <div className="mt-4 space-y-3">
        {suggestions.map((suggestion) => (
          <SuggestionCard
            key={suggestion.id}
            suggestion={suggestion}
            emails={suggestion.emailIds.flatMap((id) => byId.get(id) ?? [])}
            onOpenEmail={onOpenEmail}
            onAct={() => setPending(suggestion)}
          />
        ))}
        <SuggestionCard suggestion={senderSuggestion} emails={fromSenders} onOpenEmail={onOpenEmail} onAct={() => setPending(senderSuggestion)}>
          <ul className="mt-3 grid gap-x-4 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Senders">
            {senderOptions.map((item) => (
              <li key={item.sender}>
                <label className="flex items-center gap-2.5 text-sm">
                  <Checkbox checked={senders.has(item.sender)} onCheckedChange={() => toggleSender(item.sender)} />
                  <span className="min-w-0 truncate">{item.sender}</span>
                  <span className="tabular-nums text-muted-foreground">{item.count}</span>
                </label>
              </li>
            ))}
          </ul>
        </SuggestionCard>
      </div>

      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pending?.action === "archive" ? "Archive" : "Move"} {pending?.emailIds.length} {pending?.emailIds.length === 1 ? "email" : "emails"}
              {pending?.action === "archive" ? "?" : " to trash?"}
            </DialogTitle>
            <DialogDescription>
              {pending?.action === "archive"
                ? "Archived emails leave the inbox but are kept. You can find them in Smart Inbox under Archived."
                : `This frees ${formatSize(pending?.savingsKb ?? 0)} once the trash is emptied. Until then you can restore them from Trash.`}{" "}
              You can undo this right after.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>Cancel</Button>
            <Button variant={pending?.action === "archive" ? "default" : "destructive"} onClick={confirm}>
              {pending?.action === "archive" ? "Archive" : "Move to trash"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface SuggestionCardProps {
  suggestion: CleanupSuggestion;
  emails: EmailMessage[];
  onOpenEmail: (id: string) => void;
  onAct: () => void;
  children?: React.ReactNode;
}

function SuggestionCard({ suggestion, emails, onOpenEmail, onAct, children }: SuggestionCardProps) {
  const [open, setOpen] = useState(false);
  const count = emails.length;
  const noun = count === 1 ? "email" : "emails";

  return (
    <article className="overflow-hidden rounded-lg border bg-card" aria-label={suggestion.title} data-testid={`cleanup-${suggestion.id}`}>
      <div className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <div className="min-w-0">
            <h2 className="text-sm font-medium">{suggestion.title}</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{suggestion.description}</p>
          </div>
          <p className="text-sm sm:text-right" role="status">
            <span className="font-medium tabular-nums">{count} {noun}</span>
            <span className="block text-xs text-muted-foreground">
              {suggestion.action === "archive" ? "Kept in the archive" : `Frees ${formatSize(suggestion.savingsKb)}`}
            </span>
          </p>
        </div>
        {children}
        {count === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{children ? "Choose one or more senders." : "Nothing to clean here."}</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(!open)} aria-expanded={open}>
              {open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
              {open ? "Hide preview" : "Preview"}
            </Button>
            <Button variant="outline" size="sm" onClick={onAct}>
              {suggestion.action === "archive" ? <Archive aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
              {suggestion.action === "archive" ? `Archive ${count}` : `Move ${count} to trash`}
            </Button>
          </div>
        )}
      </div>
      {open && count > 0 && (
        <div className="border-t">
          <ul>
            {emails.slice(0, PREVIEW_COUNT).map((email) => (
              <EmailRow key={email.id} email={email} onOpen={onOpenEmail} showSnippet={false} />
            ))}
          </ul>
          {count > PREVIEW_COUNT && (
            <p className="border-t px-5 py-2.5 text-xs text-muted-foreground">and {count - PREVIEW_COUNT} more</p>
          )}
        </div>
      )}
    </article>
  );
}
