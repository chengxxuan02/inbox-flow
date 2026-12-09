import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Briefcase, FileText, Reply, Tag as TagIcon, type LucideIcon } from "lucide-react";

import { EmailRow } from "@/components/email-cleaner/email-row";
import { Button } from "@/components/ui/button";
import type { EmailMessage } from "@/lib/email-data";
import { emailsInGroup, type DashboardGroup } from "@/lib/email-logic";

const groups: { id: DashboardGroup; label: string; description: string; empty: string; icon: LucideIcon }[] = [
  { id: "work", label: "Work", description: "Colleagues, projects, and team updates", empty: "No work emails.", icon: Briefcase },
  { id: "jobs", label: "Job applications", description: "Recruiters, interviews, and application updates", empty: "No job application emails.", icon: FileText },
  { id: "needsReply", label: "Needs reply", description: "People waiting to hear back from you", empty: "You’re all caught up on replies.", icon: Reply },
  { id: "promotions", label: "Promotions", description: "Offers, newsletters, and advertisements", empty: "No promotions.", icon: TagIcon },
];

const PREVIEW_COUNT = 3;

interface DashboardViewProps {
  emails: EmailMessage[];
  autoSortAds: boolean;
  unsortedAdCount: number;
  onOpenEmail: (id: string) => void;
}

export function DashboardView({ emails, autoSortAds, unsortedAdCount, onOpenEmail }: DashboardViewProps) {
  const [expanded, setExpanded] = useState<Set<DashboardGroup>>(new Set());

  const data = groups.map((group) => {
    const items = emailsInGroup(emails, group.id);
    return { ...group, items, unread: items.filter((email) => email.unread).length };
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
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        An overview of the emails that matter most: work, job applications, replies you owe, and promotions.
      </p>

      <section className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Group totals">
        {data.map((group) => (
          <div key={group.id} className="rounded-lg border bg-card p-4" data-testid={`stat-${group.id}`}>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <group.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{group.label}</span>
            </div>
            <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{group.items.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">{group.unread} unread</p>
          </div>
        ))}
      </section>

      <section className="mt-4 rounded-lg border bg-card p-5" aria-labelledby="breakdown-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="breakdown-title" className="text-sm font-medium">Inbox breakdown</h2>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" aria-hidden="true" />Unread</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary/25" aria-hidden="true" />Read</span>
          </div>
        </div>
        <ul className="mt-5 space-y-4">
          {data.map((group) => {
            const read = group.items.length - group.unread;
            return (
              <li key={group.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[9rem_minmax(0,1fr)_2rem]">
                <span className="truncate text-sm">{group.label}</span>
                <span className="text-right text-sm font-medium tabular-nums sm:order-last">{group.items.length}</span>
                <div
                  className="col-span-2 flex h-3 overflow-hidden rounded-sm bg-muted sm:col-span-1"
                  role="img"
                  aria-label={`${group.label}: ${group.items.length} emails, ${group.unread} unread`}
                >
                  <div className="bg-primary" style={{ width: `${(group.unread / max) * 100}%` }} />
                  <div className="bg-primary/25" style={{ width: `${(read / max) * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-5 text-xs text-muted-foreground">An email that needs a reply is also counted in its own group.</p>
      </section>

      {!autoSortAds && unsortedAdCount > 0 && (
        <section className="mt-4 flex flex-col justify-between gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center" aria-label="Advertisement suggestion">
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

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {data.map((group) => {
          const isExpanded = expanded.has(group.id);
          const shown = isExpanded ? group.items : group.items.slice(0, PREVIEW_COUNT);
          const hidden = group.items.length - PREVIEW_COUNT;
          return (
            <section key={group.id} className="overflow-hidden rounded-lg border bg-card" aria-label={group.label}>
              <div className="flex items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-5">
                <div className="min-w-0">
                  <h2 className="text-sm font-medium">{group.label}</h2>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{group.description}</p>
                </div>
                {group.id === "promotions" && (
                  <Button asChild variant="ghost" size="sm" className="shrink-0">
                    <Link to="/" search={{ view: "promotions" }}>Manage</Link>
                  </Button>
                )}
              </div>
              {group.items.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted-foreground">{group.empty}</p>
              ) : (
                <ul>
                  {shown.map((email) => (
                    <EmailRow key={email.id} email={email} onOpen={onOpenEmail} showSnippet={false} />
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
