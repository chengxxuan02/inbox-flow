import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { GmailMessageDto } from "@/lib/gmail-mapping";

export type GmailStatus =
  | { state: "connected"; address: string; messagesTotal: number }
  | { state: "not_connected" }
  | { state: "reconnect" }
  | { state: "error" };

export type GmailPage =
  | { state: "ok"; messages: GmailMessageDto[]; nextPageToken: string | null; skipped: number }
  | { state: "not_connected" }
  | { state: "reconnect" }
  | { state: "error" };

/** Maps a failed Gmail call to a state the screen can show; a lost key is forgotten on the spot. */
async function failureState(error: unknown, userId: string): Promise<{ state: "not_connected" } | { state: "reconnect" } | { state: "error" }> {
  const { GmailConnectionError, GMAIL_CONNECTOR_ID } = await import("@/lib/gmail.server");
  if (error instanceof GmailConnectionError) {
    if (error.kind === "reconnect") return { state: "reconnect" };
    const { deleteConnectionKeyForUser } = await import("@/lib/appUserConnections.server");
    await deleteConnectionKeyForUser(userId, GMAIL_CONNECTOR_ID);
    return { state: "not_connected" };
  }
  console.error(error);
  return { state: "error" };
}

export const getGmailStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<GmailStatus> => {
    try {
      const { fetchGmailProfile, GMAIL_CONNECTOR_ID } = await import("@/lib/gmail.server");
      const { getConnectionKeyForUser } = await import("@/lib/appUserConnections.server");
      const key = await getConnectionKeyForUser(context.userId, GMAIL_CONNECTOR_ID);
      if (!key) return { state: "not_connected" };
      return { state: "connected", ...(await fetchGmailProfile(key)) };
    } catch (error) {
      return failureState(error, context.userId);
    }
  });

export const getGmailPage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ pageToken: z.string().max(400).nullable() }).parse(data))
  .handler(async ({ data, context }): Promise<GmailPage> => {
    try {
      const { fetchGmailPage, GMAIL_CONNECTOR_ID } = await import("@/lib/gmail.server");
      const { getConnectionKeyForUser } = await import("@/lib/appUserConnections.server");
      const key = await getConnectionKeyForUser(context.userId, GMAIL_CONNECTOR_ID);
      if (!key) return { state: "not_connected" };
      return { state: "ok", ...(await fetchGmailPage(key, data.pageToken)) };
    } catch (error) {
      return failureState(error, context.userId);
    }
  });

export type GmailWrite = { state: "ok" } | { state: "not_connected" } | { state: "reconnect" } | { state: "error" };

const gmailLabel = z.enum(["INBOX", "UNREAD", "TRASH"]);
const gmailChanges = z.object({
  changes: z
    .array(
      z.object({
        ids: z.array(z.string().regex(/^[0-9a-zA-Z_-]{1,64}$/)).min(1).max(5000),
        add: z.array(gmailLabel).max(3),
        remove: z.array(gmailLabel).max(3),
      }),
    )
    .min(1)
    .max(20),
});

/** Writes the user's own archive, trash and read changes to their Gmail mailbox. */
export const applyGmailChanges = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => gmailChanges.parse(data))
  .handler(async ({ data, context }): Promise<GmailWrite> => {
    try {
      const { modifyGmailMessages, GMAIL_CONNECTOR_ID } = await import("@/lib/gmail.server");
      const { getConnectionKeyForUser } = await import("@/lib/appUserConnections.server");
      const key = await getConnectionKeyForUser(context.userId, GMAIL_CONNECTOR_ID);
      if (!key) return { state: "not_connected" };
      for (const change of data.changes) await modifyGmailMessages(key, change.ids, change.add, change.remove);
      return { state: "ok" };
    } catch (error) {
      return failureState(error, context.userId);
    }
  });

export const startGmailConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const clientAPIKey = process.env["GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY"];
    if (!clientAPIKey) throw new Error("GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY is not set");
    const request = getRequest();
    if (!request) throw new Error("OAuth must start from an app request.");
    const url = new URL(request.url);
    // x-forwarded-host is proxy-sanitized only behind the sandbox's localhost
    // rewrite; elsewhere it is client-spoofable, so trust the request URL.
    const sandboxHost = url.hostname === "localhost" ? request.headers.get("x-forwarded-host") : null;
    const returnUrl = new URL("/api/oauth/google/return", sandboxHost ? `https://${sandboxHost}` : url.origin).toString();

    const { authorizeAppUserOAuth } = await import("@/integrations/lovable/appUserConnector");
    const { GATEWAY_BASE_URL, GMAIL_CONNECTOR_ID, GOOGLE_MAIL_SCOPES } = await import("@/lib/gmail.server");
    const { authorizationUrl } = await authorizeAppUserOAuth({
      gatewayBaseUrl: GATEWAY_BASE_URL,
      connectorId: GMAIL_CONNECTOR_ID,
      appUserId: context.userId,
      clientAPIKey,
      returnUrl,
      credentialsConfiguration: { scopes: GOOGLE_MAIL_SCOPES },
    });
    return { authorizationUrl, returnOrigin: new URL(returnUrl).origin };
  });

export const completeGmailConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ code: z.string().min(1).max(2000) }).parse(data))
  .handler(async ({ data, context }) => {
    const { exchangeAppUserOAuthCode } = await import("@/integrations/lovable/appUserConnector");
    const { GATEWAY_BASE_URL, GMAIL_CONNECTOR_ID } = await import("@/lib/gmail.server");
    const { saveConnectionKeyForUser } = await import("@/lib/appUserConnections.server");
    const { connectionAPIKey, connectorId } = await exchangeAppUserOAuthCode(GATEWAY_BASE_URL, data.code);
    if (connectorId !== GMAIL_CONNECTOR_ID) throw new Error("OAuth completion returned the wrong connector");
    await saveConnectionKeyForUser(context.userId, connectorId, connectionAPIKey);
    return { ok: true };
  });

export const disconnectGmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean }> => {
    const { disconnectAppUser } = await import("@/integrations/lovable/appUserConnector");
    const { GATEWAY_BASE_URL, GMAIL_CONNECTOR_ID } = await import("@/lib/gmail.server");
    const { getConnectionKeyForUser, deleteConnectionKeyForUser } = await import("@/lib/appUserConnections.server");
    const key = await getConnectionKeyForUser(context.userId, GMAIL_CONNECTOR_ID);
    if (!key) return { ok: true };
    try {
      await disconnectAppUser({ gatewayBaseUrl: GATEWAY_BASE_URL, connectionAPIKey: key, connectorId: GMAIL_CONNECTOR_ID });
    } catch (error) {
      console.error(error);
      // A key the gateway no longer knows is already disconnected; anything else is a real failure.
      if (!(error instanceof Error && /\((401|404)\)/.test(error.message))) return { ok: false };
    }
    await deleteConnectionKeyForUser(context.userId, GMAIL_CONNECTOR_ID);
    return { ok: true };
  });
