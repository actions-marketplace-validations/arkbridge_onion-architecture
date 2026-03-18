# Onion Architecture v2 — Implementation Plan

## Work Streams

### Stream 1: Type System Foundation (BLOCKING)
- Extend LayerDefinition with weight field
- Extend LayerResult with contentScore, weight, weightedScore, consistencyIssues
- Extend OnionReport with weightedScore, maxWeightedScore, consistencyIssues
- Add new types: ConsistencyIssue, ContentValidation, FrameworkPattern
- Add weights to all 8 layer definitions

### Stream 2: Content-Aware Detection + Framework Patterns
- New: scanner/content-validators.ts
- New: scanner/framework-patterns.ts
- Modified: scanner/detectors.ts (integrate content validation)

### Stream 3: Weighted Scoring + Consistency
- Modified: scanner/scorer.ts (weighted calculation)
- New: scanner/consistency.ts (cross-layer validation)
- Modified: scanner/index.ts (orchestration)
- Modified: scanner/reporter.ts (display weighted scores)

### Stream 4: GOAL.md Generation
- New: generators/goal.ts
- Modified: cli/onion-check.ts (--goal flag)

### Stream 5: Watch Mode
- New: scanner/watcher.ts
- Modified: cli/onion-check.ts (--watch flag)

### Stream 6: MCP Server
- New: mcp/server.ts, mcp/tools.ts, mcp/index.ts
- Modified: package.json (bin entry + MCP SDK dep)

### Stream 7: CLI Integration (LAST)
- Wire all new flags into onion-check.ts
- Update package.json version to 2.0.0
- Update exports in index.ts

## File Ownership Map
- Agent A: core/types.ts, core/layers.ts
- Agent B: scanner/content-validators.ts, scanner/framework-patterns.ts, scanner/detectors.ts
- Agent C: scanner/scorer.ts, scanner/consistency.ts, scanner/index.ts, scanner/reporter.ts
- Agent D: generators/goal.ts
- Agent E: scanner/watcher.ts
- Agent F: mcp/server.ts, mcp/tools.ts, mcp/index.ts
- Agent G: cli/onion-check.ts, package.json, index.ts
