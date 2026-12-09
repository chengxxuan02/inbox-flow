import { describe, expect, it } from "vitest";

import { applyAutomations, defaultRules, type AutomationRule } from "./automation-logic";
import { cleanupSuggestions, emailsFromSenders, isProtected, LARGE_ATTACHMENT_KB, potentialSavingsKb } from "./cleanup-logic";
import { PRIMARY_ACCOUNT_ID, sampleEmailsForAccount, type EmailMessage } from "./email-data";
import { isJobAlert } from "./email-logic";
import { inboxHealth, inboxStats, subscriptionsOf, weeklyVolume } from "./insights-logic";
import { paidSubscriptionsOf } from "./paid-subscriptions";
import { baseSmartCategory, daysOld, filterEmails, formatSize, inSmartCategory, totalSizeKb } from "./smart-inbox";

const inbox = sampleEmailsForAccount(PRIMARY_ACCOUNT_ID);
const first = inbox[0];
if (!first) throw new Error("expected sample emails");
const make = (overrides: Partial<EmailMessage>): EmailMessage => ({ ...first, kept: false, needsReply: false, urgent: false, unread: false, ...overrides });

describe("sample inbox", () => {
  it("has at least 500 emails with unique ids", () => {
    expect(inbox.length).toBeGreaterThanOrEqual(500);
    expect(new Set(inbox.map((email) => email.id)).size).toBe(inbox.length);
  });

  it("is the same on every load", () => {
    expect(sampleEmailsForAccount(PRIMARY_ACCOUNT_ID)).toEqual(inbox);
  });
});

describe("smart inbox", () => {
  it("puts every received email in exactly one category and drafts in none", () => {
    for (const email of inbox) {
      expect(baseSmartCategory(email) === null).toBe(email.category === "drafts");
    }
  });

  it("never treats spam as important", () => {
    expect(inSmartCategory(make({ category: "spam", needsReply: true, urgent: true }), "important")).toBe(false);
    expect(inSmartCategory(make({ category: "work", needsReply: true }), "important")).toBe(true);
  });

  it("filters by category, read status, search and day range together", () => {
    const result = filterEmails(inbox, { category: "newsletters", status: "unread", q: "tldr", from: "2026-09-01", to: "2026-12-09" });
    expect(result.length).toBeGreaterThan(0);
    for (const email of result) {
      expect(email.category).toBe("newsletters");
      expect(email.unread).toBe(true);
      expect(email.sender).toBe("TLDR");
      expect(email.date >= "2026-09-01").toBe(true);
    }
  });

  it("sorts largest first", () => {
    const sizes = filterEmails(inbox, { sort: "largest" }).map((email) => email.sizeKb + email.attachmentKb);
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
  });

  it("formats sizes", () => {
    expect(formatSize(512)).toBe("512 KB");
    expect(formatSize(2048)).toBe("2.0 MB");
  });
});

