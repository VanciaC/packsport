# Dev shortcuts for the monorepo. Run `make` to list them.
# Each target is a plain shell command: read it to see what it does.

.DEFAULT_GOAL := help
.PHONY: help db stop db-reset psql api api-fresh test

help: ## List the available commands
	@grep -E '^[a-zA-Z_-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  \033[36m%-10s\033[0m %s\n", $$1, $$2}'

db: ## Start PostgreSQL and wait until it accepts connections
	docker compose up -d --wait postgres

stop: ## Stop PostgreSQL (data is kept)
	docker compose down

db-reset: ## Delete the database volume and start again from an empty database
	docker compose down -v
	$(MAKE) db

psql: ## Open a SQL shell in the database container
	docker compose exec postgres psql -U app -d app

# `clean` first: after a branch switch, backend/target/ may still hold classes and
# Flyway migrations from the other branch.
# Both run with the `dev` profile, which seeds demo data into an empty database.
api: db ## Start PostgreSQL, then run the API on http://localhost:8080 (with demo data)
	cd backend && ./mvnw clean spring-boot:run -Dspring-boot.run.profiles=dev

api-fresh: ## Run the API on a throwaway database (Testcontainers), without docker compose
	cd backend && ./mvnw clean spring-boot:test-run -Dspring-boot.run.profiles=dev

test: ## Build and run all tests, like the CI
	cd backend && ./mvnw verify
