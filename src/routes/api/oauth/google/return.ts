// Where Google sends the small sign-in window back to. It needs no session: it only hands the
// one-time code to the InboxFlow window that opened it, which finishes the connection while signed in.
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/oauth/google/return")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const connectorId = url.searchParams.get("connector_id") ?? "";
        const code = url.searchParams.get("code") ?? "";
        const success = url.searchParams.get("success") === "true";
        const offlineAccessAllowed = url.searchParams.get("offline_access_allowed");
        const error = url.searchParams.get("error");

        const result =
          success && offlineAccessAllowed === "false"
            ? { success: true, connectorId, code: null }
            : success && code
              ? { success: true, connectorId, code }
              : { success: false, connectorId, error: error ?? (success ? "Missing code" : "OAuth failed") };

        const escapeHtml = (str: string) =>
          str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
        // Keep the JSON from closing the inline script early.
        const safeJson = JSON.stringify(result).replace(/</g, "\\u003c");

        const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Finishing connection…</title></head>
<body style="font-family: system-ui, sans-serif; padding: 2rem;">
  <p>${result.success ? "Gmail connected. You can close this window." : "Gmail could not be connected: " + escapeHtml(("error" in result ? result.error : undefined) ?? "Unknown error")}</p>
  <script>
    const result = ${safeJson};
    const message = {
      type: result.success ? "appUserConnectorOAuthComplete" : "appUserConnectorOAuthFailed",
      connectorId: result.connectorId,
      code: result.code ?? null,
      error: result.error ?? null
    };
    if (window.opener && window.opener !== window) {
      window.opener.postMessage(message, window.location.origin);
    }
    window.close();
  </script>
</body>
</html>`;

        return new Response(html, {
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
        });
      },
    },
  },
});
