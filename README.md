# F1 Championship Calculator

The Formula One championship can get pretty dramatic, and it's fun to speculate about how the end-of-season
standings might look given specific results. This app lets you do just that: play out the remaining races of the
season in your own finishing order and see who can still win the drivers' and constructors' titles. Useful for F1
enthusiasts, the media and sport statistics buffs.

Live at <https://f1calculator.com/>. Data comes from the [Jolpica F1 API](https://github.com/jolpica/jolpica-f1)
(Ergast-compatible).

## Features

- **Current standings** for drivers and constructors, shown as a broadcast-style timing tower with team colours,
  the gap to the leader and each contender's title status.
- **Race simulation.** Add the remaining Grands Prix and Sprints in calendar order and drag drivers into a finishing
  order (mouse, touch or keyboard). Points follow the official scoring for each race type.
- **Edit past races.** Pick a Grand Prix or Sprint already run and change its finishing order,
  during the season or after it. Each place keeps the points it really paid.
- **Projected standings.** The standings update as you go, with animated position changes and arrows showing places
  gained and lost against the real standings.
- **Title chances.** An outlined trophy marks every driver and team that can still mathematically win; a gold one
  marks a title that is already decided.
- **Season progress** in the header: one segment per round, showing what has been raced and what you've simulated.
- **Save and share.** Sign in with an emailed link to save a simulation and get a public link to it. Saves are frozen:
  they keep showing the prediction as it was made. Links are short, so treat saves as public.
- **End of season.** Once every race is run, the champions are shown alongside the final standings. Between New Year
  and the first race of a new season, last season's final standings are shown instead.
- **What's new.** The changelog (`src/changelog.md`) is previewed above the footer and expands.

## Tech stack

