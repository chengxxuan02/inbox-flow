import { lazy, Suspense, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { ArrowUpRight, Sparkles } from "lucide-react";

import { categoryColorVar } from "@/components/inboxflow/category-colors";
import { AnimatedNumber, ScoreGauge, spotlightMove } from "@/components/inboxflow/motion-bits";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { potentialSavingsKb } from "@/lib/cleanup-logic";
import type { EmailMessage } from "@/lib/email-data";
import {
  categoryDistribution,
  dailyActivity,
  inboxHealth,
  inboxStats,
  monthlyGrowth,
  storageTree,
  topSenders,
  weeklyVolume,
} from "@/lib/insights-logic";
import { baseSmartCategory, dayBefore, daysOld, formatSize, totalSizeKb } from "@/lib/smart-inbox";
import type { IndexSearch } from "@/routes/index";
import { cn } from "@/lib/utils";

// The bubble map and treemap are loaded only in the browser, after the page is showing.
const BubbleMap = lazy(() => import("@/components/inboxflow/nivo-charts").then((module) => ({ default: module.BubbleMap })));
const StorageTreemap = lazy(() => import("@/components/inboxflow/nivo-charts").then((module) => ({ default: module.StorageTreemap })));

const chartConfig = { count: { label: "Emails" }, running: { label: "Emails in total" } };
const ranges = [
  { days: 30, label: "30 days", months: 2 },
  { days: 90, label: "90 days", months: 3 },
  { days: 180, label: "6 months", months: 6 },
  { days: 365, label: "1 year", months: 12 },
] as const;
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const emailsNoun = (count: number) => `${count} ${count === 1 ? "email" : "emails"}`;

interface OverviewSectionProps {
  emails: EmailMessage[];
  unsubscribed: Set<string>;
}

export function OverviewSection({ emails, unsubscribed }: OverviewSectionProps) {
  const navigate = useNavigate();
  const [question, setQuestion] = useState("");
  const [rangeDays, setRangeDays] = useState<number>(365);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const go = (search: IndexSearch) => void navigate({ to: "/", search });

  const range = ranges.find((item) => item.days === rangeDays) ?? ranges[3];
  const rangeFrom = dayBefore(range.days - 1);
  const ranged = emails.filter((email) => daysOld(email) < range.days);
  const inRange = (search: IndexSearch): IndexSearch => (range.days === 365 ? search : { ...search, from: rangeFrom });

  const stats = inboxStats(emails, unsubscribed);
  const savings = potentialSavingsKb(emails);
  const health = inboxHealth(emails, unsubscribed);
  const distribution = categoryDistribution(ranged);
  const bubbles = distribution.map((item) => {
    const members = ranged.filter((email) => baseSmartCategory(email) === item.category);
    return {
      id: item.category,
      label: item.label,
      category: item.category,
      value: item.count,
      unread: members.filter((email) => email.unread).length,
      storageKb: totalSizeKb(members),
    };
  });
  const tree = storageTree(ranged);
  const weeks = weeklyVolume(ranged, Math.min(52, Math.ceil(range.days / 7)));
  const months = monthlyGrowth(ranged, range.months);
  const senders = topSenders(ranged, 6);
  const subscriptionWeeks = weeklyVolume(
    ranged.filter((email) => email.category === "promotions" || email.category === "newsletters"),
    Math.min(26, Math.ceil(range.days / 7)),
  );
  const days = dailyActivity(emails, 364);
  const busiest = Math.max(1, ...days.map((day) => day.count));
  const hovered = days.find((day) => day.day === hoveredDay);
  const rangedUnread = ranged.filter((email) => email.unread).length;
  const rangedRead = ranged.length - rangedUnread;
  const readShare = ranged.length === 0 ? 0 : (rangedRead / ranged.length) * 100;

  const ask = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (trimmed) go({ view: "assistant", ask: trimmed });
  };

  return (
    <div className="mt-6 space-y-5">
      <form onSubmit={ask} className="glass grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-2xl border p-2 shadow-soft" aria-label="Ask the AI assistant">
        <div className="relative min-w-0">
          <Sparkles className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" aria-hidden="true" />
          <Input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={300}
            className="h-11 border-0 bg-transparent pl-10 shadow-none focus-visible:ring-0"
            placeholder="Ask the assistant, e.g. “Show emails with large attachments”"
            aria-label="Ask the assistant about your inbox"
          />
        </div>
        <Button type="submit" className="h-11 rounded-xl px-5" disabled={!question.trim()}>Ask</Button>
      </form>

      <nav className="grid grid-cols-2 gap-4 lg:grid-cols-12" aria-label="Inbox numbers">
        <Link
          to="/"
          search={{ view: "insights" }}
          onMouseMove={spotlightMove}
          data-testid="overview-health"
          className="spotlight col-span-2 flex flex-col justify-between gap-5 rounded-3xl bg-forest p-6 text-forest-foreground shadow-lift transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:col-span-4 lg:row-span-2"
        >
          <span className="flex items-center justify-between text-sm font-medium">
            Inbox health score
            <ArrowUpRight className="h-4 w-4 opacity-70" aria-hidden="true" />
          </span>
          <span className="flex justify-center">
            <ScoreGauge score={health.score} size={176} trackClassName="text-forest-foreground/15" arcClassName="text-sage" />
          </span>
          <span className="text-sm leading-6 opacity-80">
            {health.score >= 80 ? "Your inbox is in good shape." : health.score >= 60 ? "A little tidying would go a long way." : "There is clutter worth clearing."}{" "}
            See what is behind the score.
          </span>
        </Link>

        <StatTile className="col-span-2 bg-card lg:col-span-4" label="Total emails" search={{ view: "inbox" }} note={`${stats.thisWeek} arrived this week`} big>
          <AnimatedNumber value={stats.total} />
        </StatTile>
        <StatTile className="bg-lavender lg:col-span-2" label="Unread" search={{ view: "inbox", status: "unread" }}>
          <AnimatedNumber value={stats.unread} />
        </StatTile>
        <StatTile className="bg-peach lg:col-span-2" label="Promotional" search={{ view: "inbox", category: "promotions" }}>
          <AnimatedNumber value={stats.promotional} />
        </StatTile>
        <StatTile className="bg-secondary lg:col-span-2" label="Active subscriptions" search={{ view: "subscriptions" }}>
          <AnimatedNumber value={stats.activeSubscriptions} />
        </StatTile>
        <StatTile className="bg-card lg:col-span-3" label="Storage used" search={{ view: "inbox", sort: "largest" }}>
          <AnimatedNumber value={stats.storageKb} format={formatSize} />
        </StatTile>
        <StatTile className="bg-card lg:col-span-3" label="Potential savings" search={{ view: "cleanup" }}>
          <AnimatedNumber value={savings} format={formatSize} />
        </StatTile>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Your inbox, visualised</h2>
          <p className="mt-1 text-sm text-muted-foreground">Hover for details. Select any bubble, block, day or bar to open those emails.</p>
        </div>
        <div className="flex gap-1 rounded-full border bg-card p-1 shadow-soft" role="group" aria-label="Date range">
          {ranges.map((item) => (
            <button
              key={item.days}
              type="button"
              aria-pressed={item.days === range.days}
              onClick={() => setRangeDays(item.days)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                item.days === range.days ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard className="lg:col-span-7" title="Email bubble map" hint="Each bubble is a category; bigger bubbles hold more emails.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_13rem] md:items-center">
            <div className="h-80" data-testid="bubble-map">
              <Suspense fallback={<Skeleton className="h-full w-full rounded-2xl" />}>
                {bubbles.length > 0 ? (
                  <BubbleMap data={bubbles} onSelect={(category) => go(inRange({ view: "inbox", category }))} />
                ) : (
                  <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No emails in this period.</p>
                )}
              </Suspense>
            </div>
            <ul className="space-y-0.5" aria-label="Categories">
              {distribution.map((item) => (
                <li key={item.category}>
                  <Link
                    to="/"
                    search={inRange({ view: "inbox", category: item.category })}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: `var(${categoryColorVar[item.category]})` }} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                    <span className="tabular-nums text-muted-foreground">{item.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </ChartCard>

        <ChartCard className="lg:col-span-5" title="Storage treemap" hint="What takes up space, by category and sender. Select a block to see its largest emails.">
          <div className="h-80" data-testid="storage-treemap">
            <Suspense fallback={<Skeleton className="h-full w-full rounded-2xl" />}>
              {tree.length > 0 ? (
                <StorageTreemap
                  data={tree}
                  onSelect={(node) =>
                    go(inRange(node.sender ? { view: "inbox", q: node.sender, sort: "largest" } : { view: "inbox", category: node.category, sort: "largest" }))
                  }
                />
              ) : (
                <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No emails in this period.</p>
              )}
            </Suspense>
          </div>
        </ChartCard>

        <ChartCard className="lg:col-span-12" title="Email activity" hint="Every day of the past year, oldest on the left. Darker days had more email.">
          <div className="overflow-x-auto pb-1">
            <div className="min-w-[44rem]">
              <div className="mb-1 grid grid-flow-col gap-[3px] text-[10px] text-muted-foreground" style={{ gridTemplateColumns: "repeat(52, minmax(0, 1fr))" }} aria-hidden="true">
                {Array.from({ length: 52 }, (_, week) => {
                  const first = days[week * 7];
                  const before = week === 0 ? undefined : days[(week - 1) * 7];
                  const month = first ? Number(first.day.slice(5, 7)) : 0;
                  const changed = first && (!before || before.day.slice(5, 7) !== first.day.slice(5, 7));
                  return <span key={week}>{changed ? monthNames[month - 1] : ""}</span>;
                })}
              </div>
              <div
                className="grid grid-flow-col grid-rows-7 gap-[3px]"
                style={{ gridTemplateColumns: "repeat(52, minmax(0, 1fr))" }}
                role="group"
                aria-label="Daily email activity"
                onMouseLeave={() => setHoveredDay(null)}
              >
                {days.map((day) => (
                  <button
                    key={day.day}
                    type="button"
                    onClick={() => go({ view: "inbox", from: day.day, to: day.day })}
                    onMouseEnter={() => setHoveredDay(day.day)}
                    onFocus={() => setHoveredDay(day.day)}
                    title={`${day.label}: ${emailsNoun(day.count)}`}
                    aria-label={`${day.label}: ${emailsNoun(day.count)}`}
                    className="aspect-square rounded-[4px] border border-transparent transition-transform hover:scale-125 hover:border-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    style={{
                      background: day.count === 0 ? "var(--muted)" : `color-mix(in oklab, var(--primary) ${Math.round(18 + (day.count / busiest) * 82)}%, var(--muted))`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
          <p className="mt-3 text-sm text-muted-foreground" role="status" data-testid="heatmap-status">
            {hovered ? (
              <>
                <span className="font-medium text-foreground">{hovered.label}, {hovered.day.slice(0, 4)}</span> · {emailsNoun(hovered.count)}
              </>
            ) : (
              "Point at a day to see its count."
            )}
          </p>
        </ChartCard>

        <ChartCard className="lg:col-span-7" title="Email volume over time" hint="Emails per week. Select a week to see its emails.">
          <ChartContainer config={chartConfig} className="aspect-auto h-56 w-full">
            <AreaChart
              data={weeks}
              margin={{ left: 0, right: 12, top: 8 }}
              className="cursor-pointer"
              onClick={(state) => {
                const week = typeof state?.activeTooltipIndex === "number" ? weeks[state.activeTooltipIndex] : undefined;
                if (week) go({ view: "inbox", from: week.from, to: week.to });
              }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={28} />
              <YAxis width={28} tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area dataKey="count" type="monotone" stroke="var(--primary)" strokeWidth={2} fill="var(--sage)" fillOpacity={0.35} animationDuration={500} activeDot={{ r: 5 }} />
            </AreaChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard className="lg:col-span-5" title="Most frequent senders" hint="Select a sender to see their emails.">
          <ChartContainer config={chartConfig} className="aspect-auto h-56 w-full">
            <BarChart data={senders} layout="vertical" margin={{ left: 0, right: 12 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="sender" width={130} tickLine={false} axisLine={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="sender" />} />
              <Bar
                dataKey="count"
                radius={6}
                fill="var(--chart-2)"
                animationDuration={500}
                className="cursor-pointer"
                onClick={(_, index) => {
                  const item = senders[index];
                  if (item) go(inRange({ view: "inbox", q: item.sender }));
                }}
              />
            </BarChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard className="lg:col-span-5" title="Monthly inbox growth" hint="Emails received each month. Select a month to see its emails.">
          <ChartContainer config={chartConfig} className="aspect-auto h-52 w-full">
            <BarChart data={months} margin={{ left: 0, right: 12, top: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis width={28} tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Bar
                dataKey="count"
                radius={6}
                fill="var(--chart-3)"
                animationDuration={500}
                className="cursor-pointer"
                onClick={(_, index) => {
                  const month = months[index];
                  if (month) go({ view: "inbox", from: month.from, to: month.to });
                }}
              />
            </BarChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard className="lg:col-span-4" title="Subscription activity" hint="Newsletters and promotions received per week.">
          <ChartContainer config={chartConfig} className="aspect-auto h-52 w-full">
            <LineChart
              data={subscriptionWeeks}
              margin={{ left: 0, right: 12, top: 8 }}
              className="cursor-pointer"
              onClick={() => go({ view: "subscriptions" })}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={28} />
              <YAxis width={28} tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line dataKey="count" type="monotone" stroke="var(--chart-4)" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} animationDuration={500} />
            </LineChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard className="lg:col-span-3" title="Read versus unread" hint="In the chosen period.">
          <p className="font-display text-4xl font-bold tracking-tight">
            <AnimatedNumber value={Math.round(readShare)} />%
          </p>
          <p className="text-xs text-muted-foreground">of emails were opened</p>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-lavender" aria-hidden="true">
            <div className="rounded-full bg-primary transition-[width] duration-500" style={{ width: `${readShare}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-1 text-sm">
            <Link to="/" search={inRange({ view: "inbox", status: "read" })} className="rounded-lg px-2 py-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
              <span className="font-medium tabular-nums">{rangedRead}</span> read
            </Link>
            <Link to="/" search={inRange({ view: "inbox", status: "unread" })} className="rounded-lg px-2 py-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
              <span className="font-medium tabular-nums">{rangedUnread}</span> unread
            </Link>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}

interface StatTileProps {
  label: string;
  search: IndexSearch;
  className?: string;
  note?: string;
  big?: boolean;
  children: ReactNode;
}

function StatTile({ label, search, className, note, big = false, children }: StatTileProps) {
  return (
    <Link
      to="/"
      search={search}
      onMouseMove={spotlightMove}
      className={cn(
        "spotlight group flex min-h-32 flex-col justify-between rounded-3xl border p-5 shadow-soft transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      <span className="flex items-center justify-between gap-2 text-sm font-medium">
        <span className="min-w-0 leading-5">{label}</span>
        <ArrowUpRight className="h-4 w-4 shrink-0 self-start opacity-40 transition-opacity group-hover:opacity-100" aria-hidden="true" />
      </span>
      <span>
        <span className={cn("block font-display font-bold tracking-tight", big ? "text-6xl sm:text-7xl" : "text-3xl sm:text-4xl")}>{children}</span>
        {note && <span className="mt-1 block text-sm text-muted-foreground">{note}</span>}
      </span>
    </Link>
  );
}

export function ChartCard({ title, hint, children, className }: { title: string; hint: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 rounded-3xl border bg-card p-5 shadow-soft sm:p-6", className)} aria-label={title}>
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}
