import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";

import { EmailRow, Tag } from "@/components/email-cleaner/email-row";
import { SelectionBar, useSelection } from "@/components/email-cleaner/selection";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { categoryLabels, type EmailMessage } from "@/lib/email-data";

interface TrashViewProps {
  emails: EmailMessage[];
  onOpenEmail: (id: string) => void;
  onRestore: (ids: string[]) => void;
  onDeleteForever: (ids: string[]) => void;
}

export function TrashView({ emails, onOpenEmail, onRestore, onDeleteForever }: TrashViewProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const ids = emails.map((email) => email.id);
  const selection = useSelection(ids);
  const allSelected = ids.length > 0 && ids.every((id) => selection.selected.has(id));
  const noun = emails.length === 1 ? "email" : "emails";

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Trash</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Deleted emails stay here until you remove them for good. Restore anything you still need.
          </p>
        </div>
        {emails.length > 0 && (
          <Button variant="destructive" className="shrink-0 self-start" onClick={() => setDialogOpen(true)}>
            <Trash2 aria-hidden="true" />
            Empty trash
          </Button>
        )}
      </div>

      <SelectionBar count={selection.selected.size} onClear={selection.clear}>
        <Button variant="outline" size="sm" onClick={() => onRestore([...selection.selected])}>
          <RotateCcw aria-hidden="true" />
          Restore
        </Button>
        <Button variant="destructive" size="sm" onClick={() => onDeleteForever([...selection.selected])}>
          <Trash2 aria-hidden="true" />
          Delete forever
        </Button>
      </SelectionBar>

      <section className="mt-6 overflow-hidden rounded-2xl border bg-card shadow-soft" aria-label="Deleted emails">
        {emails.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-muted-foreground">Trash is empty.</p>
        ) : (
          <>
            <label className="flex items-center gap-3 border-b px-4 py-3 text-sm text-muted-foreground sm:px-5">
              <Checkbox checked={allSelected} onCheckedChange={() => selection.setMany(ids, !allSelected)} />
              Select all {emails.length}
            </label>
            <ul>
              {emails.map((email) => (
                <EmailRow
                  key={email.id}
                  email={email}
                  onOpen={onOpenEmail}
                  badges={<Tag>{categoryLabels[email.category]}</Tag>}
                  selection={{ checked: selection.selected.has(email.id), onToggle: () => selection.toggle(email.id) }}
                  actions={
                    <>
                      <Button variant="outline" size="sm" onClick={() => onRestore([email.id])} aria-label={`Restore email from ${email.sender}`}>
                        <RotateCcw aria-hidden="true" />
                        Restore
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => onDeleteForever([email.id])}
                        aria-label={`Delete email from ${email.sender} forever`}
                      >
                        Delete forever
                      </Button>
                    </>
                  }
                />
              ))}
            </ul>
          </>
        )}
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {emails.length} {noun} forever?</DialogTitle>
            <DialogDescription>Everything in the trash will be removed permanently. This can’t be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                setDialogOpen(false);
                onDeleteForever(ids);
              }}
            >
              <Trash2 aria-hidden="true" />
              Empty trash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
