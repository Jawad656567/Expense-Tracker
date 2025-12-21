# Architecture

Expense Tracker uses ES modules and a layered CSS system. Serve the project
folder over HTTP. The default `index.html` opens `expense-tracker.html`, and
the two legal pages live in `pages/`.

## Module map

```
scripts/
├── initial-theme.js       applies the theme before the first paint
├── expense-tracker.js     composition root: state, event wiring, render loop
├── ui.js                  all DOM reads/writes (rendering, drawers, dialogs, toasts, onboarding)
├── expenses.js            pure functions over an expense array (CRUD-ish logic, sample/real split)
├── validation.js          pure expense form-input validation
├── profile.js             pure profile form-input validation (name/currency/gender/age/budget)
├── storage.js             the single Local Storage layer - expenses, theme, profile, sample session
├── sample-loader.js       fetch() wrapper for the bundled sample-data JSON
├── analytics.js           Chart.js aggregation + chart lifecycle
├── currency.js            currency list + the one centralized money formatter
├── dashboard.js           pure personalization logic: greeting, period, budget status, insights
├── sample-session.js      pure timestamp-based timer math for the sample-data countdown
├── dropdown.js            reusable custom dropdown that progressively enhances native <select>
├── theme.js               light/dark theme state + persistence
└── utils.js               date formatting, id generation, debounce, category metadata
```

### Why this split

`expenses.js`, `validation.js`, `profile.js`, `dashboard.js`,
`sample-session.js`, and most of `currency.js`/`utils.js` never touch
`document` or `window` (see the storage note below for the one nuance).
They take data in and return data out, which is what makes them
straightforward to unit test with plain Node and safe to reuse - the same `getVisibleExpenses()` call that
powers the table also feeds the analytics charts, and the same
`validateProfile()` call backs both onboarding and the settings drawer.

`ui.js` owns every DOM node the app touches - table, summary, dashboard
header, budget card, recent-expenses preview, drawers, dialogs, toasts,
the sample-data banner, and the onboarding wizard. It exposes rendering
functions and small imperative helpers, but never decides _when_ to call
them - that's `expense-tracker.js`'s job.

