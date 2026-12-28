import { generateHistory } from "./sample-history";

export type EmailCategory =
  | "work"
  | "jobs"
  | "promotions"
  | "newsletters"
  | "personal"
  | "finance"
  | "travel"
  | "spam"
  | "other"
  | "drafts";

/** The demo's fixed "now": sample dates are relative to it so every visit shows the same inbox. */
export const DEMO_NOW = "2026-12-09T12:00:00";

let currentNow = DEMO_NOW;
/** "Now" for every date calculation: the fixed demo moment for sample emails, the real time for a connected mailbox. */
export const appNow = () => currentNow;
/** Set by the page that decides between the sample inbox and a real one; nothing else should call it. */
export function setAppNow(now: string) {
  currentNow = now;
}

export type EmailProvider = "Gmail" | "Outlook" | "Yahoo Mail";

export const PRIMARY_ACCOUNT_ID = "primary";

export interface EmailAccount {
  id: string;
  provider: EmailProvider;
  address: string;
}

export interface EmailMessage {
  id: string;
  /** The connected account this email belongs to. */
  accountId: string;
  /** In the trash: hidden everywhere else until restored or deleted forever. */
  trashed: boolean;
  /** Sent mail outside the received inbox; never treat it as archived received mail. */
  sent?: boolean;
  sender: string;
  senderEmail: string;
  subject: string;
  snippet: string;
  receivedAt: string;
  category: EmailCategory;
  unread: boolean;
  /** The user still owes this sender an answer. */
  needsReply: boolean;
  /** The reply is time-sensitive; only meaningful while needsReply is true. */
  urgent: boolean;
  /** A promotion the user chose to keep. */
  kept: boolean;
  /** Set by automatic advertisement sorting; never stored in the sample data. */
  advertisement: boolean;
  /** The user said this is not an advertisement, so automatic sorting skips it. */
  notAdvertisement: boolean;
  /** When the email arrived, as a local ISO timestamp; `receivedAt` is its display label. */
  date: string;
  /** Size of the message itself, in KB. */
  sizeKb: number;
  /** Size of its attachments in KB; 0 when there are none. */
  attachmentKb: number;
  /** Archived: out of the inbox but kept, and restorable. */
  archived: boolean;
  /** Name of the automation rule that archived it; set only by `applyAutomations`, never stored. */
  archivedBy: string | null;
  /** Set only by `applyAutomations`, never stored. */
  flagged: boolean;
  /** Set only by `applyAutomations`, never stored. */
  labels: string[];
}

export const categoryLabels: Record<EmailCategory, string> = {
  work: "Work",
  jobs: "Job applications",
  promotions: "Promotions",
  newsletters: "Newsletters",
  personal: "Personal",
  finance: "Finance and receipts",
  travel: "Travel and bookings",
  spam: "Spam",
  other: "Other",
  drafts: "Drafts",
};

type Seed = Pick<
  EmailMessage,
  "id" | "sender" | "senderEmail" | "subject" | "snippet" | "receivedAt" | "category"
> &
  Partial<Pick<EmailMessage, "unread" | "needsReply" | "urgent" | "kept" | "attachmentKb">>;

/** Turns a hand-written label such as "9:41 AM", "Yesterday" or "Edited Dec 6" into a timestamp. */
export function dateFromLabel(label: string): string {
  const text = label.replace(/^Edited\s+/i, "");
  const time = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(text);
  if (time) {
    const hour = (Number(time[1]) % 12) + (time[3] === "PM" ? 12 : 0);
    return `2026-12-09T${String(hour).padStart(2, "0")}:${time[2]}:00`;
  }
  const day = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2})$/.exec(text);
  if (day) {
    const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(day[1] ?? "") + 1;
    return `2026-${String(month).padStart(2, "0")}-${String(day[2]).padStart(2, "0")}T09:00:00`;
  }
  return "2026-12-08T09:00:00";
}

