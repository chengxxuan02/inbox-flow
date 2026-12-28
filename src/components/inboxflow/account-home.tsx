import { useCallback, useEffect, useMemo, useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import type { User } from "@supabase/supabase-js";
import { LoaderCircle, Mail } from "lucide-react";

import type { PageView } from "@/components/email-cleaner/app-sidebar";
import { ConnectScreen } from "@/components/email-cleaner/connect-screen";
import { Workspace } from "@/components/email-cleaner/workspace";
import { supabase } from "@/integrations/supabase/client";
import { applyGmailChanges, disconnectGmail, getGmailPage, getGmailStatus, type GmailStatus } from "@/lib/gmail.functions";
import { gmailToEmail } from "@/lib/gmail-mapping";
import type { GmailChange } from "@/lib/gmail-sync";
import type { IndexSearch } from "@/routes/index";

type ConnectedStatus = Extract<GmailStatus, { state: "connected" }>;
const connectedStatus = (status: GmailStatus | undefined): ConnectedStatus | null =>
  status?.state === "connected" ? (status as ConnectedStatus) : null;

interface AccountHomeProps {
  user: User;
  view: PageView;
  search: IndexSearch;
  /** The real time when this visit started, as a local timestamp. */
  now: string;
  onDemo: () => void;
}

/** What a signed-in person sees on `/`: the Connect Gmail screen, then their own inbox. */
export function AccountHome({ user, view, search, now, onDemo }: AccountHomeProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const statusFn = useServerFn(getGmailStatus);
  const pageFn = useServerFn(getGmailPage);
  const disconnectFn = useServerFn(disconnectGmail);
  const applyFn = useServerFn(applyGmailChanges);
  const applyChanges = useCallback(
    async (changes: GmailChange[]) => {
      const result = await applyFn({ data: { changes } }).catch(() => ({ state: "error" as const }));
      return result.state === "ok" ? ("ok" as const) : result.state === "error" ? ("failed" as const) : ("reconnect" as const);
    },
    [applyFn],
  );
  const [welcome, setWelcome] = useState("");
  const [loadId, setLoadId] = useState(0);

  const status = useQuery({
    queryKey: ["gmail", "status", user.id],
    queryFn: () => statusFn(),
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
  const connected = connectedStatus(status.data);

  const pages = useInfiniteQuery({
    queryKey: ["gmail", "messages", user.id],
    queryFn: async ({ pageParam }) => {
      const page = await pageFn({ data: { pageToken: pageParam } });
      // A failed later page must not replace the emails already loaded.
      if (page.state === "error") throw new Error("Gmail could not load this page.");
      return page;
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.state === "ok" ? (last.nextPageToken ?? undefined) : undefined),
    enabled: connected !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });

  const { hasNextPage, isFetching, isError, fetchNextPage } = pages;
  useEffect(() => {
    if (connected && hasNextPage && !isFetching && !isError) {
      void fetchNextPage().catch(() => undefined);
    }
  }, [connected, hasNextPage, isFetching, isError, fetchNextPage, pages.data]);

  const nowDate = useMemo(() => new Date(now), [now]);
  const address = connected?.address ?? "";
  const emails = useMemo(() => {
    const seen = new Set<string>();
    return (pages.data?.pages ?? []).flatMap((page) =>
      page.state === "ok"
        ? page.messages.flatMap((message) => {
            if (seen.has(message.id)) return [];
            seen.add(message.id);
            return [gmailToEmail(message, nowDate, address)];
          })
        : [],
    );
  }, [pages.data, nowDate, address]);
  const skipped = (pages.data?.pages ?? []).reduce((sum, page) => sum + (page.state === "ok" ? page.skipped : 0), 0);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/", search: {}, replace: true });
  };

  const reload = useCallback(() => {
    setWelcome("");
    void queryClient.resetQueries({ queryKey: ["gmail"] });
    setLoadId((current) => current + 1);
  }, [queryClient]);

  const pageProblem = pages.data?.pages.find((page) => page.state !== "ok")?.state;
  const state = status.data?.state === "connected" ? (pageProblem ?? "connected") : status.data?.state;

  const loadingInbox = status.isPending || (connected !== null && pages.isPending);
  if (loadingInbox && !status.isError && !pages.isError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center" role="status">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-forest-foreground">
          <Mail className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          {connected ? "Loading your latest emails from Gmail…" : "Opening your account…"}
        </p>
      </div>
    );
  }

  if (state !== "connected" || status.isError || (pages.isError && !pages.data) || !connected) {
    return (
      <ConnectScreen
        signedInAs={user.email ?? "your account"}
        reconnect={state === "reconnect"}
        loadProblem={state === "error" || status.isError || pages.isError}
        onRetry={reload}
        onDemo={onDemo}
        onSignOut={() => void signOut()}
        onConnected={(reconnected) => {
          setWelcome(reconnected ? "Reconnected to Gmail." : "Gmail is connected. Archiving, trashing and marking as read here will also happen in Gmail.");
          void queryClient.resetQueries({ queryKey: ["gmail"] });
        }}
      />
    );
  }

  return (
    <Workspace
      key={loadId}
      provider="Gmail"
      view={view}
      search={search}
      onDisconnect={() => void signOut()}
      live={{
        address: connected.address,
        emails,
        mailboxTotal: connected.messagesTotal,
        skipped,
        welcome,
        hasMore: pages.hasNextPage,
        loadingMore: pages.isFetchingNextPage,
        loadMoreFailed: pages.isFetchNextPageError,
        onLoadMore: () => void pages.fetchNextPage(),
        onReload: reload,
        onApplyChanges: applyChanges,
        onDisconnectGmail: async () => {
          const result = await disconnectFn().catch(() => ({ ok: false }));
          if (result.ok) {
            setWelcome("");
            await queryClient.resetQueries({ queryKey: ["gmail"] });
          }
          return result.ok;
        },
      }}
    />
  );
}
