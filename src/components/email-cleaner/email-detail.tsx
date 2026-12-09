import { AlertTriangle, Bookmark, BookmarkCheck, Check, Reply, Trash2 } from "lucide-react";

import { Tag, statusBadges } from "@/components/email-cleaner/email-row";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { categoryLabels, type EmailCategory, type EmailMessage } from "@/lib/email-data";

const categoryOrder: EmailCategory[] = ["work", "jobs", "promotions", "other", "spam"];

interface EmailDetailProps {
  email: EmailMessage | null;
  onClose: () => void;
  onMove: (email: EmailMessage, category: EmailCategory) => void;
  onToggleNeedsReply: (email: EmailMessage) => void;
  onToggleKept: (email: EmailMessage) => void;
  onDiscardDraft: (email: EmailMessage) => void;
  onToggleUrgent: (email: EmailMessage) => void;
}

export function EmailDetail({ email, onClose, onMove, onToggleNeedsReply, onToggleKept, onDiscardDraft, onToggleUrgent }: EmailDetailProps) {
  const isDraft = email?.category === "drafts";
  return (
    <Dialog open={email !== null} onOpenChange={(open) => !open && onClose()}>
      {email && (
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="pr-6 leading-snug">{email.subject}</DialogTitle>
            <DialogDescription>
              {isDraft ? "Draft to " : ""}{email.sender} · {email.senderEmail} · {email.receivedAt}
            </DialogDescription>
          </DialogHeader>

          {(email.needsReply || email.advertisement || email.kept || statusBadges(email)) && (
            <div className="flex flex-wrap gap-1.5">
              {email.needsReply && email.category !== "spam" && <Tag>Needs reply</Tag>}
              {statusBadges(email)}
              {email.advertisement && <Tag>Advertisement</Tag>}
              {email.kept && <Tag tone="success">Kept</Tag>}
            </div>
          )}

          <p className="rounded-md border bg-background p-4 text-sm leading-6">{email.snippet}</p>

          {isDraft ? (
            <div className="flex items-center justify-between gap-3 border-t pt-4">
              <p className="text-sm text-muted-foreground">This draft hasn’t been sent.</p>
              <Button variant="outline" size="sm" onClick={() => onDiscardDraft(email)}>
                <Trash2 aria-hidden="true" />
                Discard draft
              </Button>
            </div>
          ) : (
          <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <Label htmlFor="email-category" className="text-xs text-muted-foreground">Category</Label>
              <Select value={email.category} onValueChange={(value) => onMove(email, value as EmailCategory)}>
                <SelectTrigger id="email-category" className="w-full sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categoryOrder.map((category) => (
                    <SelectItem key={category} value={category}>{categoryLabels[category]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap gap-2">
              {email.category === "promotions" && (
                <Button variant={email.kept ? "secondary" : "outline"} size="sm" onClick={() => onToggleKept(email)} aria-pressed={email.kept}>
                  {email.kept ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
                  {email.kept ? "Kept" : "Keep"}
                </Button>
              )}
              {email.category !== "spam" && email.needsReply && (
                <Button variant="outline" size="sm" onClick={() => onToggleUrgent(email)} aria-pressed={email.urgent}>
                  <AlertTriangle aria-hidden="true" />
                  {email.urgent ? "Not urgent" : "Mark as urgent"}
                </Button>
              )}
              {email.category !== "spam" && (
                <Button variant="outline" size="sm" onClick={() => onToggleNeedsReply(email)}>
                  {email.needsReply ? <Check aria-hidden="true" /> : <Reply aria-hidden="true" />}
                  {email.needsReply ? "Mark as replied" : "Needs reply"}
                </Button>
              )}
            </div>
          </div>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}
