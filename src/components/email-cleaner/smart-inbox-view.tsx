import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Archive, ArchiveRestore, Mail, MailOpen, Paperclip, Trash2, X } from "lucide-react";

import { EmailRow, statusBadges, Tag } from "@/components/email-cleaner/email-row";
import { SelectionBar, useSelection } from "@/components/email-cleaner/selection";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { EmailMessage } from "@/lib/email-data";
import {
  baseSmartCategory,
  filterEmails,
  formatSize,
  inboxSorts,
  inSmartCategory,
  isImportant,
  smartCategories,
  smartCategoryLabels,
  type InboxFilters,
  type InboxSort,
  type SmartCategory,
} from "@/lib/smart-inbox";
import type { IndexSearch } from "@/routes/index";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 50;
const statuses = { all: "All emails", unread: "Unread", read: "Read", attachments: "With attachments", archived: "Archived" } as const;
type Status = keyof typeof statuses;

interface SmartInboxViewProps {
  emails: EmailMessage[];
  archivedEmails: EmailMessage[];
  search: IndexSearch;
  onOpenEmail: (id: string) => void;
  onTrash: (ids: string[]) => void;
  onArchive: (ids: string[]) => void;
  onUnarchive: (ids: string[]) => void;
  onSetUnread: (ids: string[], unread: boolean) => void;
}

