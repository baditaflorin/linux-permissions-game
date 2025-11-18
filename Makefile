.PHONY: help install dev build test test-watch test-coverage test-security lint clean docker-build docker-run validate-config security-audit deploy

# Default target
.DEFAULT_GOAL := help

# Colors for output
BLUE := \033[0;34m
GREEN := \033[0;32m
YELLOW := \033[1;33m
RED := \033[0;31m
NC := \033[0m # No Color

help: ## Show this help message
	@echo "$(BLUE)Linux Permissions Game - Makefile Commands$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-20s$(NC) %s\n", $$1, $$2}'

install: ## Install dependencies
	@echo "$(BLUE)Installing dependencies...$(NC)"
	npm install
	@echo "$(GREEN)✓ Dependencies installed$(NC)"

dev: ## Start development server
	@echo "$(BLUE)Starting development server...$(NC)"
	npm run dev

build: validate-config ## Build for production
	@echo "$(BLUE)Building application...$(NC)"
	npm run build
	@echo "$(GREEN)✓ Build complete$(NC)"

preview: build ## Preview production build
	@echo "$(BLUE)Starting preview server...$(NC)"
	npm run preview

test: ## Run all tests
	@echo "$(BLUE)Running tests...$(NC)"
	npm test
	@echo "$(GREEN)✓ Tests complete$(NC)"

test-watch: ## Run tests in watch mode
	@echo "$(BLUE)Running tests in watch mode...$(NC)"
	npm run test:watch

test-coverage: ## Run tests with coverage report
	@echo "$(BLUE)Running tests with coverage...$(NC)"
	npm run test:coverage
	@echo "$(GREEN)✓ Coverage report generated$(NC)"

test-security: ## Run security-focused tests (XSS, injection attempts)
	@echo "$(BLUE)Running security tests...$(NC)"
	npm run test:security
	@echo "$(GREEN)✓ Security tests complete$(NC)"

lint: ## Lint code
	@echo "$(BLUE)Linting code...$(NC)"
	npm run lint
	@echo "$(GREEN)✓ Linting complete$(NC)"

lint-fix: ## Lint and fix code
	@echo "$(BLUE)Linting and fixing code...$(NC)"
	npm run lint:fix
	@echo "$(GREEN)✓ Linting and fixes complete$(NC)"

validate-config: ## Validate configuration
	@echo "$(BLUE)Validating configuration...$(NC)"
	@if [ -f "scripts/validate-config.js" ]; then \
		npm run validate:config; \
		echo "$(GREEN)✓ Configuration valid$(NC)"; \
	else \
		echo "$(YELLOW)⚠ Config validation script not found, skipping...$(NC)"; \
	fi

security-audit: ## Run npm security audit
	@echo "$(BLUE)Running security audit...$(NC)"
	npm run security:audit || (echo "$(RED)✗ Security vulnerabilities found$(NC)" && exit 1)
	@echo "$(GREEN)✓ Security audit complete$(NC)"

security-check: ## Run all security checks (audit + tests)
	@echo "$(BLUE)Running comprehensive security checks...$(NC)"
	npm run security:check
	@echo "$(GREEN)✓ All security checks passed$(NC)"

clean: ## Clean build artifacts and dependencies
	@echo "$(BLUE)Cleaning...$(NC)"
	rm -rf dist node_modules coverage .vite
	@echo "$(GREEN)✓ Clean complete$(NC)"

docker-build: ## Build Docker image
	@echo "$(BLUE)Building Docker image...$(NC)"
	docker build -t linux-permissions-game:latest .
	@echo "$(GREEN)✓ Docker image built$(NC)"

docker-run: ## Run Docker container
	@echo "$(BLUE)Running Docker container...$(NC)"
	@echo "$(YELLOW)→ Application will be available at http://localhost:8080$(NC)"
	docker run -p 8080:80 --name linux-perms-game linux-permissions-game:latest

docker-stop: ## Stop Docker container
	@echo "$(BLUE)Stopping Docker container...$(NC)"
	docker stop linux-perms-game || true
	docker rm linux-perms-game || true
	@echo "$(GREEN)✓ Docker container stopped$(NC)"

deploy: clean install test-security build ## Full deployment pipeline
	@echo "$(GREEN)✓ Deployment ready - artifacts in ./dist$(NC)"

all: install lint test build ## Run complete CI pipeline
	@echo "$(GREEN)✓ All checks passed$(NC)"
