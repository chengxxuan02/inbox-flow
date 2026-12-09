import { Bookmark, BookmarkCheck, Building2, Megaphone } from "lucide-react";

import { EmailRow, Tag } from "@/components/email-cleaner/email-row";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { EmailMessage } from "@/lib/email-data";
import { groupByCompany } from "@/lib/email-logic";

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
}: PromotionsViewProps) {
  const promotions = emails.filter((email) => email.category === "promotions");
  const advertisements = promotions.filter((email) => email.advertisement);
  const others = promotions.filter((email) => !email.advertisement);
  const companies = groupByCompany(promotions);
  const keptCount = promotions.filter((email) => email.kept).length;

  const renderList = (items: EmailMessage[]) => (
    <ul>
      {items.map((email) => (
        <EmailRow
          key={email.id}
          email={email}
          onOpen={onOpenEmail}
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
      <h1 className="text-2xl font-semibold tracking-tight">Promotions</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        Keep the offers and newsletters you find useful, and let advertisements sort themselves.
      </p>

      <section className="mt-6 rounded-lg border bg-card p-5" aria-label="Automatic advertisement sorting">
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

      <section className="mt-4 rounded-lg border bg-card p-5" aria-label="Group by company">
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
        <span className="font-medium text-foreground">{keptCount} kept.</span> Kept promotions stay in your inbox during spam cleanup.
      </p>

      {promotions.length === 0 ? (
        <div className="mt-4 rounded-lg border bg-card px-6 py-14 text-center text-sm text-muted-foreground">No promotions to review right now.</div>
      ) : groupedByCompany ? (
        <div data-testid="company-groups">
          {companies.map((group) => (
            <section key={group.company} className="mt-4 overflow-hidden rounded-lg border bg-card" aria-label={`Emails from ${group.company}`}>
              <SectionHeader title={group.company} count={group.emails.length} />
              {renderList(group.emails)}
            </section>
          ))}
        </div>
      ) : autoSortAds ? (
        <>
          <section className="mt-4 overflow-hidden rounded-lg border bg-card" aria-label="Advertisements">
            <SectionHeader title="Advertisements" count={advertisements.length} />
            {advertisements.length > 0 ? renderList(advertisements) : <Empty text="No advertisements." />}
          </section>
          <section className="mt-4 overflow-hidden rounded-lg border bg-card" aria-label="Newsletters and updates">
            <SectionHeader title="Newsletters and updates" count={others.length} />
            {others.length > 0 ? renderList(others) : <Empty text="No other promotions." />}
          </section>
        </>
      ) : (
        <section className="mt-4 overflow-hidden rounded-lg border bg-card" aria-label="All promotions">
          <SectionHeader title="All promotions" count={promotions.length} />
          {renderList(promotions)}
        </section>
      )}
    </div>
  );
}

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <div className="flex items-center justify-between border-b px-4 py-3 sm:px-5">
      <h2 className="text-sm font-medium">{title}</h2>
      <span className="text-xs tabular-nums text-muted-foreground">{count}</span>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="px-5 py-8 text-center text-sm text-muted-foreground">{text}</p>;
}
