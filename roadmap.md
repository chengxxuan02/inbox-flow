# InboxFlow first version (started as EmailCleaner)

- [x] Build the simulated email connection flow
- [x] Add category review, search, selection, and promotion protection
- [x] Add spam cleanup with confirmation and sample-data reset
- [x] Verify the main flow and responsive layout

# Site structure update

- [x] Sidebar listing all emails
- [x] Dashboard for work, job applications, needs reply, and promotions
- [x] Automatic advertisement sorting in Promotions
- [x] Verify the new flow in the running app

# Dashboard and category additions

- [x] Drafts on the dashboard
- [x] Job applications page with invitations and rejections
- [x] Group promotions by company
- [x] Every dashboard group is clickable
- [x] Red Urgent alert for emails needing an urgent reply

# Trash and multiple accounts

- [x] Spam and Trash on the dashboard
- [x] Move emails to trash singly or in a batch from dashboard groups
- [x] Trash page: restore, delete chosen emails forever, empty trash
- [x] Multiple accounts (simulated sign-in), account switcher, combined view

# Promotions batch delete

- [x] Select and batch delete promotions, delete all, and delete per company

# Smart section

- [x] AI Assistant under a "Smart" sidebar section: recommendations, questions in plain language, review before trashing

# InboxFlow update

- [x] Rename the app to InboxFlow; keep the neutral look and demo mode (user's choice)
- [x] 200+ sample emails with dates, sizes and attachments
- [x] Dashboard: inbox numbers, AI search bar, clickable charts
- [x] Smart Inbox with categories, search, filters, sorting and bulk actions
- [x] Clean Up with preview, confirmation and undo
- [x] Subscriptions, Insights with health score, Automations, Settings
- [x] AI Assistant asks permission before email details are sent to AI
- [x] Real sign-in and real Gmail connection — see "Private sign-in and Gmail" below
- [x] Ivory and sage design with dark mode — see "InboxFlow redesign" below

# Paid subscriptions, job alerts, delete everywhere

- [x] Paid subscriptions (e.g. Netflix) with payment reminders on the Subscriptions page
- [x] Job alerts about new openings detected, grouped by sender, batch delete and automatic delete
- [x] Delete button on every email in the All emails list, and on Job applications and Spam rows

# InboxFlow redesign (Dec 2026 brief)

- [x] New visual identity: ivory, sage, forest, lavender, peach; Plus Jakarta Sans and Inter; light and dark modes
- [x] Landing page with hero, animated preview, organising email cards, before/after, features, steps, privacy
- [x] 500+ sample emails
- [x] Overview: animated counters, health score, bubble map, storage treemap, year heatmap, more charts, date filter
- [x] Smart Inbox in three columns with preview, summary and keyboard shortcuts
- [x] Clean Up: multi-select recommendations, review, progress, before/after, celebration, Focus Clean
- [x] Subscriptions: sender cards, filters, grid and table views
- [x] AI Assistant as a right-hand panel
- [x] Health score gauge with five factors
- [x] Real sign-in and real Gmail connection — see "Private sign-in and Gmail" below

# Private sign-in and Gmail (read-only)

- [x] Sign-in page with Google and Lovable; no profile stored
- [x] Connect Gmail button with read-only access, private to each account; reconnect and disconnect
- [x] Real emails shown in every page, 100 at a time with "Load 100 more"
- [ ] First real connection — waits on the user signing in and approving Google's screen (could not be done from here)

# Whole-mailbox loading

- [x] Automatically load every Gmail page, including sent, archived, drafts, spam and trash
- [x] Keep loaded emails visible if a later page fails, with a retry that resumes loading
- [x] Verify automatic loading and mailbox scope tests; check the signed-in inbox in the browser
- [x] Keep sent mail in a separate Smart Inbox filter, out of received-mail charts and archive actions; restore it without adding it to Gmail's inbox

# Gmail changes (Dec 2026)

- [x] Archive, trash, restore, Undo and mark read/unread are written to the real Gmail account
- [ ] Add the gmail.modify permission in Google and press Reconnect Gmail — waits on the user; first real change is untested until then
- [ ] Real unsubscribing — not built; unsubscribing is still only inside InboxFlow
