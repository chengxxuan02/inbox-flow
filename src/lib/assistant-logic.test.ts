import { describe, expect, it } from "vitest";

import { inboxRecommendations, knownEmailIds, toAssistantEmails } from "./assistant-logic";
import { sampleEmails } from "./email-data";
import { setTrashed } from "./email-logic";

describe("assistant recommendations", () => {
  it("never suggests deleting a kept promotion", () => {
    const keptIds = new Set(sampleEmails.filter((email) => email.kept).map((email) => email.id));
    expect(keptIds.size).toBeGreaterThan(0);
    const deletable = inboxRecommendations(sampleEmails).filter((item) => item.canTrash);
    expect(deletable.length).toBeGreaterThan(0);
    expect(deletable.flatMap((item) => item.emailIds).some((id) => keptIds.has(id))).toBe(false);
  });

  it("only offers review, not deletion, for emails waiting on a reply", () => {
    const urgent = inboxRecommendations(sampleEmails).find((item) => item.id === "urgent");
    expect(urgent?.emailIds.length).toBeGreaterThan(0);
    expect(urgent?.canTrash).toBe(false);
  });

  it("drops a recommendation once its emails are gone", () => {
    const spam = inboxRecommendations(sampleEmails).find((item) => item.id === "spam");
    if (!spam) throw new Error("expected a spam recommendation");
    const left = setTrashed(sampleEmails, new Set(spam.emailIds), true).filter((email) => !email.trashed);
    expect(inboxRecommendations(left).some((item) => item.id === "spam")).toBe(false);
  });
});

describe("assistant answers", () => {
  it("ignores ids that are not in the inbox and repeats", () => {
    const first = sampleEmails[0];
    if (!first) throw new Error("expected sample emails");
    expect(knownEmailIds([first.id, "made-up", first.id], sampleEmails)).toEqual([first.id]);
  });

  it("sends a draft as a draft, not as a received email", () => {
    const draft = sampleEmails.find((email) => email.category === "drafts");
    if (!draft) throw new Error("expected a draft");
    const sent = toAssistantEmails([draft])[0];
    expect(sent?.from).toBe(`Draft to ${draft.sender}`);
  });
});
