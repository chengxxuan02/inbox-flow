import { describe, expect, it } from "vitest";

import { decodeEntities, gmailToEmail, parseAddress, type GmailMessageDto } from "./gmail-mapping";

const now = new Date(2026, 11, 9, 12, 0, 0);
const message = (overrides: Partial<GmailMessageDto> = {}): GmailMessageDto => ({
  id: "18c1",
  labelIds: ["INBOX"],
  snippet: "See you then",
  internalDate: new Date(2026, 11, 9, 9, 5, 0).getTime(),
  sizeEstimate: 20480,
  from: '"Maya Chen" <Maya.Chen@northline.co>',
  to: "me@gmail.com",
  subject: "Lunch on Friday",
  listUnsubscribe: false,
  ...overrides,
});

describe("gmailToEmail", () => {
  it("reads the sender, size and time from a Gmail message", () => {
    const email = gmailToEmail(message(), now);
    expect(email).toMatchObject({ sender: "Maya Chen", senderEmail: "maya.chen@northline.co", sizeKb: 20, receivedAt: "9:05 AM", date: "2026-12-09T09:05:00", category: "personal" });
  });

  it("follows Gmail's unread, inbox and trash labels", () => {
    expect(gmailToEmail(message({ labelIds: ["INBOX", "UNREAD"] }), now).unread).toBe(true);
    expect(gmailToEmail(message(), now)).toMatchObject({ unread: false, archived: false, trashed: false });
    expect(gmailToEmail(message({ labelIds: ["CATEGORY_UPDATES"] }), now).archived).toBe(true);
    expect(gmailToEmail(message({ labelIds: ["TRASH"] }), now)).toMatchObject({ trashed: true, archived: false });
  });

  it("sorts promotions, spam, newsletters and receipts", () => {
    expect(gmailToEmail(message({ labelIds: ["INBOX", "CATEGORY_PROMOTIONS"] }), now).category).toBe("promotions");
    expect(gmailToEmail(message({ labelIds: ["SPAM"] }), now)).toMatchObject({ category: "spam", archived: false });
    expect(gmailToEmail(message({ listUnsubscribe: true }), now).category).toBe("newsletters");
    expect(gmailToEmail(message({ subject: "Your receipt from Netflix", labelIds: ["INBOX", "CATEGORY_UPDATES"] }), now).category).toBe("finance");
    expect(gmailToEmail(message({ subject: "Interview next week" }), now).category).toBe("jobs");
  });

  it("lists a draft by its recipient", () => {
    const draft = gmailToEmail(message({ labelIds: ["DRAFT"], from: "me@gmail.com", to: "Sam Lee <sam@example.com>" }), now);
    expect(draft).toMatchObject({ category: "drafts", sender: "Sam Lee", archived: false });
  });

  it("keeps sent-only mail separate from archived received mail and identifies its recipient", () => {
    const sent = gmailToEmail(message({ labelIds: ["SENT"], from: "me@gmail.com", to: "Sam Lee <sam@example.com>", subject: "Interview next week" }), now);
    expect(sent).toMatchObject({ sent: true, archived: false, category: "other", sender: "Sam Lee" });
    expect(gmailToEmail(message({ labelIds: ["SENT", "INBOX"] }), now)).toMatchObject({ sent: false, archived: false });
    expect(gmailToEmail(message({ labelIds: ["SENT", "DRAFT"] }), now)).toMatchObject({ sent: false, category: "drafts", archived: false });
  });

  it("only calls an email work when it comes from the user's own company address", () => {
    expect(gmailToEmail(message(), now, "me@northline.co").category).toBe("work");
    expect(gmailToEmail(message({ from: "pal@gmail.com" }), now, "me@gmail.com").category).toBe("personal");
  });

  it("never marks real emails as needing a reply, urgent or kept on its own", () => {
    expect(gmailToEmail(message(), now)).toMatchObject({ needsReply: false, urgent: false, kept: false });
  });
});

describe("helpers", () => {
  it("decodes Gmail's escaped preview text", () => {
    expect(decodeEntities("Don&#39;t miss &amp; save &lt;now&gt;")).toBe("Don't miss & save <now>");
  });

  it("handles a bare address and commas inside a quoted name", () => {
    expect(parseAddress("news@muji.com")).toEqual({ name: "news", email: "news@muji.com" });
    expect(parseAddress('"Chen, Maya" <maya@x.co>, other@x.co')).toEqual({ name: "Chen, Maya", email: "maya@x.co" });
  });
});

describe("parseBatchResponse", () => {
  it("reads each inner answer's id, status and body", async () => {
    const { parseBatchResponse } = await import("./gmail.server");
    const text = [
      "--batch_x",
      "Content-Type: application/http",
      "Content-ID: <response-18c1>",
      "",
      "HTTP/1.1 200 OK",
      "Content-Type: application/json; charset=UTF-8",
      "",
      '{"id":"18c1","snippet":"a\\n\\nb"}',
      "--batch_x",
      "Content-Type: application/http",
      "Content-ID: <response-18c2>",
      "",
      "HTTP/1.1 429 Too Many Requests",
      "Content-Type: application/json",
      "",
      '{"error":{"code":429}}',
      "--batch_x--",
      "",
    ].join("\r\n");
    const parts = parseBatchResponse(text, "batch_x");
    expect(parts.map((part) => [part.id, part.status])).toEqual([["18c1", 200], ["18c2", 429]]);
    expect(JSON.parse(parts[0]?.body ?? "{}")).toEqual({ id: "18c1", snippet: "a\n\nb" });
  });
});
