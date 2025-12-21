# Data Model

## Expense object

Every expense - whether added by hand or loaded from sample data - has
this shape:

```ts
{
  id: string; // e.g. "exp_lz3k9f2a_h8p1qz3x" - generated locally, never reused
  name: string; // trimmed, 1–80 characters
  amount: number; // > 0, rounded to 2 decimal places
  category: string; // one of the fixed CATEGORIES list in scripts/utils.js
  date: string; // "YYYY-MM-DD"
  createdAt: string; // ISO 8601 timestamp, set once at creation - used as a sort tiebreaker
  isSample: boolean; // true only for records loaded via "Load Sample Data"
}
```

### `isSample`

Every expense created by hand (`createExpense()` with no `isSample`
argument) defaults to `isSample: false`. Only `sample-loader.js#loadSampleExpenses`
passes `isSample: true`. Nothing else about a sample record's shape,
validation, or storage differs from a real one - it's filtered like any
other field, via `expenses.js#getSampleExpenses` /
`getRealExpenses` / `removeSampleExpenses`. Records saved before this
field existed are treated as `isSample: false` (`storage.js#getExpenses`
normalizes every loaded record with `{ isSample: false, ...expense }`),
so nothing about old data changes silently.

### Categories

Fixed at nine values (`scripts/utils.js#CATEGORIES`), each paired with a
Font Awesome icon used in the table's category chip and the analytics
insights: `Food`, `Transport`, `Shopping`, `Bills`, `Entertainment`,
`Health`, `Education`, `Travel`, `Other`.

### IDs

`generateId()` (`scripts/utils.js`) combines the current timestamp
(base-36) with a random suffix - no external UUID library. It's not
cryptographically unique, but collisions are practically impossible for a
personal, single-user, client-side dataset, and it keeps the dependency
count at zero.

### Amount rounding

`createExpense()` rounds to the cent via
`Math.round(parseFloat(amount) * 100) / 100` at creation time, so every
stored value is already in its final, displayable form - `formatMoney()`
never has to guess how many decimal places to trust.

## User profile object

Collected during onboarding, editable afterward from the settings drawer:

```ts
{
  name: string; // required, 1–60 characters
  gender: string; // "Male" | "Female" | "Non-binary" | "Prefer not to say"
  age: number | null; // optional, 13–120
  currency: string; // one of the 25 ISO codes in scripts/currency.js - default "PKR"
  monthlyBudget: number | null; // optional, >= 0, rounded to 2 decimal places
  onboardingComplete: boolean; // set true only once the wizard's Finish step succeeds
}
```

`storage.js#hasCompletedOnboarding()` is the single check the app makes
at startup to decide whether to show the onboarding wizard or the normal
dashboard - it's `true` only when a validly-shaped profile exists with
`onboardingComplete: true`. A corrupted or partial profile in Local
Storage (e.g. missing `name`) is treated as "no profile" and correctly
re-triggers onboarding rather than crashing into a half-personalized
dashboard.

## Sample-data session object

```ts
{
  active: boolean;
  startedAt: number; // Date.now() when "Load Sample Data" was confirmed
  expiresAt: number; // startedAt + 10_000 (ms)
}
```

This is the _only_ piece of state that's timestamp- rather than
flag-driven on purpose - see `docs/architecture.md#the-sample-data-timer`
for why. `storage.js#clearSampleSession()` removes the key entirely once
cleanup has run; its absence is what `expense-tracker.js#initializeSampleSessionOnLoad`
checks for at startup (no key = nothing to resume or clean up).

## Local Storage schema

| Key                     | Value                           | Written by                     |
| ----------------------- | ------------------------------- | ------------------------------ |
| `expense_tracker_expenses`       | JSON array of Expense objects   | `storage.js#saveExpenses`      |
| `expense_tracker_theme`          | `"light"` \| `"dark"`           | `storage.js#saveTheme`         |
| `expense_tracker_user_profile`   | JSON Profile object             | `storage.js#saveProfile`       |
| `expense_tracker_sample_session` | JSON Session object (or absent) | `storage.js#saveSampleSession` |

Every getter in `storage.js` treats a missing key, invalid JSON, or a
value that fails its shape check as "no data" rather than throwing - the
app degrades to an empty/default state instead of crashing if someone
hand-edits a stored value in DevTools.

## Sample data file

`assets/data/expense-tracker-sample-expenses.json` is a static, bundled file (not a
live/remote API) shaped as:

```json
{
  "generatedAt": "2026-08-01T00:00:00.000Z",
  "expenses": [
    {
      "name": "Weekly grocery run",
      "amount": 84.32,
      "category": "Food",
      "date": "2026-08-01"
    }
  ]
}
```

`scripts/sample-loader.js#loadSampleExpenses` fetches this file, then runs every
entry through the same `validateExpense()` the manual form uses before
turning it into a full Expense object with `createExpense({ ...fields,
isSample: true })` - so malformed sample data is skipped exactly the way
a malformed form submission would be, and every successfully-loaded entry
is clearly flagged as temporary before it ever reaches `state`.

## Currency data

`scripts/currency.js#CURRENCIES` is a static list of 25 `{ code, name,
symbol }` records (PKR first/default). There is no live exchange-rate
conversion - a "currency" here is purely a _display_ preference (which
symbol and grouping to format amounts with), not a unit conversion
between different currencies' values. Changing the setting relabels
existing amounts in the new currency's symbol; it does not convert the
underlying numbers.
