# Contributing to Onion Architecture

## Getting Started

```bash
git clone https://github.com/arkbridge/onion-architecture.git
cd onion-architecture
npm install
npm run build
```

## Development

```bash
# Run CLI in dev mode (no build step)
npm run dev:check
npm run dev:create
npm run dev:mcp

# Build
npm run build

# Run built CLI
npm run start:check
npm run start:create
```

## Project Structure

```
src/
  cli/           # CLI entry points (onion-check, create-onion-stack)
  core/          # Types, layers, config, banner
  scanner/       # Layer detection and scoring
  auditor/       # Quality audit, cost, routing, tech stack
  generators/    # File generators for each layer
  scaffold/      # create-onion-stack templates and generator
  interactive/   # Interactive prompts (--fix, --init)
  hooks/         # Pre-commit hook
  history/       # Snapshot tracking
  mcp/           # MCP server
```

## Pull Requests

1. Fork the repo
2. Create a branch (`git checkout -b my-change`)
3. Make your changes
4. Verify: `npm run build` passes and CLI runs
5. Open a PR with a clear description of what and why

## Reporting Issues

Use the GitHub issue templates. Include your version (`npx onion-check --version`), Node version, and steps to reproduce.

## Code Style

- TypeScript strict mode
- ESM modules (`"type": "module"`)
- No runtime dependencies beyond commander, zod, and @modelcontextprotocol/sdk
- Keep CLI output clean — use the existing color/banner utilities in `src/core/`