| Area            | Tools                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------ |
| UI              | [React 19](https://react.dev/), [dnd-kit](https://dndkit.com/) for drag and drop                       |
| Styling         | [Panda CSS 2](https://panda-css.com/) (build-time CSS-in-JS with design tokens)                        |
| Server data     | [TanStack Query 5](https://tanstack.com/query/latest)                                                  |
| State           | [Zustand 5](https://zustand.docs.pmnd.rs/) for the simulation                                          |
| Data validation | [Zod 4](https://zod.dev/) schemas for every API response                                               |
| Build           | [Vite 8](https://vite.dev/) with the React plugin, [TypeScript 7](https://www.typescriptlang.org/)     |
| Lint and format | [oxlint](https://oxc.rs/docs/guide/usage/linter) and [Prettier](https://prettier.io/)                  |
| Tests           | [Vitest 5](https://vitest.dev/), [Testing Library](https://testing-library.com/), jsdom, V8 coverage, [Playwright](https://playwright.dev/) |
| Hosting         | [Cloudflare Workers](https://workers.cloudflare.com/): static assets plus a caching API proxy          |
| CI              | GitHub Actions: lint, type check, build, unit and browser tests on every pull request                                 |

## Getting started

Requirements: Node 24 (see `.nvmrc`) and pnpm 10.

```sh
pnpm install   # also runs Panda codegen into styled-system/
pnpm start     # dev server at http://localhost:5173
```

In development, Vite proxies `/api` to the production site, so you get real data without running the Worker
locally.

To work on accounts, run the Worker with a local database, and point Vite at it:

```sh
pnpm build                                        # wrangler dev needs build/ to exist
pnpm wrangler d1 migrations apply DB --local
pnpm wrangler dev                                 # in one terminal
API_PROXY=http://localhost:8787 pnpm start        # in another
```

Without a `RESEND_API_KEY`, the local Worker prints sign-in links to its terminal instead of emailing them.

### Scripts

| Command                   | What it does                                                              |
| ------------------------- | ------------------------------------------------------------------------- |
| `pnpm start`              | Start the Vite dev server                                                 |
| `pnpm build`              | Type check and build to `build/`                                          |
| `pnpm preview`            | Serve the production build locally                                        |
| `pnpm test`               | Run Vitest in watch mode (`pnpm test --run` for a single run)             |
| `pnpm test:e2e`           | Run the Playwright smoke test in Chromium                                 |
| `pnpm coverage`           | Run the tests with a coverage report                                      |
| `pnpm lint`               | oxlint and a Prettier check (`pnpm lint:fix` to fix)                      |
| `pnpm run deploy`         | Build, apply pending migrations to the production database and deploy     |
| `pnpm run deploy:preview` | The same for a branch preview and the previews' database                  |
| `pnpm tsc`                | Generate Cloudflare Worker types, then type check the app and the tooling |

## How it works

### Data flow

1. On load, the season query (`src/api/queries.ts`) fetches the current season's driver standings, constructor standings
   and race calendar. If the season has no standings yet (the off-season), it falls back to the previous season.
2. Each response is validated and converted by its Zod schema (`src/types/apiSchemas.ts`), which the app's types
   (`src/types/entities.ts`) are inferred from. Only fields the app reads are required. A failed request or an invalid
   response shows an error with a retry button.
3. The calendar is expanded into events, with Sprints as separate events before their Grand Prix. If a driver has raced
   for several teams, the latest race's result is fetched too, to find their current one.
4. Simulated races are kept in the Zustand store (`src/store.ts`) as finishing orders. `src/services/standings.ts` adds
   their points to the real standings, and `src/services/getTitleChance.ts` works out who can still win given the points
   left to race for.

All data from the server is loaded with TanStack Query, and changes to the account and saves invalidate its queries. As
the API is rate limited, nothing is retried or refetched on window focus, and the season stays as loaded until a reset
or a refresh, so that it can't change under a simulation.

Real results are fetched one race at a time, when a past race is picked for editing. An edited race is kept next to the
upcoming ones (`simulatedRaces` in the store, told apart by `kind`) with its real result (`actual`), which is subtracted
from the standings before the new order is added.

Each change to the simulation is also kept in `localStorage` for 3 days, with the standings it's based on. A refresh
restores it, through the season query, without calling the API; "Reset" drops it and loads the latest season.

### API proxy and caching

The browser never calls Jolpica directly. `worker/index.ts` is a Cloudflare Worker that forwards
`/api/*` to the URL in `API_URL` (set in `wrangler.toml`). It caches successful responses at Cloudflare's edge for an
hour and tells browsers to cache them for 25 minutes. This keeps traffic to the community-run API low.

### Accounts

`worker/account.ts` handles `/api/me` and `/api/auth/*`. Signing in is by emailed link only: the link works once, lasts
15 minutes and creates the account on first use. Users, sessions and pending links live in a D1 database (schema in
`migrations/`), which stores only hashes of tokens. [Resend](https://resend.com/) sends the emails.

### Saved simulations

`worker/saves.ts` handles `/api/saves`. A save is a snapshot: the real standings and calendar at that moment, plus the
simulated finishing orders. `src/services/snapshot.ts` defines it for both the app and the Worker, which rejects
snapshots that don't add up. The public page, `/s/<id>`, recomputes the projected standings from the snapshot.

`src/features/share/shareImage.ts` draws the images for social media on a canvas, in the browser. There are two
formats and nine styles; the square one in the chosen style is uploaded with the save. For `/s/*`, `worker/sharePage.ts` adds link preview tags to the app's page and serves that image.

### Project structure

```
worker/               Cloudflare Worker: the API proxy, accounts and saves
migrations/           D1 database schema
e2e/                  Playwright smoke test
fixtures/api/         Fake API responses for the tests (a 4-round 2030 season)
public/               Static files: privacy page, images
src/
  features/
    simulator/        Simulated and past races, and the drag-and-drop result editor
    standings/        Timing tower for drivers and constructors
    share/            Saving a simulation, its images and its public page
    account/          Sign-in, profile and the list of saves
  components/
    layout/           Header, season strip, footer, loading and error states
    ui/               Shared primitives: dialog, icons, form styles
  api/                Race data client, queries and response transforms
  common/             Date and calendar helpers
  constants/          Scoring tables, team colours and logos
  services/           Points, standings, title chance and snapshots
  changelog.md        Source of "What's new", bundled at build time
  store.ts            Zustand store: simulated races
  test/               Test setup and the renderApp helper
```

## Testing

Unit tests sit next to the services they cover. Rendering tests in `src/App.test.tsx` render the whole app over
fixture data in `fixtures/api/season2030.ts`. The fixture has scenarios for each stage of a season: before the first
race, after round 1, between a Sprint and its Grand Prix, title decided, season complete, off-season and API errors.
The tests fake only the clock and `fetch`, so everything from validation to rendering runs for real.
The tests in `worker/` call the Worker directly, with a real in-memory D1 database.

`e2e/smoke.e2e.ts` is one Playwright test for what jsdom can't do: dragging with a real layout and modal dialogs. It
starts its own dev server, uses the same fixtures and never reaches the network. Before the first run, install the browser
with `pnpm exec playwright install chromium`.

## Deployment

Cloudflare Workers Builds deploys the `main` branch: it runs `pnpm build`, then `wrangler deploy`. `wrangler.toml` serves
`build/` as static assets and runs the Worker only for `/api/*` and `/s/*`. Other branches are deployed with `wrangler
preview` and get a preview URL.

`wrangler deploy` doesn't apply database migrations, so the `deploy` and `deploy:preview` scripts apply pending ones
first. If one fails, nothing is deployed. The previous version of the Worker keeps running while they're applied, so a
migration must also work with the old code. Workers Builds runs the scripts once these are set in the Cloudflare dashboard,
under the Worker's **Settings > Build**:

- **Deploy command:** `pnpm run deploy`
- **Preview command** (other branches): `pnpm run deploy:preview`
- **API token:** one with the **Account > D1 > Edit** permission. The token Cloudflare creates for Workers Builds doesn't
  have it; add it under My Profile > API Tokens.

Until then, apply migrations by hand before merging a change that adds one: `pnpm wrangler d1 migrations apply DB --remote`.

Branch previews share one database of their own, `race-calculator-preview`, which `--remote --preview` selects. They can't
send sign-in emails, because the Resend key is only set for production.

Sending email needs a `RESEND_API_KEY` secret (`pnpm wrangler secret put RESEND_API_KEY`) and f1calculator.com verified in
Resend.
