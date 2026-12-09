import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  Brush,
  FileText,
  Inbox,
  LayoutDashboard,
  Mail,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  Tag as TagIcon,
  Workflow,
  type LucideIcon,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { categoryLabels, type EmailMessage } from "@/lib/email-data";
import { displaySender } from "@/components/email-cleaner/email-row";
import { isUrgent } from "@/lib/email-logic";
import { cn } from "@/lib/utils";

export type WorkspaceView = "dashboard" | "jobs" | "promotions" | "spam"
  | "trash"
  | "inbox"
  | "assistant"
  | "cleanup"
  | "subscriptions"
  | "insights"
  | "automations"
  | "settings";
export type PageView = WorkspaceView | "urgent" | "work" | "needsReply" | "drafts";

const navItems: { id: WorkspaceView; label: string; icon: LucideIcon }[] = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "inbox", label: "Smart Inbox", icon: Inbox },
  { id: "cleanup", label: "Clean Up", icon: Brush },
  { id: "subscriptions", label: "Subscriptions", icon: Bell },
  { id: "insights", label: "Email Insights", icon: BarChart3 },
  { id: "assistant", label: "AI Assistant", icon: Sparkles },
  { id: "settings", label: "Settings", icon: Settings },
];

const smartItems: { id: WorkspaceView; label: string; icon: LucideIcon }[] = [
  { id: "jobs", label: "Job applications", icon: FileText },
  { id: "promotions", label: "Promotions", icon: TagIcon },
  { id: "spam", label: "Spam", icon: ShieldAlert },
  { id: "trash", label: "Trash", icon: Trash2 },
  { id: "automations", label: "Automations", icon: Workflow },
];

/** How many emails the sidebar list shows before "Show more". */
const LIST_STEP = 60;

interface AppSidebarProps {
  view: PageView;
  emails: EmailMessage[];
  trashCount: number;
  /** The account being viewed, or "All accounts". */
  accountLabel: string;
  /** Account addresses by id while several accounts are combined; otherwise null. */
  accountNames: Map<string, string> | null;
  openEmailId: string | null;
  onOpenEmail: (id: string) => void;
  onTrash: (ids: string[]) => void;
  /** Paid subscription payments due soon, shown beside Subscriptions. */
  paymentsDue: number;
}

export function AppSidebar({ view, emails, trashCount, accountLabel, accountNames, openEmailId, onOpenEmail, onTrash, paymentsDue }: AppSidebarProps) {
  const { setOpenMobile } = useSidebar();
  const [query, setQuery] = useState("");
  const [listed, setListed] = useState(LIST_STEP);

  const counts: Record<WorkspaceView, number | null> = {
    dashboard: null,
    jobs: emails.filter((email) => email.category === "jobs").length,
    promotions: emails.filter((email) => email.category === "promotions").length,
    spam: emails.filter((email) => email.category === "spam").length,
    trash: trashCount,
    assistant: null,
    inbox: emails.length,
    cleanup: null,
    subscriptions: paymentsDue > 0 ? paymentsDue : null,
    insights: null,
    automations: null,
    settings: null,
  };

  const visibleEmails = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return emails;
    return emails.filter((email) =>
      `${email.sender} ${email.subject} ${email.snippet}`.toLowerCase().includes(normalized),
    );
  }, [emails, query]);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex h-10 items-center gap-2.5 px-2 font-semibold tracking-tight">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-forest text-forest-foreground group-data-[collapsible=icon]:-ml-1.5">
            <Mail className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-base font-bold group-data-[collapsible=icon]:hidden">InboxFlow</span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton asChild isActive={view === item.id} tooltip={item.label}>
                    <Link
                      to="/"
                      search={item.id === "dashboard" ? {} : { view: item.id }}
                      onClick={() => setOpenMobile(false)}
                      aria-current={view === item.id ? "page" : undefined}
                    >
                      <item.icon aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                  {counts[item.id] !== null && <SidebarMenuBadge>{counts[item.id]}</SidebarMenuBadge>}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Folders and rules</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {smartItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton asChild isActive={view === item.id} tooltip={item.label}>
                    <Link
                      to="/"
                      search={{ view: item.id }}
                      onClick={() => setOpenMobile(false)}
                      aria-current={view === item.id ? "page" : undefined}
                    >
                      <item.icon aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                  {counts[item.id] !== null && <SidebarMenuBadge>{counts[item.id]}</SidebarMenuBadge>}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator className="group-data-[collapsible=icon]:hidden" />

        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel className="justify-between">
            <span>All emails</span>
            <span className="tabular-nums">{emails.length}</span>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="px-2 pb-2">
              <SidebarInput
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search all emails"
                aria-label="Search all emails"
              />
            </div>
            {visibleEmails.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                {emails.length === 0 ? "Your inbox is empty." : "No matching emails."}
              </p>
            ) : (
              <ul aria-label="All emails">
                {visibleEmails.slice(0, listed).map((email) => (
                  <li key={email.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenEmail(email.id);
                        setOpenMobile(false);
                      }}
                      aria-label={`Open email from ${email.sender}: ${email.subject}`}
                      className={cn(
                        "block w-full rounded-md px-2 py-2.5 text-left transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-ring",
                        openEmailId === email.id && "bg-sidebar-accent",
                      )}
                    >
                      <span className="flex items-center gap-2">
                        {email.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />}
                        <span className={cn("min-w-0 flex-1 truncate text-sm", email.unread ? "font-semibold" : "font-medium")}>
                          {displaySender(email)}
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">{email.receivedAt}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-muted-foreground">{email.subject}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {categoryLabels[email.category]}
                        {email.needsReply && email.category !== "spam" ? " · Needs reply" : ""}
                        {isUrgent(email) && <span className="font-medium text-destructive"> · Urgent</span>}
                      </span>
                      {accountNames && (
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">{accountNames.get(email.accountId)}</span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onTrash([email.id])}
                      aria-label={`Move email from ${email.sender} to trash: ${email.subject}`}
                      className="mt-1.5 rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-destructive focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {visibleEmails.length > listed && (
              <button
                type="button"
                onClick={() => setListed(listed + LIST_STEP)}
                className="mt-1 w-full rounded-md px-2 py-2 text-left text-sm font-medium hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-ring"
              >
                Show {Math.min(LIST_STEP, visibleEmails.length - listed)} more
              </button>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t group-data-[collapsible=icon]:hidden">
        <div className="px-2 py-1">
          <p className="text-xs text-muted-foreground">Viewing</p>
          <p className="mt-0.5 truncate text-xs font-medium">{accountLabel}</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
