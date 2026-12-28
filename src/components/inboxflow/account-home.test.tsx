import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LiveInbox } from "@/components/email-cleaner/workspace";
import type { GmailPage } from "@/lib/gmail.functions";
import { AccountHome } from "./account-home";

const api = vi.hoisted(() => ({ page: vi.fn(), status: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signOut: vi.fn() } } }));
vi.mock("@/lib/gmail.functions", () => ({
  getGmailPage: api.page, getGmailStatus: api.status,
  applyGmailChanges: vi.fn(), disconnectGmail: vi.fn(),
}));
vi.mock("@/components/email-cleaner/connect-screen", () => ({ ConnectScreen: () => <p>Connect screen</p> }));
vi.mock("@/components/email-cleaner/workspace", () => ({
  Workspace: ({ live }: { live: LiveInbox }) => (
    <div>
      <p>{live.emails.length} loaded</p>
      <p>{live.hasMore ? "More remaining" : "Mailbox complete"}</p>
      {live.loadMoreFailed && <button onClick={live.onLoadMore}>Retry loading emails</button>}
    </div>
  ),
}));

const page = (id: string, nextPageToken: string | null): GmailPage => ({
  state: "ok", nextPageToken, skipped: 0,
  messages: [{ id, labelIds: ["INBOX"], snippet: "Preview", internalDate: 1798000000000,
    sizeEstimate: 1024, from: "sender@example.com", to: "me@gmail.com", subject: id, listUnsubscribe: false }],
});

function openInbox() {
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
  render(<QueryClientProvider client={client}>
    <AccountHome user={{ id: "test-user", email: "me@gmail.com" } as User} view="jobs" search={{}} now="2026-12-28T12:00:00" onDemo={() => {}} />
  </QueryClientProvider>);
  return client;
}

beforeEach(() => {
  api.page.mockReset();
  api.status.mockResolvedValue({ state: "connected", address: "me@gmail.com", messagesTotal: 3 });
});
afterEach(cleanup);

describe("Whole-mailbox loading", () => {
  it("automatically follows every page token without a load-more click", async () => {
    api.page.mockResolvedValueOnce(page("one", "second"))
      .mockResolvedValueOnce(page("two", "third"))
      .mockResolvedValueOnce(page("three", null));
    const client = openInbox();
    await screen.findByText("Mailbox complete");
    expect(screen.getByText("3 loaded")).toBeInTheDocument();
    expect(api.page.mock.calls.map(([args]) => args.data.pageToken)).toEqual([null, "second", "third"]);
    expect(api.page).toHaveBeenCalledTimes(3);
    client.clear();
  });

  it("retains loaded emails after a later failure and resumes from that page on retry", async () => {
    api.page.mockResolvedValueOnce(page("one", "second"))
      .mockResolvedValue({ state: "error" });
    const client = openInbox();
    const retry = await screen.findByRole("button", { name: "Retry loading emails" });
    expect(screen.getByText("1 loaded")).toBeInTheDocument();
    expect(screen.queryByText("Connect screen")).not.toBeInTheDocument();
    expect(api.page).toHaveBeenCalledTimes(3);
    api.page.mockResolvedValue(page("two", null));
    fireEvent.click(retry);
    await waitFor(() => expect(screen.getByText("2 loaded")).toBeInTheDocument());
    expect(screen.getByText("Mailbox complete")).toBeInTheDocument();
    expect(api.page.mock.lastCall?.[0].data.pageToken).toBe("second");
    client.clear();
  });
});