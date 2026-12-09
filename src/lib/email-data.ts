export type EmailCategory = "work" | "jobs" | "promotions" | "spam" | "other";
export type EmailProvider = "Gmail" | "Outlook" | "Yahoo Mail";

export interface EmailMessage {
  id: string;
  sender: string;
  senderEmail: string;
  subject: string;
  snippet: string;
  receivedAt: string;
  category: EmailCategory;
  unread: boolean;
  /** The user still owes this sender an answer. */
  needsReply: boolean;
  /** A promotion the user chose to keep. */
  kept: boolean;
  /** Set by automatic advertisement sorting; never stored in the sample data. */
  advertisement: boolean;
  /** The user said this is not an advertisement, so automatic sorting skips it. */
  notAdvertisement: boolean;
}

export const categoryLabels: Record<EmailCategory, string> = {
  work: "Work",
  jobs: "Job applications",
  promotions: "Promotions",
  spam: "Spam",
  other: "Other",
};

type Seed = Pick<
  EmailMessage,
  "id" | "sender" | "senderEmail" | "subject" | "snippet" | "receivedAt" | "category"
> &
  Partial<Pick<EmailMessage, "unread" | "needsReply" | "kept">>;

function email(seed: Seed): EmailMessage {
  return {
    unread: false,
    needsReply: false,
    kept: false,
    advertisement: false,
    notAdvertisement: false,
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
    category: "other",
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
    category: "other",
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
    category: "other",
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
];
