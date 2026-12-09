import { describe, expect, it } from "vitest";

import { sampleEmails, sampleEmailsForAccount } from "./email-data";
import {
  applyAdvertisementSorting,
  ALL_ACCOUNTS,
  clearSpam,
  deleteFromTrash,
  emailsForAccount,
  setTrashed,
  emailsInGroup,
  groupByCompany,
  promotionsToClear,
  isUrgent,
  jobStatusOf,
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
    expect(byId(sorted, "other-chase")?.category).toBe("finance");
    expect(byId(sorted, "other-sam")?.category).toBe("personal");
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

describe("drafts", () => {
  it("shows drafts in their own dashboard group and nowhere else", () => {
    const drafts = emailsInGroup(sampleEmails, "drafts").map((email) => email.id);

    expect(drafts).toEqual(["draft-lumen", "draft-jordan", "draft-landlord"]);
    expect(emailsInGroup(sampleEmails, "jobs").some((email) => email.id === "draft-lumen")).toBe(false);
  });
});

describe("job application status", () => {
  const statusOf = (id: string) => {
    const email = sampleEmails.find((item) => item.id === id);
    if (!email) throw new Error(`missing ${id}`);
    return jobStatusOf(email);
  };

  it("recognises interview invitations", () => {
    expect(statusOf("jobs-lumen")).toBe("invitation");
    expect(statusOf("jobs-priya")).toBe("invitation");
  });

  it("recognises rejections", () => {
    expect(statusOf("jobs-kestrel")).toBe("rejection");
    expect(statusOf("jobs-farrow")).toBe("rejection");
  });

  it("treats a rejection that mentions an interview as a rejection", () => {
    const email = sampleEmails.find((item) => item.id === "jobs-lumen");
    if (!email) throw new Error("missing jobs-lumen");

    expect(jobStatusOf({ ...email, snippet: "Thank you for the interview. Unfortunately we chose another candidate." })).toBe("rejection");
  });

  it("leaves confirmations and job alerts as other updates", () => {
    expect(statusOf("jobs-linkedin")).toBe("update");
    expect(statusOf("jobs-indeed")).toBe("update");
  });
});

describe("grouping promotions by company", () => {
  it("puts emails from the same company together, largest group first", () => {
    const promotions = sampleEmails.filter((email) => email.category === "promotions");

    const groups = groupByCompany(promotions);
    const muji = groups.find((group) => group.company === "MUJI");

    expect(muji?.emails.map((email) => email.id)).toEqual(["promo-muji", "promo-muji-2"]);
    expect(groups[0]?.emails.length).toBe(2);
    expect(groups.reduce((total, group) => total + group.emails.length, 0)).toBe(promotions.length);
  });
});

describe("urgent replies", () => {
  it("lists only emails that need an urgent reply", () => {
    expect(emailsInGroup(sampleEmails, "urgent").map((email) => email.id)).toEqual(["work-maya", "jobs-lumen"]);
  });

  it("stops being urgent once the email is replied to or marked as spam", () => {
    const maya = sampleEmails.find((email) => email.id === "work-maya");
    if (!maya) throw new Error("missing work-maya");

    expect(isUrgent({ ...maya, needsReply: false })).toBe(false);
    expect(isUrgent({ ...maya, category: "spam" })).toBe(false);
  });
});

describe("trash", () => {
  const ids = new Set(["work-anna", "spam-prize"]);

  it("moves a batch of emails to trash and restores them unchanged", () => {
    const trashed = setTrashed(sampleEmails, ids, true);

    expect(trashed.filter((email) => email.trashed).map((email) => email.id).sort()).toEqual(["spam-prize", "work-anna"]);
    expect(setTrashed(trashed, ids, false)).toEqual(sampleEmails);
  });

  it("permanently removes only the chosen emails that are in the trash", () => {
    const trashed = setTrashed(sampleEmails, new Set(["work-anna"]), true);

    const result = deleteFromTrash(trashed, ids);

    expect(result.some((email) => email.id === "work-anna")).toBe(false);
    expect(result.some((email) => email.id === "spam-prize")).toBe(true);
    expect(result.length).toBe(sampleEmails.length - 1);
  });
});

describe("multiple accounts", () => {
  const second = sampleEmailsForAccount("account-2");
  const all = [...sampleEmails, ...second];

  it("shows only the selected account's emails", () => {
    expect(emailsForAccount(all, "account-2")).toEqual(second);
    expect(emailsForAccount(all, "primary")).toEqual(sampleEmails);
  });

  it("combines every account's emails", () => {
    expect(emailsForAccount(all, ALL_ACCOUNTS).length).toBe(sampleEmails.length + second.length);
  });

  it("gives each added account its own emails", () => {
    const third = sampleEmailsForAccount("account-3");
    const allIds = [...all, ...third].map((email) => email.id);

    expect(new Set(allIds).size).toBe(allIds.length);
  });
});

describe("batch deleting promotions", () => {
  it("skips kept promotions and leaves other categories alone", () => {
    const toClear = promotionsToClear(sampleEmails);
    expect(toClear.length).toBeGreaterThan(0);
    expect(toClear.every((email) => email.category === "promotions" && !email.kept)).toBe(true);
    const total = sampleEmails.filter((email) => email.category === "promotions").length;
    const kept = sampleEmails.filter((email) => email.category === "promotions" && email.kept).length;
    expect(kept).toBeGreaterThan(0);
    expect(toClear).toHaveLength(total - kept);
  });

  it("deletes one company's promotions without touching another's", () => {
    const groups = groupByCompany(sampleEmails.filter((email) => email.category === "promotions"));
    const first = groups[0];
    if (!first) throw new Error("expected a company group");
    const ids = new Set(promotionsToClear(first.emails).map((email) => email.id));
    const left = setTrashed(sampleEmails, ids, true).filter((email) => !email.trashed);
    expect(left.filter((email) => email.sender === first.company && !email.kept)).toHaveLength(0);
    expect(left.filter((email) => email.category === "promotions" && email.sender !== first.company)).toHaveLength(
      sampleEmails.filter((email) => email.category === "promotions" && email.sender !== first.company).length,
    );
  });
});
