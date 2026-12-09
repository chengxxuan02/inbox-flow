import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Archive, ArrowRight, Check, ChevronDown, ChevronUp, Focus, PartyPopper, Sparkles, Trash2, Undo2 } from "lucide-react";

import { EmailRow, Tag } from "@/components/email-cleaner/email-row";
import { AnimatedNumber, ScoreGauge } from "@/components/inboxflow/motion-bits";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { brandHex } from "@/lib/brand";
import { cleanupSuggestions, emailsFromSenders, potentialSavingsKb, type CleanupSuggestion } from "@/lib/cleanup-logic";
import { categoryLabels, type EmailMessage } from "@/lib/email-data";
import { inboxHealth, topSenders } from "@/lib/insights-logic";
import { emailSizeKb, formatSize, totalSizeKb } from "@/lib/smart-inbox";
import { cn } from "@/lib/utils";

const PREVIEW_COUNT = 6;
/** Cleaning this many emails at once earns a small celebration. */
const MILESTONE = 25;
const noun = (count: number) => (count === 1 ? "email" : "emails");

interface Snapshot {
  emails: number;
  storageKb: number;
  score: number;
}

interface Run {
  stage: "running" | "done";
  cleaned: number;
  freedKb: number;
  before: Snapshot;
  after: Snapshot;
}

interface CleanupViewProps {
  emails: EmailMessage[];
  unsubscribed: Set<string>;
  onOpenEmail: (id: string) => void;
  onTrash: (ids: string[]) => void;
  onArchive: (ids: string[]) => void;
  /** Moves some emails to trash and archives others as one step that can be undone together. */
  onCleanUp: (trashIds: string[], archiveIds: string[]) => void;
  onUndo: () => void;
}

