# Dev shortcuts for the monorepo. Run `make` to list them.
# Each target is a plain shell command: read it to see what it does.

.DEFAULT_GOAL := help
.PHONY: help db mail storage stop db-reset psql api api-fresh test app app-install app-test api-client

help: ## List the available commands
	@grep -E '^[a-zA-Z_-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

db: ## Start PostgreSQL and wait until it accepts connections
	docker compose up -d --wait postgres

mail: ## Start Mailpit, the fake SMTP server: emails sent by the API show up on http://localhost:8025
	docker compose up -d mailpit

storage: ## Start RustFS, the S3-compatible image storage: console on http://localhost:9001 (packsport / packsport-dev-secret)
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
	cd backend && ./mvnw clean spring-boot:run -Dspring-boot.run.profiles=dev

api-fresh: ## Run the API on a throwaway database (Testcontainers), without docker compose
	cd backend && ./mvnw clean spring-boot:test-run -Dspring-boot.run.profiles=dev

test: ## Build and run all backend tests, like the CI
	cd backend && ./mvnw verify

# Player app (app/). Needs Node from WSL/Linux (fnm reads app/.node-version), not Windows' Node.
app-install: ## Install the player app's dependencies (after a pull that changed app/package-lock.json)
	cd app && npm ci

# BROWSER=none: Expo would open the browser itself, through Windows' explorer.exe under WSL,
# which always exits with code 1 and makes Expo stop. Open the URL yourself instead.
app: ## Run the player app on http://localhost:8081: open it in your browser (start the API with `make api` first)
	@echo "Player app: open http://localhost:8081 once Metro has bundled (Ctrl+C to stop)"
	cd app && BROWSER=none npm run web

app-test: ## Lint, type check, format check and test the player app, like the CI
	cd app && npm run lint && npm run typecheck && npm run format:check && npm test

api-client: ## Regenerate the app's TypeScript API client from the running API (make api)
	cd app && npm run api:generate
