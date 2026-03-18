import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { LayerResult, ConsistencyIssue } from '../core/types.js';

export async function checkConsistency(
  results: LayerResult[],
  directory: string
): Promise<ConsistencyIssue[]> {
  const issues: ConsistencyIssue[] = [];

  const isDetected = (num: number) => results.find(r => r.layer.number === num)?.detected ?? false;

  // Check 1: Tools without Security (CRITICAL)
  if (isDetected(4) && !isDetected(6)) {
    issues.push({
      severity: 'error',
      sourceLayer: 4,
      targetLayer: 6,
      message: 'Tools layer detected WITHOUT Security. Every tool is an attack surface. Every MCP server connection is unprotected.',
      fix: 'Run npx onion-check --fix to generate security scanning, pre-commit hooks, and permission scoping.',
    });
  }

  // Check 2: Orchestration without Evaluation
  if (isDetected(5) && !isDetected(8)) {
    issues.push({
      severity: 'warning',
      sourceLayer: 5,
      targetLayer: 8,
      message: 'Multi-agent orchestration detected WITHOUT Evaluation. Agent drift compounds faster across multiple agents.',
      fix: 'Add benchmarks and quality monitoring. Multi-agent systems need evaluation more than single-agent systems.',
    });
  }

  // Check 3: Tools without Governance (when scale warrants it)
  if (isDetected(4) && isDetected(5) && !isDetected(7)) {
    issues.push({
      severity: 'warning',
      sourceLayer: 4,
      targetLayer: 7,
      message: 'Tools + Orchestration detected WITHOUT Governance. Multiple agents with tool access need approval workflows.',
      fix: 'Add approval rules for high-stakes agent actions. Define escalation paths.',
    });
  }

  // Check 4: Skills without Context
  if (isDetected(3) && !isDetected(2)) {
    issues.push({
      severity: 'warning',
      sourceLayer: 3,
      targetLayer: 2,
      message: 'Skills detected WITHOUT Context. Skills need business context to be effective — generic skills produce generic output.',
      fix: 'Add a CLAUDE.md or system prompt with your business context, terminology, and standards.',
    });
  }

  // Check 5: Config-to-filesystem consistency
  // Check if onion.config.json references match reality
  try {
    const configPath = join(directory, 'onion.config.json');
    const configContent = await readFile(configPath, 'utf-8');
    const config = JSON.parse(configContent);

    // Check agent count vs directories
    if (config.orchestration?.agents) {
      const rawAgents = Array.isArray(config.orchestration.agents)
        ? config.orchestration.agents
        : [];
      const agentNames: string[] = rawAgents.map((a: unknown) =>
        typeof a === 'string' ? a : (a as Record<string, string>)?.name ?? ''
      ).filter(Boolean);
      const agentsDir = join(directory, 'agents');
      try {
        const agentDirs = await readdir(agentsDir);
        const actualAgents = agentDirs.filter(d => !d.startsWith('.'));

        for (const expected of agentNames) {
          if (!actualAgents.includes(expected)) {
            issues.push({
              severity: 'warning',
              sourceLayer: 5,
              targetLayer: 5,
              message: `Config references agent "${expected}" but no agents/${expected}/ directory found.`,
              fix: `Create agents/${expected}/ directory with agent configuration.`,
            });
          }
        }
      } catch {
        // agents dir doesn't exist, that's fine
      }
    }

    // Check MCP server count vs .mcp.json
    if (config.tools?.mcpServers) {
      try {
        const mcpPath = join(directory, '.mcp.json');
        const mcpContent = await readFile(mcpPath, 'utf-8');
        const mcpConfig = JSON.parse(mcpContent);
        const mcpServers = mcpConfig.mcpServers ? Object.keys(mcpConfig.mcpServers) : [];
        const configServers: string[] = Array.isArray(config.tools.mcpServers)
          ? config.tools.mcpServers
          : [];

        for (const expected of configServers) {
          if (!mcpServers.includes(expected)) {
            issues.push({
              severity: 'warning',
              sourceLayer: 4,
              targetLayer: 4,
              message: `Config references MCP server "${expected}" but not found in .mcp.json.`,
              fix: `Add "${expected}" server configuration to .mcp.json.`,
            });
          }
        }
      } catch {
        // .mcp.json doesn't exist or isn't valid JSON
      }
    }
  } catch {
    // No onion.config.json — that's fine, just skip config consistency checks
  }

  // Check 6: CLAUDE.md skill references vs actual skill files
  if (isDetected(2) && isDetected(3)) {
    try {
      const claudeMd = await readFile(join(directory, 'CLAUDE.md'), 'utf-8');
      // Look for skill references like "skills/name" or "skill: name"
      const skillRefs = claudeMd.match(/skills?\/([a-zA-Z0-9_-]+)/g) || [];

      for (const ref of skillRefs) {
        const skillPath = join(directory, ref);
        try {
          await stat(skillPath);
        } catch {
          // Also check .claude/skills/
          const altPath = join(directory, '.claude', ref);
          try {
            await stat(altPath);
          } catch {
            issues.push({
              severity: 'warning',
              sourceLayer: 2,
              targetLayer: 3,
              message: `CLAUDE.md references "${ref}" but the path does not exist.`,
              fix: `Create ${ref} or update the reference in CLAUDE.md.`,
            });
          }
        }
      }
    } catch {
      // Can't read CLAUDE.md
    }
  }

  return issues;
}
