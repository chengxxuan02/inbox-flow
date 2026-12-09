import { describe, expect, it } from "vitest";

import { sampleEmails } from "./email-data";
import {
  applyAdvertisementSorting,
  clearSpam,
  emailsInGroup,
  moveToCategory,
  setPromotionKept,
} from "./email-logic";

describe("inbox cleanup", () => {
  it("clears only spam and preserves every other email", () => {
    const nonSpamIds = sampleEmails
      .filter((email) => email.category !== "spam")
      .map((email) => email.id);

    const result = clearSpam(sampleEmails);

    expect(result.map((email) => email.id)).toEqual(nonSpamIds);
    expect(result.some((email) => email.category === "spam")).toBe(false);
  });

  it("keeps an important promotion when spam is cleared", () => {
    const withKeptPromotion = setPromotionKept(sampleEmails, "promo-everlane", true);

    const result = clearSpam(withKeptPromotion);
    const promotion = result.find((email) => email.id === "promo-everlane");

    expect(promotion?.kept).toBe(true);
    expect(promotion?.category).toBe("promotions");
  });
});

describe("automatic advertisement sorting", () => {
  const byId = (emails: typeof sampleEmails, id: string) => emails.find((email) => email.id === id);

  it("files advertisement emails under promotions and labels them", () => {
    const sorted = applyAdvertisementSorting(sampleEmails, true);

    for (const id of ["other-uniqlo", "other-wayfair", "other-booking", "other-sephora"]) {
      expect(byId(sorted, id)?.category).toBe("promotions");
      expect(byId(sorted, id)?.advertisement).toBe(true);
    }
    expect(byId(sorted, "promo-everlane")?.advertisement).toBe(true);
  });

  it("leaves newsletters, personal, work and job emails alone", () => {
    const sorted = applyAdvertisementSorting(sampleEmails, true);

    expect(byId(sorted, "promo-nyt")?.advertisement).toBe(false);
    expect(byId(sorted, "other-chase")?.category).toBe("other");
    expect(byId(sorted, "other-sam")?.category).toBe("other");
    expect(emailsInGroup(sorted, "work")).toEqual(emailsInGroup(sampleEmails, "work"));
    expect(emailsInGroup(sorted, "jobs")).toEqual(emailsInGroup(sampleEmails, "jobs"));
  });

  it("changes nothing when automatic sorting is off", () => {
    expect(applyAdvertisementSorting(sampleEmails, false)).toEqual(sampleEmails);
  });

  it("keeps a kept promotion kept when it is labelled an advertisement", () => {
    const sorted = applyAdvertisementSorting(sampleEmails, true);

    expect(byId(sorted, "promo-muji")?.kept).toBe(true);
    expect(byId(sorted, "promo-muji")?.advertisement).toBe(true);
  });

  it("does not re-sort an email the user moved out by hand", () => {
    const moved = moveToCategory(sampleEmails, new Set(["other-uniqlo"]), "other");

    const sorted = applyAdvertisementSorting(moved, true);

    expect(byId(sorted, "other-uniqlo")?.category).toBe("other");
    expect(byId(sorted, "other-uniqlo")?.advertisement).toBe(false);
  });
});

describe("dashboard groups", () => {
  it("counts emails awaiting a reply across work, job and personal email", () => {
    const ids = emailsInGroup(sampleEmails, "needsReply").map((email) => email.id);

    expect(ids).toEqual(["work-maya", "jobs-lumen", "work-anna", "jobs-priya", "other-sam"]);
  });

  it("drops an email from needs reply once it is marked as spam", () => {
    const moved = moveToCategory(sampleEmails, new Set(["other-sam"]), "spam");

    expect(emailsInGroup(moved, "needsReply").some((email) => email.id === "other-sam")).toBe(false);
  });
});
