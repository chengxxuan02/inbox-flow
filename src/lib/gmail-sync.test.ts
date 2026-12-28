import { describe, expect, it } from "vitest";

import { sampleEmailsForAccount, PRIMARY_ACCOUNT_ID, type EmailMessage } from "./email-data";
import { gmailChangesBetween } from "./gmail-sync";

const base = sampleEmailsForAccount(PRIMARY_ACCOUNT_ID)[0]!;
const email = (id: string, patch: Partial<EmailMessage> = {}): EmailMessage => ({ ...base, id, trashed: false, archived: false, unread: true, ...patch });

describe("gmailChangesBetween", () => {
  it("writes nothing when nothing the user can change in Gmail differs", () => {
    const before = [email("a"), email("b")];
    expect(gmailChangesBetween(before, [email("a", { category: "spam", kept: true }), email("b"), email("new", { trashed: true })])).toEqual([]);
  });

  it("moves trashed emails to Gmail's Trash and groups them in one change", () => {
    const before = [email("a"), email("b"), email("c")];
    expect(gmailChangesBetween(before, [email("a", { trashed: true }), email("b", { trashed: true }), email("c")])).toEqual([
      { ids: ["a", "b"], add: ["TRASH"], remove: [] },
    ]);
  });

  it("takes archived emails out of the Gmail inbox and puts unarchived ones back", () => {
    expect(gmailChangesBetween([email("a")], [email("a", { archived: true })])).toEqual([{ ids: ["a"], add: [], remove: ["INBOX"] }]);
    expect(gmailChangesBetween([email("a", { archived: true })], [email("a")])).toEqual([{ ids: ["a"], add: ["INBOX"], remove: [] }]);
  });

  it("marks emails read and unread", () => {
    expect(gmailChangesBetween([email("a")], [email("a", { unread: false })])).toEqual([{ ids: ["a"], add: [], remove: ["UNREAD"] }]);
    expect(gmailChangesBetween([email("a", { unread: false })], [email("a")])).toEqual([{ ids: ["a"], add: ["UNREAD"], remove: [] }]);
  });

  it("undo restores a trashed email to the inbox, and leaves an archived one archived", () => {
    expect(gmailChangesBetween([email("a", { trashed: true })], [email("a")])).toEqual([{ ids: ["a"], add: ["INBOX"], remove: ["TRASH"] }]);
    expect(gmailChangesBetween([email("a", { trashed: true, archived: true })], [email("a", { archived: true })])).toEqual([
      { ids: ["a"], add: [], remove: ["TRASH"] },
    ]);
  });

  it("sends an email removed from the list to Trash, and does nothing if it was already there", () => {
    expect(gmailChangesBetween([email("a"), email("b", { trashed: true })], [])).toEqual([{ ids: ["a"], add: ["TRASH"], remove: [] }]);
  });

  it("restores sent mail without adding it to the received Gmail inbox", () => {
    expect(gmailChangesBetween([email("sent", { sent: true, trashed: true })], [email("sent", { sent: true })])).toEqual([
      { ids: ["sent"], add: [], remove: ["TRASH"] },
    ]);
    expect(gmailChangesBetween([email("sent", { sent: true, archived: true })], [email("sent", { sent: true })])).toEqual([]);
  });
});
