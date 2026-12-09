import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Lock, Mail } from "lucide-react";

import { GoogleButton, LovableButton } from "@/components/inboxflow/sign-in-buttons";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — InboxFlow" },
      { name: "description", content: "Sign in to InboxFlow to connect your own Gmail inbox privately." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState<"google" | "lovable" | null>(null);
  const [problem, setProblem] = useState("");

  const signIn = async (provider: "google" | "lovable") => {
    setPending(provider);
    setProblem("");
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.redirected) return;
    setPending(null);
    if (result.error) {
      setProblem("Sign-in did not finish. Please try again.");
      return;
    }
    void navigate({ to: "/", search: {}, replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 sm:px-8">
        <Link to="/" search={{}} className="mr-auto flex items-center gap-2.5 rounded-lg">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest text-forest-foreground">
            <Mail className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight">InboxFlow</span>
        </Link>
        <Button variant="ghost" asChild>
          <Link to="/" search={{}}>
            <ArrowLeft aria-hidden="true" />
            Back
          </Link>
        </Button>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 pb-20 pt-6">
        <section className="w-full max-w-md rounded-3xl border bg-card p-7 shadow-lift sm:p-9" aria-labelledby="sign-in-title">
          <h1 id="sign-in-title" className="text-3xl font-extrabold tracking-tight">
            Sign in to InboxFlow
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Your account keeps your Gmail connection private to you. After signing in you choose whether to connect your inbox.
          </p>

          {user ? (
            <div className="mt-7">
              <p className="text-sm">
                You are signed in as <span className="font-medium">{user.email}</span>.
              </p>
              <Button asChild size="lg" className="mt-4 h-11 w-full rounded-xl">
                <Link to="/" search={{}}>Open my inbox</Link>
              </Button>
            </div>
          ) : (
            <div className="mt-7 space-y-3">
              <GoogleButton onClick={() => void signIn("google")} disabled={pending !== null} />
              <LovableButton onClick={() => void signIn("lovable")} disabled={pending !== null} />
              <p className="min-h-5 text-sm text-destructive" role="alert">
                {problem}
              </p>
            </div>
          )}

          <div className="mt-5 flex gap-2.5 border-t pt-5 text-xs leading-5 text-muted-foreground">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>Signing in does not give InboxFlow access to your emails. That is a separate step you approve on Google's own screen.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