export function CleanupView({ emails, unsubscribed, onOpenEmail, onTrash, onArchive, onCleanUp, onUndo }: CleanupViewProps) {
  const reduce = useReducedMotion();
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [senders, setSenders] = useState<Set<string>>(new Set());
  const [reviewing, setReviewing] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [progress, setProgress] = useState(0);
  const [focusQueue, setFocusQueue] = useState<string[] | null>(null);
  const [focusTotal, setFocusTotal] = useState(0);

  const byId = new Map(emails.map((email) => [email.id, email]));
  const fromSenders = emailsFromSenders(emails, senders);
  const senderSuggestion: CleanupSuggestion = {
    id: "selected-senders",
    title: "Clean emails from selected senders",
    description: "Choose the senders whose emails you no longer need. Kept promotions and emails waiting for a reply are left alone.",
    reason: "You know best which senders you have stopped caring about.",
    emailIds: fromSenders.map((email) => email.id),
    savingsKb: totalSizeKb(fromSenders),
    action: "trash",
  };
  const suggestions = [...cleanupSuggestions(emails), senderSuggestion];
  const senderOptions = topSenders(emails, 12);
  const chosen = suggestions.filter((item) => checked.has(item.id) && item.emailIds.length > 0);
  const trashIds = [...new Set(chosen.filter((item) => item.action === "trash").flatMap((item) => item.emailIds))];
  const trashSet = new Set(trashIds);
  const archiveIds = [...new Set(chosen.filter((item) => item.action === "archive").flatMap((item) => item.emailIds))].filter((id) => !trashSet.has(id));
  const affected = trashIds.length + archiveIds.length;
  const freedKb = totalSizeKb(trashIds.flatMap((id) => byId.get(id) ?? []));
  const health = inboxHealth(emails, unsubscribed);

  const toggle = (id: string) =>
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleSender = (sender: string) =>
    setSenders((current) => {
      const next = new Set(current);
      if (next.has(sender)) next.delete(sender);
      else next.add(sender);
      return next;
    });

  const confirm = () => {
    const gone = new Set([...trashIds, ...archiveIds]);
    const left = emails.filter((email) => !gone.has(email.id));
    setRun({
      stage: reduce ? "done" : "running",
      cleaned: affected,
      freedKb,
      before: { emails: emails.length, storageKb: totalSizeKb(emails), score: health.score },
      after: { emails: left.length, storageKb: totalSizeKb(left), score: inboxHealth(left, unsubscribed).score },
    });
    setProgress(reduce ? 1 : 0);
    onCleanUp(trashIds, archiveIds);
    setChecked(new Set());
    setSenders(new Set());
    setReviewing(false);
  };

  // The emails have already moved; the ring only shows the work being counted off.
  const running = run?.stage === "running";
  const cleaned = run?.cleaned ?? 0;
  useEffect(() => {
    if (!running) return;
    const controls = animate(0, 1, {
      duration: 1.8,
      ease: "easeInOut",
      onUpdate: setProgress,
      onComplete: () => {
        setRun((current) => (current ? { ...current, stage: "done" } : current));
        if (cleaned >= MILESTONE) {
          void import("canvas-confetti").then((module) =>
            module.default({ particleCount: 70, spread: 75, startVelocity: 32, origin: { y: 0.55 }, colors: brandHex, disableForReducedMotion: true }),
          );
        }
      },
    });
    return () => controls.stop();
  }, [running, cleaned]);

  const startFocus = () => {
    const ids = [...new Set(suggestions.flatMap((item) => item.emailIds))];
    setFocusTotal(ids.length);
    setFocusQueue(ids.sort((a, b) => (byId.get(a)?.date ?? "").localeCompare(byId.get(b)?.date ?? "")));
  };
  const focusCandidates = new Set(suggestions.flatMap((item) => item.emailIds)).size;

  return (
    <div className={cn(affected > 0 && "pb-24")}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h1 className="text-3xl font-bold tracking-tight">Clean Up</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Tick the recommendations you like, review every email they would touch, then clean them in one go. Nothing is ever deleted
            permanently for you: cleaned emails go to Trash or the archive, and you can undo straight away.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border bg-peach p-5 shadow-soft" role="status">
              <p className="text-sm font-medium">Storage you could free</p>
              <p className="mt-3 font-display text-4xl font-bold tracking-tight">
                <AnimatedNumber value={potentialSavingsKb(emails)} format={formatSize} />
              </p>
              <p className="mt-1 text-sm text-muted-foreground">if you accept every recommendation</p>
            </div>
            <div className="flex flex-col justify-between gap-3 rounded-3xl border bg-lavender p-5 shadow-soft">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Focus className="h-4 w-4" aria-hidden="true" />
                  Focus Clean
                </p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Review {focusCandidates} suggested {noun(focusCandidates)} one at a time: Keep, Archive or Move to Trash.
                </p>
              </div>
              <Button className="self-start rounded-xl" disabled={focusCandidates === 0} onClick={startFocus}>
                Start Focus Clean
                <ArrowRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-5 rounded-3xl bg-forest p-6 text-forest-foreground shadow-lift lg:col-span-4 lg:flex-col lg:justify-center lg:text-center">
          <ScoreGauge score={health.score} size={150} trackClassName="text-forest-foreground/15" arcClassName="text-sage" testId="cleanup-score" />
          <p className="text-sm leading-6 opacity-85">Your inbox health score. It goes up as clutter goes down.</p>
        </div>
      </div>

      <h2 className="mt-8 text-xl font-semibold tracking-tight">Recommendations</h2>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {suggestions.map((suggestion) => (
          <SuggestionCard
            key={suggestion.id}
            suggestion={suggestion}
            emails={suggestion.emailIds.flatMap((id) => byId.get(id) ?? [])}
            checked={checked.has(suggestion.id)}
            onToggle={() => toggle(suggestion.id)}
            onOpenEmail={onOpenEmail}
            wide={suggestion.id === "selected-senders"}
          >
            {suggestion.id === "selected-senders" && (
              <ul className="mt-4 grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-4" aria-label="Senders">
                {senderOptions.map((item) => (
                  <li key={item.sender}>
                    <label className="flex items-center gap-2.5 text-sm">
                      <Checkbox checked={senders.has(item.sender)} onCheckedChange={() => toggleSender(item.sender)} />
                      <span className="min-w-0 truncate">{item.sender}</span>
                      <span className="tabular-nums text-muted-foreground">{item.count}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </SuggestionCard>
        ))}
      </div>

      <AnimatePresence>
        {affected > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="glass fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-3xl flex-wrap items-center gap-3 rounded-2xl border p-3 pl-5 shadow-lift"
            role="status"
            data-testid="cleanup-summary"
          >
            <p className="mr-auto text-sm">
              <span className="font-semibold">{chosen.length} {chosen.length === 1 ? "recommendation" : "recommendations"}</span> ·{" "}
              {affected} {noun(affected)} · frees {formatSize(freedKb)}
            </p>
            <Button variant="ghost" size="sm" onClick={() => setChecked(new Set())}>Clear</Button>
            <Button className="rounded-xl" onClick={() => setReviewing(true)}>
              Review and clean
              <ArrowRight aria-hidden="true" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <Dialog open={reviewing} onOpenChange={setReviewing}>
        <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col">
          <DialogHeader>
            <DialogTitle>Review {affected} {noun(affected)}</DialogTitle>
            <DialogDescription>
              {trashIds.length > 0 && `${trashIds.length} will move to Trash, freeing ${formatSize(freedKb)} once the trash is emptied. `}
              {archiveIds.length > 0 && `${archiveIds.length} will be archived and kept. `}
              You can undo this right after.
            </DialogDescription>
          </DialogHeader>
          <div className="-mx-6 min-h-0 flex-1 overflow-y-auto border-y">
            {chosen.map((item) => (
              <section key={item.id} aria-label={item.title}>
                <h3 className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-muted px-6 py-2 text-xs font-medium">
                  <span className="truncate">{item.title}</span>
                  <span className="shrink-0 text-muted-foreground">
                    {item.emailIds.length} · {item.action === "archive" ? "archive" : "trash"}
                  </span>
                </h3>
                <ul>
                  {item.emailIds.flatMap((id) => byId.get(id) ?? []).map((email) => (
                    <EmailRow key={email.id} email={email} onOpen={onOpenEmail} showSnippet={false} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewing(false)}>Cancel</Button>
            <Button onClick={confirm}>
              <Sparkles aria-hidden="true" />
              Clean {affected} {noun(affected)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={run !== null} onOpenChange={(open) => !open && run?.stage === "done" && setRun(null)}>
        <DialogContent className="max-w-lg" data-testid="cleanup-progress">
          {run?.stage === "running" && (
            <div className="flex flex-col items-center py-4 text-center">
              <DialogTitle>Cleaning your inbox</DialogTitle>
              <DialogDescription className="mt-1">Moving emails out of the way…</DialogDescription>
              <ProgressRing value={progress} />
              <p className="mt-4 text-sm text-muted-foreground" role="status">
                <span className="font-semibold tabular-nums text-foreground">{Math.round(progress * run.cleaned)}</span> of {run.cleaned} {noun(run.cleaned)}
              </p>
            </div>
          )}
          {run?.stage === "done" && (
            <div>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {run.cleaned >= MILESTONE ? <PartyPopper className="h-5 w-5 text-primary" aria-hidden="true" /> : <Check className="h-5 w-5 text-primary" aria-hidden="true" />}
                  {run.cleaned >= MILESTONE ? "That made a real difference" : "All clean"}
                </DialogTitle>
                <DialogDescription>
                  {run.cleaned} {noun(run.cleaned)} cleaned{run.freedKb > 0 ? `, ${formatSize(run.freedKb)} freed once the trash is emptied` : ""}. Nothing was deleted permanently.
                </DialogDescription>
              </DialogHeader>
              <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-5">
                <dl className="space-y-3 text-sm" aria-label="Before and after">
                  <Compare label="Emails in inbox" before={String(run.before.emails)} after={String(run.after.emails)} />
                  <Compare label="Storage used" before={formatSize(run.before.storageKb)} after={formatSize(run.after.storageKb)} />
                  <Compare label="Health score" before={String(run.before.score)} after={String(run.after.score)} />
                </dl>
                <ScoreGauge score={run.after.score} size={132} testId="cleanup-after-score" />
              </div>
              <DialogFooter className="mt-6">
                <Button
                  variant="outline"
                  onClick={() => {
                    onUndo();
                    setRun(null);
                  }}
                >
                  <Undo2 aria-hidden="true" />
                  Undo
                </Button>
                <Button onClick={() => setRun(null)}>Done</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {focusQueue && (
        <FocusClean
          queue={focusQueue.flatMap((id) => byId.get(id) ?? [])}
          total={focusTotal}
          onClose={() => setFocusQueue(null)}
          onArchive={(id) => onArchive([id])}
          onTrash={(id) => onTrash([id])}
          onKeep={(id) => setFocusQueue((current) => current?.filter((item) => item !== id) ?? null)}
        />
      )}
    </div>
  );
}

function Compare({ label, before, after }: { label: string; before: string; after: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-2 tabular-nums">
        <span className="text-muted-foreground line-through">{before}</span>
        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        <span className="font-semibold">{after}</span>
      </dd>
    </div>
  );
}

function ProgressRing({ value }: { value: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative mt-6 h-40 w-40" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="currentColor" strokeWidth="10" className="text-muted" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value)}
          className="text-primary"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-3xl font-bold tabular-nums">{Math.round(value * 100)}%</span>
    </div>
  );
}

interface SuggestionCardProps {
  suggestion: CleanupSuggestion;
  emails: EmailMessage[];
  checked: boolean;
  onToggle: () => void;
  onOpenEmail: (id: string) => void;
  wide: boolean;
  children?: ReactNode;
}

function SuggestionCard({ suggestion, emails, checked, onToggle, onOpenEmail, wide, children }: SuggestionCardProps) {
  const [open, setOpen] = useState(false);
  const count = emails.length;
  const inputId = `cleanup-check-${suggestion.id}`;

  return (
    <article
      className={cn(
        "overflow-hidden rounded-3xl border bg-card shadow-soft transition-colors",
        checked && count > 0 && "border-primary bg-secondary",
        wide && "lg:col-span-2",
      )}
      aria-label={suggestion.title}
      data-testid={`cleanup-${suggestion.id}`}
    >
      <div className="p-5 sm:p-6">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
          <Checkbox id={inputId} className="mt-1" checked={checked && count > 0} disabled={count === 0} onCheckedChange={onToggle} aria-label={`Select: ${suggestion.title}`} />
          <div className="min-w-0">
            <h3 className="text-base font-semibold tracking-tight">
              <label htmlFor={inputId}>{suggestion.title}</label>
            </h3>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{suggestion.description}</p>
            <p className="mt-2 text-sm leading-6">
              <span className="font-medium">Why:</span> {suggestion.reason}
            </p>
          </div>
        </div>
        {children}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <p role="status">
            <span className="font-display text-3xl font-bold tabular-nums tracking-tight">{count}</span>{" "}
            <span className="text-sm text-muted-foreground">{noun(count)}</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              {suggestion.action === "archive" ? <Archive className="h-3.5 w-3.5" aria-hidden="true" /> : <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
              {suggestion.action === "archive" ? "Kept in the archive" : `Frees ${formatSize(suggestion.savingsKb)}`}
            </span>
          </p>
          {count === 0 ? (
            <p className="text-sm text-muted-foreground">{children ? "Choose one or more senders." : "Nothing to clean here."}</p>
          ) : (
            <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setOpen(!open)} aria-expanded={open}>
              {open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
              {open ? "Hide preview" : "Preview"}
            </Button>
          )}
        </div>
      </div>
      {open && count > 0 && (
        <div className="border-t bg-card">
          <ul>
            {emails.slice(0, PREVIEW_COUNT).map((email) => (
              <EmailRow key={email.id} email={email} onOpen={onOpenEmail} showSnippet={false} />
            ))}
          </ul>
          {count > PREVIEW_COUNT && <p className="border-t px-5 py-2.5 text-xs text-muted-foreground">and {count - PREVIEW_COUNT} more</p>}
        </div>
      )}
    </article>
  );
}

interface FocusCleanProps {
  /** Emails still to review, oldest first. */
  queue: EmailMessage[];
  total: number;
  onClose: () => void;
  onKeep: (id: string) => void;
  onArchive: (id: string) => void;
  onTrash: (id: string) => void;
}

function FocusClean({ queue, total, onClose, onKeep, onArchive, onTrash }: FocusCleanProps) {
  const [tally, setTally] = useState({ kept: 0, archived: 0, trashed: 0 });
  const current = queue[0];
  const done = tally.kept + tally.archived + tally.trashed;

  const act = (kind: keyof typeof tally) => {
    if (!current) return;
    setTally((value) => ({ ...value, [kind]: value[kind] + 1 }));
    if (kind === "kept") onKeep(current.id);
    else if (kind === "archived") onArchive(current.id);
    else onTrash(current.id);
  };
  const actRef = useRef(act);
  actRef.current = act;
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "k") actRef.current("kept");
      else if (key === "a") actRef.current("archived");
      else if (key === "t") actRef.current("trashed");
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl" data-testid="focus-clean">
        <DialogHeader>
          <DialogTitle>Focus Clean</DialogTitle>
          <DialogDescription>One email at a time. Press K to keep, A to archive, T to move to trash.</DialogDescription>
        </DialogHeader>
        <div>
          <div className="flex items-center justify-between text-xs text-muted-foreground" role="status">
            <span>{Math.min(done + (current ? 1 : 0), total)} of {total}</span>
            <span>{tally.kept} kept · {tally.archived} archived · {tally.trashed} trashed</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${total === 0 ? 100 : (done / total) * 100}%` }} />
          </div>
        </div>
        {current ? (
          <>
            <AnimatePresence mode="wait">
              <motion.article
                key={current.id}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.18 }}
                className="rounded-2xl border bg-secondary p-5"
                aria-label="Email to review"
              >
                <p className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-semibold">{current.sender}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{current.receivedAt}</span>
                </p>
                <h3 className="mt-2 text-lg font-semibold leading-snug tracking-tight">{current.subject}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{current.snippet}</p>
                <p className="mt-3 flex flex-wrap gap-1.5">
                  <Tag>{categoryLabels[current.category]}</Tag>
                  <Tag>{current.unread ? "Unread" : "Read"}</Tag>
                  <Tag>{formatSize(emailSizeKb(current))}</Tag>
                </p>
              </motion.article>
            </AnimatePresence>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" className="h-12 rounded-xl" onClick={() => act("kept")}>
                Keep <kbd className="ml-1 rounded border px-1 text-[10px]">K</kbd>
              </Button>
              <Button variant="outline" className="h-12 rounded-xl" onClick={() => act("archived")}>
                <Archive aria-hidden="true" />
                Archive <kbd className="ml-1 rounded border px-1 text-[10px]">A</kbd>
              </Button>
              <Button variant="outline" className="h-12 rounded-xl text-destructive hover:text-destructive" onClick={() => act("trashed")}>
                <Trash2 aria-hidden="true" />
                Move to trash <kbd className="ml-1 rounded border px-1 text-[10px]">T</kbd>
              </Button>
            </div>
          </>
        ) : (
          <div className="py-6 text-center">
            <p className="font-display text-2xl font-bold tracking-tight">You reviewed all {total}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {tally.kept} kept, {tally.archived} archived and {tally.trashed} moved to trash. Trashed emails can be restored from Trash.
            </p>
            <Button className="mt-5 rounded-xl" onClick={onClose}>Done</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
