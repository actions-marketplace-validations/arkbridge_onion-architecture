import type { OnionReport, LayerResult, ConsistencyIssue } from '../core/types.js';

// Per-layer guidance: what to create and what content validation checks for
const LAYER_GUIDANCE: Record<number, { create: string; minContent: string }> = {
  1: {
    create: 'Create `.env` with `ANTHROPIC_API_KEY=your-key` and add `@anthropic-ai/sdk` to `package.json`. Alternatively, create `.env.example` documenting all required variables.',
    minContent: '`.env` must contain at least one `KEY=value` pair where the value is 10+ characters. `.env.example` must reference real variable names with descriptions.',
  },
  2: {
    create: 'Create `CLAUDE.md` with >500 characters of business context. Must include explicit rules using keywords like "must", "never", "always".',
    minContent: '`CLAUDE.md` must be >200 characters, contain rule keywords (`must`/`never`/`always`), and have no unfilled `[Add...]/[TODO...]` placeholders.',
  },
  3: {
    create: 'Create `skills/` directory with at least one `.md` file >200 characters. Each skill file must contain decision frameworks and quality standards.',
    minContent: 'Skill files must be >200 characters, contain decision framework keywords (`decision`/`when to`/`framework`), and include quality standards (`quality`/`standard`/`checklist`).',
  },
  4: {
    create: 'Create `.mcp.json` with at least one configured MCP server. Example: `{"mcpServers": {"filesystem": {"command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem", "."]}}}`',
    minContent: '`.mcp.json` must be valid JSON with at least one entry in `mcpServers` that has no `TODO` comments.',
  },
  5: {
    create: 'Create `agents/` directory with 2+ agent subdirectories, each containing config files. Create `AGENTS.md` with routing rules. Add `workflows/` with handoff protocols.',
    minContent: '`agents/` must have 2+ subdirectories. `AGENTS.md` must be >100 characters with routing logic. `workflows/` required when 2+ agents exist.',
  },
  6: {
    create: 'Create `security-scan.sh` (>200 characters, `chmod +x`), `security-rules.md` documenting requirements, configure `.gitignore` to exclude `.env`, and install pre-commit hooks.',
    minContent: '`security-scan.sh` must be >200 characters and executable. `.gitignore` must include `.env`. `security-rules.md` must exist.',
  },
  7: {
    create: 'Create `governance/approval-rules.json` with specific approval thresholds and an escalation method. Create `governance/escalation-policy.md` with tiers and response times.',
    minContent: '`governance/approval-rules.json` must be valid JSON with a non-empty `rules` array and an `escalation` field. `governance/escalation-policy.md` must exist.',
  },
  8: {
    create: 'Create `evaluation/quality-rubric.md` (>300 characters) with specific quality criteria and scoring. Create `evaluation/metrics.json` with at least accuracy, relevance, and cost metrics.',
    minContent: '`evaluation/quality-rubric.md` must be >300 characters with no unfilled placeholders. `evaluation/metrics.json` must have a non-empty `metrics` array and a `schedule` field.',
  },
};

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toUTCString();
}

function formatPercent(weighted: number, max: number): string {
  if (max === 0) return '0';
  return String(Math.round((weighted / max) * 100));
}

function statusEmoji(layer: LayerResult): string {
  if (!layer.detected) return '🔴';
  if (layer.contentScore < 80) return '🟡';
  return '🟢';
}

function buildLayerReferenceTable(layers: LayerResult[]): string {
  const header = '| # | Layer | Weight | Status | Quality | Weighted Score |\n|---|-------|--------|--------|---------|----------------|';
  const rows = layers.map(lr => {
    const status = lr.detected ? 'DETECTED' : 'MISSING';
    const quality = lr.detected ? `${lr.contentScore}/100` : '—';
    const ws = lr.detected
      ? `${lr.weightedScore.toFixed(2)}/${lr.layer.weight.toFixed(2)}`
      : `0/${lr.layer.weight.toFixed(2)}`;
    return `| ${lr.layer.number} | ${lr.layer.name} | ${lr.layer.weight}x | ${status} | ${quality} | ${ws} |`;
  });
  return [header, ...rows].join('\n');
}

