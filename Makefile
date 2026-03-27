.PHONY: help install build test docker-up docker-down test-all clean typecheck lint lint-fix prepare

help: ## Show this help message
	@echo "Usage: make [target]"
	@echo ""
	@echo "Targets:"
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-20s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## Install dependencies with yarn
	yarn install

build: ## Build TypeScript to JavaScript
	yarn build

build:watch: ## Watch mode for building
	yarn build:watch

typecheck: ## Run TypeScript type checking
	yarn typecheck

lint: ## Run linter
	yarn lint

lint-fix: ## Run linter with auto-fix
	yarn lint:fix

prepare: ## Install husky hooks
	yarn prepare

test:smoke: build ## Run smoke test
	k6 run dist/scenarios/smoke-test.js

test:load: build ## Run load test
	k6 run dist/scenarios/load-test.js

test:stress: build ## Run stress test
	k6 run dist/scenarios/stress-test.js

test:spike: build ## Run spike test
	k6 run dist/scenarios/spike-test.js

test:soak: build ## Run soak test
	k6 run dist/scenarios/soak-test.js

test:mixed: build ## Run mixed workload test
	k6 run dist/scenarios/mixed-workload.js

test:all: build ## Run all tests
	@$(MAKE) test:smoke
	@$(MAKE) test:load
	@$(MAKE) test:stress

docker-up: ## Start Victoria Metrics stack
	docker-compose -f docker/victoria-metrics/docker-compose.yml up -d

docker-down: ## Stop Victoria Metrics stack
	docker-compose -f docker/victoria-metrics/docker-compose.yml down

docker:logs ## View Victoria Metrics logs
	docker-compose -f docker/victoria-metrics/docker-compose.yml logs -f

docker:clean: ## Remove Victoria Metrics volumes
	docker-compose -f docker/victoria-metrics/docker-compose.yml down -v

test:with-metrics: docker-up ## Run test with metrics collection to Victoria Metrics
	@echo "Waiting for Victoria Metrics to be ready..."
	@sleep 5
	k6 run dist/scenarios/load-test.js \
		--out influxdb=http://localhost:8089/k6

clean: ## Clean build artifacts
	rm -rf dist
	rm -rf reports/*.json
	rm -rf reports/*.html