const sizeFromId = (id: string) => 20 + ([...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 90);

function email(seed: Seed): EmailMessage {
  return {
    accountId: PRIMARY_ACCOUNT_ID,
    trashed: false,
    unread: false,
    needsReply: false,
    urgent: false,
    kept: false,
    advertisement: false,
    notAdvertisement: false,
    date: dateFromLabel(seed.receivedAt),
    sizeKb: sizeFromId(seed.id),
    attachmentKb: 0,
    archived: false,
    archivedBy: null,
    flagged: false,
    labels: [],
    ...seed,
  };
}

export const sampleEmails: EmailMessage[] = [
  email({
    id: "promo-muji",
    sender: "MUJI",
    senderEmail: "news@muji.com",
    subject: "20% off linen essentials",
    snippet: "A quieter home starts with simple materials. Save on selected linen through Sunday.",
    receivedAt: "10:02 AM",
    category: "promotions",
    unread: true,
    kept: true,
  }),
  email({
    id: "work-maya",
    sender: "Maya Chen",
    senderEmail: "maya.chen@northline.co",
    subject: "Re: Project timeline and next steps",
    snippet: "Thanks for reviewing. I’ve added the final dates. Can you confirm the remaining handoffs by Thursday?",
    receivedAt: "9:41 AM",
    category: "work",
    unread: true,
    needsReply: true,
    urgent: true,
  }),
  email({
    id: "jobs-lumen",
    sender: "Lumen Health Recruiting",
    senderEmail: "talent@lumenhealth.com",
    subject: "Interview invitation: Senior Product Designer",
    snippet: "We’d like to invite you to a first interview. Please share two or three times that work next week.",
    receivedAt: "9:12 AM",
    category: "jobs",
    unread: true,
    needsReply: true,
    urgent: true,
  }),
  email({
    id: "other-uniqlo",
    sender: "UNIQLO",
    senderEmail: "info@mail.uniqlo.com",
    subject: "Winter sale: up to 50% off outerwear",
    snippet: "Our biggest seasonal sale is here. Shop down jackets, knitwear, and HEATTECH while sizes last.",
    receivedAt: "8:58 AM",
    category: "other",
    unread: true,
  }),
  email({
    id: "spam-prize",
    sender: "Prize Center",
    senderEmail: "winner@reward-claims.example",
    subject: "You’ve won a $1,000 gift card",
    snippet: "Claim your reward now. Confirm your details within 24 hours to receive your prize.",
    receivedAt: "8:54 AM",
    category: "spam",
    unread: true,
  }),
  email({
    id: "other-amtrak",
    sender: "Amtrak",
    senderEmail: "etickets@amtrak.com",
    subject: "Your trip to Boston is confirmed",
    snippet: "Your reservation for Friday, December 18 is confirmed. View your ticket and trip details.",
    receivedAt: "8:15 AM",
    category: "travel",
    unread: true,
  }),
  email({
    id: "promo-nyt",
    sender: "The New York Times",
    senderEmail: "newsletters@nytimes.com",
    subject: "The Morning: A guide to this week",
    snippet: "The stories, ideas, and recipes worth your time this week, curated for your Sunday reading.",
    receivedAt: "7:30 AM",
    category: "promotions",
    kept: true,
  }),
  email({
    id: "spam-crypto",
    sender: "Crypto Returns",
    senderEmail: "profits@fast-returns.example",
    subject: "Double your investment this week",
    snippet: "Guaranteed returns are waiting. Join our private investment group before enrollment closes.",
    receivedAt: "6:20 AM",
    category: "spam",
    unread: true,
  }),
  email({
    id: "work-anna",
    sender: "Anna Patel",
    senderEmail: "anna.patel@northline.co",
    subject: "Q4 budget review notes",
    snippet: "Here are the notes from today’s review. Could you send your two approvals by Friday?",
    receivedAt: "Yesterday",
    category: "work",
    needsReply: true,
  }),
  email({
    id: "jobs-linkedin",
    sender: "LinkedIn",
    senderEmail: "jobs-noreply@linkedin.com",
    subject: "Your application was sent to Atlas Labs",
    snippet: "Your application for Product Designer at Atlas Labs was submitted. We’ll let you know when it’s viewed.",
    receivedAt: "Yesterday",
    category: "jobs",
  }),
  email({
    id: "other-wayfair",
    sender: "Wayfair",
    senderEmail: "editor@members.wayfair.com",
    subject: "Flash sale ends tonight",
    snippet: "Last chance for deals on rugs, lighting, and storage. Free shipping on orders over $35.",
    receivedAt: "Yesterday",
    category: "other",
    unread: true,
  }),
  email({
    id: "other-chase",
    sender: "Chase",
    senderEmail: "no-reply@alertsp.chase.com",
    subject: "Your November statement is ready",
    snippet: "Your latest credit card statement is now available. Your payment is due on January 2.",
    receivedAt: "Yesterday",
    category: "finance",
  }),
  email({
    id: "promo-coursera",
    sender: "Coursera",
    senderEmail: "no-reply@coursera.org",
    subject: "Your saved course starts next week",
    snippet: "Introduction to Data Analytics begins Monday. Add it to your calendar so you don’t miss it.",
    receivedAt: "Yesterday",
    category: "promotions",
    unread: true,
    kept: true,
  }),
  email({
    id: "jobs-priya",
    sender: "Priya Nair",
    senderEmail: "priya.nair@orbitstudio.io",
    subject: "Following up on your availability",
    snippet: "Great speaking with you last week. Are you still free for a portfolio review on Tuesday or Wednesday?",
    receivedAt: "Yesterday",
    category: "jobs",
    unread: true,
    needsReply: true,
  }),
  email({
    id: "spam-account",
    sender: "Account Update",
    senderEmail: "security@mail-verification.example",
    subject: "Urgent: verify your account now",
    snippet: "Your account will be suspended today. Follow this link to confirm your password immediately.",
    receivedAt: "Yesterday",
    category: "spam",
  }),
  email({
    id: "other-sam",
    sender: "Sam Morgan",
    senderEmail: "sam.morgan@gmail.com",
    subject: "Dinner on Saturday?",
    snippet: "We’re thinking 7pm at the usual place. Let me know if you can make it and I’ll book a table.",
    receivedAt: "Dec 8",
    category: "personal",
    needsReply: true,
  }),
  email({
    id: "work-figma",
    sender: "Figma",
    senderEmail: "no-reply@figma.com",
    subject: "Daniel mentioned you in Homepage refresh",
    snippet: "Daniel Kim: Can you take a look at the updated navigation before our review tomorrow?",
    receivedAt: "Dec 7",
    category: "work",
  }),
  email({
    id: "promo-everlane",
    sender: "Everlane",
    senderEmail: "hello@everlane.com",
    subject: "Early access: winter essentials",
    snippet: "Shop cold-weather layers before everyone else. Early access ends tomorrow at midnight.",
    receivedAt: "Dec 7",
    category: "promotions",
  }),
  email({
    id: "jobs-brightwave",
    sender: "Brightwave Careers",
    senderEmail: "careers@brightwave.com",
    subject: "An update on your application",
    snippet: "Thank you for applying to the UX Lead role. Your application has moved to the hiring manager review stage.",
    receivedAt: "Dec 7",
    category: "jobs",
  }),
  email({
    id: "other-booking",
    sender: "Booking.com",
    senderEmail: "email.campaign@sg.booking.com",
    subject: "Getaway deals: save 15% or more",
    snippet: "Unlock late-year deals on stays worldwide. Book before December 31 to save on your next trip.",
    receivedAt: "Dec 7",
    category: "other",
  }),
  email({
    id: "spam-leads",
    sender: "Marketing Leads",
    senderEmail: "sales@bulk-contact-lists.example",
    subject: "Buy 50,000 verified contacts",
    snippet: "Grow your outreach overnight with our exclusive database of verified business contacts.",
    receivedAt: "Dec 7",
    category: "spam",
  }),
  email({
    id: "work-hr",
    sender: "Northline People Team",
    senderEmail: "people@northline.co",
    subject: "Holiday schedule and office closure",
    snippet: "The office will be closed from December 24 to January 1. Please submit time-off requests by Friday.",
    receivedAt: "Dec 6",
    category: "work",
  }),
  email({
    id: "promo-moleskine",
    sender: "Moleskine",
    senderEmail: "newsletter@moleskine.com",
    subject: "A notebook for your next idea",
    snippet: "Explore new colors and formats, plus complimentary personalization for a limited time.",
    receivedAt: "Dec 6",
    category: "promotions",
  }),
  email({
    id: "jobs-indeed",
    sender: "Indeed",
    senderEmail: "alert@indeed.com",
    subject: "5 new product design jobs for you",
    snippet: "New roles matching your search: Product Designer at Kestrel, Design Lead at Farrow, and 3 more.",
    receivedAt: "Dec 6",
    category: "jobs",
  }),
  email({
    id: "other-sephora",
    sender: "Sephora",
    senderEmail: "shop@beauty.sephora.com",
    subject: "Limited time: free gift with any purchase",
    snippet: "Choose a free gift set when you shop this week. Online and in stores while supplies last.",
    receivedAt: "Dec 5",
    category: "other",
  }),
  email({
    id: "work-daniel",
    sender: "Daniel Kim",
    senderEmail: "daniel.kim@northline.co",
    subject: "Design review moved to Thursday",
    snippet: "Heads up, the review is now Thursday at 2pm so the research team can join. Same room.",
    receivedAt: "Dec 5",
    category: "work",
  }),
  email({
    id: "spam-warranty",
    sender: "Home Warranty",
    senderEmail: "notice@coverage-center.example",
    subject: "Final notice about your home warranty",
    snippet: "Your coverage is about to expire. Call now to avoid unexpected repair costs.",
    receivedAt: "Dec 5",
    category: "spam",
  }),
  email({
    id: "jobs-kestrel",
    sender: "Kestrel Talent",
    senderEmail: "talent@kestrel.io",
    subject: "Update on your Product Designer application",
    snippet: "Thank you for your time. Unfortunately, we have decided to move forward with other candidates for this role.",
    receivedAt: "Dec 4",
    category: "jobs",
    unread: true,
  }),
  email({
    id: "promo-muji-2",
    sender: "MUJI",
    senderEmail: "news@muji.com",
    subject: "New arrivals: storage for the new year",
    snippet: "Shop stackable boxes, shelving, and desk organizers designed to keep things simple.",
    receivedAt: "Dec 4",
    category: "promotions",
  }),
  email({
    id: "other-uniqlo-2",
    sender: "UNIQLO",
    senderEmail: "info@mail.uniqlo.com",
    subject: "Limited time: HEATTECH deals from $9.90",
    snippet: "Stock up on warm layers this week only. Prices return to normal on Monday.",
    receivedAt: "Dec 4",
    category: "other",
  }),
  email({
    id: "jobs-farrow",
    sender: "Farrow Design",
    senderEmail: "hiring@farrowdesign.com",
    subject: "Your application for Design Lead",
    snippet: "We regret to inform you that the position has been filled. We’ll keep your details on file for future openings.",
    receivedAt: "Dec 3",
    category: "jobs",
  }),
  email({
    id: "promo-everlane-2",
    sender: "Everlane",
    senderEmail: "hello@everlane.com",
    subject: "Your winter picks are back in stock",
    snippet: "The cashmere crew you viewed has returned in three colors. Sizes are going quickly.",
    receivedAt: "Dec 3",
    category: "promotions",
  }),
  // Drafts: `sender` is the person the draft is addressed to.
  email({
    id: "draft-lumen",
    sender: "Lumen Health Recruiting",
    senderEmail: "talent@lumenhealth.com",
    subject: "Re: Interview invitation: Senior Product Designer",
    snippet: "Thank you for the invitation. I’m available Tuesday after 2pm or Wednesday morning, and",
    receivedAt: "Edited 9:30 AM",
    category: "drafts",
  }),
  email({
    id: "draft-jordan",
    sender: "Jordan Lee",
    senderEmail: "jordan.lee@northline.co",
    subject: "Feedback on the onboarding flow",
    snippet: "Hi Jordan, I went through the new onboarding screens. Overall it reads well. A few notes:",
    receivedAt: "Edited yesterday",
    category: "drafts",
  }),
  email({
    id: "draft-landlord",
    sender: "Harbor Property Management",
    senderEmail: "office@harborpm.com",
    subject: "Question about lease renewal",
    snippet: "Hello, my lease ends in February and I’d like to ask about renewal terms before",
    receivedAt: "Edited Dec 6",
    category: "drafts",
  }),
  email({
    id: "paid-netflix-reminder",
    sender: "Netflix",
    senderEmail: "info@account.netflix.com",
    subject: "Your next payment is coming up",
    snippet: "Your Standard plan renews on Dec 14. We’ll charge $15.49 to your card ending 4242.",
    receivedAt: "Dec 7",
    category: "finance",
    unread: true,
  }),
  email({
    id: "paid-netflix-receipt",
    sender: "Netflix",
    senderEmail: "info@account.netflix.com",
    subject: "Your Netflix receipt",
    snippet: "We charged $15.49 for your Standard plan membership. Thanks for staying with us.",
    receivedAt: "Nov 14",
    category: "finance",
  }),
  email({
    id: "paid-spotify-receipt",
    sender: "Spotify",
    senderEmail: "no-reply@spotify.com",
    subject: "Your Spotify Premium receipt",
    snippet: "Thanks for your payment of $11.99. Your Premium subscription renews on Dec 20.",
    receivedAt: "Nov 20",
    category: "finance",
  }),
  email({
    id: "paid-icloud-reminder",
    sender: "Apple",
    senderEmail: "no_reply@email.apple.com",
    subject: "Your iCloud+ subscription renews soon",
    snippet: "Your iCloud+ 50 GB plan renews on Dec 12 for $0.99. No action is needed.",
    receivedAt: "Dec 5",
    category: "finance",
  }),
  email({
    id: "paid-adobe-reminder",
    sender: "Adobe Creative Cloud",
    senderEmail: "billing@adobe.com",
    subject: "Payment reminder: Creative Cloud",
    snippet: "Your Creative Cloud subscription payment of $59.99 is due on Dec 28.",
    receivedAt: "Dec 6",
    category: "finance",
    unread: true,
  }),
];

/** Sample inbox loaded for every additional account a user signs in to. */
const secondaryEmails: EmailMessage[] = [
  email({
    id: "work-rosa",
    sender: "Rosa Alvarez",
    senderEmail: "rosa@fernandfold.com",
    subject: "Invoice 0142 and final files",
    snippet: "Could you resend the invoice with our new billing address today? Finance closes the month tonight.",
    receivedAt: "10:15 AM",
    category: "work",
    unread: true,
    needsReply: true,
    urgent: true,
  }),
  email({
    id: "promo-adobe",
    sender: "Adobe",
    senderEmail: "mail@email.adobe.com",
    subject: "Save 40% on Creative Cloud this week",
    snippet: "Upgrade to the full suite at our lowest price of the season. Offer ends Sunday.",
    receivedAt: "9:05 AM",
    category: "promotions",
    unread: true,
  }),
  email({
    id: "work-theo",
    sender: "Theo Banks",
    senderEmail: "theo@harborstudio.co",
    subject: "Brand refresh kickoff notes",
    snippet: "Notes from this morning’s kickoff are attached. Next check-in is on the 16th.",
    receivedAt: "Yesterday",
    category: "work",
  }),
  email({
    id: "jobs-upwork",
    sender: "Upwork",
    senderEmail: "donotreply@upwork.com",
    subject: "You’re invited to interview for a brand identity project",
    snippet: "A client invited you to interview for a three-month brand identity contract.",
    receivedAt: "Yesterday",
    category: "jobs",
    unread: true,
    needsReply: true,
  }),
  email({
    id: "other-dropbox",
    sender: "Dropbox",
    senderEmail: "no-reply@dropbox.com",
    subject: "Your storage is almost full",
    snippet: "You’ve used 92% of your space. Review large files to keep syncing without interruption.",
    receivedAt: "Dec 8",
    category: "other",
  }),
  email({
    id: "promo-adobe-2",
    sender: "Adobe",
    senderEmail: "mail@email.adobe.com",
    subject: "What’s new in Illustrator",
    snippet: "A quick tour of this month’s updates, including faster exports and new type controls.",
    receivedAt: "Dec 7",
    category: "promotions",
  }),
  email({
    id: "spam-seo",
    sender: "SEO Experts",
    senderEmail: "rank@first-page-now.example",
    subject: "Get your site to #1 on Google",
    snippet: "We guarantee first-page rankings in 7 days or your money back. Reply to get started.",
    receivedAt: "Dec 7",
    category: "spam",
    unread: true,
  }),
  email({
    id: "spam-invoice",
    attachmentKb: 850,
    sender: "Billing Dept",
    senderEmail: "accounts@payment-notice.example",
    subject: "Overdue invoice attached",
    snippet: "Your payment is overdue. Open the attached file to avoid service interruption.",
    receivedAt: "Dec 6",
    category: "spam",
  }),
  email({
    id: "draft-rosa",
    attachmentKb: 6400,
    sender: "Rosa Alvarez",
    senderEmail: "rosa@fernandfold.com",
    subject: "Re: Invoice 0142 and final files",
    snippet: "Hi Rosa, here’s the updated invoice with the new billing address. The final files are",
    receivedAt: "Edited 10:40 AM",
    category: "drafts",
  }),
];

/** The primary account gets the main sample inbox; every other account gets its own copy of the second one. */
export function sampleEmailsForAccount(accountId: string): EmailMessage[] {
  if (accountId === PRIMARY_ACCOUNT_ID) return [...sampleEmails, ...generateHistory(PRIMARY_ACCOUNT_ID, 520, 7)];
  const seed = [...accountId].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return [
    ...secondaryEmails.map((item) => ({ ...item, id: `${accountId}-${item.id}`, accountId })),
    ...generateHistory(accountId, 160, seed),
  ];
}
