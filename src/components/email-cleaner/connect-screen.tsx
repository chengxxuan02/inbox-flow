import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Link2,
  ListFilter,
  LoaderCircle,
  Mail,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { EmailProvider } from "@/lib/email-data";
import { cn } from "@/lib/utils";

const providers: EmailProvider[] = ["Gmail", "Outlook", "Yahoo Mail"];

interface ConnectScreenProps {
  onConnect: (provider: EmailProvider) => void;
  onBack: () => void;
}

export function ConnectScreen({ onConnect, onBack }: ConnectScreenProps) {
  const [provider, setProvider] = useState<EmailProvider>("Gmail");
  const [connecting, setConnecting] = useState(false);

  const connect = () => {
    setConnecting(true);
    window.setTimeout(() => onConnect(provider), 900);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-5 sm:px-8">
          <div className="mr-auto flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest text-forest-foreground">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">InboxFlow</span>
          </div>
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft aria-hidden="true" />
            Back
          </Button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_420px] lg:items-center lg:gap-20 lg:py-28">
        <section>
          <p className="mb-4 text-sm font-medium text-muted-foreground">Sign in</p>
          <h1 className="max-w-xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Connect an inbox to get started.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground">
            Connect your inbox to find important messages, protect useful promotions, and remove unwanted email with confidence.
          </p>

          <div className="mt-10 space-y-6">
            {[
              { icon: Link2, title: "Connect your email", text: "Start with a secure connection to your provider." },
              { icon: ListFilter, title: "See what matters", text: "A dashboard for work, job applications, replies you owe, and promotions." },
              { icon: Trash2, title: "Clean up on your terms", text: "Sort advertisements automatically, keep useful offers, and clear spam." },
            ].map((item) => (
              <div key={item.title} className="flex gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border bg-card">
                  <item.icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-medium">{item.title}</h2>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-6 shadow-lift sm:p-8" aria-labelledby="connect-title">
          <h2 id="connect-title" className="text-xl font-semibold tracking-tight">Connect your inbox</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Choose your email provider to get started.</p>

          <div className="mt-6 space-y-2" role="group" aria-label="Email provider">
            {providers.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={provider === item}
                onClick={() => setProvider(item)}
                disabled={connecting}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors",
                  provider === item ? "border-primary bg-secondary" : "bg-card hover:bg-accent",
                )}
              >
                <span className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  {item}
                </span>
                {provider === item && <Check className="h-4 w-4" aria-hidden="true" />}
              </button>
            ))}
          </div>

          <Button className="mt-5 w-full" size="lg" onClick={connect} disabled={connecting}>
            {connecting ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                Connecting {provider}…
              </>
            ) : (
              <>
                Continue with {provider}
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </Button>
          <Button
            variant="ghost"
            className="mt-2 w-full text-muted-foreground"
            onClick={() => onConnect("Gmail")}
            disabled={connecting}
          >
            Explore the sample inbox
          </Button>

          <div className="mt-6 flex gap-2.5 border-t pt-5 text-xs leading-5 text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>This is a frontend demo with sample emails. No real account is connected or accessed.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