function buildPriorityQueue(layers: LayerResult[]): string {
  const sections: string[] = [];

  // Missing layers — sorted by weight descending (highest ROI first)
  const missing = layers
    .filter(lr => !lr.detected)
    .sort((a, b) => b.layer.weight - a.layer.weight);

  for (const lr of missing) {
    const guidance = LAYER_GUIDANCE[lr.layer.number];
    sections.push([
      `### 🔴 MISSING: Layer ${lr.layer.number} — ${lr.layer.name} (weight: ${lr.layer.weight}x)`,
      '',
      '**What to create:**',
      guidance?.create ?? 'See layer documentation for required files.',
      '',
      '**Minimum viable content:**',
      guidance?.minContent ?? 'Content validation requires substantive, non-placeholder content.',
      '',
      `**Expected improvement:** +${lr.layer.weight} weighted points`,
    ].join('\n'));
  }

  // Weak layers — detected but contentScore < 80, sorted by contentScore ascending (worst first)
  const weak = layers
    .filter(lr => lr.detected && lr.contentScore < 80)
    .sort((a, b) => a.contentScore - b.contentScore);

  for (const lr of weak) {
    const potentialGain = (lr.layer.weight - lr.weightedScore).toFixed(2);
    const issueLines = lr.consistencyIssues.length > 0
      ? lr.consistencyIssues.map(i => `- ${i.message}`).join('\n')
      : '- Content quality score is below 80 — see layer-specific audit for details.';
    const guidance = LAYER_GUIDANCE[lr.layer.number];

    sections.push([
      `### 🟡 WEAK: Layer ${lr.layer.number} — ${lr.layer.name} (quality: ${lr.contentScore}/100)`,
      '',
      '**Current issues:**',
      issueLines,
      '',
      '**How to improve:**',
      guidance?.minContent ?? 'Improve content quality to meet validation requirements.',
      '',
      `**Expected improvement:** +${potentialGain} weighted points`,
    ].join('\n'));
  }

  if (sections.length === 0) {
    return '_All layers detected and scoring above 80% quality. Focus on consistency issues below._\n';
  }

  return sections.join('\n\n---\n\n') + '\n';
}

function buildConsistencySection(issues: ConsistencyIssue[]): string {
  if (issues.length === 0) return '';

  const lines = issues.map(issue => {
    const badge = issue.severity === 'error' ? '🔴 ERROR' : '🟡 WARNING';
    return `- **${badge}** (Layer ${issue.sourceLayer} → Layer ${issue.targetLayer}): ${issue.message}\n  - Fix: ${issue.fix}`;
  });

  return [
    '## ⚠️ Consistency Issues',
    '',
    ...lines,
    '',
  ].join('\n');
}

export function generateGoalMd(report: OnionReport): string {
  const percentage = formatPercent(report.weightedScore, report.maxWeightedScore);
  const timestamp = formatTimestamp(report.timestamp);
  const priorityQueue = buildPriorityQueue(report.layers);
  const consistencySection = buildConsistencySection(report.consistencyIssues);
  const layerTable = buildLayerReferenceTable(report.layers);

  // Determine if Tools layer is detected (affects Security weight note)
  const toolsDetected = report.layers.find(lr => lr.layer.number === 4)?.detected ?? false;
  const securityWeightNote = toolsDetected
    ? ' (**1.5x** — elevated because Tools layer is present)'
    : '';

  return `# GOAL: Production-Ready AI Architecture

> Generated by [onion-architecture](https://github.com/arkbridge/onion-architecture) v2
> Last scan: ${timestamp}
> **Do not edit this file manually** — it is regenerated by \`npx onion-check --goal\`

## Fitness Function

\`\`\`bash
npx onion-check --json | jq '.weightedScore'
\`\`\`

**Current Score:** ${report.score}/${report.totalLayers} layers | Weighted: ${report.weightedScore.toFixed(2)}/${report.maxWeightedScore.toFixed(2)} (${percentage}%)
**Target:** 100% weighted score with all consistency issues resolved

## Improvement Protocol

1. Run \`npx onion-check --json\` to get current score
2. Pick the highest-priority missing or weak layer below
3. Make ONE change to address it
4. Re-run \`npx onion-check --json\` to verify improvement
5. If score improved: \`git commit\` with score in message
6. If score unchanged or dropped: \`git reset --hard\` and try a different approach
7. Repeat until target reached

## Priority Queue

${priorityQueue}
${consistencySection}
## Constraints

1. **Never modify this file** — it is the evaluation harness, not the target
2. **Never create empty directories** to inflate the score — content validation will catch it
3. **One change per iteration** — atomic improvements are easier to evaluate
4. **Always verify with \`npx onion-check --json\`** — trust the scanner, not your intuition
5. **Commit improvements immediately** — \`git commit -m "onion: {old_score} → {new_score} | {what changed}"\`
6. **Revert failures immediately** — \`git reset --hard HEAD\` if score didn't improve
7. **Prioritize by weight** — Layer 1 (Model) at 2.0x is worth more than Layer 7 (Governance) at 1.0x
8. **Security is mandatory when Tools are present** — Layer 6 weight increases to 1.5x${securityWeightNote}

## Layer Reference

${layerTable}

**Total:** ${report.weightedScore.toFixed(2)}/${report.maxWeightedScore.toFixed(2)} (${percentage}%)
`;
}
