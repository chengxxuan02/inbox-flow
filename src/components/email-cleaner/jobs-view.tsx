import { useState } from "react";
import { BellRing, Trash2 } from "lucide-react";

import { EmailRow } from "@/components/email-cleaner/email-row";
import { SelectionBar, useSelection } from "@/components/email-cleaner/selection";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { EmailMessage } from "@/lib/email-data";
import { groupByCompany, isJobAlert, jobStatusOf, type JobStatus } from "@/lib/email-logic";

const sections: { status: JobStatus; title: string; description: string; empty: string }[] = [
  { status: "invitation", title: "Invitations", description: "Interviews and next steps", empty: "No invitations yet." },
  { status: "rejection", title: "Rejections", description: "Applications that didn’t move forward", empty: "No rejections." },
  { status: "update", title: "Other updates", description: "Confirmations and status changes", empty: "No other updates." },
];

interface JobsViewProps {
  emails: EmailMessage[];
  onOpenEmail: (id: string) => void;
  onTrash: (ids: string[]) => void;
  /** New-opening alerts are moved to trash for the user. */
  autoDeleteAlerts: boolean;
  onAutoDeleteAlertsChange: (enabled: boolean) => void;
}

export function JobsView({ emails, onOpenEmail, onTrash, autoDeleteAlerts, onAutoDeleteAlertsChange }: JobsViewProps) {
  const [pending, setPending] = useState<{ label: string; ids: string[] } | null>(null);
  const jobs = emails.filter((email) => email.category === "jobs");
  const alerts = jobs.filter(isJobAlert);
  const applications = jobs.filter((email) => !isJobAlert(email));
  const alertGroups = groupByCompany(alerts);
  const selection = useSelection(alerts.map((email) => email.id));
  const data = sections.map((section) => ({
    ...section,
    items: applications.filter((email) => jobStatusOf(email) === section.status),
  }));
  const totals = [...data.map((section) => ({ id: section.status as string, title: section.title, count: section.items.length })), { id: "alerts", title: "New openings", count: alerts.length }];

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Job applications</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        Your application emails, separated into invitations, rejections, other updates, and alerts about new openings.
      </p>

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Job application totals">
        {totals.map((item) => (
          <div key={item.id} className="rounded-2xl border bg-card shadow-soft p-4" data-testid={`jobs-${item.id}`}>
            <p className="truncate text-sm text-muted-foreground">{item.title}</p>
            <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{item.count}</p>
          </div>
        ))}
      </section>

      {data.map((section) => (
        <section key={section.status} className="mt-4 overflow-hidden rounded-2xl border bg-card shadow-soft" aria-label={section.title}>
          <div className="flex items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-5">
            <div className="min-w-0">
              <h2 className="text-sm font-medium">{section.title}</h2>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{section.description}</p>
            </div>
            <span className="text-xs tabular-nums text-muted-foreground">{section.items.length}</span>
          </div>
          {section.items.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">{section.empty}</p>
          ) : (
            <ul>
              {section.items.map((email) => (
                <EmailRow key={email.id} email={email} onOpen={onOpenEmail} onTrash={(item) => onTrash([item.id])} />
              ))}
            </ul>
          )}
        </section>
      ))}

      <section className="mt-8" aria-label="New openings">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight">New openings</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              Emails that only remind you about new jobs are detected automatically and grouped by who sent them.
            </p>
          </div>
          {alerts.length > 0 && (
            <Button
              variant="destructive"
              className="shrink-0 self-start"
              onClick={() => setPending({ label: "all job alerts", ids: alerts.map((email) => email.id) })}
            >
              <Trash2 aria-hidden="true" />
              Delete all {alerts.length} alerts
            </Button>
          )}
        </div>

        <div className="mt-4 rounded-2xl border bg-card shadow-soft p-4 sm:p-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
            <div className="flex min-w-0 gap-3">
              <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="min-w-0">
                <Label htmlFor="auto-delete-alerts" className="text-sm font-medium">Delete job alerts automatically</Label>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Alerts about new openings go straight to Trash, where you can still restore them. Invitations, rejections and application
                  updates are never touched.
                </p>
              </div>
            </div>
            <Switch id="auto-delete-alerts" checked={autoDeleteAlerts} onCheckedChange={onAutoDeleteAlertsChange} />
          </div>
        </div>

        <SelectionBar count={selection.selected.size} onClear={selection.clear}>
          <Button variant="outline" size="sm" onClick={() => onTrash([...selection.selected])}>
            <Trash2 aria-hidden="true" />
            Move to trash
          </Button>
        </SelectionBar>

        {alerts.length === 0 ? (
          <p className="mt-4 rounded-2xl border bg-card shadow-soft px-6 py-10 text-center text-sm text-muted-foreground">
            {autoDeleteAlerts ? "No job alerts. New ones are being moved to Trash for you." : "No job alerts right now."}
          </p>
        ) : (
          <div data-testid="job-alert-groups">
            {alertGroups.map((group) => {
              const ids = group.emails.map((email) => email.id);
              const allSelected = ids.every((id) => selection.selected.has(id));
              return (
                <section key={group.company} className="mt-4 overflow-hidden rounded-2xl border bg-card shadow-soft" aria-label={`Job alerts from ${group.company}`}>
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-2.5 sm:px-5">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={() => selection.setMany(ids, !allSelected)}
                      aria-label={`Select all alerts from ${group.company}`}
                    />
                    <h3 className="min-w-0 truncate text-sm font-medium">
                      {group.company} <span className="ml-1 text-xs font-normal tabular-nums text-muted-foreground">{ids.length}</span>
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-mr-2 text-destructive hover:text-destructive"
                      onClick={() => setPending({ label: `job alerts from ${group.company}`, ids })}
                      aria-label={`Delete ${ids.length} alerts from ${group.company}`}
                    >
                      <Trash2 aria-hidden="true" />
                      Delete {ids.length}
                    </Button>
                  </div>
                  <ul>
                    {group.emails.map((email) => (
                      <EmailRow
                        key={email.id}
                        email={email}
                        onOpen={onOpenEmail}
                        showSnippet={false}
                        selection={{ checked: selection.selected.has(email.id), onToggle: () => selection.toggle(email.id) }}
                        onTrash={(item) => onTrash([item.id])}
                      />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </section>

      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Delete {pending?.ids.length} {pending?.ids.length === 1 ? "email" : "emails"}?
            </DialogTitle>
            <DialogDescription>This moves {pending?.label} to Trash, where you can still restore them.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (pending) onTrash(pending.ids);
                setPending(null);
              }}
            >
              <Trash2 aria-hidden="true" />
              Move to trash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
