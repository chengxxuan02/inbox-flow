import type { EmailMessage } from "./email-data";

export type GmailLabel = "INBOX" | "UNREAD" | "TRASH";

/** One Gmail label change shared by a set of messages. */
export interface GmailChange {
  ids: string[];
  add: GmailLabel[];
  remove: GmailLabel[];
}

/**
 * The Gmail label changes that turn the mailbox as it was (`before`) into the stored emails as they are now.
 * Only what the user changed is written: trash, archive and read state. An email removed from the list
 * (deleted forever, cleared spam) goes to Gmail's Trash, because Gmail cannot delete it for good from here.
 * Emails that are new in `after` were just loaded from Gmail and need nothing.
 */
export function gmailChangesBetween(before: EmailMessage[], after: EmailMessage[]): GmailChange[] {
  const now = new Map(after.map((email) => [email.id, email]));
  const groups = new Map<string, GmailChange>();
  for (const was of before) {
    const is = now.get(was.id);
    const trashed = is ? is.trashed : true;
    const archived = is ? is.archived : was.archived;
    const unread = is ? is.unread : was.unread;
    const add: GmailLabel[] = [];
    const remove: GmailLabel[] = [];
    if (trashed !== was.trashed) {
      if (trashed) add.push("TRASH");
      else {
        remove.push("TRASH");
        // A restored email goes back to the inbox unless it is archived.
        if (!archived && !was.sent) add.push("INBOX");
      }
    }
    if (archived !== was.archived && !trashed && !was.sent) {
      if (archived) remove.push("INBOX");
      else if (!add.includes("INBOX")) add.push("INBOX");
    }
    if (unread !== was.unread) (unread ? add : remove).push("UNREAD");
    if (add.length + remove.length === 0) continue;
    const key = `${add.join(",")}|${remove.join(",")}`;
    const group = groups.get(key) ?? { ids: [], add, remove };
    group.ids.push(was.id);
    groups.set(key, group);
  }
  return [...groups.values()];
}
