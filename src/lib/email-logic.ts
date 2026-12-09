import type { EmailCategory, EmailMessage } from "./email-data";

export function clearSpam(emails: EmailMessage[]): EmailMessage[] {
  return emails.filter((email) => email.category !== "spam");
}

export function setPromotionKept(
  emails: EmailMessage[],
  id: string,
  kept: boolean,
): EmailMessage[] {
  return emails.map((email) =>
    email.id === id && email.category === "promotions" ? { ...email, kept } : email,
  );
}

/** Promotions a bulk clean-up may delete: every promotion the user has not kept. */
export function promotionsToClear(emails: EmailMessage[]): EmailMessage[] {
  return emails.filter((email) => email.category === "promotions" && !email.kept);
}

const advertisementPattern =
  /(\d+% off|\bsales?\b|\bdeals?\b|\bsave \d+%|\blimited time\b|\bearly access\b|\bfree gift\b|\bshop\b)/i;

/** Only promotions and uncategorised email can be advertisements; work, job and spam email never are. */
export function looksLikeAdvertisement(email: EmailMessage): boolean {
  if (email.notAdvertisement) return false;
  if (email.category !== "promotions" && email.category !== "other") return false;
  return advertisementPattern.test(`${email.subject} ${email.snippet}`);
}

/**
 * With automatic sorting on, advertisement emails are filed under Promotions and
 * labelled as advertisements. With it off, every email stays where it is.
 */
export function applyAdvertisementSorting(emails: EmailMessage[], enabled: boolean): EmailMessage[] {
  if (!enabled) return emails;
  return emails.map((email) =>
    looksLikeAdvertisement(email)
      ? { ...email, category: "promotions", advertisement: true }
      : email,
  );
}

export function moveToCategory(
  emails: EmailMessage[],
  ids: Set<string>,
  category: EmailCategory,
): EmailMessage[] {
  return emails.map((email) =>
    ids.has(email.id)
      ? {
          ...email,
          category,
          kept: category === "promotions" ? email.kept : false,
          needsReply: category === "spam" ? false : email.needsReply,
          // A manual choice wins over automatic sorting.
          notAdvertisement: category === "promotions" ? email.notAdvertisement : true,
        }
      : email,
  );
}

/** Urgent only while a reply is still owed; spam is never urgent. */
export function isUrgent(email: EmailMessage): boolean {
  return email.urgent && email.needsReply && email.category !== "spam";
}

export type DashboardGroup = "urgent" | "work" | "jobs" | "needsReply" | "promotions" | "drafts" | "spam";

/** "Needs reply" cuts across the other groups; spam is never counted in it. */
export function emailsInGroup(emails: EmailMessage[], group: DashboardGroup): EmailMessage[] {
  if (group === "urgent") {
    return emails.filter((email) => isUrgent(email));
  }
  if (group === "needsReply") {
    return emails.filter((email) => email.needsReply && email.category !== "spam");
  }
  return emails.filter((email) => email.category === group);
}

export type JobStatus = "invitation" | "rejection" | "update";

const rejectionPattern = /unfortunately|regret to inform|not (be )?moving forward|other candidates|position has been filled/i;
const invitationPattern = /\binterview\b|\binvit(e|ation)\b|\bavailab/i;

/** A rejection that mentions an interview is still a rejection, so it is checked first. */
export function jobStatusOf(email: EmailMessage): JobStatus {
  const text = `${email.subject} ${email.snippet}`;
  if (rejectionPattern.test(text)) return "rejection";
  if (invitationPattern.test(text)) return "invitation";
  return "update";
}

const jobAlertPattern = /\bnew (\w+ ){0,3}jobs\b|\bjobs you may\b|\bnew roles\b|\bjob alerts?\b|\bnew openings\b|\broles posted\b/i;

/** A reminder about new openings, not news about an application; invitations and rejections never count. */
export function isJobAlert(email: EmailMessage): boolean {
  return email.category === "jobs" && jobStatusOf(email) === "update" && jobAlertPattern.test(`${email.subject} ${email.snippet}`);
}

export interface CompanyGroup {
  company: string;
  emails: EmailMessage[];
}

/** Emails from the same sender are grouped; companies with the most emails come first. */
export function groupByCompany(emails: EmailMessage[]): CompanyGroup[] {
  const groups = new Map<string, EmailMessage[]>();
  for (const email of emails) {
    const existing = groups.get(email.sender);
    if (existing) existing.push(email);
    else groups.set(email.sender, [email]);
  }
  return [...groups.entries()]
    .map(([company, items]) => ({ company, emails: items }))
    .sort((a, b) => b.emails.length - a.emails.length);
}

export const ALL_ACCOUNTS = "all";

/** One account's emails, or every account's emails combined. */
export function emailsForAccount(emails: EmailMessage[], accountId: string): EmailMessage[] {
  if (accountId === ALL_ACCOUNTS) return emails;
  return emails.filter((email) => email.accountId === accountId);
}

/** Moving to trash keeps the email and its category so it can be restored unchanged. */
export function setTrashed(emails: EmailMessage[], ids: Set<string>, trashed: boolean): EmailMessage[] {
  return emails.map((email) => (ids.has(email.id) ? { ...email, trashed } : email));
}

/** Permanent removal only ever applies to emails that are already in the trash. */
export function deleteFromTrash(emails: EmailMessage[], ids: Set<string>): EmailMessage[] {
  return emails.filter((email) => !(email.trashed && ids.has(email.id)));
}
