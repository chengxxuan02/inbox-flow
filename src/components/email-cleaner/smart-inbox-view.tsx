import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { Archive, ArchiveRestore, Expand, Mail, MailOpen, Paperclip, Search, Sparkles, Trash2, X } from "lucide-react";

import { displaySender, statusBadges, Tag } from "@/components/email-cleaner/email-row";
import { SelectionBar, useSelection } from "@/components/email-cleaner/selection";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsWide } from "@/hooks/use-is-wide";
import type { EmailMessage } from "@/lib/email-data";
import {
  baseSmartCategory,
  filterEmails,
  formatSize,
  inboxSorts,
  inSmartCategory,
  isImportant,
  simulatedSummary,
  smartCategories,
  smartCategoryLabels,
  type InboxFilters,
  type InboxSort,
  type SmartCategory,
} from "@/lib/smart-inbox";
import type { IndexSearch } from "@/routes/index";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 50;
const statuses = { all: "All emails", unread: "Unread", read: "Read", attachments: "With attachments", archived: "Archived", sent: "Sent" } as const;
type Status = keyof typeof statuses;

const shortcuts: [keys: string, action: string][] = [
  ["J / K", "next / previous"],
  ["X", "select"],
  ["E", "archive"],
  ["#", "trash"],
  ["U", "read / unread"],
  ["/", "search"],
];

interface SmartInboxViewProps {
  emails: EmailMessage[];
  archivedEmails: EmailMessage[];
  sentEmails: EmailMessage[];
  search: IndexSearch;
  onOpenEmail: (id: string) => void;
  /** Marks an email as read without opening the full details. */
  onPreview: (id: string) => void;
  onTrash: (ids: string[]) => void;
  onArchive: (ids: string[]) => void;
  onUnarchive: (ids: string[]) => void;
  onSetUnread: (ids: string[], unread: boolean) => void;
}

