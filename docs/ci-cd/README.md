# CI/CD Documentation

## Workflows

### ci.yml
Runs on push to main and pull requests:
1. Lint (ESLint)
2. TypeScript typecheck
3. Tests (Vitest)
4. Build (Turborepo)
5. Security audit (pnpm audit)

### security.yml
Runs on push to main, pull requests, and weekly schedule:
1. CodeQL static analysis
2. pnpm audit with moderate level

### codeql.yml
Runs on push to main, pull requests, and weekly schedule:
1. CodeQL analysis for JavaScript and TypeScript

## Configuration

- GITHUB_TOKEN with minimal permissions
- CodeQL actions pinned to verified versions
- Dependabot configured for npm and GitHub Actions
- pnpm and Turborepo caching configured

## Manual Activation Required

The repository owner must:
1. Enable CodeQL in repository settings
2. Configure repository secrets for deployment
3. Set up branch protection rules
