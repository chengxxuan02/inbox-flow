import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, MotionConfig, useInView, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Brush,
  Eye,
  Link2,
  Lock,
  Mail,
  MousePointerClick,
  Shuffle,
  ShieldCheck,
  Sparkles,
  Undo2,
  Wand2,
  type LucideIcon,
} from "lucide-react";

import { AnimatedNumber, ScoreGauge, spotlightMove, ThemeToggle } from "@/components/inboxflow/motion-bits";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LandingPageProps {
  onGetStarted: () => void;
  onDemo: () => void;
}

const rise = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.3 },
  transition: { duration: 0.5, ease: "easeOut" },
} as const;

const features: { icon: LucideIcon; title: string; text: string; tint: string }[] = [
  { icon: Wand2, title: "AI-powered organisation", text: "Emails sort themselves into work, personal, finance, travel and more, and an assistant answers questions in plain language.", tint: "bg-secondary" },
  { icon: BarChart3, title: "Email analytics", text: "A bubble map, a storage treemap and a year of activity show where your attention and your storage really go.", tint: "bg-lavender" },
  { icon: Bell, title: "Subscription management", text: "See every sender, how often they write and how rarely you read them, then unsubscribe in one click.", tint: "bg-peach" },
  { icon: Brush, title: "Bulk cleaning", text: "Tick the recommendations you like, review every email they touch, and clean hundreds at once. Always undoable.", tint: "bg-secondary" },
];

const steps: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Link2, title: "Connect your inbox", text: "Choose your email provider, or open the interactive demo with sample emails." },
  { icon: Eye, title: "See the whole picture", text: "Your inbox becomes charts and a health score you can click straight through." },
  { icon: MousePointerClick, title: "Clean with confidence", text: "Preview every suggestion, confirm, and undo if you change your mind." },
];

const privacy: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Undo2, title: "Nothing is deleted for you", text: "Cleaned emails go to Trash or the archive. You decide what is removed for good." },
  { icon: Sparkles, title: "AI only with your say-so", text: "Email details reach an AI model only after you allow it, and full emails are never sent." },
  { icon: Lock, title: "Only what is needed", text: "InboxFlow is designed to ask for the fewest email permissions it can work with." },
  { icon: ShieldCheck, title: "Leave whenever you like", text: "Disconnect an account and clear its data from Settings at any time." },
];

