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
  unread: number;
  storageKb: number;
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
        unread: items.filter((email) => email.unread).length,
        storageKb: totalSizeKb(items),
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

export const OLD_EMAIL_DAYS = 180;

export interface HealthFactor {
  id: "unread" | "clutter" | "subscriptions" | "growth" | "old";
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
 * Inbox health from 0 to 100. Starts at 100 and loses up to 30 points for the share of unread emails,
 * up to 20 for the share of promotions and spam, 1 point per active newsletter or promotion sender up to 15,
 * up to 15 when the last 30 days brought more email than the 30 before, and up to 20 for the share of
 * emails older than 180 days.
 */
export function inboxHealth(emails: EmailMessage[], unsubscribed: Set<string>, now: string = DEMO_NOW): InboxHealth {
  const total = emails.length;
  const unread = emails.filter((email) => email.unread).length;
  const clutter = emails.filter((email) => email.category === "promotions" || email.category === "spam").length;
  const subscriptions = subscriptionsOf(emails, unsubscribed, now).filter((item) => !item.unsubscribed).length;
  const recent = emails.filter((email) => daysOld(email, now) < 30).length;
  const before = emails.filter((email) => daysOld(email, now) >= 30 && daysOld(email, now) < 60).length;
  const growth = before === 0 ? 0 : (recent - before) / before;
  const old = emails.filter((email) => daysOld(email, now) > OLD_EMAIL_DAYS).length;
  const share = (part: number) => (total === 0 ? 0 : part / total);
  const percent = (part: number) => `${Math.round(share(part) * 100)}%`;

  const factors: HealthFactor[] = [
    {
      id: "unread",
      label: "Unread emails",
      detail: `${unread} of ${total} emails are unread (${percent(unread)}).`,
      lost: Math.round(share(unread) * 30),
      max: 30,
      suggestion: "Open or clear your unread emails, starting with the oldest.",
      view: "inbox",
    },
    {
      id: "clutter",
      label: "Promotional clutter",
      detail: `${clutter} of ${total} emails are promotions or spam (${percent(clutter)}).`,
      lost: Math.round(share(clutter) * 20),
      max: 20,
      suggestion: "Use Clean Up to remove old promotions.",
      view: "cleanup",
    },
    {
      id: "subscriptions",
      label: "Newsletter volume",
      detail: `${subscriptions} active newsletter and promotion ${subscriptions === 1 ? "sender" : "senders"}.`,
      lost: Math.min(15, subscriptions),
      max: 15,
      suggestion: "Unsubscribe from senders you rarely read.",
      view: "subscriptions",
    },
    {
      id: "growth",
      label: "Inbox growth",
      detail:
        before === 0
          ? `${recent} emails in the last 30 days; nothing earlier to compare with.`
          : `${recent} emails in the last 30 days, ${before} in the 30 days before.`,
      lost: Math.max(0, Math.min(15, Math.round(growth * 30))),
      max: 15,
      suggestion: "Your inbox is growing faster than before. Unsubscribe or add an automation to slow it down.",
      view: "subscriptions",
    },
    {
      id: "old",
      label: "Old and inactive emails",
      detail: `${old} of ${total} emails are older than ${OLD_EMAIL_DAYS} days (${percent(old)}).`,
      lost: Math.round(share(old) * 20),
      max: 20,
      suggestion: "Archive or clear old emails you no longer need.",
      view: "cleanup",
    },
  ];
  const score = Math.max(0, 100 - factors.reduce((sum, factor) => sum + factor.lost, 0));
  return { score, factors };
}

export interface MonthCount {
  /** First and last day of the month, YYYY-MM-DD. */
  from: string;
  to: string;
  label: string;
  count: number;
  /** Emails in the inbox by the end of this month, counting only the months shown. */
  running: number;
}

/** Emails received per calendar month, oldest first, ending with the current month. */
export function monthlyGrowth(emails: EmailMessage[], count = 12, now: string = DEMO_NOW): MonthCount[] {
  const year = Number(now.slice(0, 4));
  const month = Number(now.slice(5, 7)) - 1;
  let running = 0;
  return Array.from({ length: count }, (_, index) => {
    const start = new Date(Date.UTC(year, month - (count - 1 - index), 1));
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0));
    const from = start.toISOString().slice(0, 10);
    const to = end.toISOString().slice(0, 10);
    const received = emails.filter((email) => dayKey(email.date) >= from && dayKey(email.date) <= to).length;
    running += received;
    return { from, to, label: months[start.getUTCMonth()] ?? "", count: received, running };
  });
}

export interface StorageNode {
  id: string;
  label: string;
  category: CategoryCount["category"];
  /** Set on sender nodes only. */
  sender?: string;
  emails: number;
  attachmentKb: number;
  value?: number;
  children?: StorageNode[];
}

/** Storage by category, then by sender (the largest `perCategory` senders, the rest combined). */
export function storageTree(emails: EmailMessage[], perCategory = 6): StorageNode[] {
  const byCategory = new Map<CategoryCount["category"], Map<string, EmailMessage[]>>();
  for (const email of emails) {
    const category = baseSmartCategory(email);
    if (!category) continue;
    const senders = byCategory.get(category) ?? new Map<string, EmailMessage[]>();
    senders.set(email.sender, [...(senders.get(email.sender) ?? []), email]);
    byCategory.set(category, senders);
  }
  const attachments = (items: EmailMessage[]) => items.reduce((sum, email) => sum + email.attachmentKb, 0);
  return [...byCategory.entries()].map(([category, senders]) => {
    const sorted = [...senders.entries()].sort((a, b) => totalSizeKb(b[1]) - totalSizeKb(a[1]));
    const children: StorageNode[] = sorted.slice(0, perCategory).map(([sender, items]) => ({
      id: `${category}/${sender}`,
      label: sender,
      category,
      sender,
      emails: items.length,
      attachmentKb: attachments(items),
      value: totalSizeKb(items),
    }));
    const rest = sorted.slice(perCategory).flatMap(([, items]) => items);
    if (rest.length > 0) {
      children.push({ id: `${category}/others`, label: "Other senders", category, emails: rest.length, attachmentKb: attachments(rest), value: totalSizeKb(rest) });
    }
    const all = sorted.flatMap(([, items]) => items);
    return { id: category, label: smartCategoryLabels[category], category, emails: all.length, attachmentKb: attachments(all), children };
  });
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
