import { useMemo, useState, type CSSProperties } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, RotateCcw, Undo2, X } from "lucide-react";

import { AccountSwitcher } from "@/components/email-cleaner/account-switcher";
import { AppSidebar, type PageView } from "@/components/email-cleaner/app-sidebar";
import { AssistantView } from "@/components/email-cleaner/assistant-view";
import { AutomationsView } from "@/components/email-cleaner/automations-view";
import { CleanupView } from "@/components/email-cleaner/cleanup-view";
import { DashboardView, GroupView } from "@/components/email-cleaner/dashboard-view";
import { EmailDetail } from "@/components/email-cleaner/email-detail";
import { InsightsView } from "@/components/email-cleaner/insights-view";
import { JobsView } from "@/components/email-cleaner/jobs-view";
import { OverviewSection } from "@/components/email-cleaner/overview-section";
import { PromotionsView } from "@/components/email-cleaner/promotions-view";
import { SettingsView } from "@/components/email-cleaner/settings-view";
import { SmartInboxView } from "@/components/email-cleaner/smart-inbox-view";
import { SpamView } from "@/components/email-cleaner/spam-view";
import { SubscriptionsView } from "@/components/email-cleaner/subscriptions-view";
import { TrashView } from "@/components/email-cleaner/trash-view";
import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import {
  categoryLabels,
  PRIMARY_ACCOUNT_ID,
  sampleEmailsForAccount,
  type EmailAccount,
  type EmailCategory,
  type EmailMessage,
  type EmailProvider,
} from "@/lib/email-data";
import { applyAutomations, defaultRules, type AutomationRule } from "@/lib/automation-logic";
import { paidSubscriptionsOf } from "@/lib/paid-subscriptions";
import type { IndexSearch } from "@/routes/index";
import {
  ALL_ACCOUNTS,
  applyAdvertisementSorting,
  deleteFromTrash,
  emailsForAccount,
  isJobAlert,
  looksLikeAdvertisement,
  moveToCategory,
  setPromotionKept,
  setTrashed,
} from "@/lib/email-logic";

const accountByProvider: Record<EmailProvider, string> = {
  Gmail: "alex.morgan@gmail.com",
  Outlook: "alex.morgan@outlook.com",
  "Yahoo Mail": "alex.morgan@yahoo.com",
};

const count = (n: number, noun = "email") => `${n} ${n === 1 ? noun : `${noun}s`}`;

interface WorkspaceProps {
  provider: EmailProvider;
  view: PageView;
  /** The route's search params: Smart Inbox filters and a question for the assistant. */
  search: IndexSearch;
  onDisconnect: () => void;
}

