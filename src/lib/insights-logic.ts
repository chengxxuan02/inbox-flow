import { DEMO_NOW, type EmailMessage } from "./email-data";
import {
  baseSmartCategory,
  dayBefore,
  dayKey,
  daysOld,
  smartCategoryLabels,
  totalSizeKb,
  type SmartCategory,
} from "./smart-inbox";

const isSubscriptionEmail = (email: EmailMessage) => email.category === "promotions" || email.category === "newsletters";

export interface Subscription {
  sender: string;
  senderEmail: string;
  emails: EmailMessage[];
  count: number;
  perWeek: number;
  lastReceived: string;
  lastLabel: string;
  /** Share of this sender's emails that were opened, 0 to 1. */
  readRate: number;
  /** Four or more emails, opened less than one time in five. */
  inactive: boolean;
  unsubscribed: boolean;
}

/** Every sender of promotions or newsletters, busiest first. */
export function subscriptionsOf(emails: EmailMessage[], unsubscribed: Set<string>, now: string = DEMO_NOW): Subscription[] {
  const bySender = new Map<string, EmailMessage[]>();
  for (const email of emails) {
    if (!isSubscriptionEmail(email)) continue;
    bySender.set(email.sender, [...(bySender.get(email.sender) ?? []), email]);
  }
  return [...bySender.entries()]
    .map(([sender, items]) => {
      const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));
      const newest = sorted[0];
      const oldest = sorted[sorted.length - 1];
      const weeks = Math.max(1, (oldest ? daysOld(oldest, now) : 0) / 7);
      const readRate = items.filter((email) => !email.unread).length / items.length;
      return {
        sender,
        senderEmail: newest?.senderEmail ?? "",
        emails: sorted,
        count: items.length,
        perWeek: items.length / weeks,
        lastReceived: newest?.date ?? "",
        lastLabel: newest?.receivedAt ?? "",
        readRate,
        inactive: items.length >= 4 && readRate < 0.2,
        unsubscribed: unsubscribed.has(sender),
      };
    })
    .sort((a, b) => b.count - a.count || a.sender.localeCompare(b.sender));
}

export function frequencyLabel(perWeek: number): string {
  if (perWeek >= 5) return "About daily";
  if (perWeek >= 1.5) return `About ${Math.round(perWeek)} a week`;
  if (perWeek >= 0.75) return "About weekly";
  if (perWeek >= 0.2) return `About ${Math.max(1, Math.round(perWeek * 4.3))} a month`;
  return "Less than monthly";
}

export interface InboxStats {
  total: number;
  unread: number;
  promotional: number;
  activeSubscriptions: number;
  thisWeek: number;
  storageKb: number;
}

export function inboxStats(emails: EmailMessage[], unsubscribed: Set<string>, now: string = DEMO_NOW): InboxStats {
  return {
    total: emails.length,
    unread: emails.filter((email) => email.unread).length,
    promotional: emails.filter((email) => email.category === "promotions").length,
    activeSubscriptions: subscriptionsOf(emails, unsubscribed, now).filter((item) => !item.unsubscribed).length,
    thisWeek: emails.filter((email) => daysOld(email, now) < 7).length,
    storageKb: totalSizeKb(emails),
  };
}

export interface CategoryCount {
  category: Exclude<SmartCategory, "important">;
  label: string;
  count: number;
}

/** Received email by category, largest first; drafts are not received, so they are left out. */
export function categoryDistribution(emails: EmailMessage[]): CategoryCount[] {
  const counts = new Map<CategoryCount["category"], number>();
  for (const email of emails) {
    const category = baseSmartCategory(email);
    if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([category, count]) => ({ category, label: smartCategoryLabels[category], count }))
    .sort((a, b) => b.count - a.count);
}