describe("clean up", () => {
  const suggestions = cleanupSuggestions(inbox);
  const byId = new Map(inbox.map((email) => [email.id, email]));
  const emailsOf = (id: string) => (suggestions.find((item) => item.id === id)?.emailIds ?? []).flatMap((emailId) => byId.get(emailId) ?? []);

  it("never suggests kept promotions, drafts or emails waiting for a reply", () => {
    expect(inbox.some(isProtected)).toBe(true);
    for (const suggestion of suggestions) {
      for (const email of suggestion.emailIds.flatMap((id) => byId.get(id) ?? [])) expect(isProtected(email)).toBe(false);
    }
  });

  it("only picks promotions older than 90 days and newsletters older than 60", () => {
    expect(emailsOf("old-promotions").length).toBeGreaterThan(0);
    expect(emailsOf("old-promotions").every((email) => email.category === "promotions" && daysOld(email) > 90)).toBe(true);
    expect(emailsOf("old-newsletters").every((email) => email.category === "newsletters" && daysOld(email) > 60)).toBe(true);
  });

  it("archives rather than trashes old read emails, and counts no savings for it", () => {
    const oldRead = suggestions.find((item) => item.id === "old-read");
    expect(oldRead?.action).toBe("archive");
    expect(oldRead?.savingsKb).toBe(0);
    expect(emailsOf("old-read").every((email) => !email.unread && daysOld(email) > 180)).toBe(true);
  });

  it("keeps the newest copy of repetitive emails", () => {
    const repeated = [1, 2, 3].map((day) => make({ id: `r${day}`, category: "other", sender: "GitHub", subject: "Build passed", date: `2026-11-0${day}T09:00:00` }));
    const result = cleanupSuggestions(repeated).find((item) => item.id === "repetitive");
    expect(result?.emailIds.sort()).toEqual(["r1", "r2"]);
    const fromAPerson = repeated.map((email) => ({ ...email, category: "personal" as const }));
    expect(cleanupSuggestions(fromAPerson).find((item) => item.id === "repetitive")?.emailIds).toEqual([]);
  });

  it("finds attachments of 5 MB or more", () => {
    expect(emailsOf("large-attachments").length).toBeGreaterThan(0);
    expect(emailsOf("large-attachments").every((email) => email.attachmentKb >= LARGE_ATTACHMENT_KB)).toBe(true);
  });

  it("shows the storage each trash suggestion would free, and counts shared emails once in the total", () => {
    const promotions = suggestions.find((item) => item.id === "old-promotions");
    expect(promotions?.savingsKb).toBe(totalSizeKb(emailsOf("old-promotions")));
    const summed = suggestions.reduce((sum, item) => sum + item.savingsKb, 0);
    expect(potentialSavingsKb(inbox)).toBeGreaterThan(0);
    expect(potentialSavingsKb(inbox)).toBeLessThanOrEqual(summed);
  });

  it("cleans selected senders but leaves their kept emails", () => {
    const emails = [make({ id: "a", sender: "MUJI" }), make({ id: "b", sender: "MUJI", kept: true }), make({ id: "c", sender: "Nike" })];
    expect(emailsFromSenders(emails, new Set(["MUJI"])).map((email) => email.id)).toEqual(["a"]);
  });
});

describe("subscriptions", () => {
  it("lists only senders of promotions and newsletters, with their read rate", () => {
    const emails = [
      make({ id: "1", sender: "TLDR", category: "newsletters", unread: true }),
      make({ id: "2", sender: "TLDR", category: "newsletters", unread: false }),
      make({ id: "3", sender: "Maya Chen", category: "work" }),
    ];
    const subscriptions = subscriptionsOf(emails, new Set());
    expect(subscriptions.map((item) => item.sender)).toEqual(["TLDR"]);
    expect(subscriptions[0]?.readRate).toBe(0.5);
  });

  it("stops counting a sender as active once unsubscribed", () => {
    const before = inboxStats(inbox, new Set()).activeSubscriptions;
    expect(inboxStats(inbox, new Set(["TLDR"])).activeSubscriptions).toBe(before - 1);
  });
});

describe("inbox health score", () => {
  it("loses 20 points when every email is older than 180 days, and up to 15 when the inbox doubles in a month", () => {
    const old = [make({ id: "1", category: "work", date: "2026-01-05T09:00:00" })];
    expect(inboxHealth(old, new Set()).score).toBe(80);
    const recent = ["a", "b", "c", "d"].map((id) => make({ id, category: "work", date: "2026-12-01T09:00:00" }));
    const earlier = ["e", "f"].map((id) => make({ id, category: "work", date: "2026-10-25T09:00:00" }));
    expect(inboxHealth([...recent, ...earlier], new Set()).factors.find((factor) => factor.id === "growth")?.lost).toBe(15);
  });

  it("is 100 for an empty inbox", () => {
    expect(inboxHealth([], new Set()).score).toBe(100);
  });

  it("loses 30 points when everything is unread and 20 when everything is clutter", () => {
    const allUnreadWork = [make({ id: "1", category: "work", unread: true })];
    expect(inboxHealth(allUnreadWork, new Set()).score).toBe(70);
    const readSpam = [make({ id: "1", category: "spam", unread: false })];
    expect(inboxHealth(readSpam, new Set()).score).toBe(80);
  });

  it("explains itself: the factors add up to the points lost", () => {
    const health = inboxHealth(inbox, new Set());
    expect(health.score).toBe(100 - health.factors.reduce((sum, factor) => sum + factor.lost, 0));
    expect(health.score).toBeGreaterThanOrEqual(0);
  });

  it("improves after unsubscribing", () => {
    const everySender = new Set(subscriptionsOf(inbox, new Set()).map((item) => item.sender));
    expect(inboxHealth(inbox, everySender).score).toBeGreaterThan(inboxHealth(inbox, new Set()).score);
  });
});

