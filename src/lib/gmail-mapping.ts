import { PRIMARY_ACCOUNT_ID, type EmailCategory, type EmailMessage } from "./email-data";

/** What the server returns for one Gmail message: headers and labels only, never the body. */
export interface GmailMessageDto {
  id: string;
  labelIds: string[];
  snippet: string;
  /** When Gmail received it, in milliseconds since 1970. */
  internalDate: number;
  sizeEstimate: number;
  from: string;
  to: string;
  subject: string;
  /** The message carries an unsubscribe header, so it is a mailing of some kind. */
  listUnsubscribe: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A local ISO timestamp without a zone, the format every email date in the app uses. */
export function toLocalIso(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function receivedLabel(date: Date, now: Date): string {
  if (date.toDateString() === now.toDateString()) {
    const hour = date.getHours();
    return `${hour % 12 === 0 ? 12 : hour % 12}:${pad(date.getMinutes())} ${hour < 12 ? "AM" : "PM"}`;
  }
  const label = `${months[date.getMonth()]} ${date.getDate()}`;
  return date.getFullYear() === now.getFullYear() ? label : `${label}, ${date.getFullYear()}`;
}

/** Splits `"Maya Chen" <maya@northline.co>` into a name and an address. */
export function parseAddress(raw: string): { name: string; email: string } {
  const first = raw.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)[0]?.trim() ?? "";
  const match = /^(.*)<([^>]+)>\s*$/.exec(first);
  const email = (match ? match[2] : first)?.trim().toLowerCase() ?? "";
  const name = match ? (match[1] ?? "").trim().replace(/^"|"$/g, "").trim() : "";
  return { name: name || email.split("@")[0] || "Unknown sender", email };
}

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Gmail's preview text arrives HTML-escaped. */
export function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (whole, name: string) => entities[name.toLowerCase()] ?? whole)
    .replace(/[\u200b\u200c\u034f\ufeff]/g, "")
    .trim();
}

const freeMail = new Set(["gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "yahoo.com", "icloud.com", "me.com", "proton.me", "protonmail.com", "aol.com", "gmx.com"]);
const jobWords = /\b(job application|your application|application (received|update|status)|interview|recruit\w*|hiring|job alert|new jobs?|jobs? (for you|matching)|vacanc\w*|careers?)\b/i;
const jobSenders = /(indeed|glassdoor|ziprecruiter|jobs-noreply@linkedin|jobalerts|greenhouse|lever\.co|workday|smartrecruiters)/i;
const travelWords = /\b(flight|boarding pass|itinerary|booking|reservation|check-in|hotel|your trip|airbnb|train ticket)\b/i;
const financeWords = /\b(receipt|invoice|payment|your order|order confirm\w*|statement|bill|refund|renewal|transaction|purchase|subscription)\b/i;

const domainOf = (address: string) => address.split("@")[1] ?? "";

/** Best guess at an InboxFlow category from Gmail's own labels, the sender and the subject line. */
export function gmailCategory(message: GmailMessageDto, ownAddress = ""): EmailCategory {
  const labels = new Set(message.labelIds);
  if (labels.has("DRAFT")) return "drafts";
  if (labels.has("SPAM")) return "spam";
  if (labels.has("SENT") && !labels.has("INBOX")) return "other";
  const sender = parseAddress(message.from).email;
  if (jobWords.test(message.subject) || jobSenders.test(sender)) return "jobs";
  if (labels.has("CATEGORY_PROMOTIONS")) return "promotions";
  if (travelWords.test(message.subject)) return "travel";
  if (financeWords.test(message.subject)) return "finance";
  if (labels.has("CATEGORY_FORUMS") || message.listUnsubscribe) return "newsletters";
  if (labels.has("CATEGORY_SOCIAL") || labels.has("CATEGORY_UPDATES")) return "other";
  const ownDomain = domainOf(ownAddress.toLowerCase());
  if (ownDomain && !freeMail.has(ownDomain) && domainOf(sender) === ownDomain) return "work";
  return "personal";
}

/** Turns a Gmail message into the app's email shape. Writing changes back is `gmailChangesBetween`'s job. */
export function gmailToEmail(message: GmailMessageDto, now: Date, ownAddress = ""): EmailMessage {
  const labels = new Set(message.labelIds);
  const category = gmailCategory(message, ownAddress);
  const sent = labels.has("SENT") && !labels.has("INBOX") && category !== "drafts";
  // A draft is listed by who it is written to.
  const person = parseAddress(category === "drafts" || sent ? message.to : message.from);
  const date = new Date(message.internalDate);
  return {
    id: message.id,
    accountId: PRIMARY_ACCOUNT_ID,
    trashed: labels.has("TRASH"),
    sent,
    sender: category === "drafts" && !message.to ? "No recipient yet" : person.name,
    senderEmail: person.email,
    subject: message.subject.trim() || "(no subject)",
    snippet: decodeEntities(message.snippet),
    receivedAt: receivedLabel(date, now),
    category,
    unread: labels.has("UNREAD"),
    needsReply: false,
    urgent: false,
    kept: false,
    advertisement: false,
    notAdvertisement: false,
    date: toLocalIso(date),
    sizeKb: Math.max(1, Math.round(message.sizeEstimate / 1024)),
    attachmentKb: 0,
    // Out of Gmail's inbox but not a draft, spam or trash: the user archived it there.
    archived: !sent && !labels.has("INBOX") && category !== "drafts" && category !== "spam" && !labels.has("TRASH"),
    archivedBy: null,
    flagged: false,
    labels: [],
  };
}
