import type { EmailCategory, EmailMessage } from "./email-data";

interface Source {
  sender: string;
  senderEmail: string;
  category: EmailCategory;
  /** How often this sender writes, relative to the others. */
  weight: number;
  /** Share of this sender's emails the user has opened. */
  readRate: number;
  /** Largest attachment in KB; omitted when the sender never attaches files. */
  attachmentMaxKb?: number;
  messages: [subject: string, snippet: string][];
}

const sources: Source[] = [
  { sender: "Morning Brew", senderEmail: "crew@morningbrew.com", category: "newsletters", weight: 9, readRate: 0.55, messages: [["Your daily digest", "Markets, tech and the stories everyone will be talking about today."], ["The week ahead", "Five things to watch before Monday’s open."]] },
  { sender: "TLDR", senderEmail: "dan@tldrnewsletter.com", category: "newsletters", weight: 8, readRate: 0.1, messages: [["TLDR: today’s tech in five minutes", "The most interesting stories in startups, science and code."]] },
  { sender: "Dense Discovery", senderEmail: "kai@densediscovery.com", category: "newsletters", weight: 4, readRate: 0.8, messages: [["Issue of the week", "Thoughtful links on design, technology and culture."]] },
  { sender: "Medium Daily Digest", senderEmail: "noreply@medium.com", category: "newsletters", weight: 8, readRate: 0.05, messages: [["Stories picked for you", "Today’s highlights from the writers and topics you follow."]] },
  { sender: "Product Hunt", senderEmail: "hello@producthunt.com", category: "newsletters", weight: 5, readRate: 0.15, messages: [["Top products this week", "The launches makers upvoted most over the past seven days."]] },
  { sender: "The New York Times", senderEmail: "nytdirect@nytimes.com", category: "newsletters", weight: 5, readRate: 0.6, messages: [["The Morning", "A guide to the day’s most important news."], ["Your weekend briefing", "What to read, watch and cook this weekend."]] },
  { sender: "MUJI", senderEmail: "news@muji.com", category: "promotions", weight: 5, readRate: 0.3, messages: [["New season storage ideas", "Simple ways to organise a small space, now in stores."], ["Members get 10% off this week", "A thank-you for shopping with us. Offer ends Sunday."]] },
  { sender: "UNIQLO", senderEmail: "news@uniqlo.com", category: "promotions", weight: 7, readRate: 0.1, messages: [["New arrivals: everyday layers", "Lightweight pieces for changing weather, from $19.90."], ["Limited time: 2 for $30 tees", "Mix and match colours while stocks last."]] },
  { sender: "Everlane", senderEmail: "hello@everlane.com", category: "promotions", weight: 5, readRate: 0.2, messages: [["The pieces everyone is buying", "Our most-loved styles are back in every size."]] },
  { sender: "Wayfair", senderEmail: "shop@wayfair.com", category: "promotions", weight: 7, readRate: 0.05, messages: [["Up to 60% off living room furniture", "Sofas, rugs and lighting at clearance prices."], ["Your cart misses you", "The items you saved are still available."]] },
  { sender: "Nike", senderEmail: "nike@official.nike.com", category: "promotions", weight: 5, readRate: 0.15, messages: [["Just dropped: new running styles", "Built for long miles and easy days alike."]] },
  { sender: "Sephora", senderEmail: "shop@sephora.com", category: "promotions", weight: 5, readRate: 0.1, messages: [["Your free gift is waiting", "Choose a sample set with any order this week."]] },
  { sender: "Chase", senderEmail: "no.reply.alerts@chase.com", category: "finance", weight: 4, readRate: 0.9, attachmentMaxKb: 900, messages: [["Your statement is ready", "Your monthly statement is available to view online."], ["Payment received", "We received your credit card payment. Thank you."]] },
  { sender: "PayPal", senderEmail: "service@paypal.com", category: "finance", weight: 4, readRate: 0.85, messages: [["Receipt for your payment", "You sent a payment. Here are the details for your records."]] },
  { sender: "Amazon", senderEmail: "auto-confirm@amazon.com", category: "finance", weight: 5, readRate: 0.8, attachmentMaxKb: 400, messages: [["Your order has shipped", "Track your package and see the invoice for this order."], ["Your order receipt", "Thanks for your order. Your receipt is attached."]] },
  { sender: "Amtrak", senderEmail: "etickets@amtrak.com", category: "travel", weight: 2, readRate: 0.95, attachmentMaxKb: 1200, messages: [["Your eTicket and receipt", "Your reservation is confirmed. Your eTicket is attached."]] },
  { sender: "Airbnb", senderEmail: "express@airbnb.com", category: "travel", weight: 2, readRate: 0.9, messages: [["Reservation confirmed", "Your host is expecting you. Here are the check-in details."]] },
  { sender: "Delta Air Lines", senderEmail: "deltaairlines@t.delta.com", category: "travel", weight: 2, readRate: 0.9, attachmentMaxKb: 700, messages: [["Your flight receipt", "Thanks for flying with us. Your itinerary and receipt are inside."], ["Time to check in", "Check in now and choose your seat."]] },
  { sender: "Sam Morgan", senderEmail: "sam.morgan@gmail.com", category: "personal", weight: 3, readRate: 0.95, attachmentMaxKb: 14000, messages: [["Photos from the weekend", "Finally got these off my camera. A few good ones in here."], ["Are you around next week?", "Would be great to catch up if you have an evening free."]] },
  { sender: "Mum", senderEmail: "helen.morgan@gmail.com", category: "personal", weight: 3, readRate: 1, attachmentMaxKb: 9000, messages: [["Recipe you asked for", "Here it is, with my notes. Don’t skip the resting time."], ["Call on Sunday?", "Let me know what time suits you."]] },
  { sender: "Jamie Lee", senderEmail: "jamie.lee@hey.com", category: "personal", weight: 2, readRate: 0.9, messages: [["Book club pick", "We went with the one you suggested. First chapters by the 20th."]] },
  { sender: "Maya Chen", senderEmail: "maya@northstudio.co", category: "work", weight: 5, readRate: 0.9, attachmentMaxKb: 22000, messages: [["Design review notes", "Notes and the recording from today’s review are attached."], ["Updated project files", "The latest files are attached. Changes are listed at the top."]] },
  { sender: "Anna Patel", senderEmail: "anna.patel@northstudio.co", category: "work", weight: 4, readRate: 0.85, attachmentMaxKb: 3000, messages: [["Budget tracker", "This month’s numbers are in the attached sheet."], ["Agenda for Thursday", "Three items this week. Add anything else by Wednesday."]] },
  { sender: "Figma", senderEmail: "no-reply@figma.com", category: "work", weight: 6, readRate: 0.4, messages: [["New comments on your file", "Teammates left comments while you were away."]] },
  { sender: "Slack", senderEmail: "notification@slack.com", category: "work", weight: 6, readRate: 0.3, messages: [["You have unread messages", "Catch up on what you missed in your workspace."]] },
  { sender: "LinkedIn", senderEmail: "jobs-noreply@linkedin.com", category: "jobs", weight: 5, readRate: 0.5, messages: [["Jobs you may be interested in", "New roles matching your profile were posted this week."]] },
  { sender: "Indeed", senderEmail: "alert@indeed.com", category: "jobs", weight: 4, readRate: 0.35, messages: [["New jobs for Product Designer", "Roles posted near you since your last visit."]] },
  { sender: "GitHub", senderEmail: "notifications@github.com", category: "other", weight: 7, readRate: 0.25, messages: [["[north-studio/site] Build passed", "All checks have passed on the main branch."]] },
  { sender: "Google Calendar", senderEmail: "calendar-notification@google.com", category: "other", weight: 4, readRate: 0.5, messages: [["Your agenda for today", "Here is what is on your calendar."]] },
  { sender: "Lucky Winner Dept", senderEmail: "claims@prize-zone.example", category: "spam", weight: 2, readRate: 0, messages: [["Final notice: claim your reward", "Your reward expires today. Confirm your details to receive it."]] },
];

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;
/** One day before the demo's "now", so generated history never lands on today. */
const LATEST = Date.UTC(2026, 11, 8);

