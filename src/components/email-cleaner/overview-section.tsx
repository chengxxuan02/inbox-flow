import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, XAxis, YAxis } from "recharts";
import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { potentialSavingsKb } from "@/lib/cleanup-logic";
import type { EmailMessage } from "@/lib/email-data";
import { categoryDistribution, dailyActivity, inboxStats, topSenders, weeklyVolume } from "@/lib/insights-logic";
import { dayBefore, formatSize } from "@/lib/smart-inbox";
import type { IndexSearch } from "@/routes/index";

/** A neutral shade for the nth of `total` chart segments, darkest first; follows the theme's own colours. */
export const shade = (index: number, total: number) =>
  `color-mix(in oklab, var(--foreground) ${Math.round(85 - (index / Math.max(1, total - 1)) * 65)}%, var(--background))`;

const chartConfig = { count: { label: "Emails" } };

interface OverviewSectionProps {
  emails: EmailMessage[];
  unsubscribed: Set<string>;
}

export function OverviewSection({ emails, unsubscribed }: OverviewSectionProps) {
  const navigate = useNavigate();
  const [question, setQuestion] = useState("");
  const go = (search: IndexSearch) => void navigate({ to: "/", search });

  const stats = inboxStats(emails, unsubscribed);
  const savings = potentialSavingsKb(emails);
  const distribution = categoryDistribution(emails);
  const weeks = weeklyVolume(emails, 12);
  const senders = topSenders(emails, 6);
  const days = dailyActivity(emails, 84);
  const busiest = Math.max(1, ...days.map((day) => day.count));
  const read = stats.total - stats.unread;
  const readShare = stats.total === 0 ? 0 : (read / stats.total) * 100;

  const tiles: { label: string; value: string; search: IndexSearch }[] = [
    { label: "Total emails", value: String(stats.total), search: { view: "inbox" } },
    { label: "Unread", value: String(stats.unread), search: { view: "inbox", status: "unread" } },
    { label: "Promotional", value: String(stats.promotional), search: { view: "inbox", category: "promotions" } },
    { label: "Active subscriptions", value: String(stats.activeSubscriptions), search: { view: "subscriptions" } },
    { label: "Received this week", value: String(stats.thisWeek), search: { view: "inbox", from: dayBefore(6) } },
    { label: "Storage used", value: formatSize(stats.storageKb), search: { view: "inbox", sort: "largest" } },
    { label: "Potential savings", value: formatSize(savings), search: { view: "cleanup" } },
  ];

  const ask = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (trimmed) go({ view: "assistant", ask: trimmed });
  };

  return (
    <div className="mt-6 space-y-4">
      <form onSubmit={ask} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-lg border bg-card p-3" aria-label="Ask the AI assistant">
        <div className="relative min-w-0">
          <Sparkles className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={300}
            className="h-11 pl-9"
            placeholder="Ask the assistant, e.g. “Show emails with large attachments”"
            aria-label="Ask the assistant about your inbox"
          />
        </div>
        <Button type="submit" className="h-11" disabled={!question.trim()}>Ask</Button>
      </form>

      <nav className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7" aria-label="Inbox numbers">
        {tiles.map((tile) => (
          <Link
            key={tile.label}
            to="/"
            search={tile.search}
            className="block rounded-lg border bg-card p-3 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="block text-xl font-semibold tabular-nums tracking-tight">{tile.value}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{tile.label}</span>
          </Link>
        ))}
      </nav>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Emails by category" hint="Select a category to see its emails.">
          <div className="grid items-center gap-4 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <ChartContainer config={chartConfig} className="mx-auto aspect-square h-44">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="label" />} />
                <Pie
                  data={distribution}
                  dataKey="count"
                  nameKey="label"
                  innerRadius={48}
                  outerRadius={80}
                  isAnimationActive={false}
                  strokeWidth={2}
                  onClick={(_, index) => {
                    const item = distribution[index];
                    if (item) go({ view: "inbox", category: item.category });
                  }}
                >
                  {distribution.map((item, index) => (
                    <Cell key={item.category} fill={shade(index, distribution.length)} className="cursor-pointer" />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <ul className="space-y-0.5" aria-label="Categories">
              {distribution.map((item, index) => (
                <li key={item.category}>
                  <Link
                    to="/"
                    search={{ view: "inbox", category: item.category }}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: shade(index, distribution.length) }} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                    <span className="tabular-nums text-muted-foreground">{item.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </ChartCard>

        <ChartCard title="Email volume over time" hint="Emails per week for the last 12 weeks. Select a week to see its emails.">
          <ChartContainer config={chartConfig} className="aspect-auto h-52 w-full">
            <LineChart
              data={weeks}
              margin={{ left: 0, right: 12, top: 8 }}
              className="cursor-pointer"
              onClick={(state) => {
                const week = typeof state?.activeTooltipIndex === "number" ? weeks[state.activeTooltipIndex] : undefined;
                if (week) go({ view: "inbox", from: week.from, to: week.to });
              }}
            >
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
              <YAxis width={28} tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line dataKey="count" type="monotone" stroke="var(--foreground)" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} isAnimationActive={false} />
            </LineChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard title="Most frequent senders" hint="Select a sender to see their emails.">
          <ChartContainer config={chartConfig} className="aspect-auto h-52 w-full">
            <BarChart data={senders} layout="vertical" margin={{ left: 0, right: 12 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="sender" width={130} tickLine={false} axisLine={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="sender" />} />
              <Bar
                dataKey="count"
                radius={3}
                fill="var(--chart-1)"
                isAnimationActive={false}
                className="cursor-pointer"
                onClick={(_, index) => {
                  const item = senders[index];
                  if (item) go({ view: "inbox", q: item.sender });
                }}
              />
            </BarChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard title="Daily activity" hint="The last 12 weeks, oldest on the left. Darker days had more email.">
          <div className="grid grid-flow-col grid-rows-7 gap-1" role="group" aria-label="Daily email activity">
            {days.map((day) => (
              <button
                key={day.day}
                type="button"
                onClick={() => go({ view: "inbox", from: day.day, to: day.day })}
                title={`${day.label}: ${day.count} ${day.count === 1 ? "email" : "emails"}`}
                aria-label={`${day.label}: ${day.count} ${day.count === 1 ? "email" : "emails"}`}
                className="h-5 rounded-sm border border-transparent hover:border-foreground focus-visible:outline-2 focus-visible:outline-ring"
                style={{
                  background:
                    day.count === 0
                      ? "var(--muted)"
                      : `color-mix(in oklab, var(--foreground) ${Math.round(15 + (day.count / busiest) * 70)}%, var(--background))`,
                }}
              />
            ))}
          </div>

          <h3 className="mt-5 text-sm font-medium">Read versus unread</h3>
          <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="bg-foreground" style={{ width: `${readShare}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-sm">
            <Link to="/" search={{ view: "inbox", status: "read" }} className="rounded-md px-2 py-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
              <span className="font-medium tabular-nums">{read}</span> read
            </Link>
            <Link to="/" search={{ view: "inbox", status: "unread" }} className="rounded-md px-2 py-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
              <span className="font-medium tabular-nums">{stats.unread}</span> unread
            </Link>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}

export function ChartCard({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border bg-card p-4 sm:p-5" aria-label={title}>
      <h2 className="text-sm font-medium">{title}</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}
