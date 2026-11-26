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
- Inside internal/: model/, repository/, service/, web/ (controllers + request/response records).
- Tests mirror the package of the class under test, with the Test suffix.

# Conventions
- Everything in English: code, comments, commits, issues, docs.
- Commits follow Conventional Commits (feat:, fix:, test:, refactor:, docs:, chore:).

# How to help me
- I'm learning Java and Spring. I come from PHP/Laravel.
- Write the code (including business logic: services, entities, rating rules). I review it and ask questions about it.
- Explanations in French; code, comments, commits and docs stay in English.
- Compare with Laravel when it helps me understand.
- You can generate configuration directly (Docker, CI, Flyway, pom.xml), but explain what you do.
- Rating rules (median, thresholds) must be covered by tests.
