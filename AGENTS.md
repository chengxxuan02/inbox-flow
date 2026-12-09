# Project rules

- Inbox state lives in `src/components/email-cleaner/workspace.tsx`; views receive data and callbacks as props. Why: one source of truth while the app is frontend-only.
- Automatic advertisement sorting is derived (`applyAdvertisementSorting` in `src/lib/email-logic.ts`), never written into stored emails. Why: turning it off must restore every email's place.
- Drafts are stored as emails with category `drafts` (`sender` is the recipient); job invitation/rejection status is derived by `jobStatusOf`, not stored. Why: one email list feeds the sidebar and every view.
- Trash is the `trashed` flag and accounts are `accountId` on each email; `workspace.tsx` scopes by account and hides trashed emails before any view sees them. Why: views never need to know about accounts or trash.
- The active view is the optional `view` search param on `/`. Why: keeps views linkable without extra routes that would lose the in-memory inbox.

<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
- Bulk promotion deletes (whole page or one company) go through `promotionsToClear`, which skips kept promotions; hand-ticked emails bypass it. Why: "kept" must protect an email from every bulk clean-up.
- AI answers come from `askAssistant` in `src/lib/assistant.functions.ts` (Lovable AI Gateway, server-side); recommendations in `src/lib/assistant-logic.ts` are rule-based and never call a model. Why: the two are labelled apart in the UI, and returned ids are filtered through `knownEmailIds`.
- Sample dates are relative to the fixed `DEMO_NOW` in `src/lib/email-data.ts`, and older history comes from the seeded `generateHistory`. Why: the demo must look the same on every load and in tests; never use the real clock or `Math.random()` for sample data. Date maths defaults to `appNow()`, which only `src/routes/index.tsx` switches to the real time for a connected mailbox.
- Automation rules are derived like advertisement sorting (`applyAutomations` in `src/lib/automation-logic.ts`); `archivedBy`, `flagged` and `labels` are never stored. Only the user's own archiving sets the stored `archived` flag. Why: switching a rule off must undo it.
- Smart Inbox filters and the dashboard's handed-over assistant question are optional search params on `/` (`IndexSearch`). Why: charts link to filtered lists without new routes.
- Undo is a snapshot of the stored emails passed as the second argument of `setNotice` in `workspace.tsx`. Why: one undo path for trash, archive and clean-ups.
- Clean-up, subscription, insight and smart-category rules are pure functions in `src/lib/{cleanup,insights,smart-inbox*}.ts`, tested in `inboxflow-logic.test.ts`; views only render them.
- The assistant server call is made only after `aiConsent` is true in `workspace.tsx`. Why: the user must opt in before email details reach an AI model.
- Paid subscriptions are derived from finance emails by `paidSubscriptionsOf` (`src/lib/paid-subscriptions.ts`) and job alerts by `isJobAlert` (`src/lib/email-logic.ts`); neither is stored on the email.

- Colours, fonts and shadows are tokens in `src/styles.css`; charts read `--chart-1..8` via `categoryColorVar`/`useCssColors`. Why: light and dark stay in step (hex only in `src/lib/brand.ts`, for confetti).
- Nivo charts (`src/components/inboxflow/nivo-charts.tsx`) load through `React.lazy` + `Suspense`. Why: browser-only and heavy.
- `/` is public and session-aware: landing when signed out, `AccountHome` (Connect Gmail, then the real inbox) when signed in, and the sample workspace after "Try Interactive Demo"; sign-in lives at `/auth`. Why: every workspace link targets `/`, and a route change would lose the in-memory inbox.
- Multi-step clean-ups use `cleanUp(trashIds, archiveIds)` in `workspace.tsx`. Why: one Undo restores everything.
- Motion uses `motion/react` under `MotionConfig reducedMotion="user"`; shared pieces are in `src/components/inboxflow/motion-bits.tsx`.
- `AuthProvider` (`src/hooks/use-auth.tsx`, mounted in `__root.tsx`) holds the only `onAuthStateChange` listener; components read `useAuth()`. Why: a second listener thrashes the router and query cache.
- Gmail goes through the Gmail App User Connector: declarations in `src/lib/gmail.functions.ts` (all behind `requireSupabaseAuth`), gateway calls in `src/lib/gmail.server.ts`, the encrypted per-user key in `app_user_connections` (service role only, no browser policies). Why: connection keys and provider responses must never reach the browser.
- Gmail scopes are the single `GOOGLE_MAIL_SCOPES` list, sent at connect and as `requiredScopes` on every call. Why: a grant that predates a scope change must ask for a reconnect instead of failing at Google.
- Gmail messages become `EmailMessage` only in `gmailToEmail` (`src/lib/gmail-mapping.ts`, run in the browser for the user's time zone); `Workspace` takes them through its `live` prop. Why: every view keeps working unchanged on real mail.
- Gmail writes happen only in the `workspace.tsx` effect that diffs stored emails with `gmailChangesBetween` (`src/lib/gmail-sync.ts`); handlers never call Gmail and derived state (rules, ad sorting) is never written. Why: every action and Undo reach Gmail one way.
- Provider sign-in buttons live in `src/components/inboxflow/sign-in-buttons.tsx`; Google's button uses Google's required hex colours there, the one exception to the token rule besides `brand.ts`.
