# PackSport

A multi-sport performance tracking app where players rate each other after matches and each get a card with a radar chart (5-a-side football for the MVP).

## Stack

- **Backend:** Java 25, Spring Boot 4, Spring Modulith, PostgreSQL, Flyway, Maven (`backend/`)
- **Player app:** Expo (React Native + TypeScript), web target first (`app/`)
- **Back office:** React + Refine (`backoffice/`)

## Getting started

Start the PostgreSQL database:

```bash
docker compose up -d
```

It listens on `localhost:5432` (database `app`, user `app`, password `app`).

Stop it with `docker compose down` (add `-v` to also delete the data volume).
