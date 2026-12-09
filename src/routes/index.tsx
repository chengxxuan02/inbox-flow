import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { ConnectScreen } from "@/components/email-cleaner/connect-screen";
import { LandingPage } from "@/components/inboxflow/landing-page";
import { Workspace } from "@/components/email-cleaner/workspace";
import type { PageView } from "@/components/email-cleaner/app-sidebar";
import type { EmailProvider } from "@/lib/email-data";

const pageViews: PageView[] = [
  "urgent",
  "work",
  "jobs",
  "needsReply",
  "promotions",
  "drafts",
  "spam",
  "trash",
  "assistant",
  "inbox",
  "cleanup",
  "subscriptions",
  "insights",
  "automations",
  "settings",
];

/** `view` picks the page; the rest are Smart Inbox filters, and `ask` hands a question to the assistant. */
export interface IndexSearch {
  view?: string;
  category?: string;
  status?: string;
  q?: string;
  from?: string;
  to?: string;
  sort?: string;
  ask?: string;
}

const searchKeys = ["view", "category", "status", "q", "from", "to", "sort", "ask"] as const;

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): IndexSearch => {
    const result: IndexSearch = {};
    for (const key of searchKeys) {
      const value = search[key];
      if (typeof value === "string" && value) result[key] = value.slice(0, 300);
    }
    return result;
  },
  head: () => ({
    meta: [
      { title: "InboxFlow — A clearer inbox. A clearer mind." },
      {
        name: "description",
        content: "Visualise, organise and declutter your email with interactive charts, a smart inbox, safe bulk cleaning and subscription management.",
      },
      { property: "og:title", content: "InboxFlow — A clearer inbox. A clearer mind." },
      {
        property: "og:description",
        content: "Charts, a smart inbox, an AI assistant, safe clean-up and subscription management for a busy inbox.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [provider, setProvider] = useState<EmailProvider | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const search = Route.useSearch();
  const view = pageViews.find((item) => item === search.view) ?? "dashboard";

  if (provider) {
    return (
      <Workspace
        provider={provider}
        view={view}
        search={search}
        onDisconnect={() => {
          setProvider(null);
          setSigningIn(false);
        }}
      />
    );
  }
  return signingIn ? (
    <ConnectScreen onConnect={setProvider} onBack={() => setSigningIn(false)} />
  ) : (
    <LandingPage onGetStarted={() => setSigningIn(true)} onDemo={() => setProvider("Gmail")} />
  );
}
