import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

import { ChartCard } from "@/components/email-cleaner/overview-section";
import { ScoreGauge } from "@/components/inboxflow/motion-bits";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { EmailMessage } from "@/lib/email-data";
import { inboxHealth, periodReport, weeklyVolume } from "@/lib/insights-logic";
import { formatSize, totalSizeKb } from "@/lib/smart-inbox";

const periods = { weekly: { label: "Weekly", days: 7, noun: "week" }, monthly: { label: "Monthly", days: 30, noun: "month" } } as const;
type Period = keyof typeof periods;

interface InsightsViewProps {
  emails: EmailMessage[];
  /** Emails moved to trash in this demo session. */
  trashedEmails: EmailMessage[];
  /** Emails the user archived in this demo session. */
  archivedCount: number;
  unsubscribed: Set<string>;
}

const change = (now: number, before: number) => {
  if (before === 0) return now === 0 ? "No change" : "New activity";
  const percent = Math.round(((now - before) / before) * 100);
  return percent === 0 ? "No change" : `${percent > 0 ? "+" : ""}${percent}%`;
};

export function InsightsView({ emails, trashedEmails, archivedCount, unsubscribed }: InsightsViewProps) {
  const [period, setPeriod] = useState<Period>("weekly");
  const { days, noun } = periods[period];
  const report = periodReport(emails, days);
  const health = inboxHealth(emails, unsubscribed);
  const subscriptionTrend = weeklyVolume(emails.filter((email) => email.category === "promotions" || email.category === "newsletters"), 8);
  const busiest = Math.max(1, ...report.topSenders.map((item) => item.count));
  const readPoints = Math.round((report.readRate - report.previousReadRate) * 100);

  const tiles = [
    { label: "Inbox growth", value: `${report.received} received`, note: `${change(report.received, report.previousReceived)} vs the ${noun} before` },
    {
      label: "Email engagement",
      value: `${Math.round(report.readRate * 100)}% read`,
      note: `${readPoints === 0 ? "No change" : `${readPoints > 0 ? "+" : ""}${readPoints} points`} vs the ${noun} before`,
    },
    {
      label: "Subscription emails",
      value: String(report.subscriptionEmails),
      note: `${change(report.subscriptionEmails, report.previousSubscriptionEmails)} vs the ${noun} before`,
    },
    { label: "Emails cleaned", value: String(trashedEmails.length + archivedCount), note: "Trashed or archived since you opened InboxFlow" },
    { label: "Storage recovered", value: formatSize(totalSizeKb(trashedEmails)), note: "Freed once the trash is emptied" },
  ];

  const suggestions = health.factors.filter((factor) => factor.lost > 0).sort((a, b) => b.lost - a.lost);

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Email Insights</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">How your inbox is doing, and what would improve it.</p>
        </div>
        <div className="flex shrink-0 gap-1 self-start rounded-2xl border bg-card shadow-soft p-1" role="group" aria-label="Report period">
          {(Object.keys(periods) as Period[]).map((item) => (
            <Button key={item} variant={period === item ? "secondary" : "ghost"} size="sm" aria-pressed={period === item} onClick={() => setPeriod(item)}>
              {periods[item].label}
            </Button>
          ))}
        </div>
      </div>

      <section className="mt-6 rounded-2xl border bg-card shadow-soft p-4 sm:p-5" aria-label="Inbox health score">
        <div className="grid gap-5 md:grid-cols-[13rem_minmax(0,1fr)] md:items-center">
          <div className="flex flex-col items-center gap-3">
            <h2 className="text-base font-semibold tracking-tight">Inbox health score</h2>
            <ScoreGauge score={health.score} size={176} testId="health-score" />
          </div>
          <div>
            <p className="text-sm leading-6 text-muted-foreground">
              The score starts at 100 and loses points for five things. This is exactly how it was worked out:
            </p>
            <ul className="mt-3 space-y-3">
              {health.factors.map((factor) => (
                <li key={factor.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{factor.label}</p>
                    <p className="text-muted-foreground">{factor.detail}</p>
                  </div>
                  <p className="tabular-nums">
                    −{factor.lost} <span className="text-muted-foreground">of {factor.max}</span>
                  </p>
                  <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${100 - (factor.lost / factor.max) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {suggestions.length > 0 && (
          <div className="mt-5 border-t pt-4">
            <h3 className="text-sm font-medium">How to improve your score</h3>
            <ul className="mt-2 space-y-1.5">
              {suggestions.map((factor) => (
                <li key={factor.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
                  <span>{factor.suggestion} <span className="text-muted-foreground">Worth up to {factor.lost} points.</span></span>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/" search={factor.view === "inbox" ? { view: "inbox", status: "unread", sort: "oldest" } : { view: factor.view }}>
                      {factor.view === "inbox" ? "Open unread" : factor.view === "cleanup" ? "Open Clean Up" : "Open Subscriptions"}
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5" aria-label={`${periods[period].label} report`}>
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-2xl border bg-card shadow-soft p-3 sm:p-4">
            <dt className="text-xs text-muted-foreground">{tile.label}</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums tracking-tight">{tile.value}</dd>
            <dd className="mt-0.5 text-xs text-muted-foreground">{tile.note}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Most frequent senders" hint={`Who wrote most in the last ${days} days.`}>
          {report.topSenders.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No emails in this period.</p>
          ) : (
            <ul className="space-y-2.5">
              {report.topSenders.map((item) => (
                <li key={item.sender} className="text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="truncate">{item.sender}</span>
                    <span className="tabular-nums text-muted-foreground">{item.count}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(item.count / busiest) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>

        <ChartCard title="Subscription trends" hint="Newsletters and promotions received per week, last 8 weeks.">
          <ChartContainer config={{ count: { label: "Emails" } }} className="aspect-auto h-48 w-full">
            <LineChart data={subscriptionTrend} margin={{ left: 0, right: 12, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
              <YAxis width={28} tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line dataKey="count" type="monotone" stroke="var(--primary)" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ChartContainer>
        </ChartCard>
      </div>
    </div>
  );
}
