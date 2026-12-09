import { useState, type FormEvent } from "react";
import { ChevronsUpDown, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EmailAccount, EmailProvider } from "@/lib/email-data";
import { ALL_ACCOUNTS } from "@/lib/email-logic";
import { cn } from "@/lib/utils";

const providers: EmailProvider[] = ["Gmail", "Outlook", "Yahoo Mail"];

interface AccountSwitcherProps {
  accounts: EmailAccount[];
  activeAccountId: string;
  onChange: (accountId: string) => void;
  /** Returns a message when the account can't be added. */
  onAdd: (provider: EmailProvider, address: string) => string | null;
}

export function AccountSwitcher({ accounts, activeAccountId, onChange, onAdd }: AccountSwitcherProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [provider, setProvider] = useState<EmailProvider>("Gmail");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");

  const active = accounts.find((account) => account.id === activeAccountId);
  const label = active ? active.address : "All accounts";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = address.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    const problem = onAdd(provider, trimmed);
    if (problem) {
      setError(problem);
      return;
    }
    setDialogOpen(false);
    setAddress("");
    setError("");
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="min-w-0 max-w-full" aria-label={`Switch email account, viewing ${label}`}>
            <span className="truncate">{label}</span>
            <ChevronsUpDown className="shrink-0 text-muted-foreground" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Email accounts</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={activeAccountId} onValueChange={onChange}>
            {accounts.length > 1 && (
              <DropdownMenuRadioItem value={ALL_ACCOUNTS}>
                <span className="min-w-0">
                  <span className="block">All accounts</span>
                  <span className="block text-xs text-muted-foreground">{accounts.length} inboxes combined</span>
                </span>
              </DropdownMenuRadioItem>
            )}
            {accounts.map((account) => (
              <DropdownMenuRadioItem key={account.id} value={account.id}>
                <span className="min-w-0">
                  <span className="block truncate">{account.address}</span>
                  <span className="block text-xs text-muted-foreground">{account.provider}</span>
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setDialogOpen(true)}>
            <Plus aria-hidden="true" />
            Add another account
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Add another account</DialogTitle>
              <DialogDescription>Sign in to another inbox to manage it here alongside your others.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Email provider">
              {providers.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={provider === item}
                  onClick={() => setProvider(item)}
                  className={cn(
                    "rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                    provider === item ? "border-primary bg-secondary" : "bg-card hover:bg-accent",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-account-address">Email address</Label>
              <Input
                id="new-account-address"
                type="email"
                value={address}
                onChange={(event) => {
                  setAddress(event.target.value);
                  setError("");
                }}
                placeholder="you@example.com"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "new-account-error" : undefined}
              />
              {error && <p id="new-account-error" className="text-sm text-destructive" role="alert">{error}</p>}
            </div>
            <p className="text-xs leading-5 text-muted-foreground">
              Sign-in is simulated in this demo: no password is needed and a sample inbox is loaded.
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">Sign in with {provider}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