describe("charts", () => {
  it("counts every email of the last twelve weeks exactly once", () => {
    const weeks = weeklyVolume(inbox, 12);
    expect(weeks).toHaveLength(12);
    expect(weeks.reduce((sum, week) => sum + week.count, 0)).toBe(inbox.filter((email) => daysOld(email) < 84).length);
  });
});

describe("automations", () => {
  it("are all switched off by default and then change nothing", () => {
    expect(defaultRules.every((rule) => !rule.enabled)).toBe(true);
    expect(applyAutomations(inbox, defaultRules)).toBe(inbox);
  });

  it("archives newsletters older than 30 days only while the rule is on", () => {
    const rules = defaultRules.map((rule) => (rule.id === "archive-newsletters" ? { ...rule, enabled: true } : rule));
    const applied = applyAutomations(inbox, rules);
    const archived = applied.filter((email) => email.archived);
    expect(archived.length).toBeGreaterThan(0);
    expect(archived.every((email) => email.category === "newsletters" && daysOld(email) > 30)).toBe(true);
    expect(inbox.some((email) => email.archived)).toBe(false);
  });

  it("flags finance emails as important and labels job emails", () => {
    const rules = defaultRules.map((rule) => ({ ...rule, enabled: rule.id === "flag-finance" || rule.id === "label-jobs" }));
    const applied = applyAutomations([make({ id: "f", category: "finance" }), make({ id: "j", category: "jobs" })], rules);
    expect(applied[0] && inSmartCategory(applied[0], "important")).toBe(true);
    expect(applied[1]?.labels).toEqual(["Job search"]);
  });

  it("never archives a kept promotion", () => {
    const rule: AutomationRule = { id: "x", name: "x", enabled: true, category: "promotions", olderThanDays: 0, unreadOnly: false, action: "archive", label: "" };
    const applied = applyAutomations([make({ id: "k", category: "promotions", kept: true })], [rule]);
    expect(applied[0]?.archived).toBe(false);
  });
});

describe("paid subscriptions", () => {
  const paid = paidSubscriptionsOf(inbox);
  const netflix = paid.find((item) => item.service === "Netflix");

  it("finds Netflix with its price and next payment", () => {
    expect(netflix?.amount).toBe(15.49);
    expect(netflix?.nextPayment).toBe("2026-12-14");
    expect(netflix?.daysUntil).toBe(5);
    expect(netflix?.emails).toHaveLength(2);
  });

  it("reminds only about payments due within a week", () => {
    expect(netflix?.dueSoon).toBe(true);
    expect(paid.find((item) => item.service === "Spotify")?.dueSoon).toBe(false);
    expect(paid.find((item) => item.service === "Adobe Creative Cloud")?.daysUntil).toBe(19);
  });

  it("does not treat ordinary receipts or free newsletters as paid subscriptions", () => {
    expect(paid.some((item) => ["Amazon", "PayPal", "Morning Brew"].includes(item.service))).toBe(false);
  });

  it("puts a renewal in January into the next year", () => {
    const email = make({ id: "x", sender: "Hulu", category: "finance", subject: "Renewal", snippet: "Your plan renews on Jan 3 for $7.99.", date: "2026-12-05T09:00:00" });
    expect(paidSubscriptionsOf([email])[0]?.nextPayment).toBe("2027-01-03");
  });
});

describe("job alerts", () => {
  it("detects reminders about new openings but not application news", () => {
    const alert = make({ id: "a", category: "jobs", subject: "5 new product design jobs for you", snippet: "New roles matching your search." });
    const rejection = make({ id: "r", category: "jobs", subject: "Your application", snippet: "We regret to inform you. We’ll keep your details for future new openings." });
    const invitation = make({ id: "i", category: "jobs", subject: "Interview invitation", snippet: "We’d like to invite you." });
    const confirmation = make({ id: "c", category: "jobs", subject: "Your application was sent to Atlas Labs", snippet: "We’ll let you know when it’s viewed." });
    expect([alert, rejection, invitation, confirmation].filter(isJobAlert).map((email) => email.id)).toEqual(["a"]);
  });

  it("finds the alerts in the sample inbox, all from job boards", () => {
    const alerts = inbox.filter(isJobAlert);
    expect(alerts.length).toBeGreaterThan(3);
    expect(new Set(alerts.map((email) => email.sender))).toEqual(new Set(["LinkedIn", "Indeed"]));
  });
});
