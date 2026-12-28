import { describe, expect, it, vi } from "vitest";
import { fetchGmailPage } from "./gmail.server";

const call = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/lovable/appUserConnector", () => ({
  callAsAppUser: call,
  appUserConnectionKeyUnknown: async () => false,
  appUserReconnectRequired: async () => false,
}));

describe("Gmail mailbox scope", () => {
  it("includes sent, archived, drafts, spam and trash without a search exclusion", async () => {
    call.mockResolvedValue(new Response(JSON.stringify({ messages: [], nextPageToken: "next" })));
    const result = await fetchGmailPage("test-only-key", "current");
    const url = new URL(call.mock.lastCall?.[0].path, "https://example.com");
    expect(url.searchParams.has("q")).toBe(false);
    expect(url.searchParams.get("includeSpamTrash")).toBe("true");
    expect(url.searchParams.get("pageToken")).toBe("current");
    expect(url.searchParams.get("maxResults")).toBe("100");
    expect(result.nextPageToken).toBe("next");
  });
});