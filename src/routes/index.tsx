import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { ConnectScreen } from "@/components/email-cleaner/connect-screen";
import { Workspace } from "@/components/email-cleaner/workspace";
import type { PageView } from "@/components/email-cleaner/app-sidebar";
import type { EmailProvider } from "@/lib/email-data";

const pageViews: PageView[] = ["urgent", "work", "jobs", "needsReply", "promotions", "drafts", "spam", "trash", "assistant"];

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { view?: string } => {
    const view = search["view"];
    return typeof view === "string" ? { view } : {};
  },
  head: () => ({
    meta: [
      { title: "EmailCleaner — Clear clutter, keep what matters" },
      {
        name: "description",
        content: "See work, job application, and reply-needed emails at a glance, sort advertisements automatically, and clear spam.",
      },
      { property: "og:title", content: "EmailCleaner — Clear clutter, keep what matters" },
      {
        property: "og:description",
        content: "A dashboard for the emails that matter, automatic advertisement sorting, and simple spam cleanup.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [provider, setProvider] = useState<EmailProvider | null>(null);
  const search = Route.useSearch();
  const view = pageViews.find((item) => item === search.view) ?? "dashboard";

  return provider ? (
    <Workspace provider={provider} view={view} onDisconnect={() => setProvider(null)} />
  ) : (
    <ConnectScreen onConnect={setProvider} />
  );
}
