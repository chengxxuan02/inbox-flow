import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Eye, LoaderCircle, LogOut, Mail, ShieldCheck, Trash2 } from "lucide-react";

import { GoogleLogo } from "@/components/inboxflow/sign-in-buttons";
import { ThemeToggle } from "@/components/inboxflow/motion-bits";
import { Button } from "@/components/ui/button";
import { completeGmailConnection, startGmailConnect } from "@/lib/gmail.functions";

const CONNECTOR_ID = "google_mail";

/** Resolves with the one-time code once the small Google window reports back; never trusts a bare close. */
function waitForOAuthCompletion(popup: Window) {
  return new Promise<string | null>((resolve, reject) => {
    let poll: number | undefined;
    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      if (poll !== undefined) window.clearInterval(poll);
    };
    const onMessage = (event: MessageEvent) => {
      const type = event.data?.type;
      if (
        event.origin !== window.location.origin ||
        event.source !== popup ||
        event.data?.connectorId !== CONNECTOR_ID ||
        (type !== "appUserConnectorOAuthComplete" && type !== "appUserConnectorOAuthFailed")
      )
        return;
      cleanup();
      if (type === "appUserConnectorOAuthComplete") {
        resolve(typeof event.data?.code === "string" ? event.data.code : null);
        return;
      }
      popup.close();
      const detail = typeof event.data?.error === "string" ? event.data.error.slice(0, 200) : "";
      reject(new Error(`failed:${detail}`));
    };
    window.addEventListener("message", onMessage);
    poll = window.setInterval(() => {
      if (!popup.closed) return;
      cleanup();
      reject(new Error("closed"));
    }, 500);
  });
}

/** Turns the reason the Google window reported into a sentence the user can act on. */
export function failureText(detail: string): string {
  if (/access_denied|denied|cancel/i.test(detail)) return "Access was not allowed on Google's screen, so Gmail was not connected. Press Connect Gmail to try again.";
  return detail
    ? `Google did not complete the connection (${detail}). Nothing was connected.`
    : "Google did not complete the connection. If you saw an “access blocked” message, your address may need adding as a test user in the Google setup.";
}

const promises = [
  { icon: Eye, title: "Read and tidy", text: "InboxFlow reads your emails, and archives, trashes or marks them as read in Gmail only when you choose to. It cannot send email or delete anything for good." },
  { icon: ShieldCheck, title: "Private to you", text: "The connection belongs to your account. Nobody else who uses InboxFlow can see your inbox." },
  { icon: Trash2, title: "Yours to remove", text: "Disconnect any time in Settings, and InboxFlow forgets the connection." },
];

interface ConnectScreenProps {
  signedInAs: string;
  /** The earlier permission ran out, so the button asks to renew it. */
  reconnect: boolean;
  /** Shown when the inbox could not be loaded for another reason. */
  loadProblem: boolean;
  onConnected: (reconnected: boolean) => void;
  onRetry: () => void;
  onDemo: () => void;
  onSignOut: () => void;
}

