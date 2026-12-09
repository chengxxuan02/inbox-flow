import { DEMO_NOW, type EmailMessage } from "./email-data";
import { daysOld, inSmartCategory, smartCategoryLabels, type SmartCategory } from "./smart-inbox";

export type AutomationAction = "archive" | "label" | "flag";

export interface AutomationRule {
  id: string;
  name: string;
  /** Rules do nothing until the user switches them on. */
  enabled: boolean;
  category: SmartCategory;
  /** 0 means any age. */
  olderThanDays: number;
  unreadOnly: boolean;
  action: AutomationAction;
  /** The label to add when the action is "label". */
  label: string;
}

export const actionLabels: Record<AutomationAction, string> = {
  archive: "Archive",
  label: "Add a label",
  flag: "Flag as important",
};

export const defaultRules: AutomationRule[] = [
  { id: "archive-newsletters", name: "Archive newsletters older than 30 days", enabled: false, category: "newsletters", olderThanDays: 30, unreadOnly: false, action: "archive", label: "" },
  { id: "label-jobs", name: "Label emails related to job applications", enabled: false, category: "jobs", olderThanDays: 0, unreadOnly: false, action: "label", label: "Job search" },
  { id: "flag-finance", name: "Flag important financial emails", enabled: false, category: "finance", olderThanDays: 0, unreadOnly: false, action: "flag", label: "" },
  { id: "stale-promotions", name: "Identify promotions unread for 90 days", enabled: false, category: "promotions", olderThanDays: 90, unreadOnly: true, action: "label", label: "Unread 90+ days" },
];

/** A plain-words summary of what a rule does. */
export function describeRule(rule: AutomationRule): string {
  const what = `${rule.unreadOnly ? "unread " : ""}${smartCategoryLabels[rule.category].toLowerCase()} emails`;
  const age = rule.olderThanDays > 0 ? ` older than ${rule.olderThanDays} days` : "";
  const then = rule.action === "archive" ? "archive them" : rule.action === "flag" ? "flag them as important" : `label them “${rule.label}”`;
  return `For ${what}${age}: ${then}.`;
}

export function ruleMatches(rule: AutomationRule, email: EmailMessage, now: string = DEMO_NOW): boolean {
  if (email.category === "drafts") return false;
  if (rule.unreadOnly && !email.unread) return false;
  if (rule.olderThanDays > 0 && daysOld(email, now) <= rule.olderThanDays) return false;
  // Kept promotions and emails waiting for a reply are never archived by a rule.
  if (rule.action === "archive" && (email.kept || email.needsReply)) return false;
  return inSmartCategory(email, rule.category);
}

/**
 * Applies every enabled rule without changing the stored emails, so switching a rule off undoes it.
 * Labels and flags are applied first so that later rules can match on them.
 */
export function applyAutomations(emails: EmailMessage[], rules: AutomationRule[], now: string = DEMO_NOW): EmailMessage[] {
  const enabled = rules.filter((rule) => rule.enabled);
  if (enabled.length === 0) return emails;
  return emails.map((email) => {
    let next = email;
    for (const rule of enabled) {
      if (!ruleMatches(rule, next, now)) continue;
      if (rule.action === "flag") next = { ...next, flagged: true };
      else if (rule.action === "label" && rule.label && !next.labels.includes(rule.label)) next = { ...next, labels: [...next.labels, rule.label] };
      else if (rule.action === "archive" && !next.archived) next = { ...next, archived: true, archivedBy: rule.name };
    }
    return next;
  });
}
