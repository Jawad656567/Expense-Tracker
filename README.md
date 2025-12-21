# Expense Tracker

![HTML5](https://img.shields.io/badge/HTML-5-E34F26)
![CSS3](https://img.shields.io/badge/CSS-3-1572B6)
![JavaScript](https://img.shields.io/badge/JavaScript-ES%20modules-F7DF1E)
![Chart.js](https://img.shields.io/badge/Chart.js-4.4.4-FF6384)
![License](https://img.shields.io/badge/license-MIT-green)

A personal expense tracker built with vanilla JavaScript, HTML5, and CSS3. Expense Tracker lets you record expenses, search, filter, and sort them, set a monthly budget, and view spending charts and short insights. All data stays in your browser's `localStorage`, and there is no backend and no framework.

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Usage](#usage)
- [Architecture](#architecture)
- [Data Storage](#data-storage)
- [Validation Rules](#validation-rules)
- [Design System](#design-system)
- [Responsive Design](#responsive-design)
- [Accessibility](#accessibility)
- [SEO](#seo)
- [Performance Considerations](#performance-considerations)
- [Known Limitations](#known-limitations)
- [Documentation](#documentation)
- [License](#license)
- [Acknowledgements](#acknowledgements)

## Features

- Three-step onboarding that asks for a name and primary currency, then optional gender, age, and monthly budget; it appears only until it has been completed
- Personalized dashboard with a time-of-day greeting, the current month and year, and a primary-currency indicator
- Add and delete expenses, each with a name, amount, category, and date, with inline validation errors
- Nine categories: Food, Transport, Shopping, Bills, Entertainment, Health, Education, Travel, and Other
- Live search by name or category, category filter, and four sort orders (newest, oldest, highest amount, lowest amount)
- Custom keyboard-accessible dropdowns built on top of native `<select>` elements, which remain in the page as a fallback
- Summary cards for total, average, number of expenses, and top category; these reflect whatever is currently shown after search and filtering
- Monthly budget card (shown only when a budget is set) with a progress bar and a healthy, approaching, or over-budget status
- Doughnut chart of spending by category and line chart of spending over time, both drawn with Chart.js
- Recent expenses preview showing the three latest entries, plus short text insights about top category, average, largest expense, and budget use
- 25 selectable currencies with one shared formatter; changing the currency changes how amounts are displayed and does not convert values
- Optional sample data that loads from a bundled JSON file after confirmation, is labeled in the table, and removes itself after 10 seconds
- Light and dark themes, saved between visits and defaulting to the operating system preference
- Count-up animation on summary values
- Standalone Privacy Policy and Terms of Service pages

## Tech Stack

| Category | Technology |
| --- | --- |
| Markup | HTML5 |
| Styling | Hand-written CSS3 split across nine stylesheets, with design tokens as custom properties |
| Scripting | Vanilla JavaScript using native ES modules |
| Charts | Chart.js 4.4.4, loaded from jsDelivr |
| Animation | Anime.js 3.2.2, loaded from cdnjs |
| Fonts | Google Fonts: Fraunces (display), Manrope (body), and IBM Plex Mono (figures) |
| Icons | Font Awesome 6.5.2, loaded from cdnjs |
| Storage | Browser `localStorage` |
| Dev server | `http-server` (optional, listed as a dev dependency) |

## Project Structure

```text
expense-tracker/
|-- assets/
|   |-- data/
|   |   `-- expense-tracker-sample-expenses.json# Bundled sample expenses
|   `-- icons/
|       |-- expense-tracker-icon.svg
|       `-- expense-tracker-logo.svg
|-- docs/
|   |-- architecture.md
|   |-- data-model.md
|   |-- javascript-concepts.md
|   `-- ui-ux-guidelines.md
|-- pages/
|   |-- privacy.html
|   `-- terms.html
|-- scripts/
|   |-- initial-theme.js                     # Applies the theme before the page appears
|   |-- analytics.js                         # Chart.js setup and chart data
|   |-- sample-loader.js                     # Fetches and validates the sample data file
|   |-- expense-tracker.js                   # Entry point: state, rendering, and event handling
|   |-- currency.js                          # Currency list and money formatting
|   |-- dashboard.js                         # Greeting, period, budget status, and insights
|   |-- dropdown.js                          # Custom dropdown component
|   |-- expenses.js                          # Create, delete, search, filter, sort, and totals
|   |-- profile.js                           # Profile validation
|   |-- sample-session.js                    # Timing for the sample-data session
|   |-- storage.js                           # localStorage access
|   |-- theme.js                             # Light and dark theme handling
|   |-- ui.js                                # DOM rendering, drawers, dialogs, and toasts
|   |-- utils.js                             # Categories, date formatting, ids, and helpers
|   `-- validation.js                        # Expense validation
|-- styles/
|   |-- animations.css
|   |-- components.css
|   |-- dropdown.css
|   |-- layout.css
|   |-- legal.css                            # Used only by the legal pages
|   |-- expense-tracker.css                  # Imports the app stylesheets
|   |-- onboarding.css
|   |-- responsive.css
|   `-- variables.css                        # Design tokens for light and dark themes
|-- expense-tracker.html
|-- index.html                               # Opens the main page when serving the folder
|-- LICENSE
|-- package.json
`-- README.md
```

## Prerequisites

- A modern web browser
- A local web server, because the app uses ES modules and `fetch()`, which browsers block when a page is opened from the file system
- An internet connection, because Chart.js, Anime.js, Font Awesome, and Google Fonts are loaded from external hosts
- Optional: Node.js, if you want to use the `npm start` script

## Getting Started

The main page is [expense-tracker.html](./expense-tracker.html).

From the parent directory, open the project folder.

```bash
cd expense-tracker
```

Start a local server with either of the following:

```bash
# Option 1: Python
python3 -m http.server 8080

# Option 2: Node.js (installs the dev dependency, then serves on port 8080)
npm install
npm start
```

Then visit `http://localhost:8080`.

## Usage

1. On first launch, complete the onboarding steps. Only a name and a currency are required.
2. Choose **Add Expense**, fill in the form, and save. Press **Delete** on a row and confirm to remove an entry.
3. Use the search box, the category dropdown, and the sort dropdown to narrow and order the list. The summary cards, charts, and insights update to match.
4. Open the profile and settings drawer from the header to change your name, currency, gender, age, or monthly budget.
5. Choose **Load Sample Data** and confirm to preview the app with example entries. A banner counts down, and the samples are removed after 10 seconds.
6. Use the moon or sun button to switch themes.

## Architecture

The code is divided into small modules, with `scripts/expense-tracker.js` loaded by `expense-tracker.html` as the single entry point.

| Layer | Modules | Responsibility |
| --- | --- | --- |
| Entry and state | `expense-tracker.js` | Holds in-memory state, calls the render functions, and handles every user event |
| Pure logic | `expenses.js`, `dashboard.js`, `validation.js`, `profile.js`, `sample-session.js` | Calculations and validation with no direct DOM work |
| Presentation | `ui.js`, `dropdown.js`, `analytics.js`, `theme.js` | Rendering, dialogs, drawers, charts, and theming |
| Support | `storage.js`, `currency.js`, `utils.js`, `sample-loader.js` | Persistence, formatting, shared constants, and the sample-data request |

Every change to the expense list is saved to `localStorage` and followed by a full re-render, so the table, summary, budget card, charts, recent list, and insights always reflect the same data. User-supplied text is written with `textContent`.

### Sample Data Session

When sample data is loaded, the app saves a session object with a start time and an expiry time. The countdown is calculated from that stored timestamp, so reloading the page during the 10 seconds resumes the countdown, and sample entries are removed on load if the session has already expired. Sample entries carry an `isSample` flag and are excluded from the monthly budget calculation.

## Data Storage

| Key | Contents |
| --- | --- |
| `expense_tracker_expenses` | Array of expense objects (id, name, amount, category, date, created time, and sample flag) |
| `expense_tracker_user_profile` | Name, gender, age, currency, monthly budget, and whether onboarding is complete |
| `expense_tracker_theme` | `light` or `dark` |
| `expense_tracker_sample_session` | Active flag, start time, and expiry time for the sample data session |

On first launch, Expense Tracker moves saved entries from the previous version if you use the same browser profile, protocol, host and port. Existing Expense Tracker entries take priority.

Stored values are checked for the expected shape when they are read, and corrupted entries are ignored. If `localStorage` is unavailable, the app falls back to in-memory state and nothing is saved. Amounts are rounded to two decimal places when an expense is created.

## Validation Rules

| Field | Rule |
| --- | --- |
| Expense name | Required, up to 80 characters |
| Amount | Required, greater than 0 and at most 1,000,000 |
| Category | Must be one of the nine predefined categories |
| Date | Required and must be a valid date |
| Profile name | Required, up to 60 characters |
| Age | Optional, between 13 and 120 |
| Monthly budget | Optional, 0 or more |

## Design System

Design tokens are CSS custom properties in `styles/variables.css`, with a separate set of values under `[data-theme="dark"]`.

| Group | Details |
| --- | --- |
| Color | Warm cream background (`--color-bg: #f6f1e7`), green primary and tan secondary accents, and eight chart colors (`--chart-1` to `--chart-8`) |
| Typography | `--font-display` (Fraunces), `--font-body` (Manrope), `--font-mono` (IBM Plex Mono) |
| Theme | Applied through a `data-theme` attribute on the root element; a small inline script in `<head>` sets it before the page paints to avoid a flash of the wrong theme |

Chart colors are read from the CSS variables each time the charts update, so they follow the active theme.

## Responsive Design

| Breakpoint | Behavior |
| --- | --- |
| 1024px and narrower | The expense list and analytics panel stack into a single column |
| 860px and narrower | Header buttons become round icon-only buttons with their text labels hidden |
| 768px and narrower | The expense table turns into a stacked card list, with each cell labeled from a `data-label` attribute, and summary cards use two columns |
| 480px and narrower | Summary cards use a single column and spacing tightens |
| 1441px and wider | The header, main content, and footer widen to a maximum of 1400px |

## Accessibility

Implemented practices visible in the code:

- `lang="en"` on the root element and a "Skip to main content" link
- `aria-label` on icon-only buttons, and `aria-hidden` on decorative icons
- `aria-pressed` and a changing label on the theme toggle
- `role="dialog"` and `aria-modal` on the onboarding panel and confirmation dialogs
- `role="alert"` on form error messages and `role="status"` on the sample-data banner
- Focus trapping inside drawers and dialogs, and Escape to close them
- A custom dropdown with `aria-haspopup`, `aria-expanded`, `aria-selected`, `aria-activedescendant`, arrow-key navigation, and type-ahead
- `role="img"` and an `aria-label` on each chart canvas
- Visible `:focus-visible` styles
- `prefers-reduced-motion` handling in the stylesheets and in the count-up and row-removal animations

No accessibility audit or WCAG conformance level is claimed.

## SEO

`expense-tracker.html` includes a title, meta description, `theme-color`, Open Graph tags (`og:title`, `og:description`, `og:type`), and an SVG favicon. It does not include an `og:image`, a canonical URL, a sitemap, or `robots.txt`.

## Performance Considerations

- No build step and no bundled framework code
- Fonts use `preconnect` hints and `display=swap`
- Anime.js count-up animations are skipped when the user prefers reduced motion
- Every change triggers a full re-render of the table and panels, which is simple and fast for personal-scale data but would need rework for very large lists

## Known Limitations

- There is no export, import, or backup feature, so clearing browser data removes all expenses
- Expenses cannot be edited after they are added; they can only be deleted
- Changing the primary currency changes only how amounts are displayed; existing amounts are not converted
- There is no option to clear all data from within the app; individual expenses can be deleted one at a time
- `package.json` defines a `test` script that points to `_selftest/logic.test.mjs`, which is not included in the repository, so `npm test` fails
- The page needs an internet connection to load its external libraries and fonts
- Data is stored per browser and is not shared between devices

## Documentation

The `docs` folder contains deeper notes:

- [docs/architecture.md](./docs/architecture.md): module boundaries and data flow
- [docs/data-model.md](./docs/data-model.md): data shapes and the storage schema
- [docs/javascript-concepts.md](./docs/javascript-concepts.md): JavaScript features used, with file references
- [docs/ui-ux-guidelines.md](./docs/ui-ux-guidelines.md): palette, typography, motion, and interaction notes

The legal pages are available at [pages/privacy.html](./pages/privacy.html) and [pages/terms.html](./pages/terms.html).

## License

This project is licensed under the MIT License. See the [LICENSE](./LICENSE) file for details.

## Acknowledgements

- Charts by [Chart.js](https://www.chartjs.org)
- Animation library: [Anime.js](https://animejs.com)
- Typefaces from [Google Fonts](https://fonts.google.com): Fraunces, Manrope, and IBM Plex Mono
- Icons from [Font Awesome](https://fontawesome.com)
