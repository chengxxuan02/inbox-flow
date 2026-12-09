import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, ArrowRight, Briefcase, FileText, PenLine, Reply, ShieldAlert, Tag as TagIcon, Trash2, type LucideIcon } from "lucide-react";

import { EmailRow, statusBadges } from "@/components/email-cleaner/email-row";
import { SelectionBar, useSelection } from "@/components/email-cleaner/selection";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { EmailMessage } from "@/lib/email-data";
import { emailsInGroup, type DashboardGroup } from "@/lib/email-logic";
import { cn } from "@/lib/utils";

// Each group's id is also the `view` search value of the page it opens.
const groups: { id: DashboardGroup; label: string; description: string; empty: string; icon: LucideIcon }[] = [
  { id: "urgent", label: "Urgent", description: "Replies that can’t wait", empty: "Nothing urgent right now.", icon: AlertTriangle },
  { id: "needsReply", label: "Needs reply", description: "People waiting to hear back from you", empty: "You’re all caught up on replies.", icon: Reply },
  { id: "work", label: "Work", description: "Colleagues, projects, and team updates", empty: "No work emails.", icon: Briefcase },
  { id: "jobs", label: "Job applications", description: "Invitations, rejections, and application updates", empty: "No job application emails.", icon: FileText },
  { id: "promotions", label: "Promotions", description: "Offers, newsletters, and advertisements", empty: "No promotions.", icon: TagIcon },
  { id: "drafts", label: "Drafts", description: "Messages you started but haven’t sent", empty: "No drafts.", icon: PenLine },
  { id: "spam", label: "Spam", description: "Suspicious or unwanted email", empty: "No spam.", icon: ShieldAlert },
];

const PREVIEW_COUNT = 3;

interface DashboardViewProps {
  emails: EmailMessage[];
  autoSortAds: boolean;
  unsortedAdCount: number;
  trashCount: number;
  onOpenEmail: (id: string) => void;
  onTrash: (ids: string[]) => void;
  /** Inbox numbers and charts, shown above the groups. */
  overview?: ReactNode;
}

