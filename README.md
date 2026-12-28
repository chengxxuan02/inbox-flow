# InboxFlow

**A clearer inbox. A clearer mind.**

InboxFlow is a web app that helps you see what is in your email, tidy it up and keep it tidy. Explore it with a built-in sample inbox, or sign in and connect your own Gmail account.

> This repository was previously named "Email Swap" / "EmailCleaner". The app is now called InboxFlow.

## What it does

| Area | What you get |
| --- | --- |
| **Overview** | Animated inbox numbers, a 0–100 inbox health score, a category bubble map, storage treemap, year heatmap, top senders and growth charts. Every chart opens the matching list of emails. |
| **Smart Inbox** | Three columns (filters, list, preview) with search, sorting, multi-select, bulk archive and trash, and keyboard shortcuts. |
| **Clean Up** | Recommendation cards that explain why, a review step before anything happens, Undo, and a one-at-a-time Focus Clean mode (Keep / Archive / Trash). Nothing is ever cleaned up automatically. |
| **Subscriptions** | One card per sender with frequency, unread count and storage, in grid or table view, plus paid subscriptions and payment reminders. |
| **Email Insights** | The health score broken into five factors: unread volume, promotional clutter, newsletters, inbox growth and old inactive email. |
| **AI Assistant** | Ask questions about your inbox in plain language. It only runs after you agree to share email details, and it always asks before acting. |
| **Light and dark modes** | Ivory, sage and forest palette with Plus Jakarta Sans and Inter. |

## Demo mode and real Gmail

- **Try Interactive Demo** opens a sample inbox of 500+ realistic emails. Nothing real is connected, and **Reset demo** restores it.
- **Sign in** (Google or Lovable), then **Connect Gmail** to use your own mailbox. The connection is private to your account and stored encrypted.

With a real mailbox connected:

- InboxFlow automatically loads the entire mailbox in batches, including sent, archived, drafts, spam and trash. Keep the app open while it loads; numbers and charts update as messages arrive. If loading is interrupted, retry without losing the emails already shown.
- Sent-only mail is under **Smart Inbox → Sent**, separate from received-mail charts and Archived. Restoring it from Trash does not move it into Gmail's inbox.
- Archiving, moving to Trash, restoring, Undo and marking as read or unread **also happen in your Gmail account**.
- InboxFlow **cannot send email or delete anything permanently**. "Delete forever" leaves the email in Gmail's Trash, which Gmail empties after 30 days.
- Unsubscribing, InboxFlow's categories, automatic advertisement sorting and automation rules stay inside InboxFlow and do not change Gmail.
- Only message headers, labels and preview text are read; categories are a best guess from Gmail's labels and subject lines.

## Built with

- [TanStack Start](https://tanstack.com/start) with React and TypeScript
- Tailwind CSS v4 and shadcn/ui
- [Motion](https://motion.dev) for animation and [Nivo](https://nivo.rocks) / Recharts for charts
- Lucide icons
- [Lovable Cloud](https://lovable.dev) for sign-in and the database
- Gmail API through Lovable's connector gateway (per-user access)
- Lovable AI Gateway for the assistant

## Run it locally

You need [Bun](https://bun.sh) (or Node.js with npm).

```sh
git clone https://github.com/chengxxuan02/email-swap.git
cd email-swap
bun install
bun run dev
```

The sample demo works straight away. Sign-in, the Gmail connection and the AI assistant rely on keys that Lovable provides to the hosted project, so those parts only work when the app runs through Lovable.

Other commands:

```sh
bun run test    # run the unit tests
bun run build   # production build
bun run lint    # check code style
```

## Connecting your own Gmail (setup)

1. Create a Google Cloud project and enable the **Gmail API**.
2. In **Google Auth Platform**, set up the consent screen and add your address under **Audience → Test users**.
3. Under **Data Access**, add the `gmail.modify` and `userinfo.email` permissions.
4. Create a **Web application** client with this authorized redirect address:
   `https://connector-gateway.lovable.dev/api/v1/app-users/oauth2/callback`
5. In Lovable, add the client under **Connectors → Gmail → App User Connectors** with offline access enabled. Enter the client secret only there.

While the Google app is in Testing, connections expire after seven days; publish it in Google Auth Platform for lasting access.

## Project layout

```text
src/routes/                    pages: "/" (landing, inbox or demo) and "/auth"
src/components/email-cleaner/  the workspace and each page inside it
src/components/inboxflow/      landing page, charts, motion and sign-in pieces
src/lib/                       inbox rules as plain functions, with tests
src/lib/gmail*.ts              Gmail loading, mapping and change syncing
AGENTS.md                      the rules the code follows
```

## Working with Lovable

This project is built with [Lovable](https://lovable.dev/projects/b1c91600-4970-4e8d-947d-7b2b893eda44). Changes made in Lovable are committed to this repository, and commits pushed to the synced branch on GitHub flow back into Lovable.
