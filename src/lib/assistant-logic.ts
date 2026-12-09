import type { EmailMessage } from "./email-data";
import { isUrgent, jobStatusOf, promotionsToClear } from "./email-logic";
import { subscriptionsOf } from "./insights-logic";
import { dayKey } from "./smart-inbox";

/** Limits shared by the assistant screen and the server function that answers questions. */
export const MAX_QUESTION_LENGTH = 300;
export const MAX_ASSISTANT_EMAILS = 300;

export interface Recommendation {
  id: string;
  title: string;
  /** Why the assistant suggests this, in plain words. */
  explanation: string;
  emailIds: string[];
  /** Whether the reviewed emails can be moved to trash from the recommendation. */
  canTrash: boolean;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Rule-based suggestions worked out from the inbox itself; none of them call an AI model. */
export function inboxRecommendations(emails: EmailMessage[]): Recommendation[] {
  const ids = (items: EmailMessage[]) => items.map((email) => email.id);
  const urgent = emails.filter(isUrgent);
  const waiting = emails.filter((email) => email.needsReply && email.category !== "spam" && !isUrgent(email));
  const unopenedPromotions = promotionsToClear(emails).filter((email) => email.unread);
  const rejections = emails.filter((email) => email.category === "jobs" && jobStatusOf(email) === "rejection");
  const spam = emails.filter((email) => email.category === "spam");
  const importantUnread = emails.filter(
    (email) => email.unread && ["work", "jobs", "finance", "travel", "personal"].includes(email.category) && !email.needsReply,
  );
  const rarelyRead = subscriptionsOf(emails, new Set()).filter((item) => item.inactive);
  const rarelyReadEmails = rarelyRead.flatMap((item) => item.emails).filter((email) => !email.kept);

  const all: Recommendation[] = [
    {
      id: "urgent",
      title: `${plural(urgent.length, "email needs", "emails need")} an urgent reply`,
      explanation: "These are marked urgent and the sender is still waiting to hear from you.",
      emailIds: ids(urgent),
      canTrash: false,
    },
    {
      id: "waiting",
      title: `${plural(waiting.length, "person is", "people are")} waiting for a reply`,
      explanation: "These emails are marked as needing a reply but are not urgent.",
      emailIds: ids(waiting),
      canTrash: false,
    },
    {
      id: "unopened-promotions",
      title: `${plural(unopenedPromotions.length, "promotion", "promotions")} you have not opened`,
      explanation: "Unread promotions you have not marked as kept. Kept promotions are never suggested for deletion.",
      emailIds: ids(unopenedPromotions),
      canTrash: true,
    },
    {
      id: "important-unread",
      title: `${plural(importantUnread.length, "potentially important email is", "potentially important emails are")} unread`,
      explanation: "Unread emails about work, job applications, money, travel or from people you know.",
      emailIds: ids(importantUnread),
      canTrash: false,
    },
    {
      id: "rarely-read",
      title: `${plural(rarelyRead.length, "subscription", "subscriptions")} you rarely read`,
      explanation: "Senders with four or more emails that you open less than one time in five. Kept promotions are left out.",
      emailIds: rarelyRead.length > 0 ? ids(rarelyReadEmails) : [],
      canTrash: true,
    },
    {
      id: "rejections",
      title: `${plural(rejections.length, "job rejection", "job rejections")} you can clear`,
      explanation: "These job application emails read as rejections, so they need no further action.",
      emailIds: ids(rejections),
      canTrash: true,
    },
    {
      id: "spam",
      title: `${plural(spam.length, "spam email", "spam emails")} ready to clear`,
      explanation: "These emails are in Spam. Review them in case one was filed by mistake.",
      emailIds: ids(spam),
      canTrash: true,
    },
  ];
  return all.filter((item) => item.emailIds.length > 0);
}

export interface AssistantEmail {
  id: string;
  from: string;
  subject: string;
  preview: string;
  /** The day it arrived, YYYY-MM-DD. */
  date: string;
  category: string;
  /** Total size including attachments, in KB. */
  sizeKb: number;
  attachmentKb: number;
  unread: boolean;
  needsReply: boolean;
  urgent: boolean;
  kept: boolean;
}

/** The trimmed-down copy of each email that is sent with a question. */
export function toAssistantEmails(emails: EmailMessage[]): AssistantEmail[] {
  return emails.slice(0, MAX_ASSISTANT_EMAILS).map((email) => ({
    id: email.id,
    from: email.category === "drafts" ? `Draft to ${email.sender}` : email.sender,
    subject: email.subject.slice(0, 200),
    preview: email.snippet.slice(0, 160),
    date: dayKey(email.date),
    category: email.category,
    sizeKb: email.sizeKb + email.attachmentKb,
    attachmentKb: email.attachmentKb,
    unread: email.unread,
    needsReply: email.needsReply,
    urgent: isUrgent(email),
    kept: email.kept,
  }));
}

/** Keeps only ids of emails that exist, once each, so a made-up id can never reach the screen. */
export function knownEmailIds(ids: string[], emails: { id: string }[]): string[] {
  const known = new Set(emails.map((email) => email.id));
  return [...new Set(ids)].filter((id) => known.has(id));
}
