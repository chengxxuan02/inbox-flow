import { DEMO_NOW, type EmailMessage } from "./email-data";
import { dayKey } from "./smart-inbox";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const paidPattern = /\b(subscription|membership|plan|premium)\b/i;
const amountPattern = /\$(\d+(?:\.\d{2})?)/;
const duePattern = /\b(?:renews|due) on (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2})\b/i;
const DAY_MS = 86_400_000;
/** A payment counts as "due soon" from this many days before it is taken. */
export const REMINDER_DAYS = 7;

const textOf = (email: EmailMessage) => `${email.subject} ${email.snippet}`;

/** A bill or receipt for a service the user pays for regularly, such as Netflix. */
export function isPaidSubscriptionEmail(email: EmailMessage): boolean {
  return email.category === "finance" && paidPattern.test(textOf(email)) && amountPattern.test(textOf(email));
}

/** The payment day an email announces ("renews on Dec 14"), in the year that follows the email. */
function dueDateIn(email: EmailMessage): string | null {
  const match = duePattern.exec(textOf(email));
  if (!match) return null;
  const month = months.findIndex((name) => name.toLowerCase() === (match[1] ?? "").toLowerCase()) + 1;
  const sentYear = Number(email.date.slice(0, 4));
  const sentMonth = Number(email.date.slice(5, 7));
  const year = month < sentMonth ? sentYear + 1 : sentYear;
  return `${year}-${String(month).padStart(2, "0")}-${String(match[2]).padStart(2, "0")}`;
}

export interface PaidSubscription {
  service: string;
  /** The most recent amount mentioned, in dollars. */
  amount: number;
  /** The next payment day, YYYY-MM-DD, or null when no email says. */
  nextPayment: string | null;
  /** Days until the next payment; null when unknown or already past. */
  daysUntil: number | null;
  /** Due within REMINDER_DAYS. */
  dueSoon: boolean;
  emails: EmailMessage[];
}

/** Paid services found in the inbox, soonest payment first. */
export function paidSubscriptionsOf(emails: EmailMessage[], now: string = DEMO_NOW): PaidSubscription[] {
  const byService = new Map<string, EmailMessage[]>();
  for (const email of emails) {
    if (isPaidSubscriptionEmail(email)) byService.set(email.sender, [...(byService.get(email.sender) ?? []), email]);
  }
  const today = dayKey(now);
  return [...byService.entries()]
    .map(([service, items]) => {
      const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));
      const amount = Number(amountPattern.exec(sorted[0] ? textOf(sorted[0]) : "")?.[1] ?? 0);
      const upcoming = sorted.flatMap((email) => dueDateIn(email) ?? []).filter((day) => day >= today).sort();
      const nextPayment = upcoming[0] ?? null;
      const daysUntil = nextPayment ? Math.round((Date.parse(`${nextPayment}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS) : null;
      return { service, amount, nextPayment, daysUntil, dueSoon: daysUntil !== null && daysUntil <= REMINDER_DAYS, emails: sorted };
    })
    .sort((a, b) => (a.nextPayment ?? "9999").localeCompare(b.nextPayment ?? "9999") || a.service.localeCompare(b.service));
}

export function formatDay(day: string): string {
  return `${months[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;
}

export function dueLabel(daysUntil: number | null): string {
  if (daysUntil === null) return "Date unknown";
  if (daysUntil === 0) return "Due today";
  return `Due in ${daysUntil} ${daysUntil === 1 ? "day" : "days"}`;
}