export function DashboardView({ emails, autoSortAds, unsortedAdCount, trashCount, onOpenEmail, onTrash, overview }: DashboardViewProps) {
  const selection = useSelection(emails.map((email) => email.id));
  const [expanded, setExpanded] = useState<Set<DashboardGroup>>(new Set());

  const data = groups.map((group) => {
    const items = emailsInGroup(emails, group.id);
    return {
      ...group,
      items,
      unread: items.filter((email) => email.unread).length,
      alert: group.id === "urgent" && items.length > 0,
    };
  });
  const max = Math.max(1, ...data.map((group) => group.items.length));

  const toggle = (id: DashboardGroup) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        Your inbox at a glance. Select any number, chart or group to open its emails.
      </p>

      {overview}

      <h2 className="mt-10 text-xl font-semibold tracking-tight">Groups</h2>

      <nav className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Dashboard groups">
        {data.map((group) => (
          <Link
            key={group.id}
            to="/"
            search={{ view: group.id }}
            data-testid={`stat-${group.id}`}
            className={cn(
              "block rounded-2xl border p-4 shadow-soft transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              group.alert
                ? "border-destructive bg-destructive-soft text-destructive hover:bg-destructive-soft/70"
                : "bg-card hover:bg-accent",
            )}
          >
            <span className={cn("flex items-center gap-2 text-sm", group.alert ? "font-medium" : "text-muted-foreground")}>
              <group.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{group.label}</span>
            </span>
            <span className={cn("mt-3 block text-3xl font-semibold tabular-nums tracking-tight", !group.alert && "text-foreground")}>
              {group.items.length}
            </span>
            <span className={cn("mt-1 block text-xs", !group.alert && "text-muted-foreground")}>
              {group.id === "urgent"
                ? group.alert
                  ? "Reply as soon as you can"
                  : "Nothing urgent"
                : group.id === "drafts"
                  ? "Not sent yet"
                  : `${group.unread} unread`}
            </span>
          </Link>
        ))}
        <Link
          to="/"
          search={{ view: "trash" }}
          data-testid="stat-trash"
          className="block rounded-2xl border bg-card shadow-soft p-4 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Trash</span>
          </span>
          <span className="mt-3 block text-3xl font-semibold tabular-nums tracking-tight text-foreground">{trashCount}</span>
          <span className="mt-1 block text-xs text-muted-foreground">Deleted emails</span>
        </Link>
      </nav>

      <section className="mt-4 rounded-2xl border bg-card shadow-soft p-5" aria-labelledby="breakdown-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="breakdown-title" className="text-sm font-medium">Inbox breakdown</h2>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" aria-hidden="true" />Unread</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary/25" aria-hidden="true" />Read</span>
          </div>
        </div>
        <ul className="mt-5 space-y-2">
          {data.map((group) => {
            const read = group.items.length - group.unread;
            return (
              <li key={group.id}>
                <Link
                  to="/"
                  search={{ view: group.id }}
                  aria-label={`${group.label}: ${group.items.length} emails, ${group.unread} unread`}
                  className="-mx-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 rounded-md px-2 py-1.5 transition-colors hover:bg-accent sm:grid-cols-[9rem_minmax(0,1fr)_2rem]"
                >
                  <span className={cn("truncate text-sm", group.alert && "font-medium text-destructive")}>{group.label}</span>
                  <span className="text-right text-sm font-medium tabular-nums sm:order-last">{group.items.length}</span>
                  <span className="col-span-2 flex h-3 overflow-hidden rounded-sm bg-muted sm:col-span-1" aria-hidden="true">
                    <span className={group.alert ? "bg-destructive" : "bg-primary"} style={{ width: `${(group.unread / max) * 100}%` }} />
                    <span className={group.alert ? "bg-destructive/35" : "bg-primary/25"} style={{ width: `${(read / max) * 100}%` }} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-muted-foreground">Urgent and Needs reply emails are also counted in their own group.</p>
      </section>

      {!autoSortAds && unsortedAdCount > 0 && (
        <section className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border bg-card shadow-soft p-4 sm:flex-row sm:items-center" aria-label="Advertisement suggestion">
          <p className="text-sm">
            <span className="font-medium">{unsortedAdCount} advertisement {unsortedAdCount === 1 ? "email is" : "emails are"} outside Promotions.</span>{" "}
            <span className="text-muted-foreground">Turn on automatic sorting to file them for you.</span>
          </p>
          <Button asChild variant="outline" size="sm" className="shrink-0 self-start sm:self-auto">
            <Link to="/" search={{ view: "promotions" }}>
              Set up in Promotions
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </section>
      )}

      <SelectionBar count={selection.selected.size} onClear={selection.clear}>
        <Button variant="outline" size="sm" onClick={() => onTrash([...selection.selected])}>
          <Trash2 aria-hidden="true" />
          Move to trash
        </Button>
      </SelectionBar>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {data.map((group) => {
          const isExpanded = expanded.has(group.id);
          const shown = isExpanded ? group.items : group.items.slice(0, PREVIEW_COUNT);
          const hidden = group.items.length - PREVIEW_COUNT;
          const ids = group.items.map((email) => email.id);
          const allSelected = ids.length > 0 && ids.every((id) => selection.selected.has(id));
          return (
            <section
              key={group.id}
              className={cn("overflow-hidden rounded-2xl border bg-card shadow-soft", group.alert && "border-destructive")}
              aria-label={group.label}
            >
              <div className="flex items-start gap-3 border-b px-4 py-3.5 sm:px-5">
                <Checkbox
                  className="mt-0.5 shrink-0"
                  checked={allSelected}
                  disabled={ids.length === 0}
                  onCheckedChange={() => selection.setMany(ids, !allSelected)}
                  aria-label={`Select all ${group.label}`}
                />
                <div className="min-w-0 flex-1">
                  <h2 className={cn("flex items-center gap-2 text-sm font-medium", group.alert && "text-destructive")}>
                    {group.alert && <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    {group.label}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{group.description}</p>
                </div>
                <Button asChild variant="ghost" size="sm" className="shrink-0">
                  <Link to="/" search={{ view: group.id }} aria-label={`Open ${group.label}`}>
                    {group.id === "promotions" ? "Manage" : "View all"}
                  </Link>
                </Button>
              </div>
              {group.items.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted-foreground">{group.empty}</p>
              ) : (
                <ul>
                  {shown.map((email) => (
                    <EmailRow
                      key={email.id}
                      email={email}
                      onOpen={onOpenEmail}
                      showSnippet={false}
                      badges={statusBadges(email)}
                      selection={{ checked: selection.selected.has(email.id), onToggle: () => selection.toggle(email.id) }}
                      onTrash={(item) => onTrash([item.id])}
                    />
                  ))}
                </ul>
              )}
              {hidden > 0 && (
                <div className="border-t px-2 py-1.5">
                  <Button variant="ghost" size="sm" onClick={() => toggle(group.id)} aria-expanded={isExpanded}>
                    {isExpanded ? "Show fewer" : `Show ${hidden} more`}
                  </Button>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

interface GroupViewProps {
  group: DashboardGroup;
  emails: EmailMessage[];
  onOpenEmail: (id: string) => void;
  onTrash: (ids: string[]) => void;
}

/** The full list for a dashboard group that has no dedicated page of its own. */
export function GroupView({ group, emails, onOpenEmail, onTrash }: GroupViewProps) {
  const meta = groups.find((item) => item.id === group);
  const items = emailsInGroup(emails, group);
  const ids = items.map((email) => email.id);
  const selection = useSelection(ids);
  if (!meta) return null;
  const allSelected = ids.length > 0 && ids.every((id) => selection.selected.has(id));
  const alert = group === "urgent" && items.length > 0;

  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-3 text-muted-foreground">
        <Link to="/" search={{}}>
          <ArrowLeft aria-hidden="true" />
          Dashboard
        </Link>
      </Button>
      <h1 className={cn("flex items-center gap-2.5 text-3xl font-bold tracking-tight", alert && "text-destructive")}>
        {alert && <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />}
        {meta.label}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{meta.description}</p>

      {alert && (
        <p className="mt-5 rounded-md border border-destructive bg-destructive-soft px-4 py-3 text-sm font-medium text-destructive" role="alert">
          {items.length} {items.length === 1 ? "email needs" : "emails need"} an urgent reply.
        </p>
      )}

      <SelectionBar count={selection.selected.size} onClear={selection.clear}>
        <Button variant="outline" size="sm" onClick={() => onTrash([...selection.selected])}>
          <Trash2 aria-hidden="true" />
          Move to trash
        </Button>
      </SelectionBar>

      <section className={cn("mt-5 overflow-hidden rounded-2xl border bg-card shadow-soft", alert && "border-destructive")} aria-label={`${meta.label} emails`}>
        {items.length > 0 && (
          <label className="flex items-center gap-3 border-b px-4 py-3 text-sm text-muted-foreground sm:px-5">
            <Checkbox checked={allSelected} onCheckedChange={() => selection.setMany(ids, !allSelected)} />
            Select all {items.length}
          </label>
        )}
        {items.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-muted-foreground">{meta.empty}</p>
        ) : (
          <ul>
            {items.map((email) => (
              <EmailRow
                key={email.id}
                email={email}
                onOpen={onOpenEmail}
                badges={statusBadges(email)}
                selection={{ checked: selection.selected.has(email.id), onToggle: () => selection.toggle(email.id) }}
                onTrash={(item) => onTrash([item.id])}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
