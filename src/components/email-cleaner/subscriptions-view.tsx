import { Archive, BellOff, BellRing, Trash2 } from "lucide-react";

import { Tag } from "@/components/email-cleaner/email-row";
import { Button } from "@/components/ui/button";
import type { EmailMessage } from "@/lib/email-data";
import { frequencyLabel, subscriptionsOf } from "@/lib/insights-logic";

interface SubscriptionsViewProps {
  emails: EmailMessage[];
  unsubscribed: Set<string>;
  onSetSubscribed: (sender: string, subscribed: boolean) => void;
  onTrash: (ids: string[]) => void;
  onArchive: (ids: string[]) => void;
}

export function SubscriptionsView({ emails, unsubscribed, onSetSubscribed, onTrash, onArchive }: SubscriptionsViewProps) {
  const subscriptions = subscriptionsOf(emails, unsubscribed);
  const active = subscriptions.filter((item) => !item.unsubscribed);
  const totalEmails = subscriptions.reduce((sum, item) => sum + item.count, 0);
  const rarelyRead = active.filter((item) => item.inactive).length;

  const tiles = [
    { label: "Active subscriptions", value: active.length },
    { label: "Emails from subscriptions", value: totalEmails },
    { label: "Rarely read", value: rarelyRead },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Subscriptions</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        Every sender of newsletters and promotions, busiest first. Unsubscribing is simulated in this demo.
      </p>

      <dl className="mt-5 grid grid-cols-3 gap-3">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-lg border bg-card p-3 sm:p-4">
            <dd className="text-xl font-semibold tabular-nums tracking-tight">{tile.value}</dd>
            <dt className="mt-0.5 text-xs text-muted-foreground">{tile.label}</dt>
          </div>
        ))}
      </dl>

      {subscriptions.length === 0 ? (
        <p className="mt-4 rounded-lg border bg-card px-6 py-14 text-center text-sm text-muted-foreground">No subscriptions in this inbox.</p>
      ) : (
        <ul className="mt-4 space-y-3" aria-label="Subscriptions">
          {subscriptions.map((item) => {
            // Bulk actions leave kept promotions in place.
            const ids = item.emails.filter((email) => !email.kept).map((email) => email.id);
            const percent = Math.round(item.readRate * 100);
            return (
              <li key={item.sender} className="rounded-lg border bg-card p-4 sm:p-5" aria-label={item.sender}>
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)_auto] lg:items-center">
                  <div className="min-w-0">
                    <h2 className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      <span className="truncate">{item.sender}</span>
                      {item.unsubscribed && <Tag>Unsubscribed</Tag>}
                      {!item.unsubscribed && item.inactive && <Tag tone="danger">Rarely read</Tag>}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.senderEmail}</p>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <Fact label="Emails" value={String(item.count)} />
                    <Fact label="Frequency" value={frequencyLabel(item.perWeek)} />
                    <Fact label="Last received" value={item.lastLabel} />
                    <div>
                      <dt className="text-xs text-muted-foreground">Read rate</dt>
                      <dd className="mt-0.5 font-medium tabular-nums">{percent}%</dd>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                        <div className="h-full bg-foreground" style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  </dl>
                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    <Button
                      variant={item.unsubscribed ? "ghost" : "outline"}
                      size="sm"
                      onClick={() => onSetSubscribed(item.sender, item.unsubscribed)}
                      aria-label={`${item.unsubscribed ? "Resubscribe to" : "Unsubscribe from"} ${item.sender}`}
                    >
                      {item.unsubscribed ? <BellRing aria-hidden="true" /> : <BellOff aria-hidden="true" />}
                      {item.unsubscribed ? "Resubscribe" : "Unsubscribe"}
                    </Button>
                    <Button variant="ghost" size="sm" disabled={ids.length === 0} onClick={() => onArchive(ids)} aria-label={`Archive emails from ${item.sender}`}>
                      <Archive aria-hidden="true" />
                      Archive
                    </Button>
                    <Button variant="ghost" size="sm" disabled={ids.length === 0} onClick={() => onTrash(ids)} aria-label={`Move emails from ${item.sender} to trash`}>
                      <Trash2 aria-hidden="true" />
                      Trash
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate font-medium tabular-nums">{value}</dd>
    </div>
  );
}
