import { useMemo, useState, type CSSProperties } from "react";
import { ArrowLeft, CheckCircle2, RotateCcw, X } from "lucide-react";

import { AppSidebar, type PageView } from "@/components/email-cleaner/app-sidebar";
import { DashboardView, GroupView } from "@/components/email-cleaner/dashboard-view";
import { EmailDetail } from "@/components/email-cleaner/email-detail";
import { JobsView } from "@/components/email-cleaner/jobs-view";
import { PromotionsView } from "@/components/email-cleaner/promotions-view";
import { SpamView } from "@/components/email-cleaner/spam-view";
import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { categoryLabels, sampleEmails, type EmailCategory, type EmailMessage, type EmailProvider } from "@/lib/email-data";
import {
  applyAdvertisementSorting,
  clearSpam,
  looksLikeAdvertisement,
  moveToCategory,
  setPromotionKept,
} from "@/lib/email-logic";

const accountByProvider: Record<EmailProvider, string> = {
  Gmail: "alex.morgan@gmail.com",
  Outlook: "alex.morgan@outlook.com",
  "Yahoo Mail": "alex.morgan@yahoo.com",
};

interface WorkspaceProps {
  provider: EmailProvider;
  view: PageView;
  onDisconnect: () => void;
}

export function Workspace({ provider, view, onDisconnect }: WorkspaceProps) {
  // Stored emails never carry the automatic advertisement sorting; it is applied on top.
  const [storedEmails, setStoredEmails] = useState<EmailMessage[]>(sampleEmails);
  const [autoSortAds, setAutoSortAds] = useState(false);
  const [groupedByCompany, setGroupedByCompany] = useState(false);
  const [openEmailId, setOpenEmailId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const emails = useMemo(() => applyAdvertisementSorting(storedEmails, autoSortAds), [storedEmails, autoSortAds]);
  const detectedAdCount = useMemo(() => storedEmails.filter(looksLikeAdvertisement).length, [storedEmails]);
  const unsortedAdCount = useMemo(
    () => storedEmails.filter((email) => email.category !== "promotions" && looksLikeAdvertisement(email)).length,
    [storedEmails],
  );
  const openEmail = emails.find((email) => email.id === openEmailId) ?? null;

  const openEmailById = (id: string) => {
    setOpenEmailId(id);
    setStoredEmails((current) => current.map((email) => (email.id === id ? { ...email, unread: false } : email)));
  };

  const move = (email: EmailMessage, category: EmailCategory) => {
    if (category === email.category) return;
    setStoredEmails((current) => moveToCategory(current, new Set([email.id]), category));
    setNotice(`${email.sender} was moved to ${categoryLabels[category]}.`);
  };

  const toggleKept = (email: EmailMessage) => {
    const nextKept = !email.kept;
    setStoredEmails((current) =>
      // An advertisement sorted in from elsewhere becomes a real promotion once it is kept.
      setPromotionKept(
        current.map((item) => (item.id === email.id ? { ...item, category: "promotions" } : item)),
        email.id,
        nextKept,
      ),
    );
    setNotice(nextKept ? `${email.sender} will stay in your kept promotions.` : `${email.sender} is no longer marked as kept.`);
  };

  const toggleNeedsReply = (email: EmailMessage) => {
    setStoredEmails((current) =>
      current.map((item) => (item.id === email.id ? { ...item, needsReply: !email.needsReply } : item)),
    );
    setNotice(email.needsReply ? `${email.sender} was marked as replied.` : `${email.sender} was added to Needs reply.`);
  };

  const toggleUrgent = (email: EmailMessage) => {
    setStoredEmails((current) =>
      current.map((item) => (item.id === email.id ? { ...item, urgent: !email.urgent } : item)),
    );
    setNotice(email.urgent ? `${email.sender} is no longer marked as urgent.` : `${email.sender} was marked as urgent.`);
  };

  const markNotAdvertisement = (email: EmailMessage) => {
    setStoredEmails((current) =>
      current.map((item) => (item.id === email.id ? { ...item, notAdvertisement: true } : item)),
    );
    setNotice(`${email.sender} will no longer be sorted as an advertisement.`);
  };

  const changeAutoSort = (enabled: boolean) => {
    setAutoSortAds(enabled);
    setNotice(
      enabled
        ? `Automatic sorting is on. ${detectedAdCount} ${detectedAdCount === 1 ? "advertisement was" : "advertisements were"} sorted into Promotions.`
        : "Automatic sorting is off. Emails are back where they arrived.",
    );
  };

  const discardDraft = (email: EmailMessage) => {
    setOpenEmailId(null);
    setStoredEmails((current) => current.filter((item) => item.id !== email.id));
    setNotice(`Your draft to ${email.sender} was discarded.`);
  };

  const confirmClearSpam = () => {
    const count = emails.filter((email) => email.category === "spam").length;
    setStoredEmails((current) => clearSpam(current));
    setNotice(`${count} spam ${count === 1 ? "email" : "emails"} cleared. Your other emails are unchanged.`);
  };

  const resetSample = () => {
    setStoredEmails(sampleEmails);
    setAutoSortAds(false);
    setGroupedByCompany(false);
    setOpenEmailId(null);
    setNotice("The sample inbox has been restored.");
  };

  return (
    <SidebarProvider style={{ "--sidebar-width": "21rem" } as CSSProperties}>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar
          view={view}
          emails={emails}
          account={accountByProvider[provider]}
          providerName={provider}
          openEmailId={openEmailId}
          onOpenEmail={openEmailById}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 border-b bg-card px-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <SidebarTrigger aria-label="Toggle email sidebar" />
              <span className="truncate rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">Sample inbox</span>
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Button variant="ghost" size="sm" onClick={resetSample} aria-label="Reset sample">
                <RotateCcw aria-hidden="true" />
                <span className="hidden sm:inline">Reset sample</span>
              </Button>
              <Button variant="outline" size="sm" onClick={onDisconnect} aria-label="Disconnect">
                <ArrowLeft aria-hidden="true" />
                <span className="hidden sm:inline">Disconnect</span>
              </Button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
            {notice && (
              <div className="mb-5 flex items-start justify-between gap-4 rounded-md border bg-card px-4 py-3 text-sm" role="status">
                <div className="flex gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  <span>{notice}</span>
                </div>
                <button type="button" onClick={() => setNotice("")} className="text-muted-foreground hover:text-foreground" aria-label="Dismiss notification">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {view === "dashboard" && (
              <DashboardView emails={emails} autoSortAds={autoSortAds} unsortedAdCount={unsortedAdCount} onOpenEmail={openEmailById} />
            )}
            {(view === "urgent" || view === "work" || view === "needsReply" || view === "drafts") && (
              <GroupView group={view} emails={emails} onOpenEmail={openEmailById} />
            )}
            {view === "jobs" && <JobsView emails={emails} onOpenEmail={openEmailById} />}
            {view === "promotions" && (
              <PromotionsView
                emails={emails}
                autoSortAds={autoSortAds}
                detectedAdCount={detectedAdCount}
                unsortedAdCount={unsortedAdCount}
                groupedByCompany={groupedByCompany}
                onGroupedByCompanyChange={setGroupedByCompany}
                onAutoSortChange={changeAutoSort}
                onOpenEmail={openEmailById}
                onToggleKept={toggleKept}
                onNotAdvertisement={markNotAdvertisement}
              />
            )}
            {view === "spam" && (
              <SpamView emails={emails} onOpenEmail={openEmailById} onNotSpam={(email) => move(email, "other")} onClearSpam={confirmClearSpam} />
            )}

            <p className="mt-6 text-xs text-muted-foreground">Sample data · All actions in this demo are simulated.</p>
          </main>
        </div>
      </div>

      <EmailDetail
        email={openEmail}
        onClose={() => setOpenEmailId(null)}
        onMove={move}
        onToggleNeedsReply={toggleNeedsReply}
        onToggleKept={toggleKept}
        onDiscardDraft={discardDraft}
        onToggleUrgent={toggleUrgent}
      />
    </SidebarProvider>
  );
}