export function LandingPage({ onGetStarted, onDemo }: LandingPageProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-background">
        <header className="glass sticky top-0 z-30 border-b">
          <nav className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-5 sm:px-8" aria-label="Main">
            <a href="#top" className="mr-auto flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest text-forest-foreground">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight">InboxFlow</span>
            </a>
            <a href="#features" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground sm:inline">Features</a>
            <a href="#how-it-works" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground sm:inline">How It Works</a>
            <ThemeToggle />
            <Button variant="outline" className="rounded-xl" onClick={onGetStarted}>Sign In</Button>
          </nav>
        </header>

        <main id="top">
          <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-14 lg:pb-24 lg:pt-24">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: "easeOut" }}>
              <p className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Email, finally under control
              </p>
              <h1 className="mt-5 text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
                A clearer inbox.
                <span className="block text-primary">A clearer mind.</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-8 text-muted-foreground">
                InboxFlow turns an overwhelming inbox into a picture you can understand. Visualise where your email comes from, organise it
                automatically, and declutter in minutes instead of weekends.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button size="lg" className="h-12 rounded-2xl px-6 text-base shadow-lift" onClick={onGetStarted}>
                  Get Started
                  <ArrowRight aria-hidden="true" />
                </Button>
                <Button size="lg" variant="outline" className="h-12 rounded-2xl px-6 text-base" onClick={onDemo}>
                  Try Interactive Demo
                </Button>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">The demo uses sample emails. No account or sign-up needed.</p>
            </motion.div>

            <DashboardPreview />
          </section>

          <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20" aria-labelledby="organise-title">
            <SectionHeading id="organise-title" eyebrow="Organise" title="Watch the mess sort itself">
              Scattered emails find their category on their own. You only step in for the ones that need you.
            </SectionHeading>
            <OrganisingCards />
          </section>

          <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20" aria-labelledby="compare-title">
            <SectionHeading id="compare-title" eyebrow="Before and after" title="Same inbox, ten minutes apart">
              Drag the handle to compare an inbox before and after a clean-up.
            </SectionHeading>
            <BeforeAfter />
          </section>

          <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-14 sm:px-8 sm:py-20" aria-labelledby="features-title">
            <SectionHeading id="features-title" eyebrow="Features" title="Everything a busy inbox needs">
              Four tools that work together, all connected to the same picture of your email.
            </SectionHeading>
            <ul className="mt-10 grid gap-4 md:grid-cols-6">
              {features.map((feature, index) => (
                <motion.li
                  key={feature.title}
                  {...rise}
                  transition={{ duration: 0.5, ease: "easeOut", delay: index * 0.08 }}
                  onMouseMove={spotlightMove}
                  className={cn(
                    "spotlight rounded-3xl border p-7 shadow-soft transition-transform hover:-translate-y-1",
                    feature.tint,
                    index === 0 || index === 3 ? "md:col-span-4" : "md:col-span-2",
                  )}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-card shadow-soft">
                    <feature.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-xl font-bold tracking-tight">{feature.title}</h3>
                  <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{feature.text}</p>
                </motion.li>
              ))}
            </ul>
          </section>

          <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-14 sm:px-8 sm:py-20" aria-labelledby="how-title">
            <SectionHeading id="how-title" eyebrow="How it works" title="Three steps to a calmer inbox" />
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => (
                <motion.li key={step.title} {...rise} transition={{ duration: 0.5, ease: "easeOut", delay: index * 0.1 }} className="rounded-3xl border bg-card p-7 shadow-soft">
                  <p className="font-display text-6xl font-extrabold tracking-tight text-sage" aria-hidden="true">{index + 1}</p>
                  <h3 className="mt-4 flex items-center gap-2 text-lg font-bold tracking-tight">
                    <step.icon className="h-4 w-4 text-primary" aria-hidden="true" />
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
                </motion.li>
              ))}
            </ol>
          </section>

          <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20" aria-labelledby="privacy-title">
            <motion.div {...rise} className="rounded-[2rem] bg-forest p-8 text-forest-foreground shadow-lift sm:p-12">
              <p className="text-sm font-medium opacity-70">Privacy and security</p>
              <h2 id="privacy-title" className="mt-2 max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">Your email stays yours.</h2>
              <ul className="mt-8 grid gap-6 sm:grid-cols-2">
                {privacy.map((item) => (
                  <li key={item.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest-foreground/10">
                      <item.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="mt-1 text-sm leading-6 opacity-80">{item.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-8 border-t border-forest-foreground/15 pt-5 text-sm opacity-70">
                InboxFlow currently runs in demo mode with sample emails, so no real account is connected or read.
              </p>
            </motion.div>
          </section>

          <section className="mx-auto max-w-3xl px-5 py-14 text-center sm:px-8 sm:py-20">
            <motion.div {...rise}>
              <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Ready for a clearer inbox?</h2>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button size="lg" className="h-12 rounded-2xl px-6 text-base" onClick={onGetStarted}>
                  Get Started
                  <ArrowRight aria-hidden="true" />
                </Button>
                <Button size="lg" variant="outline" className="h-12 rounded-2xl px-6 text-base" onClick={onDemo}>Try Interactive Demo</Button>
              </div>
            </motion.div>
          </section>
        </main>

        <footer className="border-t">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-sm text-muted-foreground sm:px-8">
            <span className="font-display font-bold text-foreground">InboxFlow</span>
            <span>A clearer inbox. A clearer mind.</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

function SectionHeading({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <motion.div {...rise} className="max-w-2xl">
      <p className="text-sm font-semibold text-primary">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {children && <p className="mt-3 text-base leading-7 text-muted-foreground">{children}</p>}
    </motion.div>
  );
}

const previewBars = [38, 52, 44, 70, 58, 86, 64, 48, 76, 92, 60, 72];
const previewBubbles = [
  { size: 104, left: "4%", top: "18%", tint: "bg-chart-1", label: "Work" },
  { size: 82, left: "44%", top: "4%", tint: "bg-chart-4", label: "Promotions" },
  { size: 64, left: "38%", top: "52%", tint: "bg-chart-3", label: "Personal" },
  { size: 52, left: "72%", top: "46%", tint: "bg-chart-2", label: "News" },
];

/** A small illustrative dashboard; the numbers are examples, not anyone's inbox. */
function DashboardPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, rotate: 1.5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.8, ease: "easeOut", delay: 0.15 }}
      className="relative"
      role="img"
      aria-label="Preview of the InboxFlow dashboard with a health score, inbox numbers and charts"
    >
      <div className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-sage/40 blur-2xl" aria-hidden="true" />
      <div className="grid grid-cols-6 gap-3 rounded-[2rem] border bg-card p-4 shadow-lift sm:p-5" aria-hidden="true">
        <div className="col-span-3 flex flex-col items-center justify-center gap-2 rounded-3xl bg-forest p-4 text-forest-foreground">
          <p className="self-start text-xs font-medium opacity-80">Inbox health</p>
          <ScoreGauge score={82} size={128} trackClassName="text-forest-foreground/15" arcClassName="text-sage" />
        </div>
        <div className="col-span-3 grid gap-3">
          <div className="rounded-3xl bg-lavender p-4">
            <p className="text-xs font-medium">Unread</p>
            <p className="font-display text-3xl font-bold tracking-tight"><AnimatedNumber value={214} /></p>
          </div>
          <div className="rounded-3xl bg-peach p-4">
            <p className="text-xs font-medium">Storage you could free</p>
            <p className="font-display text-3xl font-bold tracking-tight"><AnimatedNumber value={1.8} format={(value) => `${value.toFixed(1)} GB`} /></p>
          </div>
        </div>
        <div className="col-span-4 rounded-3xl border p-4">
          <p className="text-xs font-medium text-muted-foreground">Emails per week</p>
          <div className="mt-3 flex h-24 items-end gap-1.5">
            {previewBars.map((height, index) => (
              <motion.span
                key={index}
                className="flex-1 origin-bottom rounded-md bg-sage"
                style={{ height: `${height}%` }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.6, ease: "easeOut", delay: 0.5 + index * 0.05 }}
              />
            ))}
          </div>
        </div>
        <div className="relative col-span-2 min-h-32 rounded-3xl border">
          {previewBubbles.map((bubble, index) => (
            <motion.span
              key={bubble.label}
              className={cn("absolute flex items-center justify-center rounded-full text-[10px] font-semibold text-[var(--chart-ink)]", bubble.tint)}
              style={{ width: `${bubble.size * 0.55}px`, height: `${bubble.size * 0.55}px`, left: bubble.left, top: bubble.top }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.7 + index * 0.12 }}
            />
          ))}
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">Illustration with example numbers</p>
    </motion.div>
  );
}

