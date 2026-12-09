import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { actionLabels, describeRule, ruleMatches, type AutomationAction, type AutomationRule } from "@/lib/automation-logic";
import type { EmailMessage } from "@/lib/email-data";
import { smartCategories, smartCategoryLabels, type SmartCategory } from "@/lib/smart-inbox";

const blank: AutomationRule = { id: "", name: "", enabled: false, category: "newsletters", olderThanDays: 30, unreadOnly: false, action: "archive", label: "" };

interface AutomationsViewProps {
  rules: AutomationRule[];
  /** Inbox and rule-archived emails, used to show how many each rule affects. */
  emails: EmailMessage[];
  onChange: (rules: AutomationRule[], notice: string) => void;
}

export function AutomationsView({ rules, emails, onChange }: AutomationsViewProps) {
  const [draft, setDraft] = useState<AutomationRule | null>(null);
  const [error, setError] = useState("");
  const editing = draft !== null && draft.id !== "";

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    const name = draft.name.trim();
    if (!name) return setError("Give the rule a name.");
    if (draft.action === "label" && !draft.label.trim()) return setError("Enter the label to add.");
    const rule: AutomationRule = { ...draft, name, label: draft.label.trim(), olderThanDays: Math.max(0, Math.round(draft.olderThanDays) || 0) };
    if (editing) onChange(rules.map((item) => (item.id === rule.id ? rule : item)), `“${name}” was updated.`);
    else onChange([...rules, { ...rule, id: `rule-${Date.now()}`, enabled: false }], `“${name}” was added. It stays off until you switch it on.`);
    setDraft(null);
  };

  const open = (rule: AutomationRule) => {
    setError("");
    setDraft(rule);
  };

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Automations</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Optional rules that tidy your inbox for you. Every rule is off until you switch it on, and switching it off undoes what it did.
          </p>
        </div>
        <Button className="shrink-0 self-start" onClick={() => open(blank)}>
          <Plus aria-hidden="true" />
          New rule
        </Button>
      </div>

      <ul className="mt-6 space-y-3" aria-label="Automation rules">
        {rules.map((rule) => {
          const affected = emails.filter((email) => ruleMatches(rule, email)).length;
          return (
            <li key={rule.id} className="rounded-2xl border bg-card shadow-soft p-4 sm:p-5" aria-label={rule.name}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                <div className="min-w-0">
                  <Label htmlFor={`rule-${rule.id}`} className="text-sm font-medium">{rule.name}</Label>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{describeRule(rule)}</p>
                  <p className="mt-1 text-sm" role="status">
                    {rule.enabled ? "On" : "Off"} · {rule.enabled ? "Applies" : "Would apply"} to{" "}
                    <span className="font-medium tabular-nums">{affected}</span> {affected === 1 ? "email" : "emails"} now
                  </p>
                </div>
                <Switch
                  id={`rule-${rule.id}`}
                  checked={rule.enabled}
                  onCheckedChange={(enabled) =>
                    onChange(
                      rules.map((item) => (item.id === rule.id ? { ...item, enabled } : item)),
                      enabled ? `“${rule.name}” is on.` : `“${rule.name}” is off. Its changes were undone.`,
                    )
                  }
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => open(rule)} aria-label={`Edit ${rule.name}`}>
                  <Pencil aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange(rules.filter((item) => item.id !== rule.id), `“${rule.name}” was deleted.`)}
                  aria-label={`Delete ${rule.name}`}
                >
                  <Trash2 aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </li>
          );
        })}
        {rules.length === 0 && (
          <li className="rounded-2xl border bg-card shadow-soft px-6 py-14 text-center text-sm text-muted-foreground">No rules yet. Create one to get started.</li>
        )}
      </ul>

      <Dialog open={draft !== null} onOpenChange={(isOpen) => !isOpen && setDraft(null)}>
        <DialogContent>
          <form onSubmit={save}>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit rule" : "New rule"}</DialogTitle>
              <DialogDescription>Choose which emails the rule covers and what happens to them.</DialogDescription>
            </DialogHeader>
            {draft && (
              <div className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="rule-name">Name</Label>
                  <Input id="rule-name" value={draft.name} maxLength={80} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="rule-category">Emails in</Label>
                    <Select value={draft.category} onValueChange={(value) => setDraft({ ...draft, category: value as SmartCategory })}>
                      <SelectTrigger id="rule-category"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {smartCategories.map((item) => <SelectItem key={item} value={item}>{smartCategoryLabels[item]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rule-age">Older than (days, 0 for any age)</Label>
                    <Input
                      id="rule-age"
                      type="number"
                      min={0}
                      max={3650}
                      value={draft.olderThanDays}
                      onChange={(event) => setDraft({ ...draft, olderThanDays: Number(event.target.value) })}
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2.5 text-sm">
                  <Checkbox checked={draft.unreadOnly} onCheckedChange={(checked) => setDraft({ ...draft, unreadOnly: checked === true })} />
                  Only unread emails
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="rule-action">Then</Label>
                    <Select value={draft.action} onValueChange={(value) => setDraft({ ...draft, action: value as AutomationAction })}>
                      <SelectTrigger id="rule-action"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {(Object.keys(actionLabels) as AutomationAction[]).map((item) => <SelectItem key={item} value={item}>{actionLabels[item]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  {draft.action === "label" && (
                    <div className="space-y-1.5">
                      <Label htmlFor="rule-label">Label</Label>
                      <Input id="rule-label" value={draft.label} maxLength={40} onChange={(event) => setDraft({ ...draft, label: event.target.value })} />
                    </div>
                  )}
                </div>
                {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
              </div>
            )}
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button type="submit">{editing ? "Save changes" : "Add rule"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
