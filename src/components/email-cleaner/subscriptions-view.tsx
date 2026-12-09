import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Archive, BellOff, BellRing, CalendarClock, LayoutGrid, Rows3, Trash2 } from "lucide-react";

import { AnimatedNumber, spotlightMove } from "@/components/inboxflow/motion-bits";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatSize } from "@/lib/smart-inbox";
import { cn } from "@/lib/utils";

import { Tag } from "@/components/email-cleaner/email-row";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { EmailMessage } from "@/lib/email-data";
import { frequencyLabel, subscriptionsOf, type Subscription } from "@/lib/insights-logic";

const frequencies = { all: "Any frequency", daily: "About daily", weekly: "About weekly", rare: "Less than weekly" } as const;
type Frequency = keyof typeof frequencies;
const orders = { emails: "Most emails first", storage: "Most storage first", unread: "Most unread first" } as const;
type Order = keyof typeof orders;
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

  const [frequency, setFrequency] = useState<Frequency>("all");
  const [order, setOrder] = useState<Order>("emails");
  const [inactiveOnly, setInactiveOnly] = useState(false);
  const [layout, setLayout] = useState<"grid" | "table">("grid");
  const shownSubscriptions = subscriptions
    .filter((item) => (inactiveOnly ? item.inactive : true))
    .filter((item) =>
      frequency === "all" ? true : frequency === "daily" ? item.perWeek >= 5 : frequency === "weekly" ? item.perWeek >= 0.75 && item.perWeek < 5 : item.perWeek < 0.75,
    )
    .sort((a, b) => (order === "storage" ? b.storageKb - a.storageKb : order === "unread" ? b.unread - a.unread : b.count - a.count));

  const actions = (item: Subscription) => {
    // Bulk actions leave kept promotions in place.
    const ids = item.emails.filter((email) => !email.kept).map((email) => email.id);
    return (
      <>
        <Button
          variant={item.unsubscribed ? "ghost" : "outline"}
          size="sm"
          onClick={() => onSetSubscribed(item.sender, item.unsubscribed)}
          aria-label={`${item.unsubscribed ? "Resubscribe to" : "Unsubscribe from"} ${item.sender}`}
        >
          {item.unsubscribed ? <BellRing aria-hidden="true" /> : <BellOff aria-hidden="true" />}
          {item.unsubscribed ? "Resubscribe" : "Unsubscribe"}
        </Button>
        <Button variant="ghost" size="icon" className="ml-auto h-9 w-9" disabled={ids.length === 0} onClick={() => onArchive(ids)} title="Archive its emails" aria-label={`Archive emails from ${item.sender}`}>
          <Archive aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" className="h-9 w-9 hover:text-destructive" disabled={ids.length === 0} onClick={() => onTrash(ids)} title="Move its emails to trash" aria-label={`Move emails from ${item.sender} to trash`}>
          <Trash2 aria-hidden="true" />
        </Button>
      </>
    );
  };

  const tiles = [
    { label: "Active subscriptions", value: active.length },
    { label: "Emails from subscriptions", value: totalEmails },
    { label: "Rarely read", value: rarelyRead },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Subscriptions</h1>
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
          <p className="mt-3 rounded-2xl border bg-card shadow-soft px-6 py-10 text-center text-sm text-muted-foreground">No paid subscriptions found in this inbox.</p>
        ) : (
          <ul className="mt-3 space-y-3" aria-label="Paid subscriptions">
            {paid.map((item) => {
              const newest = item.emails[0];
              const on = !remindersOff.has(item.service);
              return (
                <li key={item.service} className="rounded-2xl border bg-card shadow-soft p-4 sm:p-5" aria-label={item.service}>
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

      <h2 className="mt-10 text-xl font-semibold tracking-tight">Newsletters and promotions</h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">Every sender that writes to you regularly. Unsubscribing here is simulated; it does not contact the sender.</p>

      <dl className="mt-4 grid grid-cols-3 gap-4">
        {tiles.map((tile, index) => (
          <div key={tile.label} className={cn("rounded-3xl border p-4 shadow-soft sm:p-5", ["bg-secondary", "bg-lavender", "bg-peach"][index])}>
            <dd className="font-display text-3xl font-bold tabular-nums tracking-tight sm:text-4xl">
              <AnimatedNumber value={tile.value} />
            </dd>
            <dt className="mt-1 text-xs sm:text-sm">{tile.label}</dt>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Select value={frequency} onValueChange={(value) => setFrequency(value as Frequency)}>
          <SelectTrigger className="w-44 rounded-xl bg-card" aria-label="Frequency"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.keys(frequencies) as Frequency[]).map((item) => (
              <SelectItem key={item} value={item}>{frequencies[item]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={order} onValueChange={(value) => setOrder(value as Order)}>
          <SelectTrigger className="w-48 rounded-xl bg-card" aria-label="Sort subscriptions"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.keys(orders) as Order[]).map((item) => (
              <SelectItem key={item} value={item}>{orders[item]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2">
          <Switch id="inactive-only" checked={inactiveOnly} onCheckedChange={setInactiveOnly} />
          <Label htmlFor="inactive-only" className="text-sm font-normal">Rarely read only</Label>
        </div>
        <div className="ml-auto flex gap-1 rounded-xl border bg-card p-1" role="group" aria-label="View">
          <Button variant={layout === "grid" ? "secondary" : "ghost"} size="sm" aria-pressed={layout === "grid"} onClick={() => setLayout("grid")}>
            <LayoutGrid aria-hidden="true" />
            Grid
          </Button>
          <Button variant={layout === "table" ? "secondary" : "ghost"} size="sm" aria-pressed={layout === "table"} onClick={() => setLayout("table")}>
            <Rows3 aria-hidden="true" />
            Table
          </Button>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground" role="status" data-testid="subscription-count">
        {shownSubscriptions.length} of {subscriptions.length} {subscriptions.length === 1 ? "sender" : "senders"}
      </p>

      {shownSubscriptions.length === 0 ? (
        <p className="mt-3 rounded-3xl border bg-card px-6 py-14 text-center text-sm text-muted-foreground">
          {subscriptions.length === 0 ? "No subscriptions in this inbox." : "No senders match these filters."}
        </p>
      ) : layout === "grid" ? (
        <ul className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Subscriptions">
          <AnimatePresence initial={false}>
            {shownSubscriptions.map((item) => {
              const percent = Math.round(item.readRate * 100);
              return (
                <motion.li
                  key={item.sender}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                  onMouseMove={spotlightMove}
                  className={cn("spotlight flex flex-col rounded-3xl border bg-card p-5 shadow-soft", item.unsubscribed && "opacity-70")}
                  aria-label={item.sender}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary font-display text-base font-bold text-secondary-foreground" aria-hidden="true">
                      {item.sender.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold tracking-tight">{item.sender}</h3>
                      <p className="truncate text-xs text-muted-foreground">{item.senderEmail}</p>
                    </div>
                    <span className="ml-auto shrink-0">
                      {item.unsubscribed ? <Tag>Unsubscribed</Tag> : item.inactive ? <Tag tone="danger">Rarely read</Tag> : null}
                    </span>
                  </div>
                  <p className="mt-4">
                    <span className="font-display text-4xl font-bold tabular-nums tracking-tight">{item.count}</span>{" "}
                    <span className="text-sm text-muted-foreground">{item.count === 1 ? "email" : "emails"}</span>
                  </p>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <Fact label="Frequency" value={frequencyLabel(item.perWeek)} />
                    <Fact label="Last received" value={item.lastLabel} />
                    <Fact label="Unread" value={String(item.unread)} />
                    <Fact label="Storage" value={formatSize(item.storageKb)} />
                  </dl>
                  <div className="mt-3">
                    <p className="flex justify-between text-xs text-muted-foreground">
                      <span>Read rate</span>
                      <span className="tabular-nums">{percent}%</span>
                    </p>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-1 border-t pt-4">{actions(item)}</div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-3xl border bg-card shadow-soft">
          <table className="w-full min-w-[52rem] text-sm" aria-label="Subscriptions">
            <thead className="border-b text-left text-xs text-muted-foreground">
              <tr>
                {["Sender", "Emails", "Frequency", "Last received", "Unread", "Storage", "Read rate", ""].map((heading) => (
                  <th key={heading} scope="col" className="px-4 py-3 font-medium">{heading || <span className="sr-only">Actions</span>}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shownSubscriptions.map((item) => (
                <tr key={item.sender} className="border-b last:border-b-0" aria-label={item.sender}>
                  <th scope="row" className="max-w-52 px-4 py-3 text-left font-medium">
                    <span className="block truncate">{item.sender}</span>
                    {item.unsubscribed ? <Tag>Unsubscribed</Tag> : item.inactive ? <Tag tone="danger">Rarely read</Tag> : null}
                  </th>
                  <td className="px-4 py-3 tabular-nums">{item.count}</td>
                  <td className="px-4 py-3">{frequencyLabel(item.perWeek)}</td>
                  <td className="px-4 py-3">{item.lastLabel}</td>
                  <td className="px-4 py-3 tabular-nums">{item.unread}</td>
                  <td className="px-4 py-3 tabular-nums">{formatSize(item.storageKb)}</td>
                  <td className="px-4 py-3 tabular-nums">{Math.round(item.readRate * 100)}%</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">{actions(item)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
