# UI/UX Guidelines

## Concept

Expense Tracker pairs pine green with warm cream and caramel. The contrast
keeps balances easy to read and draws attention to primary actions.
See `styles/variables.css` for the light and dark palettes.

## Color tokens

All color lives in CSS custom properties in `styles/variables.css`, split
into a `:root` (light) block and a `[data-theme="dark"]` override block.
Nothing in `components.css`/`layout.css` hardcodes a hex value - every
rule references a token (`var(--color-primary)`, etc.), which is what
lets the whole UI, including the Chart.js canvases, retheme instantly by
flipping one `data-theme` attribute.

| Token                                                         | Role                                                                                                                             |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `--color-bg` / `--color-surface` / `--color-surface-elevated` | Layered backgrounds, darkest to lightest                                                                                         |
| `--color-text-primary` / `-secondary` / `-muted`              | Text hierarchy                                                                                                                   |
| `--color-primary` (pine green)                                | Primary actions, the hero total card, focus ring family                                                                          |
| `--color-secondary` (caramel)                              | Category chips, secondary emphasis                                                                                               |
| `--color-success` / `-warning` / `-danger`                    | Status colors, kept distinct from the brand greens so they still read as "status" rather than "brand"                            |
| `--chart-1` … `--chart-8`                                     | An 8-step categorical palette for the doughnut chart, built from brand + earth tones rather than a default chart-library rainbow |

## Typography

Three type roles, each doing one job:

- **Fraunces** (display serif) - page/section headings and the big hero
  total figure. Its rounded letterforms soften the large balance figures.
- **Manrope** (UI sans) - body copy, labels, buttons, navigation. Chosen
  for even weight distribution and good legibility at small UI sizes.
- **IBM Plex Mono** (monospace) - every _number that represents money or
  a date in a data context_: table amounts, table dates, the amount input
  in the add-expense form. Tabular figures in a fixed-width face make a
  column of amounts easy to scan and compare, the way a ledger or
  spreadsheet would present them - this is a deliberate, subject-grounded
  choice, not decoration.

## Layout

- A sticky header keeps theme/add-expense controls reachable while
  scrolling a long expense list.
- The summary section is intentionally asymmetric: one large "hero" card
  (Total Expenses, in Fraunces numerals) beside a 3-up grid of smaller
  stat cards - this establishes a clear visual hierarchy (one number
  matters most) rather than four equal-weight boxes.
- Main content is a two-column grid (expense table : analytics) on
  desktop, stacking to a single column at `1024px` and below.
- The add-expense flow is a **side drawer**, not a full-screen modal -
  it's a lighter interruption for a short 4-field form, and it keeps the
  expense list visible (dimmed) as context.

## Motion

- CSS transitions handle everything continuous and state-driven: hover
  lifts, focus rings, drawer/dialog open-close, table row hover.
- `styles/animations.css` keyframes handle one-shot moments driven purely
  by CSS: the staggerless fade-up of the summary/toolbar/panels on first
  load (`.animate-in`), a row popping in when added, a toast sliding in.
  These stay in CSS deliberately - they need to render correctly even if
  the Anime.js CDN script is slow or fails to load, and a second,
  JS-driven animation fighting the same CSS animation for the same
  `opacity`/`transform` properties was an earlier bug in this project
  (two systems racing to control the same properties on the same
  elements at page load).
- Anime.js is reserved for one thing that has no clean CSS equivalent:
  the count-up tween on the summary card numbers when totals change.
- Every animated rule respects `prefers-reduced-motion: reduce` -
  durations collapse to ~0 globally (`variables.css`, `animations.css`),
  and the Anime.js count-up checks
  `matchMedia("(prefers-reduced-motion: reduce)")` before running.

## Accessibility

- Color contrast: text tokens were chosen against their paired surface
  tokens to clear WCAG AA for normal text in both themes.
- Every icon-only button has an `aria-label`; decorative icons carry
  `aria-hidden="true"`.
- Focus is trapped inside the drawer and confirm dialog while open, and
  returned to the triggering element on close (see
  `docs/javascript-concepts.md`).
- Empty states, chart canvases, and status changes use appropriate
  `aria-label`/`role`/`aria-live` so a screen reader isn't left guessing
  at a blank table or a silently-updated total.

## Empty, loading, and error states

Four distinct empty states exist for the table - "no expenses yet"
(first run), "no matching search" and "no expenses in this category"
(two different reasons a filter can produce zero rows, worth naming
separately so the user knows exactly which control to change), and a
fetch error state for the sample-data button - because collapsing these
into one generic "nothing here" message would leave the user unsure
whether they need to add data, broaden a filter, or retry a failed
request. The error empty-state specifically only replaces the table when
there's no real data it would hide - a failed _additional_ sample-data
fetch shouldn't cover up expenses the user already has on screen.

## Onboarding

Onboarding is a short, three-step wizard rather than a single long form:
a welcome step, a required step (name + currency - the two things every
other screen in the app depends on), and an explicitly optional step
(gender, age, budget) that can be finished without touching anything.
Splitting required from optional this way means the one truly mandatory
question set is small, and nothing about the optional step can block
someone from reaching their dashboard. It's presented as a full-screen
overlay rather than a modal over a visible-but-unusable dashboard,
because there's nothing meaningful to show underneath yet - an empty
dashboard as backdrop would just be visual noise.

## The dropdown component

Every `<select>` in the app (category filter, sort, expense category,
both gender fields, both currency fields) is enhanced by the same
`dropdown.js` component rather than left as native browser selects,
because native option-list styling - background, spacing, icons,
animation, a search box for a 25-item currency list - isn't controllable
across browsers, which directly conflicts with the calm-but-premium
feel the rest of the interface aims for. It's one reusable component
serving all six instances rather than six bespoke pieces of UI, and it's
additive rather than a replacement: if JavaScript fails entirely, the
underlying native `<select>` elements are still fully functional (see
`docs/architecture.md`).

## Budget card

The budget card only appears once a budget has actually been set - there
is no empty placeholder state for it, unlike the table's empty states.
An empty "set a budget" card sitting in the summary grid by default would
add visual weight to a feature most first-time users haven't opted into
yet; it earns its place in the layout only once it has something real to
show. Status is communicated with both color (the existing
success/warning/danger token trio, not a new hue) and a written status
line - never color alone - so it reads correctly for colorblind users
and in the moment before someone has consciously registered the color.

## Currency as a display preference, not conversion

Changing currency in settings relabels every amount with the new
currency's symbol; it does not convert the underlying numbers via a live
exchange rate. This is stated explicitly in `docs/data-model.md` and
worth restating here as a UX decision, not just a technical one: showing
a rate-converted number without a clear, permanent "as of" timestamp
next to it risks the number being read as more current or precise than
it is. A personal expense tracker with no server has no reliable way to
keep a live rate current anyway - being honest about that (currency is a
label, not a conversion) is preferable to a feature that would quietly
go stale.