export function SmartInboxView({ emails, archivedEmails, sentEmails, search, onOpenEmail, onPreview, onTrash, onArchive, onUnarchive, onSetUnread }: SmartInboxViewProps) {
  const navigate = useNavigate();
  const wide = useIsWide();
  const searchRef = useRef<HTMLInputElement>(null);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [activeId, setActiveId] = useState<string | null>(null);

  // The URL holds the filters; anything it holds that is not a known value is ignored.
  const category = smartCategories.find((item) => item === search.category);
  const status: Status = (Object.keys(statuses) as Status[]).find((item) => item === search.status) ?? "all";
  const sort: InboxSort = (Object.keys(inboxSorts) as InboxSort[]).find((item) => item === search.sort) ?? "newest";
  const archivedMode = status === "archived";
  const sentMode = status === "sent";

  const filters: InboxFilters = { sort };
  if (category) filters.category = category;
  if (status === "unread" || status === "read" || status === "attachments") filters.status = status;
  if (search.q) filters.q = search.q;
  if (search.from) filters.from = search.from;
  if (search.to) filters.to = search.to;

  const source = sentMode ? sentEmails : archivedMode ? archivedEmails : emails;
  const results = filterEmails(source, filters);
  const visible = results.slice(0, shown);
  const ids = results.map((email) => email.id);
  const selection = useSelection(ids);
  const allSelected = ids.length > 0 && ids.every((id) => selection.selected.has(id));
  const chosen = [...selection.selected];
  const active = visible.find((email) => email.id === activeId) ?? null;

  const update = (changes: Partial<IndexSearch>) => {
    const next: IndexSearch = { ...search, ...changes, view: "inbox" };
    for (const key of Object.keys(next) as (keyof IndexSearch)[]) {
      if (!next[key]) delete next[key];
    }
    setShown(PAGE_SIZE);
    void navigate({ to: "/", search: next, replace: true });
  };

  const withFilter = (key: "category" | "status", value?: string): IndexSearch => {
    const next: IndexSearch = { ...search, view: "inbox" };
    delete next[key];
    if (value) next[key] = value;
    return next;
  };

  const activate = (id: string) => {
    setActiveId(id);
    if (wide) onPreview(id);
    else onOpenEmail(id);
  };

  /** Moves the highlight to a neighbour; used by the keyboard and after an email leaves the list. */
  const step = (offset: number) => {
    const index = visible.findIndex((email) => email.id === activeId);
    const next = visible[index === -1 ? 0 : Math.max(0, Math.min(visible.length - 1, index + offset))];
    if (!next) return;
    setActiveId(next.id);
    if (wide) onPreview(next.id);
    document.getElementById(`inbox-row-${next.id}`)?.scrollIntoView({ block: "nearest" });
  };

  const neighbourOf = (id: string) => {
    const index = visible.findIndex((email) => email.id === id);
    return (visible[index + 1] ?? visible[index - 1])?.id ?? null;
  };

  const remove = (targets: string[], action: (ids: string[]) => void) => {
    if (targets.length === 0) return;
    if (activeId && targets.includes(activeId)) setActiveId(targets.length === 1 ? neighbourOf(activeId) : null);
    action(targets);
  };

  const targets = () => (chosen.length > 0 ? chosen : activeId ? [activeId] : []);

  const onKey = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
    if (document.querySelector('[role="dialog"]')) return;
    const key = event.key;
    if (key === "j" || key === "ArrowDown") {
      event.preventDefault();
      step(1);
    } else if (key === "k" || key === "ArrowUp") {
      event.preventDefault();
      step(-1);
    } else if (key === "/") {
      event.preventDefault();
      searchRef.current?.focus();
    } else if (key === "x" && activeId) {
      selection.toggle(activeId);
    } else if (key === "e" && !sentMode) {
      remove(targets(), archivedMode ? onUnarchive : onArchive);
    } else if (key === "#" || key === "Delete") {
      remove(targets(), onTrash);
    } else if (key === "u" && active) {
      onSetUnread([active.id], !active.unread);
    } else if (key === "Enter" && activeId && target?.tagName !== "BUTTON" && target?.tagName !== "A") {
      onOpenEmail(activeId);
    } else if (key === "Escape") {
      selection.clear();
    }
  };
  const onKeyRef = useRef(onKey);
  onKeyRef.current = onKey;
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyRef.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const range = search.from || search.to
    ? search.from === search.to
      ? `On ${search.from}`
      : `${search.from ?? "Start"} to ${search.to ?? "today"}`
    : null;

  const list = (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border bg-card shadow-soft" aria-label="Emails">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3 text-sm text-muted-foreground">
        <label className="flex items-center gap-3">
          <Checkbox checked={allSelected} disabled={ids.length === 0} onCheckedChange={() => selection.setMany(ids, !allSelected)} />
          Select all
        </label>
        <span role="status" data-testid="inbox-count">
          {results.length} {results.length === 1 ? "email" : "emails"}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {results.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-muted-foreground">
            {archivedMode && archivedEmails.length === 0 ? "Nothing is archived." : "No emails match these filters."}
          </p>
        ) : (
          <ul>
            <AnimatePresence initial={false}>
              {visible.map((email) => {
                const base = baseSmartCategory(email);
                const checked = selection.selected.has(email.id);
                return (
                  <motion.li
                    key={email.id}
                    id={`inbox-row-${email.id}`}
                    exit={{ opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0 }}
                    transition={{ duration: 0.2 }}
                    className={cn(
                      "flex items-start gap-3 overflow-hidden border-b border-l-2 border-l-transparent px-4 py-3 last:border-b-0",
                      checked && "bg-accent",
                      activeId === email.id && "border-l-primary bg-secondary",
                    )}
                  >
                    <Checkbox className="mt-0.5 shrink-0" checked={checked} onCheckedChange={() => selection.toggle(email.id)} aria-label={`Select email from ${email.sender}`} />
                    <button
                      type="button"
                      onClick={() => activate(email.id)}
                      aria-label={`Open email from ${email.sender}: ${email.subject}`}
                      aria-current={activeId === email.id ? "true" : undefined}
                      className="min-w-0 flex-1 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span className="flex items-center gap-2">
                        {email.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />}
                        <span className={cn("truncate text-sm", email.unread ? "font-semibold" : "font-medium")}>{displaySender(email)}</span>
                        <span className="ml-auto shrink-0 text-xs text-muted-foreground">{email.receivedAt}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-sm">{email.subject}</span>
                      <span className="mt-0.5 block truncate text-sm text-muted-foreground">{email.snippet}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Tag>{email.sent ? "Sent" : base ? smartCategoryLabels[base] : "Draft"}</Tag>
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
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="-mr-2 h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => remove([email.id], onTrash)}
                      aria-label={`Move email from ${email.sender} to trash`}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
        {results.length > shown && (
          <div className="border-t px-2 py-1.5">
            <Button variant="ghost" size="sm" onClick={() => setShown(shown + PAGE_SIZE)}>
              Show {Math.min(PAGE_SIZE, results.length - shown)} more
            </Button>
          </div>
        )}
      </div>
    </section>
  );

  const preview = (
    <section className="flex h-full min-h-0 flex-col overflow-y-auto rounded-3xl border bg-card shadow-soft" aria-label="Email preview" data-testid="inbox-preview">
      {active ? (
        <motion.div key={active.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lavender text-sm font-semibold" aria-hidden="true">
              {active.sender.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{displaySender(active)}</p>
              <p className="truncate text-xs text-muted-foreground">{active.senderEmail} · {active.receivedAt}</p>
            </div>
          </div>
          <h2 className="mt-4 text-lg font-semibold leading-snug tracking-tight">{active.subject}</h2>

          <div className="mt-4 rounded-2xl bg-secondary p-4 text-secondary-foreground">
            <p className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Summary
              <span className="rounded-full border border-current px-2 py-0.5 font-normal opacity-80">Simulated, not written by AI</span>
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-sm leading-6">
              {simulatedSummary(active).map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>

          <p className="mt-4 text-sm leading-7">{active.snippet}</p>
          {active.attachmentKb > 0 && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm">
              <Paperclip className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Attachment · {formatSize(active.attachmentKb)}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
            {archivedMode ? (
              <Button variant="outline" size="sm" onClick={() => remove([active.id], onUnarchive)}>
                <ArchiveRestore aria-hidden="true" />
                Move to inbox
              </Button>
            ) : !sentMode && (
              <Button variant="outline" size="sm" onClick={() => remove([active.id], onArchive)}>
                <Archive aria-hidden="true" />
                Archive
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => remove([active.id], onTrash)}>
              <Trash2 aria-hidden="true" />
              Move to trash
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onSetUnread([active.id], !active.unread)}>
              {active.unread ? <MailOpen aria-hidden="true" /> : <Mail aria-hidden="true" />}
              Mark {active.unread ? "read" : "unread"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onOpenEmail(active.id)}>
              <Expand aria-hidden="true" />
              Full details
            </Button>
          </div>
        </motion.div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium">Select an email to preview it</p>
          <p className="max-w-56 text-sm text-muted-foreground">Or press J and K to move through the list.</p>
        </div>
      )}
    </section>
  );

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Smart Inbox</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        Every email, sorted into categories automatically. Search, filter and sort, then act on several at once.
      </p>

      <div className="mt-6 grid gap-4 xl:grid-cols-[13.5rem_minmax(0,1fr)]">
        <aside className="space-y-4 xl:rounded-3xl xl:border xl:bg-card xl:p-3 xl:shadow-soft">
          <nav className="flex flex-wrap gap-1.5 xl:flex-col xl:gap-0.5" aria-label="Categories">
            <FilterLink label="All" count={source.length} active={!category} search={withFilter("category")} />
            {smartCategories.map((item) => (
              <FilterLink
                key={item}
                label={smartCategoryLabels[item]}
                count={source.filter((email) => inSmartCategory(email, item)).length}
                active={category === item}
                search={withFilter("category", item)}
              />
            ))}
          </nav>
          <nav className="flex flex-wrap gap-1.5 xl:flex-col xl:gap-0.5 xl:border-t xl:pt-3" aria-label="Show">
            {(Object.keys(statuses) as Status[]).map((item) => (
              <FilterLink key={item} label={statuses[item]} active={status === item} search={withFilter("status", item === "all" ? undefined : item)} />
            ))}
          </nav>
        </aside>

        <div className="min-w-0">
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_11rem]">
            <div className="relative min-w-0">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                ref={searchRef}
                value={search.q ?? ""}
                onChange={(event) => update({ q: event.target.value })}
                className="rounded-xl bg-card pl-10"
                placeholder="Search sender, subject or text"
                aria-label="Search emails"
              />
            </div>
            <Select value={sort} onValueChange={(value) => update({ sort: value === "newest" ? "" : value })}>
              <SelectTrigger aria-label="Sort by" className="rounded-xl bg-card"><SelectValue /></SelectTrigger>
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
              <Button variant="outline" size="sm" onClick={() => remove(chosen, onUnarchive)}>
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
                {!sentMode && <Button variant="outline" size="sm" onClick={() => remove(chosen, onArchive)}>
                  <Archive aria-hidden="true" />
                  Archive
                </Button>}
              </>
            )}
            <Button variant="outline" size="sm" onClick={() => remove(chosen, onTrash)}>
              <Trash2 aria-hidden="true" />
              Move to trash
            </Button>
          </SelectionBar>

          <div className="mt-4">
            {wide ? (
              <ResizablePanelGroup orientation="horizontal" className="h-[calc(100vh-17rem)] min-h-[30rem]">
                <ResizablePanel defaultSize="56%" minSize="35%" className="min-w-0">{list}</ResizablePanel>
                <ResizableHandle className="mx-2 w-1 rounded-full bg-transparent hover:bg-border" aria-label="Resize the list and preview" />
                <ResizablePanel defaultSize="44%" minSize="28%" className="min-w-0">{preview}</ResizablePanel>
              </ResizablePanelGroup>
            ) : (
              list
            )}
          </div>

          <p className="mt-3 hidden flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground xl:flex" aria-label="Keyboard shortcuts">
            <span className="font-medium text-foreground">Shortcuts</span>
            {shortcuts.map(([keys, action]) => (
              <span key={keys}>
                <kbd className="rounded-md border bg-card px-1.5 py-0.5 font-sans text-[11px] font-medium text-foreground">{keys}</kbd> {action}
              </span>
            ))}
          </p>
        </div>
      </div>
    </div>
  );
}

function FilterLink({ label, count, active, search }: { label: string; count?: number; active: boolean; search: IndexSearch }) {
  return (
    <Link
      to="/"
      search={search}
      replace
      activeOptions={{ exact: true }}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex items-center justify-between gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring xl:rounded-xl xl:border-transparent",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent xl:bg-transparent",
      )}
    >
      <span className="truncate">{label}</span>
      {count !== undefined && <span className={cn("text-xs tabular-nums", active ? "opacity-80" : "text-muted-foreground")}>{count}</span>}
    </Link>
  );
}
