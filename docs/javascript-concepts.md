# JavaScript Concepts Reference

A guide to where specific JavaScript language features and patterns show
up in this codebase - useful if you're reading Expense Tracker's source to learn
from it, not just to use it.

## Variables & scoping

- `const`/`let` exclusively - no `var` anywhere in the project.
- Module-scoped state: `scripts/expense-tracker.js` keeps a single `state` object at
  module scope; every other module is stateless (`ui.js` holds only DOM
  references and short-lived UI state like `lastFocusedElement` and
  `currentOnboardingStep`; `dropdown.js` holds a module-level `openInstance`
  so only one dropdown panel is ever open across the whole page).

## Functions

- **Arrow functions** for callbacks and short pure helpers, e.g. the
  `SORTERS` map in `scripts/expenses.js`.
- **Named function declarations** for anything hoisted/reused across a
  file, e.g. `render()` and `persistAndRender()` in `scripts/expense-tracker.js`.
- **Default parameters**: `debounce(fn, delay = 200)` in `scripts/utils.js`;
  `createSampleSession(durationMs = SAMPLE_SESSION_DURATION_MS, now = Date.now())`
  in `scripts/sample-session.js` - the `now` default makes the function
  pure and trivially testable (pass a fixed `now` in tests instead of
  depending on the real clock), while still "just working" in production
  when called with no arguments.
- **Rest parameters**: `debounced(...args)` inside `debounce()`.
- **Higher-order functions**: `debounce()` itself returns a function;
  `SORTERS[sortKey]` selects a comparator function at runtime; `dropdown.js`'s
  `enhanceSelect()` returns a controller object of closures (`open`,
  `close`, `refresh`, `setValue`, `destroy`) that all share private state
  (`activeIndex`, `panel`, …) via closure rather than instance properties.

## Destructuring & spread

- Object destructuring with defaults:
  `getVisibleExpenses(expenses, { search = "", category = "all", sort = "newest" } = {})`
  in `scripts/expenses.js`.
- Array destructuring: `const [year, month, day] = isoDateString.split("-").map(Number)`
  in `scripts/utils.js#formatDate`.
- Spread for immutable updates: `state.expenses = [expense, ...state.expenses]`,
  `sortExpenses`'s `[...expenses].sort(...)` (sorts a copy, never the
  original array), and `saveProfile`'s `{ ...current, ...updates }` merge
  pattern (`storage.js`) - a settings save only needs to pass the fields
  that changed; everything else is preserved from the existing profile.

## Template literals

Used throughout for string building instead of concatenation, e.g.
`` `${expense.name} ${expense.category}` `` in `searchExpenses()`, and
the dynamic per-instance DOM ids in `dropdown.js`
(`` `${instanceId}-opt-${index}` ``) that let multiple independent
dropdown instances coexist on one page without id collisions.

## Array methods

- `map` / `filter` / `reduce` / `sort` / `find` / `some` are the backbone
  of `scripts/expenses.js` - nothing there uses a manual `for` loop over
  an array when a method expresses the intent more directly.
- `reduce` builds the category→total lookup in `analytics.js#calculateCategoryTotals`
  and the running sum in `expenses.js#calculateTotal`.
- `Array.from`/spread over a `Map`'s entries (`[...totals.entries()]`) to
  go from an aggregation structure back to a sortable array.
- `dropdown.js#buildOptions` maps `select.options` (an `HTMLOptionsCollection`,
  not a real array) into plain option data via `Array.from(selectEl.options).map(...)`,
  then filters by the live search-box text.

## Objects & Maps

- Plain objects model records (an expense, a profile, a validation-error
  bag).
- `Map` is used specifically where keys are dynamic and need guaranteed
  insertion-independent lookup - `analytics.js`'s per-category and
  per-date totals - rather than plain objects, to avoid prototype-key
  collisions and to keep `.get`/`.set` semantics explicit.

## Classes vs. modules

This project deliberately uses **ES modules with plain functions**
rather than classes, even for the dropdown component, which is the
closest thing here to something you'd normally reach for a class for.
`enhanceSelect()` is a factory function that returns a controller object
of closures instead of a `new Dropdown(...)` instance - there's no
inheritance hierarchy to express, and every dropdown's private state
(the active index, the panel element, …) is naturally scoped by the
factory function's own closure without needing `this`.

## Async JavaScript

- **Promises + async/await**: `sample-loader.js#loadSampleExpenses` is `async` and
  awaits `fetch()` and `response.json()`, each wrapped in its own
  `try/catch` so a network failure and a JSON-parsing failure produce
  distinct, specific error messages.
