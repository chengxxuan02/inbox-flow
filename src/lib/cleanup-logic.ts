import { DEMO_NOW, type EmailMessage } from "./email-data";
import { subscriptionsOf } from "./insights-logic";
import { daysOld, totalSizeKb } from "./smart-inbox";

export const OLD_PROMOTION_DAYS = 90;
export const OLD_NEWSLETTER_DAYS = 60;
export const OLD_READ_DAYS = 180;
export const UNREAD_NEWSLETTER_DAYS = 14;
export const LARGE_ATTACHMENT_KB = 5 * 1024;

export interface CleanupSuggestion {
  id: string;
  title: string;
  description: string;
  /** Why this is suggested, in one sentence. */
  reason: string;
  emailIds: string[];
  /** Storage freed once the trash is emptied; archiving frees none. */
  savingsKb: number;
  action: "trash" | "archive";
}

/** Nothing a clean-up may touch on its own: kept promotions, drafts, and emails still waiting for a reply. */
export function isProtected(email: EmailMessage): boolean {
  return email.kept || email.needsReply || email.category === "drafts";
}

export function cleanupSuggestions(emails: EmailMessage[], now: string = DEMO_NOW): CleanupSuggestion[] {
  const candidates = emails.filter((email) => !isProtected(email));
  const build = (
    id: string,
    title: string,
    description: string,
    reason: string,
    items: EmailMessage[],
    action: CleanupSuggestion["action"] = "trash",
  ): CleanupSuggestion => ({
    id,
    title,
    description,
    reason,
    emailIds: items.map((email) => email.id),
    savingsKb: action === "trash" ? totalSizeKb(items) : 0,
    action,
  });

  // Repetitive: the same automated subject from the same sender three times or more; the newest copy stays.
  // Emails from people, work, money and travel are never treated as repetitive.
  const repeats = new Map<string, EmailMessage[]>();
  for (const email of candidates) {
    if (!["newsletters", "promotions", "other", "spam"].includes(email.category)) continue;
    const key = `${email.sender}\n${email.subject}`;
    repeats.set(key, [...(repeats.get(key) ?? []), email]);
  }
  const repetitive = [...repeats.values()]
    .filter((group) => group.length >= 3)
    .flatMap((group) => [...group].sort((a, b) => b.date.localeCompare(a.date)).slice(1));

  const inactiveSenders = new Set(
    subscriptionsOf(emails, new Set(), now)
      .filter((item) => item.inactive)
      .map((item) => item.sender),
  );

  return [
    build(
      "old-promotions",
      "Clean old promotional emails",
      `Promotions older than ${OLD_PROMOTION_DAYS} days that you have not kept.`,
      "Offers this old have almost always expired.",
      candidates.filter((email) => email.category === "promotions" && daysOld(email, now) > OLD_PROMOTION_DAYS),
    ),
    build(
      "old-newsletters",
      "Remove outdated newsletters",
      `Newsletters older than ${OLD_NEWSLETTER_DAYS} days.`,
      "News from two months ago is rarely read again.",
      candidates.filter((email) => email.category === "newsletters" && daysOld(email, now) > OLD_NEWSLETTER_DAYS),
    ),
    build(
      "unread-newsletters",
      "Clear unread newsletters",
      `Newsletters you never opened that are more than ${UNREAD_NEWSLETTER_DAYS} days old.`,
      "If you have not opened it in two weeks, you probably will not.",
      candidates.filter((email) => email.category === "newsletters" && email.unread && daysOld(email, now) > UNREAD_NEWSLETTER_DAYS),
    ),
    build(
      "old-read",
      "Archive old read emails",
      `Emails you have already read that are older than ${OLD_READ_DAYS} days. Archived emails are kept, just out of the inbox.`,
      "You have read them, so they only add noise to the inbox.",
      candidates.filter((email) => !email.unread && email.category !== "spam" && daysOld(email, now) > OLD_READ_DAYS),
      "archive",
    ),
    build(
      "repetitive",
      "Clear repetitive emails",
      "Newsletters, promotions and notifications with the same subject from the same sender three times or more. The newest copy of each is kept.",
      "Repeated notifications say the same thing; one copy is enough.",
      repetitive,
    ),
    build(
      "large-attachments",
      "Find large attachments",
      "Emails with attachments of 5 MB or more.",
      "A few large files take up most of your storage.",
      candidates.filter((email) => email.attachmentKb >= LARGE_ATTACHMENT_KB),
    ),
    build(
      "inactive-subscriptions",
      "Clear inactive subscriptions",
      "Emails from subscriptions you open less than one time in five.",
      "You almost never open what these senders send.",
      candidates.filter((email) => inactiveSenders.has(email.sender) && (email.category === "promotions" || email.category === "newsletters")),
    ),
  ];
}

/** Storage that every "move to trash" suggestion would free together, counting each email once. */
export function potentialSavingsKb(emails: EmailMessage[], now: string = DEMO_NOW): number {
  const ids = new Set(
    cleanupSuggestions(emails, now)
      .filter((item) => item.action === "trash")
      .flatMap((item) => item.emailIds),
  );
  return totalSizeKb(emails.filter((email) => ids.has(email.id)));
}

/** Emails from the chosen senders that a clean-up may remove. */
export function emailsFromSenders(emails: EmailMessage[], senders: Set<string>): EmailMessage[] {
  return emails.filter((email) => senders.has(email.sender) && !isProtected(email));
}
