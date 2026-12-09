import { Archive, BellOff, BellRing, CalendarClock, Trash2 } from "lucide-react";

import { Tag } from "@/components/email-cleaner/email-row";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { EmailMessage } from "@/lib/email-data";
import { frequencyLabel, subscriptionsOf } from "@/lib/insights-logic";
import { dueLabel, formatDay, paidSubscriptionsOf, REMINDER_DAYS } from "@/lib/paid-subscriptions";

interface SubscriptionsViewProps {
  emails: EmailMessage[];
  unsubscribed: Set<string>;
  onSetSubscribed: (sender: string, subscribed: boolean) => void;
  onTrash: (ids: string[]) => void;
  onArchive: (ids: string[]) => void;
  onOpenEmail: (id: string) => void;
  /** Paid services whose payment reminder the user switched off. */
  remindersOff: Set<string>;
  onSetReminder: (service: string, on: boolean) => void;
}

export function SubscriptionsView({
  emails,
  unsubscribed,
  onSetSubscribed,
  onTrash,
  onArchive,
  onOpenEmail,
  remindersOff,
  onSetReminder,
}: SubscriptionsViewProps) {
  const paid = paidSubscriptionsOf(emails);
  const monthly = paid.reduce((sum, item) => sum + item.amount, 0);
  const reminders = paid.filter((item) => item.dueSoon && !remindersOff.has(item.service));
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
        Services you pay for, and every sender of newsletters and promotions.
      </p>

      <section className="mt-6" aria-label="Paid subscriptions">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight">Paid subscriptions</h2>
          {paid.length > 0 && (
            <p className="text-sm text-muted-foreground">
              <span className="font-medium tabular-nums text-foreground">${monthly.toFixed(2)}</span> a month across {paid.length}{" "}
              {paid.length === 1 ? "service" : "services"}
            </p>
          )}
        </div>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Found from the bills and receipts in your inbox. You are reminded {REMINDER_DAYS} days before a payment is taken.
        </p>

        {reminders.length > 0 && (
          <div className="mt-3 rounded-lg border border-destructive bg-destructive-soft p-4 text-destructive" role="alert" data-testid="payment-reminders">
            <p className="flex items-center gap-2 text-sm font-medium">
              <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
              Payment {reminders.length === 1 ? "reminder" : "reminders"}
            </p>
            <ul className="mt-1.5 space-y-0.5 text-sm">
              {reminders.map((item) => (
                <li key={item.service}>
                  {item.service}: ${item.amount.toFixed(2)} {dueLabel(item.daysUntil).toLowerCase()}
                  {item.nextPayment ? `, on ${formatDay(item.nextPayment)}` : ""}.
                </li>
              ))}
            </ul>
          </div>
        )}

        {paid.length === 0 ? (
          <p className="mt-3 rounded-lg border bg-card px-6 py-10 text-center text-sm text-muted-foreground">No paid subscriptions found in this inbox.</p>
        ) : (
          <ul className="mt-3 space-y-3" aria-label="Paid subscriptions">
            {paid.map((item) => {
              const newest = item.emails[0];
              const on = !remindersOff.has(item.service);
              return (
                <li key={item.service} className="rounded-lg border bg-card p-4 sm:p-5" aria-label={item.service}>
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)_auto] lg:items-center">
                    <div className="min-w-0">
                      <h3 className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        <span className="truncate">{item.service}</span>
                        {item.dueSoon && <Tag tone="danger">{dueLabel(item.daysUntil)}</Tag>}
                      </h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.emails.length} {item.emails.length === 1 ? "email" : "emails"} about this subscription
                      </p>
                    </div>
                    <dl className="grid grid-cols-3 gap-3 text-sm">
                      <Fact label="Price" value={`$${item.amount.toFixed(2)}`} />
                      <Fact label="Next payment" value={item.nextPayment ? formatDay(item.nextPayment) : "Unknown"} />
                      <Fact label="When" value={dueLabel(item.daysUntil)} />
                    </dl>
                    <div className="flex flex-wrap items-center gap-3 lg:justify-end">
                      <div className="flex items-center gap-2">
                        <Switch id={`reminder-${item.service}`} checked={on} onCheckedChange={(checked) => onSetReminder(item.service, checked)} />
                        <Label htmlFor={`reminder-${item.service}`} className="text-sm font-normal">Remind me</Label>
                      </div>
                      {newest && (
                        <Button variant="outline" size="sm" onClick={() => onOpenEmail(newest.id)} aria-label={`Open latest email from ${item.service}`}>
                          Latest email
                        </Button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <h2 className="mt-8 text-lg font-semibold tracking-tight">Newsletters and promotions</h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">Busiest senders first. Unsubscribing is simulated in this demo.</p>

      <dl className="mt-3 grid grid-cols-3 gap-3">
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
                    <h3 className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      <span className="truncate">{item.sender}</span>
                      {item.unsubscribed && <Tag>Unsubscribed</Tag>}
                      {!item.unsubscribed && item.inactive && <Tag tone="danger">Rarely read</Tag>}
                    </h3>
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