/** Small seeded generator: the same seed always produces the same inbox. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Realistic older email for the demo: about eleven months of history, busier in recent weeks. */
export function generateHistory(accountId: string, count: number, seed: number): EmailMessage[] {
  const random = seeded(seed);
  const totalWeight = sources.reduce((sum, source) => sum + source.weight, 0);
  const emails: EmailMessage[] = [];

  for (let index = 0; index < count; index += 1) {
    let pick = random() * totalWeight;
    const source = sources.find((item) => (pick -= item.weight) < 0) ?? sources[0];
    if (!source) break;
    const message = source.messages[Math.floor(random() * source.messages.length)] ?? source.messages[0];
    if (!message) continue;
    const daysBack = Math.floor(random() ** 1.3 * 330);
    const when = new Date(LATEST - daysBack * DAY_MS);
    const hour = 7 + Math.floor(random() * 12);
    const minute = Math.floor(random() * 60);
    const day = when.toISOString().slice(0, 10);
    const hasAttachment = source.attachmentMaxKb !== undefined && random() < 0.45;
    emails.push({
      id: `${accountId}-history-${index}`,
      accountId,
      trashed: false,
      sender: source.sender,
      senderEmail: source.senderEmail,
      subject: message[0],
      snippet: message[1],
      receivedAt: `${months[when.getUTCMonth()]} ${when.getUTCDate()}`,
      category: source.category,
      unread: random() >= source.readRate,
      needsReply: false,
      urgent: false,
      kept: false,
      advertisement: false,
      notAdvertisement: false,
      date: `${day}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`,
      sizeKb: 15 + Math.floor(random() * 120),
      attachmentKb: hasAttachment ? 80 + Math.floor(random() ** 2 * (source.attachmentMaxKb ?? 0)) : 0,
      archived: false,
      archivedBy: null,
      flagged: false,
      labels: [],
    });
  }

  return emails.sort((a, b) => b.date.localeCompare(a.date));
}
