import { appNow, type EmailMessage } from "./email-data";
import { isUrgent } from "./email-logic";

export type SmartCategory =
  | "important"
  | "personal"
  | "work"
  | "jobs"
  | "finance"
  | "travel"
  | "newsletters"
  | "promotions"
  | "low";

export const smartCategories: SmartCategory[] = [
  "important",
  "personal",
  "work",
  "jobs",
  "finance",
  "travel",
  "newsletters",
  "promotions",
  "low",
];

export const smartCategoryLabels: Record<SmartCategory, string> = {
  important: "Important",
  personal: "Personal",
  work: "Work",
  jobs: "Job applications",
  finance: "Finance and receipts",
  travel: "Travel and bookings",
  newsletters: "Newsletters",
  promotions: "Promotions",
  low: "Spam and low priority",
};

const DAY_MS = 86_400_000;
export const dayKey = (date: string) => date.slice(0, 10);
const dayNumber = (date: string) => Date.parse(`${dayKey(date)}T00:00:00Z`) / DAY_MS;

/** Whole days between an email's arrival and the demo's "now". */
export function daysOld(email: Pick<EmailMessage, "date">, now: string = appNow()): number {
  return Math.max(0, Math.round(dayNumber(now) - dayNumber(email.date)));
}

/** The day `days` before `now`, as YYYY-MM-DD. */
export function dayBefore(days: number, now: string = appNow()): string {
  return new Date((dayNumber(now) - days) * DAY_MS).toISOString().slice(0, 10);
}

export const emailSizeKb = (email: Pick<EmailMessage, "sizeKb" | "attachmentKb">) => email.sizeKb + email.attachmentKb;
export const totalSizeKb = (emails: EmailMessage[]) => emails.reduce((sum, email) => sum + emailSizeKb(email), 0);

export function formatSize(kb: number): string {
  if (kb >= 1024 * 1024) return `${(kb / 1024 / 1024).toFixed(1)} GB`;
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${Math.round(kb)} KB`;
}

/** The one category every received email belongs to; drafts have none. Spam and uncategorised email are "low". */
export function baseSmartCategory(email: EmailMessage): Exclude<SmartCategory, "important"> | null {
  if (email.category === "drafts" || email.sent) return null;
  if (email.category === "spam" || email.category === "other") return "low";
  return email.category;
}

/** Important cuts across categories: flagged by a rule, urgent, or still waiting for a reply. Spam never is. */
export function isImportant(email: EmailMessage): boolean {
  return email.category !== "spam" && (email.flagged || isUrgent(email) || email.needsReply);
}

export function inSmartCategory(email: EmailMessage, category: SmartCategory): boolean {
  return category === "important" ? isImportant(email) : baseSmartCategory(email) === category;
}

export type InboxSort = "newest" | "oldest" | "sender" | "largest";
export const inboxSorts: Record<InboxSort, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  sender: "Sender A–Z",
  largest: "Largest first",
};

export interface InboxFilters {
  category?: SmartCategory;
  status?: "unread" | "read" | "attachments";
  q?: string;
  /** Inclusive day range, YYYY-MM-DD. */
  from?: string;
  to?: string;
  sort?: InboxSort;
}

export function filterEmails(emails: EmailMessage[], filters: InboxFilters): EmailMessage[] {
  const query = filters.q?.trim().toLowerCase() ?? "";
  const matched = emails.filter((email) => {
    if (filters.category && !inSmartCategory(email, filters.category)) return false;
    if (filters.status === "unread" && !email.unread) return false;
    if (filters.status === "read" && email.unread) return false;
    if (filters.status === "attachments" && email.attachmentKb === 0) return false;
    if (filters.from && dayKey(email.date) < filters.from) return false;
    if (filters.to && dayKey(email.date) > filters.to) return false;
    if (query && !`${email.sender} ${email.subject} ${email.snippet}`.toLowerCase().includes(query)) return false;
    return true;
  });
  const sort = filters.sort ?? "newest";
  return matched.sort((a, b) => {
    if (sort === "oldest") return a.date.localeCompare(b.date);
    if (sort === "sender") return a.sender.localeCompare(b.sender) || b.date.localeCompare(a.date);
    if (sort === "largest") return emailSizeKb(b) - emailSizeKb(a);
    return b.date.localeCompare(a.date);
  });
}

/** A short rule-based summary for the preview pane. It is not written by an AI model and is labelled as simulated. */
export function simulatedSummary(email: EmailMessage, now: string = appNow()): string[] {
  const base = baseSmartCategory(email);
  const points = [`${email.sent ? "Sent to" : email.category === "drafts" ? "A draft to" : "From"} ${email.sender}: ${email.snippet}`];
  if (isUrgent(email)) points.push("Marked urgent and still waiting for your reply.");
  else if (email.needsReply) points.push("Someone is waiting for your reply.");
  if (email.attachmentKb > 0) points.push(`Includes an attachment of ${formatSize(email.attachmentKb)}.`);
  const age = daysOld(email, now);
  if (base === "promotions" || base === "newsletters") {
    points.push(age > 60 ? `It is ${age} days old, so it is probably out of date.` : "No reply is expected.");
  } else if (base === "low") {
    points.push("Low priority: safe to skip.");
  } else if (!email.needsReply) {
    points.push(email.unread ? "You have not opened it yet." : "You have already read it; no action is waiting.");
  }
  return points;
}