- **Promise construction**: `ui.js`'s confirm-dialog controller
  (`makeConfirmDialogController`, shared by the delete-confirm and
  sample-data-confirm dialogs) wraps a user's dialog interaction in
  `new Promise((resolve) => { resolver = resolve })`, letting `expense-tracker.js`
  simply `await requestSampleConfirmation()` for a yes/no answer instead
  of threading callbacks through the flow.
- `setInterval` drives the visible sample-data countdown
  (`expense-tracker.js#startSampleCountdown`), but - deliberately - it's not the
  source of truth for _whether_ the session has expired. Each tick
  re-derives that from `sample-session.js#isSessionExpired`, a pure
  comparison against a stored timestamp. See
  `docs/architecture.md#the-sample-data-timer` for why that distinction
  matters (a reload or a throttled background tab can't desync it).

## Error handling

- `storage.js` never lets a corrupted Local Storage value throw past its
  boundary - `JSON.parse` is wrapped in `try/catch`, and every record
  (expense, profile, or session) is shape-checked before use.
- `sample-loader.js` distinguishes network failure, non-2xx HTTP status, and
  malformed JSON as three separate failure modes, each with its own
  user-facing message - and `expense-tracker.js` only replaces the table with a
  full error state when there's no existing data it would hide.

## The DOM & events

- Elements are built with `document.createElement` + `textContent`
  (`ui.js#buildExpenseRow`) rather than `innerHTML` for any value that
  came from user input, so an expense named `<img src=x onerror=...>`
  renders as literal text, never as markup.
- **Event delegation**: the expense table has a single `click` listener
  on `tbody` (`dom.tableBody.addEventListener("click", handleTableClick)`)
  that checks `event.target.closest('[data-action="delete"]')`, instead of
  attaching a listener to every row.
- **The portal pattern**: `dropdown.js` appends each panel to
  `document.body` rather than nesting it inside the trigger's normal DOM
  position, then positions it with `position: fixed` computed from
  `trigger.getBoundingClientRect()`. This is what lets a currency
  dropdown opened _inside_ the settings drawer's scrollable body render
  its full option list without being clipped by the drawer's
  `overflow-y: auto`.
- **`stopImmediatePropagation()`**: `dropdown.js`'s document-level
  Escape handler calls this after closing the dropdown. Without it, a
  dropdown open inside a drawer would close _both_ the dropdown and the
  drawer on a single Escape press, because both are separate listeners
  on the same `document` object and - unlike `stopPropagation()`, which
  only stops an event from reaching _other nodes_ - only
  `stopImmediatePropagation()` also stops other listeners already
  registered on that _same_ node from running.
- **`FormData`** reads each form in one call (`new FormData(dom.expenseForm)`,
  `new FormData(dom.onboardingForm)`, `new FormData(dom.settingsForm)`)
  rather than querying each input by id. This also quietly relies on a
  detail of how `FormData` works: a `<select>` hidden via CSS
  (`display: none`, which is how `dropdown.js` hides the native element
  once it's enhanced) is still included in `FormData` - only the
  `disabled` attribute or a missing `name` would exclude it - so the
  custom dropdown's selection is read exactly like any other field.

## Accessibility-related JS

- Focus is trapped inside whichever drawer/dialog/the onboarding panel is
  open with a small `Tab` handler (`trapFocus` in `expense-tracker.js`), and returned
  to the element that had focus before it opened.
- `Escape` closes whichever overlay is open (`handleGlobalKeydown`).
- **ARIA listbox pattern in `dropdown.js`**: rather than moving real DOM
  focus to each option as the user arrows through them (a "roving
  tabindex" pattern), focus stays on one managing element - the search
  input if the dropdown is searchable, otherwise the panel itself
  (`panel.tabIndex = -1; panel.focus()`) - and `aria-activedescendant` on
  that element announces which option is virtually active
  (`setActive()`). This is the same pattern native `<select>` and most
  production combobox implementations use, and it's why the panel
  itself has its default focus ring suppressed in CSS: the active
  _option_'s highlighted background is the real focus indicator here.

## Numeric formatting

- `Intl.NumberFormat` (`currency.js#formatMoney`) and
  `Date#toLocaleDateString` (`utils.js#formatDate`,
  `dashboard.js#getCurrentPeriodLabel`) are used instead of hand-rolled
  string formatting. `formatMoney` specifically falls back to manual
  symbol + grouping for currencies (like PKR) that browsers don't
  reliably localize through `Intl.NumberFormat`'s `currency` style -
  the fallback is wrapped in its own `try/catch` so an unexpected ISO
  code degrades gracefully instead of throwing.