export function ConnectScreen({ signedInAs, reconnect, loadProblem, onConnected, onRetry, onDemo, onSignOut }: ConnectScreenProps) {
  const start = useServerFn(startGmailConnect);
  const complete = useServerFn(completeGmailConnection);
  const [connecting, setConnecting] = useState(false);
  const [problem, setProblem] = useState("");
  // Inside another page (such as an editor preview) Google's window can be refused, so offer the app in its own tab.
  const [embeddedUrl, setEmbeddedUrl] = useState("");
  useEffect(() => {
    if (window.self !== window.top) setEmbeddedUrl(window.location.origin);
  }, []);

  const connect = async () => {
    setProblem("");
    // Opened straight from the click so the browser allows it; Google's page cannot load inside the app itself.
    const popup = window.open("", "inboxflow-gmail", "width=600,height=720");
    if (!popup) {
      setProblem("Your browser blocked the Google window. Allow pop-ups for this site and try again.");
      return;
    }
    setConnecting(true);
    try {
      const { authorizationUrl, returnOrigin } = await start();
      // The Google window can only report back to a page on the same address as this one.
      if (returnOrigin !== window.location.origin) throw new Error("other-address");
      const completion = waitForOAuthCompletion(popup);
      popup.location.href = authorizationUrl;
      const code = await completion;
      if (!code) throw new Error("no-code");
      await complete({ data: { code } });
      onConnected(reconnect);
    } catch (error) {
      popup.close();
      const reason = error instanceof Error ? error.message : "";
      setProblem(
        reason === "closed"
          ? "The Google window was closed before Gmail was connected."
          : reason === "other-address"
            ? "Gmail can't be connected from this window. Open InboxFlow in its own browser tab and press Connect Gmail there."
            : reason.startsWith("failed:")
              ? failureText(reason.slice("failed:".length))
              : "Gmail could not be connected. Please try again.",
      );
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-5 sm:px-8">
          <div className="mr-auto flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest text-forest-foreground">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">InboxFlow</span>
          </div>
          <ThemeToggle />
          <Button variant="ghost" onClick={onSignOut}>
            <LogOut aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_420px] lg:items-center lg:gap-20 lg:py-24">
        <section>
          <p className="mb-4 truncate text-sm font-medium text-muted-foreground">Signed in as {signedInAs}</p>
          <h1 className="max-w-xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {reconnect ? "Renew your Gmail access." : "Connect your Gmail inbox."}
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground">
            See your real emails in InboxFlow: the charts, the smart inbox and the clean-up suggestions, all built from your own mailbox.
          </p>
          <ul className="mt-9 grid gap-5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {promises.map((item) => (
              <li key={item.title} className="min-w-0">
                <item.icon className="h-5 w-5 text-success" aria-hidden="true" />
                <h2 className="mt-3 font-sans text-sm font-semibold">{item.title}</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl border bg-card p-6 shadow-lift sm:p-8" aria-labelledby="connect-title">
          <h2 id="connect-title" className="text-xl font-semibold tracking-tight">
            {reconnect ? "Reconnect Gmail" : "Connect Gmail"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {reconnect
              ? "Your Gmail access needs to be renewed. Google will ask you to approve it again."
              : "Google opens in a small window and asks you to approve reading and organising your email. You never give InboxFlow your password."}
          </p>

          {loadProblem && !reconnect && (
            <div className="mt-4 rounded-xl border bg-secondary px-4 py-3 text-sm" role="status">
              <p>Your inbox could not be loaded just now.</p>
              <Button variant="link" className="h-auto p-0" onClick={onRetry}>
                Try again
              </Button>
            </div>
          )}

          <Button variant="outline" size="lg" className="mt-6 h-12 w-full gap-2.5 rounded-xl text-base" onClick={() => void connect()} disabled={connecting}>
            {connecting ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <GoogleLogo />}
            {connecting ? "Waiting for Google…" : reconnect ? "Reconnect Gmail" : "Connect Gmail"}
          </Button>
          <p className="mt-3 min-h-5 text-sm leading-6 text-destructive" role="alert">
            {problem}
          </p>
          {embeddedUrl && (
            <div className="mb-3 rounded-xl border bg-secondary px-4 py-3 text-sm leading-6">
              <p>If Google says it “refused to connect”, open InboxFlow in its own tab, sign in and connect there.</p>
              <a href={embeddedUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline">
                Open InboxFlow in a new tab
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
          <Button variant="ghost" className="mt-1 w-full text-muted-foreground" onClick={onDemo} disabled={connecting}>
            Explore the sample inbox instead
          </Button>

          <div className="mt-6 flex gap-2.5 border-t pt-5 text-xs leading-5 text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>Only Gmail can be connected for now. Outlook and Yahoo Mail are not available yet.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