export function SmartInboxView({ emails, archivedEmails, search, onOpenEmail, onTrash, onArchive, onUnarchive, onSetUnread }: SmartInboxViewProps) {
  const navigate = useNavigate();
  const [shown, setShown] = useState(PAGE_SIZE);

  // The URL holds the filters; anything it holds that is not a known value is ignored.
  const category = smartCategories.find((item) => item === search.category);
  const status: Status = (Object.keys(statuses) as Status[]).find((item) => item === search.status) ?? "all";
  const sort: InboxSort = (Object.keys(inboxSorts) as InboxSort[]).find((item) => item === search.sort) ?? "newest";
  const archivedMode = status === "archived";

  const filters: InboxFilters = { sort };
  if (category) filters.category = category;
  if (status === "unread" || status === "read" || status === "attachments") filters.status = status;
  if (search.q) filters.q = search.q;
  if (search.from) filters.from = search.from;
  if (search.to) filters.to = search.to;

  const source = archivedMode ? archivedEmails : emails;
  const results = filterEmails(source, filters);
  const visible = results.slice(0, shown);
  const ids = results.map((email) => email.id);
  const selection = useSelection(ids);
  const allSelected = ids.length > 0 && ids.every((id) => selection.selected.has(id));
  const chosen = [...selection.selected];

  const update = (changes: Partial<IndexSearch>) => {
    const next: IndexSearch = { ...search, ...changes, view: "inbox" };
    for (const key of Object.keys(next) as (keyof IndexSearch)[]) {
      if (!next[key]) delete next[key];
    }
    setShown(PAGE_SIZE);
    void navigate({ to: "/", search: next, replace: true });
  };

  const withoutCategory = (target?: SmartCategory): IndexSearch => {
    const next: IndexSearch = { ...search, view: "inbox" };
    delete next.category;
    if (target) next.category = target;
    return next;
  };

  const range = search.from || search.to
    ? search.from === search.to
      ? `On ${search.from}`
      : `${search.from ?? "Start"} to ${search.to ?? "today"}`
    : null;

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Smart Inbox</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        Every email, sorted into categories automatically. Search, filter and sort, then act on several at once.
      </p>

      <nav className="mt-5 flex flex-wrap gap-1.5" aria-label="Categories">
        <CategoryChip label="All" count={source.length} active={!category} search={withoutCategory()} />
        {smartCategories.map((item) => (
          <CategoryChip
            key={item}
            label={smartCategoryLabels[item]}
            count={source.filter((email) => inSmartCategory(email, item)).length}
            active={category === item}
            search={withoutCategory(item)}
          />
        ))}
      </nav>

      <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_11rem]">
        <Input
          value={search.q ?? ""}
          onChange={(event) => update({ q: event.target.value })}
          placeholder="Search sender, subject or text"
          aria-label="Search emails"
        />
        <Select value={status} onValueChange={(value) => update({ status: value === "all" ? "" : value })}>
          <SelectTrigger aria-label="Show"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.keys(statuses) as Status[]).map((item) => (
              <SelectItem key={item} value={item}>{statuses[item]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(value) => update({ sort: value === "newest" ? "" : value })}>
          <SelectTrigger aria-label="Sort by"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.keys(inboxSorts) as InboxSort[]).map((item) => (
              <SelectItem key={item} value={item}>{inboxSorts[item]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {range && (
        <p className="mt-3 flex items-center gap-2 text-sm">
          <Tag>{range}</Tag>
          <Button variant="ghost" size="sm" onClick={() => update({ from: "", to: "" })}>
            <X aria-hidden="true" />
            Clear dates
          </Button>
        </p>
      )}

      <SelectionBar count={chosen.length} onClear={selection.clear}>
        {archivedMode ? (
          <Button variant="outline" size="sm" onClick={() => onUnarchive(chosen)}>
            <ArchiveRestore aria-hidden="true" />
            Move to inbox
          </Button>
        ) : (
          <>
            <Button variant="outline" size="sm" onClick={() => onSetUnread(chosen, false)}>
              <MailOpen aria-hidden="true" />
              Mark read
            </Button>
            <Button variant="outline" size="sm" onClick={() => onSetUnread(chosen, true)}>
              <Mail aria-hidden="true" />
              Mark unread
            </Button>
            <Button variant="outline" size="sm" onClick={() => onArchive(chosen)}>
              <Archive aria-hidden="true" />
              Archive
            </Button>
          </>
        )}
        <Button variant="outline" size="sm" onClick={() => onTrash(chosen)}>
          <Trash2 aria-hidden="true" />
          Move to trash
        </Button>
      </SelectionBar>

      <section className="mt-4 overflow-hidden rounded-lg border bg-card" aria-label="Emails">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3 text-sm text-muted-foreground sm:px-5">
          <label className="flex items-center gap-3">
            <Checkbox checked={allSelected} disabled={ids.length === 0} onCheckedChange={() => selection.setMany(ids, !allSelected)} />
            Select all
          </label>
          <span role="status" data-testid="inbox-count">
            {results.length} {results.length === 1 ? "email" : "emails"}
          </span>
        </div>
        {results.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-muted-foreground">
            {archivedMode && archivedEmails.length === 0 ? "Nothing is archived." : "No emails match these filters."}
          </p>
        ) : (
          <ul>
            {visible.map((email) => {
              const base = baseSmartCategory(email);
              return (
                <EmailRow
                  key={email.id}
                  email={email}
                  onOpen={onOpenEmail}
                  selection={{ checked: selection.selected.has(email.id), onToggle: () => selection.toggle(email.id) }}
                  onTrash={(item) => onTrash([item.id])}
                  badges={
                    <>
                      <Tag>{base ? smartCategoryLabels[base] : "Draft"}</Tag>
                      {base && <Tag>{email.unread ? "Unread" : "Read"}</Tag>}
                      {isImportant(email) && <Tag tone="success">Important</Tag>}
                      {statusBadges(email)}
                      {email.labels.map((label) => <Tag key={label}>{label}</Tag>)}
                      {email.attachmentKb > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Paperclip className="h-3 w-3" aria-hidden="true" />
                          {formatSize(email.attachmentKb)}
                        </span>
                      )}
                      {email.archivedBy && <Tag>Archived by rule: {email.archivedBy}</Tag>}
                    </>
                  }
                />
              );
            })}
          </ul>
        )}
        {results.length > shown && (
          <div className="border-t px-2 py-1.5">
            <Button variant="ghost" size="sm" onClick={() => setShown(shown + PAGE_SIZE)}>
              Show {Math.min(PAGE_SIZE, results.length - shown)} more
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}

function CategoryChip({ label, count, active, search }: { label: string; count: number; active: boolean; search: IndexSearch }) {
  return (
    <Link
      to="/"
      search={search}
      replace
      activeOptions={{ exact: true }}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        active ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-accent",
      )}
    >
      {label}
      <span className={cn("text-xs tabular-nums", active ? "opacity-80" : "text-muted-foreground")}>{count}</span>
    </Link>
  );
}
