# Project
PackSport is a multi-sport performance tracking app (5-a-side football for the MVP).
Players rate each other after matches, and each player gets a card with a radar chart.
The web version comes first; mobile will come after V1.

# Stack
Backend: Java 25, Spring Boot 4, Spring Modulith, PostgreSQL, Flyway, Maven
Player app: Expo (React Native + TypeScript), web target first
Back office: React + Refine

# Backend structure
- Base package: com.packsport. Each direct sub-package is a Spring Modulith module.
- Module root = public API (facade, events). Everything else goes in internal/.
- Inside internal/: model/, repository/, service/, web/ (controllers + request/response records), dev/ (seeders for the `dev` profile).
- Tests mirror the package of the class under test, with the Test suffix.

# Player app structure (app/)
- `src/app/`: routes only (Expo Router). A route file maps a URL to a feature's screen, e.g. `export { LoginScreen as default } from '@/features/account';`. Layouts may compose providers. Groups (not in the URL): `(public)/` for pages open without login, `(signed-in)/` for the rest (its layout redirects to /login).
- `src/features/<name>/`: one folder per feature, named after the backend modules (account, sport, rating, match, team, player; `home` and `pack` ("Mon Pack": card, history, badges) compose others). Inside: `api/` (TanStack Query hooks and query keys, the only place that calls the API client), `model/` (pure logic without React, unit tested), `components/`, `screens/`. `index.ts` is the feature's public API.
- `src/shared/`: `api/` (generated client, `schema.d.ts`, `problem.ts`), `ui/` (design system, no business logic), `theme/` (light and dark palette, `ThemeProvider`, `useTheme`; `cardArt/`: the drawing of the player card's pieces, found by the API's codes), `pwa/` (service worker registration, web only), `config.ts`, `grammar.ts` (`agree` / `agreeAll`: a text about a player agrees with their sex, a group is feminine only when all are women). Knows no feature. `app/public/` holds files served as is on the web (page template, manifest, icons, `sw.js`).
- Colours: only theme tokens, through classes (`bg-canvas`, `text-ink`) or `useTheme().colors` for raw colour props; no hex value or `bg-[#...]` outside `shared/theme` (ESLint). A new colour is a new token in `palette.ts`, with a light and a dark value that pass the contrast test (4.5:1).
- Rules, enforced by ESLint in `app/eslint.config.js` (CI fails otherwise): shared imports no feature or route; features never import routes; other features only through `@/features/<name>`; inside a feature use relative paths, never `../../`; screens, components and routes never import `@/shared/api/client` directly. States for screen readers are `aria-*` props (`aria-checked`, `aria-expanded`...), never `accessibilityState` or `accessibilityValue`, which the web does not write.
- Tests sit next to the file they test, with the `.test.ts(x)` suffix.

# Conventions
- Everything in English: code, comments, commits, issues, docs.
- Commits follow Conventional Commits (feat:, fix:, test:, refactor:, docs:, chore:).

# Workflow
- Backlog: GitHub Project "PackSport" (https://github.com/users/VanciaC/projects/1). One issue per user story (US-xx) or technical ticket, grouped under theme parent issues.
- Status columns: Backlog -> Todo -> In Progress (branch open) -> In Review (PR open) -> Done (merged).
- One branch per issue, created from main: `<type>/<issue>-<slug>`, e.g. `feat/16-multisport-model`.
- Commits reference the issue, e.g. `feat(match): add match entity (#16)`.
- Open a pull request whose description contains `Closes #<issue>`. CI (`mvn verify`) must be green.
- The user reviews and merges (squash merge). Never merge a pull request yourself.
- Update README.md in the same pull request when the change makes it outdated.
- Ask before creating, moving or closing issues and project cards.

# How to help me
- I'm learning Java and Spring. I come from PHP/Laravel.
- Write the code (including business logic: services, entities, rating rules). I review it and ask questions about it.
- Explanations in French; code, comments, commits and docs stay in English.
- Compare with Laravel when it helps me understand.
- You can generate configuration directly (Docker, CI, Flyway, pom.xml), but explain what you do.
- Rating rules (median, thresholds) must be covered by tests.
