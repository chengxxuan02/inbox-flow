import {
  appUserConnectionKeyUnknown,
  appUserReconnectRequired,
  callAsAppUser,
} from "@/integrations/lovable/appUserConnector";
import type { GmailMessageDto } from "@/lib/gmail-mapping";

export const GATEWAY_BASE_URL = "https://connector-gateway.lovable.dev";
export const GMAIL_CONNECTOR_ID = "google_mail";
/** Read and change labels (archive, trash, read state). No sending and no permanent deleting. */
export const GOOGLE_MAIL_SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/gmail.modify",
];

export const GMAIL_PAGE_SIZE = 100;
const BATCH_SIZE = 50;
const MESSAGE_QUERY =
  "format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=List-Unsubscribe&fields=id,labelIds,snippet,internalDate,sizeEstimate,payload/headers";

/** The connection is gone or needs renewing; the caller turns this into a state, not an error page. */
export class GmailConnectionError extends Error {
  constructor(public readonly kind: "unknown_key" | "reconnect") {
    super(`Gmail connection ${kind}`);
  }
}

async function gmail(connectionAPIKey: string, path: string, init?: RequestInit): Promise<Response> {
  const res = await callAsAppUser({
    gatewayBaseUrl: GATEWAY_BASE_URL,
    connectionAPIKey,
    connectorId: GMAIL_CONNECTOR_ID,
    path,
    requiredScopes: GOOGLE_MAIL_SCOPES,
    ...(init ? { init } : {}),
  });
  if (await appUserConnectionKeyUnknown(res)) throw new GmailConnectionError("unknown_key");
  if (await appUserReconnectRequired(res)) throw new GmailConnectionError("reconnect");
  return res;
}

async function gmailJson<T>(connectionAPIKey: string, path: string): Promise<T> {
  const res = await gmail(connectionAPIKey, path);
  if (!res.ok) {
    const body = await res.text();
    console.error(`Gmail request failed [${res.status}] ${path.split("?")[0]}: ${body.slice(0, 500)}`);
    throw new Error(`Gmail request failed [${res.status}]`);
  }
  return (await res.json()) as T;
}

export async function fetchGmailProfile(connectionAPIKey: string) {
  const profile = await gmailJson<{ emailAddress?: string; messagesTotal?: number }>(connectionAPIKey, "/gmail/v1/users/me/profile");
  return { address: profile.emailAddress ?? "", messagesTotal: profile.messagesTotal ?? 0 };
}

interface RawMessage {
  id?: string;
  labelIds?: string[];
  snippet?: string;
  internalDate?: string;
  sizeEstimate?: number;
  payload?: { headers?: { name?: string; value?: string }[] };
}

function toDto(raw: RawMessage): GmailMessageDto | null {
  if (!raw.id) return null;
  const header = (name: string) => raw.payload?.headers?.find((item) => item.name?.toLowerCase() === name)?.value ?? "";
  return {
    id: raw.id,
    labelIds: raw.labelIds ?? [],
    snippet: (raw.snippet ?? "").slice(0, 400),
    internalDate: Number(raw.internalDate ?? 0),
    sizeEstimate: raw.sizeEstimate ?? 0,
    from: header("from").slice(0, 300),
    to: header("to").slice(0, 300),
    subject: header("subject").slice(0, 300),
    listUnsubscribe: header("list-unsubscribe") !== "",
  };
}

/** Splits a multipart/mixed batch answer into each inner response's id, status and body. */
export function parseBatchResponse(text: string, boundary: string): { id: string; status: number; body: string }[] {
  const results: { id: string; status: number; body: string }[] = [];
  for (const part of text.split(`--${boundary}`).slice(1)) {
    if (part.startsWith("--")) break;
    const normalized = part.replace(/\r\n/g, "\n").replace(/^\n/, "");
    const split = normalized.indexOf("\n\n");
    if (split === -1) continue;
    const partHeaders = normalized.slice(0, split);
    const inner = normalized.slice(split + 2);
    const statusLine = /^HTTP\/[\d.]+ (\d{3})/.exec(inner);
    const bodyStart = inner.indexOf("\n\n");
    const contentId = /content-id:\s*<?response-([^>\s]+)>?/i.exec(partHeaders);
    results.push({
      id: contentId?.[1] ?? "",
      status: statusLine ? Number(statusLine[1]) : 0,
      body: bodyStart === -1 ? "" : inner.slice(bodyStart + 2).trim(),
    });
  }
  return results;
}

