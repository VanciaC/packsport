# Dev shortcuts for the monorepo. Run `make` to list them.
# Each target is a plain shell command: read it to see what it does.

.DEFAULT_GOAL := help
.PHONY: help docker db mail storage stop db-reset psql api api-fresh test app app-prod app-install app-deps app-test api-client

# Run a command with the JDK of backend/pom.xml / the Node of app/.node-version, installed on the
# first run when missing (SDKMAN, nvm): `make api` and `make app` work on a fresh machine.
WITH_JAVA := $(CURDIR)/scripts/with-java.sh
WITH_NODE := $(CURDIR)/scripts/with-node.sh

# Local settings (VAPID keys...), like Laravel's .env: copy .env.example to .env. Every variable it
# sets is passed to the commands below; nothing happens without the file.
-include .env
export $(shell sed -n 's/^\([A-Za-z_][A-Za-z0-9_]*\)=.*/\1/p' .env 2>/dev/null)

help: ## List the available commands
	@grep -hE '^[a-zA-Z_-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

# Docker needs root to install: it is the one prerequisite left to the developer.
docker:
	@command -v docker >/dev/null 2>&1 || { echo "Docker is not installed: see https://docs.docker.com/engine/install/" >&2; exit 1; }
	@docker info >/dev/null 2>&1 || { echo "Docker is installed but not reachable: start it (or add your user to the docker group), then try again." >&2; exit 1; }

db: docker ## Start PostgreSQL and wait until it accepts connections
	docker compose up -d --wait postgres

mail: docker ## Start Mailpit, the fake SMTP server: emails sent by the API show up on http://localhost:8025
	docker compose up -d mailpit

storage: docker ## Start RustFS, the S3-compatible image storage: console on http://localhost:9001 (packsport / packsport-dev-secret)
	docker compose up -d rustfs

stop: ## Stop PostgreSQL, Mailpit and RustFS (data is kept)
	docker compose down

db-reset: ## Delete the database and image volumes and start again from an empty database
	docker compose down -v
	$(MAKE) db

psql: ## Open a SQL shell in the database container
	docker compose exec postgres psql -U app -d app

# `clean` first: after a branch switch, backend/target/ may still hold classes and
# Flyway migrations from the other branch.
# Both run with the `dev` profile, which seeds demo data into an empty database.
api: db mail storage ## Start PostgreSQL, Mailpit and RustFS, then run the API on http://localhost:8080 (with demo data)
	cd backend && $(WITH_JAVA) ./mvnw clean spring-boot:run -Dspring-boot.run.profiles=dev

api-fresh: ## Run the API on a throwaway database (Testcontainers), without docker compose
	cd backend && $(WITH_JAVA) ./mvnw clean spring-boot:test-run -Dspring-boot.run.profiles=dev

test: ## Build and run all backend tests, like the CI
	cd backend && $(WITH_JAVA) ./mvnw verify

# Player app (app/). Every target runs with the Node of app/.node-version (see WITH_NODE).
app-install: ## Reinstall the player app's dependencies from app/package-lock.json (`make app` does it when needed)
	cd app && $(WITH_NODE) npm ci

# Installs the dependencies only when node_modules doesn't match package-lock.json (first run,
# or after a pull that changed it): check-deps.js reads two local files, so this is quick.
app-deps:
	@cd app && $(WITH_NODE) sh -c 'node scripts/check-deps.js 2>/dev/null || npm ci'

# BROWSER=none: Expo would open the browser itself, through Windows' explorer.exe under WSL,
# which always exits with code 1 and makes Expo stop. Open the URL yourself instead.
app: app-deps ## Run the player app on http://localhost:8081: open it in your browser (start the API with `make api` first)
	@echo "Player app: open http://localhost:8081 once Metro has bundled (Ctrl+C to stop)"
	cd app && BROWSER=none $(WITH_NODE) npm run web

# The production build (#120): the service worker, so the installable app and the push
# notifications, only runs there. No live reload: run it again after a change. Same port as `make
# app`, the one the API accepts: stop that one first.
app-prod: app-deps ## Build the player app as in production and serve it on http://localhost:8081, to try the PWA and the push notifications
	cd app && $(WITH_NODE) sh -c 'npm run build:web && npm run serve:web'

app-test: app-deps ## Lint, type check, format check and test the player app, like the CI
	cd app && $(WITH_NODE) sh -c 'npm run lint && npm run typecheck && npm run format:check && npm test'

api-client: ## Regenerate the app's TypeScript API client from the running API (make api)
	cd app && $(WITH_NODE) npm run api:generate
