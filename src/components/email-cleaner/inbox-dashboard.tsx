import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Inbox,
  ListFilter,
  Mail,
  RotateCcw,
  Search,
  ShieldAlert,
  Star,
  Tag,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";

import { EmailList } from "@/components/email-cleaner/email-list";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { sampleEmails, type EmailCategory, type EmailMessage, type EmailProvider } from "@/lib/email-data";
import { clearSpam, setPromotionKept } from "@/lib/email-logic";
import { cn } from "@/lib/utils";

type InboxView = "all" | EmailCategory;

const navItems: { id: InboxView; label: string; icon: LucideIcon }[] = [
  { id: "all", label: "All emails", icon: Inbox },
  { id: "priority", label: "Priority", icon: Star },
  { id: "promotions", label: "Promotions", icon: Tag },
  { id: "spam", label: "Spam", icon: ShieldAlert },
];

const pageCopy: Record<InboxView, { title: string; description: string }> = {
  all: {
    title: "Review your inbox",
    description: "Sort what matters, keep useful offers, and clear unwanted email.",
  },
  priority: {
    title: "Priority",
    description: "Messages from people, bookings, bills, and account updates that need your attention.",
  },
  promotions: {
    title: "Promotions",
    description: "Mark useful offers and newsletters as kept so you can find them easily.",
  },
  spam: {
    title: "Spam",
    description: "Review suspicious or unwanted emails before clearing them.",
  },
};

const accountByProvider: Record<EmailProvider, string> = {
  Gmail: "alex.morgan@gmail.com",
  Outlook: "alex.morgan@outlook.com",
  "Yahoo Mail": "alex.morgan@yahoo.com",
};

interface InboxDashboardProps {
  provider: EmailProvider;
  onDisconnect: () => void;
}