/** One batch call for up to 50 messages. Returns what it got and the ids that still need fetching. */
async function fetchBatch(connectionAPIKey: string, ids: string[]): Promise<{ found: Map<string, GmailMessageDto>; missing: string[] }> {
  const found = new Map<string, GmailMessageDto>();
  const boundary = `inboxflow_${crypto.randomUUID()}`;
  const body =
    ids
      .map((id) => `--${boundary}\r\nContent-Type: application/http\r\nContent-ID: <${id}>\r\n\r\nGET /gmail/v1/users/me/messages/${id}?${MESSAGE_QUERY}\r\n\r\n`)
      .join("") + `--${boundary}--`;
  const res = await gmail(connectionAPIKey, "/batch/gmail/v1", {
    method: "POST",
    headers: { "Content-Type": `multipart/mixed; boundary=${boundary}` },
    body,
  });
  const contentType = res.headers.get("content-type") ?? "";
  const responseBoundary = /boundary="?([^";]+)"?/i.exec(contentType)?.[1];
  if (!res.ok || !contentType.toLowerCase().includes("multipart/mixed") || !responseBoundary) {
    console.error(`Gmail batch request failed [${res.status}]: ${(await res.text()).slice(0, 300)}`);
    return { found, missing: ids };
  }
  for (const part of parseBatchResponse(await res.text(), responseBoundary)) {
    if (part.status < 200 || part.status >= 300) continue;
    try {
      const dto = toDto(JSON.parse(part.body) as RawMessage);
      if (dto) found.set(dto.id, dto);
    } catch {
      // Left in `missing` and fetched on its own below.
    }
  }
  return { found, missing: ids.filter((id) => !found.has(id)) };
}

/** Fetches the few messages a batch could not return, a handful at a time. */
async function fetchSingly(connectionAPIKey: string, ids: string[], found: Map<string, GmailMessageDto>) {
  let failed = 0;
  const queue = [...ids];
  const worker = async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      const res = await gmail(connectionAPIKey, `/gmail/v1/users/me/messages/${id}?${MESSAGE_QUERY}`);
      if (!res.ok) {
        failed += 1;
        console.error(`Gmail message request failed [${res.status}]: ${(await res.text()).slice(0, 200)}`);
        continue;
      }
      const dto = toDto((await res.json()) as RawMessage);
      if (dto) found.set(dto.id, dto);
    }
  };
  await Promise.all(Array.from({ length: Math.min(5, ids.length) }, worker));
  return failed;
}

export async function fetchGmailPage(connectionAPIKey: string, pageToken: string | null) {
  // No search exclusion: include sent, archived, drafts, spam and trash as well.
  const params = new URLSearchParams({ maxResults: String(GMAIL_PAGE_SIZE), includeSpamTrash: "true" });
  if (pageToken) params.set("pageToken", pageToken);
  const list = await gmailJson<{ messages?: { id?: string }[]; nextPageToken?: string }>(
    connectionAPIKey,
    `/gmail/v1/users/me/messages?${params.toString()}`,
  );
  const ids = (list.messages ?? []).flatMap((item) => (item.id && /^[0-9a-zA-Z_-]+$/.test(item.id) ? [item.id] : []));
  const found = new Map<string, GmailMessageDto>();
  let skipped = 0;
  for (let start = 0; start < ids.length; start += BATCH_SIZE) {
    const batch = await fetchBatch(connectionAPIKey, ids.slice(start, start + BATCH_SIZE));
    batch.found.forEach((dto, id) => found.set(id, dto));
    if (batch.missing.length > 0) skipped += await fetchSingly(connectionAPIKey, batch.missing, found);
  }
  return {
    // Gmail lists newest first; keep that order.
    messages: ids.flatMap((id) => found.get(id) ?? []),
    nextPageToken: list.nextPageToken ?? null,
    skipped,
  };
}

const MODIFY_LIMIT = 1000;

/** Applies one label change to many messages. Gmail takes at most 1,000 ids per call. */
export async function modifyGmailMessages(connectionAPIKey: string, ids: string[], add: string[], remove: string[]) {
  for (let start = 0; start < ids.length; start += MODIFY_LIMIT) {
    const res = await gmail(connectionAPIKey, "/gmail/v1/users/me/messages/batchModify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: ids.slice(start, start + MODIFY_LIMIT), addLabelIds: add, removeLabelIds: remove }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`Gmail change failed [${res.status}]: ${body.slice(0, 500)}`);
      throw new Error(`Gmail change failed [${res.status}]`);
    }
  }
}
