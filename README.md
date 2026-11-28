# PackSport

> Play. Debrief. Progress.

A multi-sport performance tracking app. After each match, players rate each other by category, and every player gets a card with a radar chart that compares how others see them with how they see themselves. The MVP covers 5-a-side football; the data model is multisport from the start.

## Status

Early development. The web version comes first, mobile after V1.

| Part | State |
|---|---|
| Backend | Spring Boot scaffold, `player` module with REST API, `sport` module (multisport configuration, football scoring rules), `match` module (pickup matches, score, player stats), `team` module (create a team) |
| Player app (`app/`) | Not started |
| Back office (`backoffice/`) | Not started |

The backlog, by theme and version (MVP, V1.1, V1.2, V2), lives in the [PackSport GitHub Project](https://github.com/users/VanciaC/projects/1). Each user story from the specification is an issue (`US-xx · ...`).

## Stack

- **Backend:** Java 25, Spring Boot 4, Spring Modulith, Spring Data JPA, PostgreSQL, Flyway, Maven (`backend/`)
- **Tests:** JUnit 5, AssertJ, Testcontainers (real PostgreSQL in Docker)
- **Player app:** Expo (React Native + TypeScript), web target first (`app/`)
- **Back office:** React + Refine (`backoffice/`)

## Repository layout

```
backend/     Spring Boot API (modular monolith)
app/         Expo player app (placeholder)
backoffice/  Refine back office (placeholder)
docker-compose.yml  Local PostgreSQL
```

### Backend modules

The backend is a modular monolith. Each direct sub-package of `com.packsport` is a Spring Modulith module:

- The module root holds its public API (facades, events).
- Everything else goes in `internal/`: `model/`, `repository/`, `service/`, `web/`, and `dev/` for dev-only demo data seeders.
- `ModularityTest` fails the build if a module reaches into another module's `internal` package.

| Module | Responsibility |
|---|---|
| `player` | Players and their profile, including guests (players without an account) |
| `sport` | Sports and their configuration (rating categories, stats) stored as data; scoring rules per sport behind `SportRules` |
| `match` | Matches: format, sides and the players present on each side |
| `team` | Teams of one sport, their members and captains |

## Getting started

Prerequisites: JDK 25 and Docker.

Enable the versioned Git hooks once per clone. The `pre-push` hook refuses direct pushes to `main`, since every change goes through a pull request:

```bash
git config core.hooksPath .githooks
```

Common commands are in the root `Makefile` (run `make` to list them):

| Command | What it does |
|---|---|
| `make api` | Starts PostgreSQL, waits until it is healthy, then runs the API on `http://localhost:8080` with demo data |
| `make api-fresh` | Runs the API on a throwaway database (Testcontainers), without docker compose |
| `make test` | Builds and runs all tests (`./mvnw verify`, like the CI). Docker must be running |
| `make db` / `make stop` | Starts / stops PostgreSQL (data is kept) |
| `make db-reset` | Deletes the database volume and starts again from an empty database |
| `make psql` | Opens a SQL shell in the database container |

PostgreSQL listens on `localhost:5432` (database `app`, user `app`, password `app`). Flyway applies the migrations when the API starts. Health check: `GET /actuator/health`.

### Demo data

`make api` and `make api-fresh` run the API with the Spring profile `dev`. At startup, dev-only seeders (`internal/dev/` in each module) fill an empty database with 12 players, 2 teams and 3 past 5v5 football matches: two with a score (the first one also with its goals and a referent on side B), one completed by 2 guests and still waiting for its score. They go through the domain services, so the demo data follows the same rules as the API. Each seeder does nothing if its data already exists; if you created players by hand, `make db-reset` gives you a clean demo. Tests and production never activate the `dev` profile.

Each target is a plain command you can also run by hand, e.g. `docker compose up -d --wait postgres`, then `cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev` (drop the flag for an API without demo data).

### Database schema

Flyway migrations in `backend/src/main/resources/db/migration` are the source of truth. An entity-relationship diagram of the current tables, grouped by module, is kept up to date here: [PackSport database schema](https://claude.ai/artifact/8zJt4ZVqBWfFvBrnLrEqBH) (private page, ask the owner for access).

## API

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/players` | Create a player |
| `GET` | `/api/players` | List players |
| `GET` | `/api/players/{id}` | Get one player |
| `POST` | `/api/matches` | Create a pickup match (players chosen directly, no team). `createdBy` is the creating player. Each side lists existing `playerIds`, can add `guestNames` and can name a `referentId` |
| `GET` | `/api/matches/{id}` | Get one match |
| `POST` | `/api/teams` | Create a team: `sportCode`, `name`, optional `color` from a fixed palette (`RED`, `BLUE`...). `createdBy` becomes captain |
| `GET` | `/api/teams/{id}` | Get one team with its members and their role |
| `PUT` | `/api/matches/{id}/score` | Enter or replace the final score, as periods (one in football). `enteredBy` must manage a side |
| `PUT` | `/api/matches/{id}/players/{playerId}/stats` | Enter or replace one player's stats, e.g. `{"GOALS": 2, "ASSISTS": 1}`, after the score. `enteredBy` must manage the player's side |

The format (`playersPerSide`) must be one the sport allows: 5 (default), 7, 8 or 11 in football. Each side needs at least the format's number of players (5 in 5v5) and at most that number plus the substitutes. Players who don't use the app join as **guests**: a guest is a player without an account (`"guest": true`), created from `guestNames` and reused by id in later matches. A guest can be rated but cannot rate, enter the score or be a referent.

Each side is **managed** by its referent, a player of that side chosen at creation, or by the match creator when it has none. Only managers enter the score and the stats, to limit cheating. In football, goals are required (zero is fine) and assists optional; a side's goals cannot exceed its score, so the score is entered first and cannot later drop below the goals already entered. Until authentication exists (#15), `createdBy` and `enteredBy` are sent in the request body.

Errors are returned as RFC 9457 `application/problem+json`.

## Workflow

1. Pick an issue from the project board and create a branch from `main`: `<type>/<issue>-<slug>` (e.g. `feat/16-multisport-model`).
2. Commit, push, and open a pull request with `Closes #<issue>` in its description.
3. [CI](.github/workflows/ci.yml) runs `./mvnw verify` on every pull request and every push to `main`. It must be green. Test results appear in the run summary and as a "Test results" check, with failing tests annotated on the pull request.
4. Review, then squash merge. The branch is deleted and the issue closes automatically.

## Conventions

- Everything in English: code, comments, commits, issues, docs.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`), scoped by module when relevant (`feat(player): ...`).
- Rating rules (median, thresholds) must be covered by tests.
