#!/bin/bash
set -euo pipefail

echo "=== Healthmex Infrastructure Setup ==="

# Check prerequisites
command -v docker >/dev/null 2>&1 || { echo "ERROR: Docker not found"; exit 1; }
command -v docker-compose >/dev/null 2>&1 || { echo "ERROR: Docker Compose not found"; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "ERROR: pnpm not found"; exit 1; }

echo "Prerequisites OK"

# Install dependencies
echo "Installing dependencies..."
pnpm install --frozen-lockfile

echo "=== Setup complete ==="
echo "Next steps:"
echo "  - pnpm dev          # Start all apps in dev mode"
echo "  - pnpm build        # Build all packages and apps"
echo "  - pnpm test         # Run tests"
echo "  - pnpm lint         # Run linter"
echo "  - pnpm typecheck    # Run TypeScript typecheck"