export interface WeekCount {
  /** First and last day of the week, YYYY-MM-DD. */
  from: string;
  to: string;
  label: string;
  count: number;
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDay = (day: string) => `${months[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;

/** Emails per seven-day block, oldest first, ending today. */
export function weeklyVolume(emails: EmailMessage[], weeks = 12, now: string = DEMO_NOW): WeekCount[] {
  return Array.from({ length: weeks }, (_, index) => {
    const back = weeks - 1 - index;
    const from = dayBefore(back * 7 + 6, now);
    const to = dayBefore(back * 7, now);
    return {
      from,
      to,
      label: shortDay(from),
      count: emails.filter((email) => dayKey(email.date) >= from && dayKey(email.date) <= to).length,
    };
  });
}

export interface DayCount {
  day: string;
  label: string;
  count: number;
}

/** Emails per day, oldest first, ending today. */
export function dailyActivity(emails: EmailMessage[], days = 84, now: string = DEMO_NOW): DayCount[] {
  const counts = new Map<string, number>();
  for (const email of emails) counts.set(dayKey(email.date), (counts.get(dayKey(email.date)) ?? 0) + 1);
  return Array.from({ length: days }, (_, index) => {
    const day = dayBefore(days - 1 - index, now);
    return { day, label: shortDay(day), count: counts.get(day) ?? 0 };
  });
}

export function topSenders(emails: EmailMessage[], limit = 6): { sender: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const email of emails) {
    if (email.category !== "drafts") counts.set(email.sender, (counts.get(email.sender) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([sender, count]) => ({ sender, count }))
    .sort((a, b) => b.count - a.count || a.sender.localeCompare(b.sender))
    .slice(0, limit);
}

export interface HealthFactor {
  id: "unread" | "clutter" | "subscriptions";
  label: string;
  detail: string;
  lost: number;
  max: number;
  /** What to do about it; shown only when points were lost. */
  suggestion: string;
  /** The page where the suggestion can be acted on. */
  view: "inbox" | "cleanup" | "subscriptions";
}

export interface InboxHealth {
  score: number;
  factors: HealthFactor[];
}

/**
 * Inbox health from 0 to 100. Starts at 100 and loses up to 40 points for the share of unread emails,
 * up to 35 for the share of promotions, newsletters and spam, and 1.5 points per active subscription up to 25.
 */
export function inboxHealth(emails: EmailMessage[], unsubscribed: Set<string>, now: string = DEMO_NOW): InboxHealth {
  const total = emails.length;
  const unread = emails.filter((email) => email.unread).length;
  const clutter = emails.filter((email) => ["promotions", "newsletters", "spam"].includes(email.category)).length;
  const subscriptions = subscriptionsOf(emails, unsubscribed, now).filter((item) => !item.unsubscribed).length;
  const share = (part: number) => (total === 0 ? 0 : part / total);
  const percent = (part: number) => `${Math.round(share(part) * 100)}%`;

  const factors: HealthFactor[] = [
    {
      id: "unread",
      label: "Unread emails",
      detail: `${unread} of ${total} emails are unread (${percent(unread)}).`,
      lost: Math.round(share(unread) * 40),
      max: 40,
      suggestion: "Open or clear your unread emails, starting with the oldest.",
      view: "inbox",
    },
    {
      id: "clutter",
      label: "Promotional clutter",
      detail: `${clutter} of ${total} emails are promotions, newsletters or spam (${percent(clutter)}).`,
      lost: Math.round(share(clutter) * 35),
      max: 35,
      suggestion: "Use Clean Up to remove old promotions and newsletters.",
      view: "cleanup",
    },
    {
      id: "subscriptions",
      label: "Subscription volume",
      detail: `${subscriptions} active ${subscriptions === 1 ? "subscription" : "subscriptions"}.`,
      lost: Math.min(25, Math.round(subscriptions * 1.5)),
      max: 25,
      suggestion: "Unsubscribe from senders you rarely read.",
      view: "subscriptions",
    },
  ];
  const score = Math.max(0, 100 - factors.reduce((sum, factor) => sum + factor.lost, 0));
  return { score, factors };
}

export interface PeriodReport {
  received: number;
  previousReceived: number;
  /** Share of the period's emails that were opened, 0 to 1. */
  readRate: number;
  previousReadRate: number;
  subscriptionEmails: number;
  previousSubscriptionEmails: number;
  topSenders: { sender: string; count: number }[];
}

/** The last `days` days compared with the `days` before them. */
export function periodReport(emails: EmailMessage[], days: number, now: string = DEMO_NOW): PeriodReport {
  const current = emails.filter((email) => daysOld(email, now) < days);
  const previous = emails.filter((email) => daysOld(email, now) >= days && daysOld(email, now) < days * 2);
  const readRate = (items: EmailMessage[]) => (items.length === 0 ? 0 : items.filter((email) => !email.unread).length / items.length);
  return {
    received: current.length,
    previousReceived: previous.length,
    readRate: readRate(current),
    previousReadRate: readRate(previous),
    subscriptionEmails: current.filter(isSubscriptionEmail).length,
    previousSubscriptionEmails: previous.filter(isSubscriptionEmail).length,
    topSenders: topSenders(current, 5),
  };
}
