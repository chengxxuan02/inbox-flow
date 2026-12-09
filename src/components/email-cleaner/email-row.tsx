import type { ReactNode } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { EmailMessage } from "@/lib/email-data";
import { isUrgent, jobStatusOf } from "@/lib/email-logic";
import { cn } from "@/lib/utils";

interface EmailRowProps {
  email: EmailMessage;
  onOpen: (id: string) => void;
  badges?: ReactNode;
  actions?: ReactNode;
  showSnippet?: boolean;
  selection?: { checked: boolean; onToggle: () => void } | undefined;
  onTrash?: ((email: EmailMessage) => void) | undefined;
}

export function EmailRow({ email, onOpen, badges, actions, showSnippet = true, selection, onTrash }: EmailRowProps) {
  const sender = displaySender(email);
  return (
    <li className={cn("flex items-start gap-3 border-b px-4 py-3.5 last:border-b-0 sm:px-5", selection?.checked && "bg-accent")}>
      {selection && (
        <Checkbox
          className="mt-0.5 shrink-0"
          checked={selection.checked}
          onCheckedChange={selection.onToggle}
          aria-label={`Select email from ${email.sender}`}
        />
      )}
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <button
          type="button"
          onClick={() => onOpen(email.id)}
          aria-label={`Open email from ${email.sender}: ${email.subject}`}
          className="min-w-0 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="flex items-center gap-2">
            {email.unread && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" aria-hidden="true" />}
            <span className={cn("truncate text-sm", email.unread ? "font-semibold" : "font-medium")}>{sender}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{email.receivedAt}</span>
          </span>
          <span className="mt-1 block truncate text-sm">{email.subject}</span>
          {showSnippet && <span className="mt-0.5 block truncate text-sm text-muted-foreground">{email.snippet}</span>}
          {badges && <span className="mt-2 flex flex-wrap items-center gap-1.5">{badges}</span>}
        </button>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {onTrash && (
        <Button
          variant="ghost"
          size="icon"
          className="-mr-2 h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
          onClick={() => onTrash(email)}
          aria-label={`Move email from ${email.sender} to trash`}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      )}
    </li>
  );
}

export function displaySender(email: EmailMessage) {
  return email.category === "drafts" ? `To: ${email.sender}` : email.sender;
}

export function jobStatusBadge(email: EmailMessage): ReactNode {
  const status = jobStatusOf(email);
  if (email.category !== "jobs" || status === "update") return undefined;
  return <Tag tone={status === "invitation" ? "success" : "danger"}>{status === "invitation" ? "Invitation" : "Rejection"}</Tag>;
}

/** Urgent and job status tags, or undefined when the email has neither. */
export function statusBadges(email: EmailMessage): ReactNode {
  const job = jobStatusBadge(email);
  const urgent = isUrgent(email);
  if (!job && !urgent) return undefined;
  return (
    <>
      {urgent && <Tag tone="danger">Urgent</Tag>}
      {job}
    </>
  );
}

export function Tag({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "danger" }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2 py-0.5 text-xs font-medium",
        tone === "neutral" && "bg-secondary text-secondary-foreground",
        tone === "success" && "bg-success-soft text-success",
        tone === "danger" && "bg-destructive-soft text-destructive",
      )}
    >
      {children}
    </span>
  );
}