const columns = ["Work", "Promotions", "Newsletters", "Finance"];
const looseCards = [
  { sender: "Maya Chen", subject: "Design review notes", column: 0, row: 0, left: 8, top: 52, rotate: -8 },
  { sender: "UNIQLO", subject: "2 for $30 tees", column: 1, row: 0, left: 58, top: 8, rotate: 6 },
  { sender: "Morning Brew", subject: "Your daily digest", column: 2, row: 0, left: 30, top: 24, rotate: -4 },
  { sender: "Chase", subject: "Statement is ready", column: 3, row: 0, left: 2, top: 10, rotate: 9 },
  { sender: "Anna Patel", subject: "Agenda for Thursday", column: 0, row: 1, left: 66, top: 58, rotate: 5 },
  { sender: "Wayfair", subject: "Up to 60% off", column: 1, row: 1, left: 36, top: 62, rotate: -10 },
  { sender: "TLDR", subject: "Tech in five minutes", column: 2, row: 1, left: 74, top: 30, rotate: -6 },
  { sender: "PayPal", subject: "Receipt for payment", column: 3, row: 1, left: 18, top: 34, rotate: 7 },
];
const columnTint = ["bg-chart-1", "bg-chart-4", "bg-chart-2", "bg-chart-5"];

function OrganisingCards() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const [organised, setOrganised] = useState(false);

  // Sorts once when scrolled into view; after that the button is in charge.
  useEffect(() => {
    if (!inView) return;
    const timer = window.setTimeout(() => setOrganised(true), 500);
    return () => window.clearTimeout(timer);
  }, [inView]);

  return (
    <div className="mt-8">
      <div ref={ref} className="relative h-80 overflow-hidden rounded-3xl border bg-card shadow-soft" data-testid="organising-cards" data-organised={organised}>
        <div className="absolute inset-x-0 top-0 grid grid-cols-4 px-[2%] pt-4">
          {columns.map((column) => (
            <motion.p key={column} className="truncate px-1 text-center text-xs font-semibold sm:text-sm" initial={{ opacity: 0 }} animate={{ opacity: organised ? 1 : 0 }}>
              {column}
            </motion.p>
          ))}
        </div>
        {looseCards.map((card, index) => (
          <motion.div
            key={card.sender}
            className="absolute w-[21%] rounded-xl border bg-background p-2 shadow-soft sm:rounded-2xl sm:p-3"
            initial={false}
            animate={
              organised
                ? { left: `${2 + card.column * 24.5}%`, top: `${20 + card.row * 34}%`, rotate: 0 }
                : { left: `${card.left}%`, top: `${card.top}%`, rotate: card.rotate }
            }
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 70, damping: 14, delay: organised ? index * 0.06 : 0 }}
          >
            <span className={cn("block h-1.5 w-8 rounded-full", organised ? columnTint[card.column] : "bg-muted")} aria-hidden="true" />
            <p className="mt-2 truncate text-[11px] font-semibold sm:text-sm">{card.sender}</p>
            <p className="truncate text-[10px] text-muted-foreground sm:text-xs">{card.subject}</p>
          </motion.div>
        ))}
      </div>
      <Button variant="outline" className="mt-4 rounded-xl" onClick={() => setOrganised(!organised)}>
        {organised ? <Shuffle aria-hidden="true" /> : <Wand2 aria-hidden="true" />}
        {organised ? "Scatter again" : "Organise"}
      </Button>
    </div>
  );
}