export function InboxDashboard({ provider, onDisconnect }: InboxDashboardProps) {
  const [emails, setEmails] = useState<EmailMessage[]>(sampleEmails);
  const [view, setView] = useState<InboxView>("all");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const counts = useMemo(
    () => ({
      all: emails.length,
      priority: emails.filter((email) => email.category === "priority").length,
      promotions: emails.filter((email) => email.category === "promotions").length,
      spam: emails.filter((email) => email.category === "spam").length,
    }),
    [emails],
  );

  const visibleEmails = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return emails.filter((email) => {
      const inView = view === "all" || email.category === view;
      const matchesQuery =
        !normalizedQuery ||
        email.sender.toLowerCase().includes(normalizedQuery) ||
        email.subject.toLowerCase().includes(normalizedQuery) ||
        email.snippet.toLowerCase().includes(normalizedQuery);
      return inView && matchesQuery;
    });
  }, [emails, query, view]);

  const changeView = (nextView: InboxView) => {
    setView(nextView);
    setSelectedIds(new Set());
    setNotice("");
  };

  const updateQuery = (value: string) => {
    setQuery(value);
    setSelectedIds(new Set());
  };

  const toggleOne = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    const allSelected = visibleEmails.length > 0 && visibleEmails.every((email) => selectedIds.has(email.id));
    setSelectedIds(allSelected ? new Set() : new Set(visibleEmails.map((email) => email.id)));
  };

  const toggleKept = (email: EmailMessage) => {
    const nextKept = !email.kept;
    setEmails((current) => setPromotionKept(current, email.id, nextKept));
    setNotice(nextKept ? `${email.sender} will stay in your kept promotions.` : `${email.sender} is no longer marked as kept.`);
  };

  const moveToPriority = (ids: Set<string>, message?: string) => {
    setEmails((current) =>
      current.map((email) =>
        ids.has(email.id) ? { ...email, category: "priority", kept: false } : email,
      ),
    );
    setSelectedIds(new Set());
    setNotice(message ?? `${ids.size} ${ids.size === 1 ? "email" : "emails"} moved to priority.`);
  };

  const markSelectedAsSpam = () => {
    const count = selectedIds.size;
    setEmails((current) =>
      current.map((email) =>
        selectedIds.has(email.id) ? { ...email, category: "spam", kept: false } : email,
      ),
    );
    setSelectedIds(new Set());
    setNotice(`${count} ${count === 1 ? "email" : "emails"} moved to spam.`);
  };

  const confirmClearSpam = () => {
    const count = counts.spam;
    setEmails((current) => clearSpam(current));
    setSelectedIds(new Set());
    setClearDialogOpen(false);
    setNotice(`${count} spam ${count === 1 ? "email" : "emails"} cleared. Your priority emails and promotions are unchanged.`);
  };

  const resetSample = () => {
    setEmails(sampleEmails.map((email) => ({ ...email })));
    setView("all");
    setQuery("");
    setSelectedIds(new Set());
    setNotice("The sample inbox has been restored.");
  };

  const copy = pageCopy[view];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 font-semibold tracking-tight">
            <Mail className="h-5 w-5" aria-hidden="true" />
            <span>EmailCleaner</span>
            <span className="ml-2 hidden rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground sm:inline">Sample inbox</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Button variant="ghost" size="sm" onClick={resetSample}>
              <RotateCcw aria-hidden="true" />
              <span className="hidden sm:inline">Reset sample</span>
            </Button>
            <Button variant="outline" size="sm" onClick={onDisconnect}>
              <ArrowLeft aria-hidden="true" />
              <span className="hidden sm:inline">Disconnect</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        <aside className="hidden w-60 shrink-0 border-r bg-card lg:block">
          <div className="flex min-h-[calc(100vh-4rem)] flex-col justify-between p-4">
            <Navigation view={view} counts={counts} onChange={changeView} />
            <div className="border-t pt-4">
              <p className="text-xs font-medium">{provider}</p>
              <p className="mt-1 truncate text-xs text-muted-foreground">{accountByProvider[provider]}</p>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">Connected for this demo. No real email is accessed.</p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="border-b bg-card px-4 py-2 lg:hidden">
            <Navigation view={view} counts={counts} onChange={changeView} mobile />
          </div>

          <div className="p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">{copy.title}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{copy.description}</p>
              </div>
              {view === "spam" && counts.spam > 0 && (
                <Button variant="destructive" onClick={() => setClearDialogOpen(true)}>
                  <Trash2 aria-hidden="true" />
                  Clear {counts.spam} spam {counts.spam === 1 ? "email" : "emails"}
                </Button>
              )}
            </div>

            {notice && (
              <div className="mt-5 flex items-start justify-between gap-4 rounded-md border bg-card px-4 py-3 text-sm" role="status">
                <div className="flex gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  <span>{notice}</span>
                </div>
                <button type="button" onClick={() => setNotice("")} className="text-muted-foreground hover:text-foreground" aria-label="Dismiss notification">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {view === "all" && (
              <section className="mt-6 rounded-lg border bg-card p-5" aria-label="Cleanup summary">
                <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                  <div className="flex gap-3">
                    <ListFilter className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <div>
                      <h2 className="text-sm font-medium">Your review is ready</h2>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {counts.priority} priority, {counts.promotions} promotions, and {counts.spam} spam {counts.spam === 1 ? "email" : "emails"} in this sample.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => changeView("promotions")}>Review promotions</Button>
                    <Button size="sm" onClick={() => changeView("spam")}>
                      Review spam
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </section>
            )}

            {view === "promotions" && (
              <div className="mt-6 rounded-md border bg-card px-4 py-3 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{emails.filter((email) => email.category === "promotions" && email.kept).length} kept.</span> Kept promotions are clearly marked and stay in your inbox during spam cleanup.
              </div>
            )}

            <section className="mt-6 overflow-hidden rounded-lg border bg-card" aria-label="Email list">
              <div className="border-b p-4 sm:p-5">
                <div className="relative max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    value={query}
                    onChange={(event) => updateQuery(event.target.value)}
                    placeholder="Search sender or subject"
                    aria-label="Search emails"
                    className="pl-9"
                  />
                </div>
              </div>

              {selectedIds.size > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-b bg-secondary px-4 py-3 sm:px-5">
                  <span className="mr-2 text-sm font-medium">{selectedIds.size} selected</span>
                  <Button variant="outline" size="sm" onClick={() => moveToPriority(selectedIds)}>
                    <Star aria-hidden="true" />
                    Move to priority
                  </Button>
                  <Button variant="outline" size="sm" onClick={markSelectedAsSpam}>
                    <ShieldAlert aria-hidden="true" />
                    Move to spam
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>Deselect</Button>
                </div>
              )}

              <EmailList
                emails={visibleEmails}
                selectedIds={selectedIds}
                searchActive={query.trim().length > 0}
                onToggleAll={toggleAll}
                onToggleOne={toggleOne}
                onToggleKept={toggleKept}
                onNotSpam={(email) => moveToPriority(new Set([email.id]), `${email.sender} was moved to priority.`)}
                onClearSearch={() => updateQuery("")}
              />
            </section>

            <p className="mt-4 text-xs text-muted-foreground">Sample data · All actions in this demo are simulated.</p>
          </div>
        </main>
      </div>

      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear {counts.spam} spam {counts.spam === 1 ? "email" : "emails"}?</DialogTitle>
            <DialogDescription>
              These sample emails will be removed from the inbox. Priority emails and all promotions, including those you’ve kept, won’t be affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClearDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmClearSpam}>
              <Trash2 aria-hidden="true" />
              Clear spam
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface NavigationProps {
  view: InboxView;
  counts: Record<InboxView, number>;
  onChange: (view: InboxView) => void;
  mobile?: boolean;
}

function Navigation({ view, counts, onChange, mobile = false }: NavigationProps) {
  return (
    <nav className={cn(mobile ? "flex gap-1 overflow-x-auto" : "space-y-1")} aria-label="Inbox categories">
      {navItems.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          aria-current={view === item.id ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-md text-sm font-medium transition-colors",
            mobile ? "shrink-0 px-3 py-2" : "w-full px-3 py-2.5",
            view === item.id ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          <item.icon className="h-4 w-4" aria-hidden="true" />
          <span>{item.label}</span>
          <span className={cn("text-xs tabular-nums", mobile ? "ml-1" : "ml-auto")}>{counts[item.id]}</span>
        </button>
      ))}
    </nav>
  );
}
