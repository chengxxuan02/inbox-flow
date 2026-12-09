import { useState } from "react";
import { LogOut, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { EmailAccount } from "@/lib/email-data";

interface SettingsViewProps {
  accounts: EmailAccount[];
  aiConsent: boolean;
  onAiConsentChange: (allowed: boolean) => void;
  onRemoveAccount: (id: string) => void;
  onDeleteData: () => void;
  /** A real Gmail mailbox is connected instead of the sample inbox. */
  live: boolean;
}

export function SettingsView({ accounts, aiConsent, onAiConsentChange, onRemoveAccount, onDeleteData, live }: SettingsViewProps) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        {live
          ? "InboxFlow is connected to your Gmail: it shows your real emails, and archiving, trashing and marking as read here also happen in your mailbox. It cannot send email or delete anything for good."
          : "InboxFlow is running in demo mode: the emails are samples, and nothing is connected to a real mailbox."}
      </p>

      <section className="mt-6 rounded-2xl border bg-card shadow-soft p-4 sm:p-5" aria-label="Connected accounts">
        <h2 className="text-sm font-medium">Connected accounts</h2>
        <ul className="mt-3 divide-y">
          {accounts.map((account) => (
            <li key={account.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{account.address}</p>
                <p className="text-xs text-muted-foreground">{account.provider} · {live ? "can read, archive and trash" : "sample inbox"}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => onRemoveAccount(account.id)} aria-label={`Disconnect ${account.address}`}>
                <LogOut aria-hidden="true" />
                Disconnect
              </Button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">{live
            ? "Disconnecting removes InboxFlow's access to this mailbox. Your emails stay untouched in Gmail, and you can connect again later."
            : "Disconnecting an account removes its emails from InboxFlow. Add accounts from the account button at the top."}</p>
      </section>

      <section className="mt-4 rounded-2xl border bg-card shadow-soft p-4 sm:p-5" aria-label="Privacy">
        <h2 className="text-sm font-medium">Privacy</h2>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="min-w-0">
            <Label htmlFor="ai-consent" className="text-sm font-medium">Let the AI Assistant read email details</Label>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              When this is on, asking the assistant a question sends the sender, subject, date, size and a short preview of each email to an AI
              model. Full email bodies are never sent. When it is off, the assistant only shows its built-in recommendations.
            </p>
          </div>
          <Switch id="ai-consent" checked={aiConsent} onCheckedChange={onAiConsentChange} />
        </div>
      </section>

      <section className="mt-4 rounded-2xl border bg-card shadow-soft p-4 sm:p-5" aria-label="Your data">
        <h2 className="text-sm font-medium">Your data</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Delete everything InboxFlow holds: your changes, trash, archive, automation rules, unsubscribe choices and assistant permission.{" "}
          {live ? "Your emails in Gmail are not affected." : "In demo mode this returns you to a fresh sample inbox."}
        </p>
        <Button variant="destructive" size="sm" className="mt-3" onClick={() => setConfirming(true)}>
          <Trash2 aria-hidden="true" />
          Delete stored data
        </Button>
      </section>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete stored data?</DialogTitle>
            <DialogDescription>{live
                ? "Everything you changed in InboxFlow will be erased and your emails will be shown as they are in Gmail. Nothing in Gmail is deleted. This cannot be undone."
                : "Everything you changed in this demo will be erased and the sample inbox will start again. This cannot be undone."}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirming(false);
                onDeleteData();
              }}
            >
              Delete stored data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
