# Triopticks developer commands (Spec §15.1). Run from the repository root.
SHELL := /bin/sh
COMPOSE := COMPOSE_BAKE=false docker compose
DEV_ENV := DJANGO_DEBUG=True DB_HOST=localhost DB_PORT=5432

.PHONY: setup db migrate seed dev test test-backend test-frontend e2e up down logs schema lint

setup:  ## install dependencies, create .env
	cd backend && uv sync
	@if [ -d frontend ]; then cd frontend && pnpm install; fi
	@[ -f .env ] || { cp .env.example .env; secret=$$(uv run --no-project python -c 'import secrets;print(secrets.token_urlsafe(50))'); \
	  sed -i.bak "s|^DJANGO_SECRET_KEY=change-me|DJANGO_SECRET_KEY=$$secret|" .env && rm -f .env.bak; \
	  echo "Created .env - set POSTGRES_PASSWORD and DEMO_PASSWORD"; }

db:  ## start postgres only (published on 127.0.0.1:5432 for local dev)
	$(COMPOSE) -f docker-compose.yml -f docker-compose.dev.yml up -d --wait postgres

migrate: db  ## needs postgres: a fresh clone runs `make setup migrate up`
	cd backend && set -a && . ../.env && set +a && $(DEV_ENV) uv run python manage.py migrate

seed:  ## demo data: two "Demo –" domains, needs DEMO_DATA_ENABLED and DEMO_PASSWORD
	$(COMPOSE) exec backend python manage.py seed_demo --reset

dev:  ## backend :8000 + frontend :5173
	cd backend && set -a && . ../.env && set +a && $(DEV_ENV) uv run python manage.py runserver 8000 & \
	cd frontend && PUBLIC_BACKEND_API_URL=http://localhost:8000/api pnpm dev --port 5173

test: test-backend test-frontend

test-backend:
	cd backend && set -a && . ../.env && set +a && $(DEV_ENV) uv run pytest --cov=. --cov-fail-under=75

test-frontend:
	cd frontend && pnpm run test:unit -- --run

e2e:  ## E2E flows 1-6 + axe; needs E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD
	E2E_CLOCK_ENABLED=True $(COMPOSE) up -d --build --wait && cd frontend && pnpm exec playwright test

up:  ## full stack behind Caddy on https://localhost:8443
	$(COMPOSE) up -d --build

down:
	$(COMPOSE) down

logs:
	$(COMPOSE) logs -f --tail=100

schema:  ## export OpenAPI to docs/openapi.yaml
	cd backend && $(DEV_ENV) DJANGO_SECRET_KEY=schema-only uv run python manage.py spectacular --validate --fail-on-warn --file ../docs/openapi.yaml

lint:
	cd backend && uv run ruff check . && uv run ruff format --check . && $(DEV_ENV) uv run mypy .
	@if [ -d frontend ]; then cd frontend && pnpm run lint && pnpm run check; fi
