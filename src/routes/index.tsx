import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { ConnectScreen } from "@/components/email-cleaner/connect-screen";
import { InboxDashboard } from "@/components/email-cleaner/inbox-dashboard";
import type { EmailProvider } from "@/lib/email-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EmailCleaner — Clear clutter, keep what matters" },
      {
        name: "description",
        content: "Review priority emails, keep useful promotions, and clear spam with EmailCleaner.",
      },
      { property: "og:title", content: "EmailCleaner — Clear clutter, keep what matters" },
      {
        property: "og:description",
        content: "Explore a simple inbox cleanup flow with priority review, protected promotions, and spam cleanup.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [provider, setProvider] = useState<EmailProvider | null>(null);

  return provider ? (
    <InboxDashboard provider={provider} onDisconnect={() => setProvider(null)} />
  ) : (
    <ConnectScreen onConnect={setProvider} />
  );
}
