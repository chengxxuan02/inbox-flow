import { describe, expect, it } from "vitest";

import { sampleEmails } from "./email-data";
import { clearSpam, setPromotionKept } from "./email-logic";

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