`expense-tracker.js` is the only module that mutates the shared `state` object
(`{ expenses, filters }`). Every event handler follows the same shape:
read the DOM/event → update `state` → call `persistAndRender()` (or
`render()` for filter-only changes that don't need to hit storage). The
user's profile is read fresh from `storage.js` wherever it's needed
rather than duplicated into `state` - there's exactly one place profile
data lives, so nothing can drift out of sync with what's persisted.

### One deliberate exception: `storage.js` is safely import-only in Node

`storage.js` guards every `window.localStorage` access behind a single
`storageAvailable` check computed once at module load. In a browser this
is `true`; in plain Node (no `window`) the check safely fails closed and
every getter returns its documented fallback (`[]`, `null`, etc.) instead
of throwing. That's what lets `currency.js`, `dashboard.js`, and
`profile.js` - which all sit downstream of `storage.js` - be imported and
exercised directly in the Node test suite without any DOM mocking.

## Data flow

```
User action (click / input / submit)
        │
        ▼
expense-tracker.js event handler
        │  reads form/DOM as needed
        ▼
state.expenses / state.filters updated
        │
        ▼
storage.saveExpenses()  ──────────────► Local Storage
        │
        ▼
render()
   ├─ expenses.getVisibleExpenses(state)        → filtered/sorted array
   ├─ ui.renderExpenseTable(visible, …)
   ├─ ui.renderSummary({ total, average, … })
   ├─ analytics.updateCharts(charts, visible)
   ├─ dashboard.calculateBudgetStatus(…)        → real, current-month expenses only
   ├─ ui.renderBudgetCard(budget)
   ├─ ui.renderRecentExpenses(recent)
   └─ ui.renderInsights(buildDashboardInsights(visible, …))
```

Filtering, searching, and sorting all run **client-side** against the
in-memory `state.expenses` array - there's no pagination or server, so
this is fine at the scale a personal expense tracker operates at
(hundreds to a few thousand rows).

**Sample data is a first-class part of this same array**, distinguished
only by an `isSample: true` flag (see `docs/data-model.md`). The main
table, summary cards, charts, and insights intentionally include sample
records while a session is active - that's the point of a demo dataset.
The one deliberate exception is the **budget card**, which filters to
`getRealExpenses()` + the current calendar month before calculating
status: mixing temporary demo data into a number the user relies on for
actual financial planning would misrepresent it.

## Persistence

`initial-theme.js` reads the theme before the page appears.
`storage.js` migrates saved data on the same origin and manages four
keys (`expense_tracker_expenses`, `expense_tracker_theme`, `expense_tracker_user_profile`,
`expense_tracker_sample_session`). Every read validates that the stored value has
the right shape before handing it back, so a manually edited or corrupted
value in DevTools can't crash the app on load - it's simply dropped.

## The sample-data timer

`sample-session.js` stores `{ active, startedAt, expiresAt }` and derives
everything else (remaining time, expired-or-not) by comparing `expiresAt`
to `Date.now()` on demand, rather than counting down a live `setTimeout`.
That's deliberate: a `setInterval` still drives the _visible_ countdown
tick, but the _authoritative_ answer to "is this session still valid" is
always a timestamp comparison. That's what lets a full page reload
mid-countdown resume at the correct remaining time (or clean up
immediately.

## The dropdown component

`dropdown.js` progressively enhances a native `<select>` rather than
replacing it. The select stays in the DOM (visually hidden, but present
for `FormData` reads) as the source of truth for its own value; selecting
a custom option sets `select.value` and dispatches a real `change` event,
so `expense-tracker.js`'s existing `select.addEventListener("change", …)` calls never
needed to change. The open panel is rendered into `<body>` (a "portal")
and positioned with `position: fixed` computed from the trigger's
bounding rect, which is what lets it escape the add-expense drawer's
scrollable body, the settings drawer, or the onboarding modal without
being clipped. See `docs/javascript-concepts.md` for the ARIA listbox
pattern it follows.

## Network

The one network call in the app is `sample-loader.js#loadSampleExpenses()`, which
fetches `assets/data/expense-tracker-sample-expenses.json` (bundled locally, not a remote
API) and validates each entry through the same `validateExpense()` used
by the manual entry form, flagging every resulting record `isSample: true`
before it's added to state.

## Styling

CSS is layered and imported in a fixed cascade order from `styles/expense-tracker.css`:
tokens → base/layout → components → dropdown → onboarding → animations →
responsive overrides (loaded last, so breakpoints always win).
`styles/legal.css` is intentionally **not** in that chain - it's scoped
to `privacy.html`/`terms.html` only, so those few rules don't ship to the
main app bundle. See `docs/ui-ux-guidelines.md` for the design rationale.

## Dependencies

Three CDN scripts are used, all read-only, none of them a framework:

| Library      | Purpose                                           | Why CDN over npm                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Font Awesome | Icon set                                          | No build step in this project, so npm-installed static assets would need a bundler to resolve import paths; CDN is a single `<link>` and stays cache-friendly across sites.                                                                                                                                                                                                                                                                                               |
| Chart.js     | Category doughnut + spending-over-time line chart | Same reasoning - a single `<script>` tag matches the app's zero-build architecture.                                                                                                                                                                                                                                                                                                                                                                                       |
| Anime.js     | Number count-up tween on the summary cards        | Same reasoning; also isolates animation logic so it can be dropped without touching layout CSS. Page-load entrance and the dropdown's open/close motion are deliberately plain CSS instead (see `docs/ui-ux-guidelines.md#motion`) - an earlier version of this app had Anime.js and a CSS `@keyframes` animation both fighting over the same elements' `opacity`/`transform` at page load, which is the kind of bug that only shows up as an intermittent visual glitch. |

`package.json` lists these as documented dependencies for reference and
pins dev tooling (a static file server), but nothing is actually bundled -
the app runs directly from `expense-tracker.html`.