export function Workspace({ provider, view, search, onDisconnect }: WorkspaceProps) {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<EmailAccount[]>([
    { id: PRIMARY_ACCOUNT_ID, provider, address: accountByProvider[provider] },
  ]);
  const [activeAccountId, setActiveAccountId] = useState<string>(PRIMARY_ACCOUNT_ID);
  // Stored emails cover every account and the trash, and never carry automatic advertisement sorting.
  const [storedEmails, setStoredEmails] = useState<EmailMessage[]>(() => sampleEmailsForAccount(PRIMARY_ACCOUNT_ID));
  const [autoSortAds, setAutoSortAds] = useState(false);
  const [groupedByCompany, setGroupedByCompany] = useState(false);
  const [openEmailId, setOpenEmailId] = useState<string | null>(null);
  const [rules, setRules] = useState<AutomationRule[]>(defaultRules);
  const [unsubscribed, setUnsubscribed] = useState<Set<string>>(new Set());
  const [aiConsent, setAiConsent] = useState(false);
  const [autoDeleteAlerts, setAutoDeleteAlerts] = useState(false);
  const [remindersOff, setRemindersOff] = useState<Set<string>>(new Set());
  const [notice, setNoticeText] = useState("");
  // The stored emails as they were before the last undoable action.
  const [undoSnapshot, setUndoSnapshot] = useState<EmailMessage[] | null>(null);
  const setNotice = (message: string, snapshot: EmailMessage[] | null = null) => {
    setNoticeText(message);
    setUndoSnapshot(snapshot);
  };

  const inAccount = useMemo(() => emailsForAccount(storedEmails, activeAccountId), [storedEmails, activeAccountId]);
  const active = useMemo(() => inAccount.filter((email) => !email.trashed), [inAccount]);
  const trashedEmails = useMemo(() => inAccount.filter((email) => email.trashed), [inAccount]);
  // Advertisement sorting and automation rules are applied on the way out, never stored.
  const processed = useMemo(
    () => applyAutomations(applyAdvertisementSorting(active, autoSortAds), rules),
    [active, autoSortAds, rules],
  );
  const emails = useMemo(() => processed.filter((email) => !email.archived), [processed]);
  const archivedEmails = useMemo(() => processed.filter((email) => email.archived), [processed]);
  const detectedAdCount = useMemo(() => active.filter(looksLikeAdvertisement).length, [active]);
  const unsortedAdCount = useMemo(
    () => active.filter((email) => email.category !== "promotions" && looksLikeAdvertisement(email)).length,
    [active],
  );
  const openEmail = processed.find((email) => email.id === openEmailId) ?? trashedEmails.find((email) => email.id === openEmailId) ?? null;

  const combined = activeAccountId === ALL_ACCOUNTS && accounts.length > 1;
  const accountNames = useMemo(() => new Map(accounts.map((account) => [account.id, account.address])), [accounts]);
  const accountLabel = accounts.find((account) => account.id === activeAccountId)?.address ?? "All accounts";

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

  const closeIfOpen = (ids: string[]) => {
    if (openEmailId && ids.includes(openEmailId)) setOpenEmailId(null);
  };

  const trash = (ids: string[]) => {
    if (ids.length === 0) return;
    closeIfOpen(ids);
    setStoredEmails((current) => setTrashed(current, new Set(ids), true));
    setNotice(`${count(ids.length)} moved to trash.`, storedEmails);
  };

  const archive = (ids: string[]) => {
    if (ids.length === 0) return;
    closeIfOpen(ids);
    const chosen = new Set(ids);
    setStoredEmails((current) => current.map((email) => (chosen.has(email.id) ? { ...email, archived: true } : email)));
    setNotice(`${count(ids.length)} archived. Find them in Smart Inbox under Archived.`, storedEmails);
  };

  const unarchive = (ids: string[]) => {
    const byRule = archivedEmails.filter((email) => ids.includes(email.id) && email.archivedBy).length;
    const chosen = new Set(ids);
    setStoredEmails((current) => current.map((email) => (chosen.has(email.id) ? { ...email, archived: false } : email)));
    setNotice(
      byRule > 0
        ? `${count(ids.length - byRule)} moved back to the inbox. ${count(byRule)} archived by a rule will stay until that rule is switched off.`
        : `${count(ids.length)} moved back to the inbox.`,
    );
  };

  const setUnread = (ids: string[], unread: boolean) => {
    const chosen = new Set(ids);
    setStoredEmails((current) => current.map((email) => (chosen.has(email.id) ? { ...email, unread } : email)));
    setNotice(`${count(ids.length)} marked as ${unread ? "unread" : "read"}.`);
  };

  // Turning this on clears the alerts already here; alerts in accounts added later go to trash as they load.
  const changeAutoDeleteAlerts = (enabled: boolean) => {
    setAutoDeleteAlerts(enabled);
    if (!enabled) return setNotice("Job alerts will stay in your inbox from now on.");
    const ids = new Set(storedEmails.filter((email) => !email.trashed && isJobAlert(email)).map((email) => email.id));
    setStoredEmails((current) => setTrashed(current, ids, true));
    setNotice(`Job alerts are now deleted automatically. ${count(ids.size, "alert")} moved to trash.`, storedEmails);
  };

  const setReminder = (service: string, on: boolean) => {
    setRemindersOff((current) => {
      const next = new Set(current);
      if (on) next.delete(service);
      else next.add(service);
      return next;
    });
    setNotice(on ? `You will be reminded before ${service} payments.` : `Payment reminders for ${service} are off.`);
  };

  const undo = () => {
    if (!undoSnapshot) return;
    setStoredEmails(undoSnapshot);
    setNotice("Undone. Your emails are back where they were.");
  };

  const setSubscribed = (sender: string, subscribed: boolean) => {
    setUnsubscribed((current) => {
      const next = new Set(current);
      if (subscribed) next.delete(sender);
      else next.add(sender);
      return next;
    });
    setNotice(subscribed ? `Resubscribed to ${sender}.` : `Unsubscribed from ${sender} (simulated). Its existing emails are still here.`);
  };

  const removeAccount = (id: string) => {
    if (accounts.length <= 1) return onDisconnect();
    const removed = accounts.find((account) => account.id === id);
    setAccounts((current) => current.filter((account) => account.id !== id));
    setStoredEmails((current) => current.filter((email) => email.accountId !== id));
    if (activeAccountId === id) setActiveAccountId(accounts.find((account) => account.id !== id)?.id ?? PRIMARY_ACCOUNT_ID);
    setOpenEmailId(null);
    setNotice(`${removed?.address ?? "The account"} was disconnected and its emails were removed.`);
  };

  const restore = (ids: string[]) => {
    if (ids.length === 0) return;
    closeIfOpen(ids);
    setStoredEmails((current) => setTrashed(current, new Set(ids), false));
    setNotice(`${count(ids.length)} restored.`);
  };

  const deleteForever = (ids: string[]) => {
    if (ids.length === 0) return;
    closeIfOpen(ids);
    setStoredEmails((current) => deleteFromTrash(current, new Set(ids)));
    setNotice(`${count(ids.length)} deleted forever.`);
  };

  const confirmClearSpam = () => {
    const ids = new Set(emails.filter((email) => email.category === "spam").map((email) => email.id));
    setStoredEmails((current) => current.filter((email) => !ids.has(email.id)));
    setNotice(`${count(ids.size, "spam email")} cleared. Your other emails are unchanged.`);
  };

  const addAccount = (accountProvider: EmailProvider, address: string) => {
    if (accounts.some((account) => account.address.toLowerCase() === address.toLowerCase())) {
      return "This account is already connected.";
    }
    const id = `account-${Date.now()}`;
    setAccounts((current) => [...current, { id, provider: accountProvider, address }]);
    const loaded = sampleEmailsForAccount(id).map((email) => (autoDeleteAlerts && isJobAlert(email) ? { ...email, trashed: true } : email));
    setStoredEmails((current) => [...current, ...loaded]);
    setActiveAccountId(id);
    setNotice(`Signed in to ${address}. Choose “All accounts” to see every inbox together.`);
    return null;
  };

  const changeAccount = (accountId: string) => {
    setActiveAccountId(accountId);
    setNotice("");
  };

  const resetSample = () => {
    setStoredEmails(accounts.flatMap((account) => sampleEmailsForAccount(account.id)));
    setAutoSortAds(false);
    setGroupedByCompany(false);
    setRules(defaultRules);
    setUnsubscribed(new Set());
    setAiConsent(false);
    setAutoDeleteAlerts(false);
    setRemindersOff(new Set());
    setOpenEmailId(null);
    setNotice("The sample inbox has been restored.");
  };

  return (
    <SidebarProvider style={{ "--sidebar-width": "21rem" } as CSSProperties}>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar
          view={view}
          emails={emails}
          trashCount={trashedEmails.length}
          accountLabel={accountLabel}
          accountNames={combined ? accountNames : null}
          openEmailId={openEmailId}
          onOpenEmail={openEmailById}
          onTrash={trash}
          paymentsDue={paidSubscriptionsOf(emails).filter((item) => item.dueSoon && !remindersOff.has(item.service)).length}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b bg-card px-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <SidebarTrigger className="shrink-0" aria-label="Toggle email sidebar" />
              <AccountSwitcher accounts={accounts} activeAccountId={activeAccountId} onChange={changeAccount} onAdd={addAccount} />
              <span className="hidden shrink-0 rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground md:inline">Demo mode</span>
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Button variant="ghost" size="sm" onClick={resetSample} aria-label="Reset sample">
                <RotateCcw aria-hidden="true" />
                <span className="hidden lg:inline">Reset sample</span>
              </Button>
              <Button variant="outline" size="sm" onClick={onDisconnect} aria-label="Disconnect">
                <ArrowLeft aria-hidden="true" />
                <span className="hidden lg:inline">Disconnect</span>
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
                {undoSnapshot && (
                  <Button variant="outline" size="sm" className="-my-1 ml-auto shrink-0" onClick={undo}>
                    <Undo2 aria-hidden="true" />
                    Undo
                  </Button>
                )}
                <button type="button" onClick={() => setNotice("")} className="text-muted-foreground hover:text-foreground" aria-label="Dismiss notification">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {view === "dashboard" && (
              <DashboardView
                emails={emails}
                autoSortAds={autoSortAds}
                unsortedAdCount={unsortedAdCount}
                trashCount={trashedEmails.length}
                onOpenEmail={openEmailById}
                onTrash={trash}
                overview={<OverviewSection emails={emails} unsubscribed={unsubscribed} />}
              />
            )}
            {(view === "urgent" || view === "work" || view === "needsReply" || view === "drafts") && (
              <GroupView group={view} emails={emails} onOpenEmail={openEmailById} onTrash={trash} />
            )}
            {view === "assistant" && (
              <AssistantView
                emails={emails}
                onOpenEmail={openEmailById}
                onTrash={trash}
                aiConsent={aiConsent}
                onAllowAi={() => setAiConsent(true)}
                initialQuestion={search.ask ?? ""}
                onInitialQuestionUsed={() => void navigate({ to: "/", search: { view: "assistant" }, replace: true })}
              />
            )}
            {view === "inbox" && (
              <SmartInboxView
                emails={emails}
                archivedEmails={archivedEmails}
                search={search}
                onOpenEmail={openEmailById}
                onTrash={trash}
                onArchive={archive}
                onUnarchive={unarchive}
                onSetUnread={setUnread}
              />
            )}
            {view === "cleanup" && <CleanupView emails={emails} onOpenEmail={openEmailById} onTrash={trash} onArchive={archive} />}
            {view === "subscriptions" && (
              <SubscriptionsView
                emails={emails}
                unsubscribed={unsubscribed}
                onSetSubscribed={setSubscribed}
                onTrash={trash}
                onArchive={archive}
                onOpenEmail={openEmailById}
                remindersOff={remindersOff}
                onSetReminder={setReminder}
              />
            )}
            {view === "insights" && (
              <InsightsView
                emails={emails}
                trashedEmails={trashedEmails}
                archivedCount={inAccount.filter((email) => email.archived && !email.trashed).length}
                unsubscribed={unsubscribed}
              />
            )}
            {view === "automations" && (
              <AutomationsView
                rules={rules}
                emails={processed}
                onChange={(next, message) => {
                  setRules(next);
                  setNotice(message);
                }}
              />
            )}
            {view === "settings" && (
              <SettingsView
                accounts={accounts}
                aiConsent={aiConsent}
                onAiConsentChange={(allowed) => {
                  setAiConsent(allowed);
                  setNotice(allowed ? "The AI Assistant may now read email details." : "The AI Assistant can no longer read email details.");
                }}
                onRemoveAccount={removeAccount}
                onDeleteData={resetSample}
              />
            )}
            {view === "jobs" && (
              <JobsView
                emails={emails}
                onOpenEmail={openEmailById}
                onTrash={trash}
                autoDeleteAlerts={autoDeleteAlerts}
                onAutoDeleteAlertsChange={changeAutoDeleteAlerts}
              />
            )}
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
                onTrash={trash}
              />
            )}
            {view === "spam" && (
              <SpamView emails={emails} onOpenEmail={openEmailById} onNotSpam={(email) => move(email, "other")} onClearSpam={confirmClearSpam} onTrash={trash} />
            )}
            {view === "trash" && (
              <TrashView emails={trashedEmails} onOpenEmail={openEmailById} onRestore={restore} onDeleteForever={deleteForever} />
            )}

            <p className="mt-6 text-xs text-muted-foreground">Sample data · All actions in this demo are simulated.</p>
          </main>
        </div>
      </div>

      <EmailDetail
        email={openEmail}
        accountLabel={combined && openEmail ? (accountNames.get(openEmail.accountId) ?? null) : null}
        onClose={() => setOpenEmailId(null)}
        onMove={move}
        onToggleNeedsReply={toggleNeedsReply}
        onToggleKept={toggleKept}
        onToggleUrgent={toggleUrgent}
        onTrash={trash}
        onRestore={restore}
        onDeleteForever={deleteForever}
      />
    </SidebarProvider>
  );
}