const messy = [
  ["FLASH SALE", "70% off everything ends TONIGHT"],
  ["Lucky Winner Dept", "Final notice: claim your reward"],
  ["Maya Chen", "Can you review this by Friday?"],
  ["Wayfair", "Your cart misses you"],
  ["Medium Daily Digest", "Stories picked for you"],
  ["TLDR", "Today’s tech in five minutes"],
  ["Chase", "Your statement is ready"],
  ["UNIQLO", "Limited time: 2 for $30 tees"],
];
const tidy: [group: string, rows: string[][]][] = [
  ["Needs you", [["Maya Chen", "Can you review this by Friday?"]]],
  ["Finance", [["Chase", "Your statement is ready"]]],
  ["Kept for later", [["UNIQLO", "Limited time: 2 for $30 tees"]]],
];

function BeforeAfter() {
  const [position, setPosition] = useState(50);
  return (
    <motion.div {...rise} className="mt-8">
      <div className="relative h-[26rem] overflow-hidden rounded-3xl border bg-card shadow-soft" data-testid="before-after">
        <div className="absolute inset-0 p-5 sm:p-7" aria-hidden={position > 95}>
          <p className="flex items-center justify-between text-sm font-semibold">
            Before
            <span className="rounded-full bg-destructive-soft px-2.5 py-0.5 text-xs text-destructive">2,847 unread</span>
          </p>
          <ul className="mt-3 divide-y">
            {messy.map(([sender, subject]) => (
              <li key={subject} className="grid grid-cols-[auto_minmax(0,10rem)_minmax(0,1fr)] items-center gap-3 py-2 text-sm">
                <span className="h-2 w-2 rounded-full bg-destructive" aria-hidden="true" />
                <span className="truncate font-semibold">{sender}</span>
                <span className="truncate text-muted-foreground">{subject}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="absolute inset-0 bg-secondary p-5 sm:p-7" style={{ clipPath: `inset(0 0 0 ${position}%)` }} aria-hidden={position > 95}>
          <p className="flex items-center justify-between text-sm font-semibold">
            <span className="rounded-full bg-card px-2.5 py-0.5 text-xs text-primary">3 emails left · 5 cleaned</span>
            After
          </p>
          <div className="mt-3 space-y-3">
            {tidy.map(([group, rows]) => (
              <div key={group} className="rounded-2xl bg-card p-4 shadow-soft">
                <p className="text-xs font-semibold text-primary">{group}</p>
                {rows.map(([sender, subject]) => (
                  <p key={subject} className="mt-1 grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-3 text-sm">
                    <span className="truncate font-semibold">{sender}</span>
                    <span className="truncate text-muted-foreground">{subject}</span>
                  </p>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-primary" style={{ left: `${position}%` }} aria-hidden="true">
          <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lift">
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-label="Compare before and after"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <p className="mt-3 text-sm text-muted-foreground">An example inbox, for illustration.</p>
    </motion.div>
  );
}
