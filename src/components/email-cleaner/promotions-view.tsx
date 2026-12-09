import { useState } from "react";
import { Bookmark, BookmarkCheck, Building2, Megaphone, Trash2 } from "lucide-react";

import { EmailRow, Tag } from "@/components/email-cleaner/email-row";
import { SelectionBar, useSelection } from "@/components/email-cleaner/selection";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { EmailMessage } from "@/lib/email-data";
import { groupByCompany, promotionsToClear } from "@/lib/email-logic";

interface PromotionsViewProps {
  emails: EmailMessage[];
  autoSortAds: boolean;
  detectedAdCount: number;
  unsortedAdCount: number;
  groupedByCompany: boolean;
  onGroupedByCompanyChange: (enabled: boolean) => void;
  onAutoSortChange: (enabled: boolean) => void;
  onOpenEmail: (id: string) => void;
  onToggleKept: (email: EmailMessage) => void;
  onNotAdvertisement: (email: EmailMessage) => void;
  onTrash: (ids: string[]) => void;
}

/** A bulk delete waiting for confirmation: the whole page, or one company. */
interface PendingDelete {
  label: string;
  ids: string[];
  keptCount: number;
}

export function PromotionsView({
  emails,
  autoSortAds,
  detectedAdCount,
  unsortedAdCount,
  groupedByCompany,
  onGroupedByCompanyChange,
  onAutoSortChange,
  onOpenEmail,
  onToggleKept,
  onNotAdvertisement,
  onTrash,
}: PromotionsViewProps) {
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const promotions = emails.filter((email) => email.category === "promotions");
  const advertisements = promotions.filter((email) => email.advertisement);
  const others = promotions.filter((email) => !email.advertisement);
  const companies = groupByCompany(promotions);
  const keptCount = promotions.filter((email) => email.kept).length;
  const selection = useSelection(promotions.map((email) => email.id));

  // Bulk deletes skip kept promotions; ticking an email by hand always includes it.
  const askToDelete = (label: string, items: EmailMessage[]) => {
    const ids = promotionsToClear(items).map((email) => email.id);
    setPending({ label, ids, keptCount: items.length - ids.length });
  };
  const clearable = promotionsToClear(promotions).length;

  const renderList = (items: EmailMessage[]) => (
    <ul>
      {items.map((email) => (
        <EmailRow
          key={email.id}
          email={email}
          onOpen={onOpenEmail}
          selection={{ checked: selection.selected.has(email.id), onToggle: () => selection.toggle(email.id) }}
          onTrash={(item) => onTrash([item.id])}
          badges={
            email.advertisement || email.kept ? (
              <>
                {email.advertisement && <Tag>Advertisement</Tag>}
                {email.kept && <Tag tone="success">Kept</Tag>}
              </>
            ) : undefined
          }
          actions={
            <>
              {email.advertisement && (
                <Button variant="ghost" size="sm" onClick={() => onNotAdvertisement(email)} aria-label={`${email.sender} is not an advertisement`}>
                  Not an ad
                </Button>
              )}
              <Button
                variant={email.kept ? "secondary" : "outline"}
                size="sm"
                onClick={() => onToggleKept(email)}
                aria-pressed={email.kept}
                aria-label={`${email.kept ? "Stop keeping" : "Keep"} email from ${email.sender}`}
              >
                {email.kept ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
                {email.kept ? "Kept" : "Keep"}
              </Button>
            </>
          }
        />
      ))}
    </ul>
  );

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Promotions</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Keep the offers and newsletters you find useful, and let advertisements sort themselves.
          </p>
        </div>
        {clearable > 0 && (
          <Button variant="destructive" className="shrink-0 self-start" onClick={() => askToDelete("all promotions", promotions)}>
            <Trash2 aria-hidden="true" />
            Delete {clearable} {clearable === 1 ? "promotion" : "promotions"}
          </Button>
        )}
      </div>

      <section className="mt-6 rounded-2xl border bg-card shadow-soft p-5" aria-label="Automatic advertisement sorting">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="flex min-w-0 gap-3">
            <Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="min-w-0">
              <Label htmlFor="auto-sort-ads" className="text-sm font-medium">Sort advertisements automatically</Label>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Emails about sales, discounts, and deals are filed under Promotions and labelled as advertisements, wherever they arrive.
              </p>
            </div>
          </div>
          <Switch id="auto-sort-ads" checked={autoSortAds} onCheckedChange={onAutoSortChange} />
        </div>
        <p className="mt-4 border-t pt-4 text-sm" role="status">
          {autoSortAds ? (
            <>
              <span className="font-medium">{advertisements.length} {advertisements.length === 1 ? "advertisement" : "advertisements"} sorted.</span>{" "}
              <span className="text-muted-foreground">Use “Not an ad” on any email that was sorted by mistake.</span>
            </>
          ) : detectedAdCount > 0 ? (
            <>
              <span className="font-medium">{detectedAdCount} {detectedAdCount === 1 ? "email looks" : "emails look"} like advertisements</span>
              <span className="text-muted-foreground">
                {unsortedAdCount > 0 ? `, including ${unsortedAdCount} outside Promotions. ` : ". "}
                Turn this on to sort them.
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">No advertisements found in this inbox.</span>
          )}
        </p>
      </section>

      <section className="mt-4 rounded-2xl border bg-card shadow-soft p-5" aria-label="Group by company">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="flex min-w-0 gap-3">
            <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="min-w-0">
              <Label htmlFor="group-by-company" className="text-sm font-medium">Group emails from the same company</Label>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {groupedByCompany
                  ? `${promotions.length} ${promotions.length === 1 ? "promotion" : "promotions"} from ${companies.length} ${companies.length === 1 ? "company" : "companies"}.`
                  : "See every promotion from one company together instead of in separate rows."}
              </p>
            </div>
          </div>
          <Switch id="group-by-company" checked={groupedByCompany} onCheckedChange={onGroupedByCompanyChange} />
        </div>
      </section>

      <p className="mt-4 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{keptCount} kept.</span> Kept promotions stay in your inbox when you delete promotions in bulk or clear spam.
      </p>

      <SelectionBar count={selection.selected.size} onClear={selection.clear}>
        <Button variant="outline" size="sm" onClick={() => onTrash([...selection.selected])}>
          <Trash2 aria-hidden="true" />
          Move to trash
        </Button>
      </SelectionBar>

      {promotions.length === 0 ? (
        <div className="mt-4 rounded-2xl border bg-card shadow-soft px-6 py-14 text-center text-sm text-muted-foreground">No promotions to review right now.</div>
      ) : groupedByCompany ? (
        <div data-testid="company-groups">
          {companies.map((group) => (
            <section key={group.company} className="mt-4 overflow-hidden rounded-2xl border bg-card shadow-soft" aria-label={`Emails from ${group.company}`}>
              <SectionHeader
                title={group.company}
                emails={group.emails}
                selection={selection}
                onDeleteAll={() => askToDelete(`promotions from ${group.company}`, group.emails)}
              />
              {renderList(group.emails)}
            </section>
          ))}
        </div>
      ) : autoSortAds ? (
        <>
          <section className="mt-4 overflow-hidden rounded-2xl border bg-card shadow-soft" aria-label="Advertisements">
            <SectionHeader title="Advertisements" emails={advertisements} selection={selection} />
            {advertisements.length > 0 ? renderList(advertisements) : <Empty text="No advertisements." />}
          </section>
          <section className="mt-4 overflow-hidden rounded-2xl border bg-card shadow-soft" aria-label="Newsletters and updates">
            <SectionHeader title="Newsletters and updates" emails={others} selection={selection} />
            {others.length > 0 ? renderList(others) : <Empty text="No other promotions." />}
          </section>
        </>
      ) : (
        <section className="mt-4 overflow-hidden rounded-2xl border bg-card shadow-soft" aria-label="All promotions">
          <SectionHeader title="All promotions" emails={promotions} selection={selection} />
          {renderList(promotions)}
        </section>
      )}

      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Delete {pending?.ids.length} {pending?.ids.length === 1 ? "email" : "emails"}?
            </DialogTitle>
            <DialogDescription>
              This moves {pending?.label} to Trash, where you can still restore them.
              {pending && pending.keptCount > 0
                ? ` ${pending.keptCount} kept ${pending.keptCount === 1 ? "promotion stays" : "promotions stay"} in your inbox.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (pending) onTrash(pending.ids);
                setPending(null);
              }}
            >
              <Trash2 aria-hidden="true" />
              Move to trash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface SectionHeaderProps {
  title: string;
  emails: EmailMessage[];
  selection: ReturnType<typeof useSelection>;
  onDeleteAll?: () => void;
}

function SectionHeader({ title, emails, selection, onDeleteAll }: SectionHeaderProps) {
  const ids = emails.map((email) => email.id);
  const allSelected = ids.length > 0 && ids.every((id) => selection.selected.has(id));
  const clearable = promotionsToClear(emails).length;
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-2.5 sm:px-5">
      <Checkbox
        className="shrink-0"
        checked={allSelected}
        disabled={ids.length === 0}
        onCheckedChange={() => selection.setMany(ids, !allSelected)}
        aria-label={`Select all ${title}`}
      />
      <h2 className="min-w-0 truncate text-sm font-medium">
        {title} <span className="ml-1 text-xs font-normal tabular-nums text-muted-foreground">{emails.length}</span>
      </h2>
      {onDeleteAll && clearable > 0 ? (
        <Button variant="ghost" size="sm" className="-mr-2 text-destructive hover:text-destructive" onClick={onDeleteAll} aria-label={`Delete ${clearable} from ${title}`}>
          <Trash2 aria-hidden="true" />
          Delete {clearable}
        </Button>
      ) : (
        <span className="h-8" aria-hidden="true" />
      )}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="px-5 py-8 text-center text-sm text-muted-foreground">{text}</p>;
}
