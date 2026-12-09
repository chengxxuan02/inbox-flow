import type { EmailMessage } from "./email-data";

export function clearSpam(emails: EmailMessage[]): EmailMessage[] {
  return emails.filter((email) => email.category !== "spam");
}

export function setPromotionKept(
  emails: EmailMessage[],
  id: string,
  kept: boolean,
): EmailMessage[] {
  return emails.map((email) =>
    email.id === id && email.category === "promotions" ? { ...email, kept } : email,
  );
}
