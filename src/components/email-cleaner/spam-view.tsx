import { useState } from "react";
import { ShieldCheck, Trash2 } from "lucide-react";

import { EmailRow } from "@/components/email-cleaner/email-row";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { EmailMessage } from "@/lib/email-data";

interface SpamViewProps {
  emails: EmailMessage[];
  onOpenEmail: (id: string) => void;
  onNotSpam: (email: EmailMessage) => void;
  onClearSpam: () => void;
  onTrash: (ids: string[]) => void;
}

export function SpamView({ emails, onOpenEmail, onNotSpam, onClearSpam, onTrash }: SpamViewProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const spam = emails.filter((email) => email.category === "spam");
  const noun = spam.length === 1 ? "email" : "emails";

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Spam</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Review suspicious or unwanted emails before clearing them.
          </p>
        </div>
        {spam.length > 0 && (
          <Button variant="destructive" className="shrink-0 self-start" onClick={() => setDialogOpen(true)}>
            <Trash2 aria-hidden="true" />
            Clear {spam.length} spam {noun}
          </Button>
        )}
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border bg-card shadow-soft" aria-label="Spam emails">
        {spam.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-muted-foreground">No spam. Your inbox is clear.</p>
        ) : (
          <ul>
            {spam.map((email) => (
              <EmailRow
                key={email.id}
                email={email}
                onOpen={onOpenEmail}
                onTrash={(item) => onTrash([item.id])}
                actions={
                  <Button variant="outline" size="sm" onClick={() => onNotSpam(email)} aria-label={`${email.sender} is not spam`}>
                    <ShieldCheck aria-hidden="true" />
                    Not spam
                  </Button>
                }
              />
            ))}
          </ul>
        )}
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear {spam.length} spam {noun}?</DialogTitle>
            <DialogDescription>
              These sample emails will be removed from the inbox. Work, job application, and promotion emails, including those you’ve kept, won’t be affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                setDialogOpen(false);
                onClearSpam();
              }}
            >
              <Trash2 aria-hidden="true" />
              Clear spam
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
