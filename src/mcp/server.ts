import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { scan } from '../scanner/index.js';
import { auditAllLayers } from '../auditor/index.js';
import { generateGoalMd } from '../generators/goal.js';
import type { LayerResult } from '../core/types.js';

function getLayerFixGuidance(layerNumber: number, result: LayerResult): object {
  const guides: Record<number, object> = {
    1: {
      layer: 'Model',
      filesToCreate: [
        { path: '.env', content: '# AI Model Configuration\nANTHROPIC_API_KEY=your-anthropic-api-key-here\n# Or: OPENAI_API_KEY=your-openai-key-here' },
        { path: '.env.example', content: '# Copy to .env and fill in your API keys\nANTHROPIC_API_KEY=\nOPENAI_API_KEY=' },
      ],
      instructions: 'Add your AI model API keys to .env and install the corresponding SDK (e.g., npm install @anthropic-ai/sdk).',
    },
    2: {
      layer: 'Context',
      filesToCreate: [
        { path: 'CLAUDE.md', content: '# Project Instructions\n\n## About This Project\n[Describe your business, what this project does, and who it serves]\n\n## Rules\n- You must always [key requirement]\n- Never [key restriction]\n- Always [key standard]\n\n## Terminology\n- [Term]: [Definition specific to your business]\n\n## Quality Standards\n[What "good" looks like for this project\'s output]' },
      ],
      instructions: 'Create CLAUDE.md with >500 chars of business context. Include rules using keywords like must, never, always.',
    },
    3: {
      layer: 'Skills',
      filesToCreate: [
        { path: 'skills/README.md', content: '# Skills\n\nDomain expertise packaged as reusable capabilities.' },
        { path: 'skills/example-skill.md', content: '# [Skill Name]\n\n## Process Steps\n1. [Step 1]\n2. [Step 2]\n3. [Step 3]\n\n## Quality Criteria\n- [What good output looks like]\n- [Minimum standards]\n\n## Common Mistakes\n- [Mistake 1]: [How to avoid]\n\n## Escalation Rules\n- When [condition], escalate to [person/team]' },
      ],
      instructions: 'Create skills/ directory with skill files containing decision frameworks, quality criteria, and process steps.',
    },
    4: {
      layer: 'Tools',
      filesToCreate: [
        { path: '.mcp.json', content: '{\n  "mcpServers": {\n    "filesystem": {\n      "command": "npx",\n      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/allowed/dir"]\n    }\n  }\n}' },
      ],
      instructions: 'Create .mcp.json with MCP server configurations. Each server needs a valid command field.',
    },
    5: {
      layer: 'Orchestration',
      filesToCreate: [
        { path: 'AGENTS.md', content: '# Agent Architecture\n\n## Agent Roster\n\n### Agent 1: [Name]\n- **Role**: [What it does]\n- **Tools**: [What tools it has access to]\n- **Routing**: [When to use this agent]\n\n### Agent 2: [Name]\n- **Role**: [What it does]\n- **Tools**: [What tools it has access to]\n- **Routing**: [When to use this agent]\n\n## Handoff Rules\n- [Agent 1] \u2192 [Agent 2]: When [condition]' },
      ],
      instructions: 'Create agents/ directory with 2+ agent configs and AGENTS.md documenting routing rules.',
    },
    6: {
      layer: 'Security',
      filesToCreate: [
        { path: 'security-scan.sh', content: '#!/bin/bash\n# Security Scan for AI Systems\nset -e\n\necho "Running security checks..."\n\n# Check 1: No hardcoded secrets\nif grep -r "sk-[a-zA-Z0-9]\\{20,\\}" --include="*.ts" --include="*.js" --include="*.py" . 2>/dev/null; then\n  echo "ERROR: Hardcoded API keys found"\n  exit 1\nfi\n\n# Check 2: .env in .gitignore\nif ! grep -q ".env" .gitignore 2>/dev/null; then\n  echo "WARNING: .env not in .gitignore"\nfi\n\n# Check 3: No NEXT_PUBLIC_ secrets\nif grep -r "NEXT_PUBLIC_.*SECRET\\|NEXT_PUBLIC_.*KEY" --include="*.ts" --include="*.js" . 2>/dev/null; then\n  echo "ERROR: Secrets exposed via NEXT_PUBLIC_"\n  exit 1\nfi\n\necho "Security scan complete"' },
      ],
      instructions: 'Create security-scan.sh, add .env to .gitignore, and configure pre-commit hooks.',
    },
    7: {
      layer: 'Governance',
      filesToCreate: [
        { path: 'governance/approval-rules.json', content: '{\n  "rules": [\n    {\n      "action": "send_email",\n      "threshold": "external_client",\n      "requires": "human_approval",\n      "approver": "project_lead"\n    },\n    {\n      "action": "modify_database",\n      "threshold": "production",\n      "requires": "human_approval",\n      "approver": "tech_lead"\n    },\n    {\n      "action": "financial_transaction",\n      "threshold": "any",\n      "requires": "human_approval",\n      "approver": "finance_team"\n    }\n  ]\n}' },
      ],
      instructions: 'Create governance/ directory with approval rules defining which actions need human approval.',
    },
    8: {
      layer: 'Evaluation',
      filesToCreate: [
        { path: 'evaluation/quality-rubric.md', content: '# Quality Evaluation Rubric\n\n## Output Quality Metrics\n\n### Accuracy (weight: 40%)\n- Factual correctness of claims\n- Data accuracy in reports\n- Code correctness (passes tests)\n\n### Relevance (weight: 30%)\n- Addresses the actual question/task\n- Appropriate level of detail\n- No off-topic content\n\n### Consistency (weight: 20%)\n- Matches established tone/voice\n- Follows documented standards\n- Aligns with previous outputs\n\n### Timeliness (weight: 10%)\n- Completed within expected timeframe\n- Uses current data/context\n\n## Evaluation Schedule\n- Weekly: Sample 10% of outputs for manual review\n- Monthly: Full benchmark run against test suite\n- Quarterly: Framework review and recalibration' },
        { path: 'evaluation/benchmarks.json', content: '{\n  "benchmarks": [\n    {\n      "name": "response_quality",\n      "metric": "rubric_score",\n      "target": 80,\n      "frequency": "weekly"\n    },\n    {\n      "name": "task_completion",\n      "metric": "completion_rate",\n      "target": 95,\n      "frequency": "daily"\n    }\n  ]\n}' },
      ],
      instructions: 'Create evaluation/ directory with quality rubric (>300 chars) and benchmark configuration.',
    },
  };

  return guides[layerNumber] || { error: `No guidance available for layer ${layerNumber}` };
}

export function createServer(): McpServer {
  const server = new McpServer({
    name: 'onion-architecture',
    version: '2.0.0',
  });

  // onion_scan — Scan a project for all 8 architecture layers
  server.tool(
    'onion_scan',
    'Scan a project directory for the 8 layers of production AI architecture. Returns a detailed report with layer-by-layer detection results, weighted scores, and consistency issues.',
    {
      directory: z.string().optional().describe('Absolute path to the project directory to scan. Defaults to current working directory.'),
    },
    async ({ directory }) => {
      const dir = directory || process.cwd();
      try {
        const report = await scan(dir);
        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify(report, null, 2),
          }],
        };
      } catch (error) {
        return {
          content: [{
            type: 'text' as const,
            text: `Error scanning ${dir}: ${error instanceof Error ? error.message : String(error)}`,
          }],
          isError: true,
        };
      }
    }
  );

  // onion_audit — Deep quality audit on detected layers
  server.tool(
    'onion_audit',
    'Run a deep quality audit on detected layers. Checks for placeholders, missing decision frameworks, weak security configs, and other quality issues. Returns severity-rated findings with specific fixes.',
    {
      directory: z.string().optional().describe('Absolute path to the project directory to audit.'),
    },
    async ({ directory }) => {
      const dir = directory || process.cwd();
      try {
        const report = await scan(dir);
        const audits = await auditAllLayers(dir);
        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify({ report, audits }, null, 2),
          }],
        };
      } catch (error) {
        return {
          content: [{
            type: 'text' as const,
            text: `Error auditing ${dir}: ${error instanceof Error ? error.message : String(error)}`,
          }],
          isError: true,
        };
      }
    }
  );

  // onion_goal — Generate GOAL.md fitness function
  server.tool(
    'onion_goal',
    'Generate a GOAL.md fitness function file for AI agents to autonomously improve the project\'s architecture score. Inspired by Karpathy\'s autoresearch pattern.',
    {
      directory: z.string().optional().describe('Absolute path to the project directory.'),
    },
    async ({ directory }) => {
      const dir = directory || process.cwd();
      try {
        const report = await scan(dir);
        const goalMd = generateGoalMd(report);
        return {
          content: [{
            type: 'text' as const,
            text: goalMd,
          }],
        };
      } catch (error) {
        return {
          content: [{
            type: 'text' as const,
            text: `Error generating GOAL.md for ${dir}: ${error instanceof Error ? error.message : String(error)}`,
          }],
          isError: true,
        };
      }
    }
  );

  // onion_fix — Generate files to fill a missing layer
  server.tool(
    'onion_fix',
    'Generate files to fill a specific missing layer. Returns the generated file contents that should be written to the project.',
    {
      directory: z.string().optional().describe('Absolute path to the project directory.'),
      layer: z.number().min(1).max(8).describe('Layer number (1-8) to generate files for.'),
    },
    async ({ directory, layer }) => {
      const dir = directory || process.cwd();
      try {
        const report = await scan(dir);
        const layerResult = report.layers.find(l => l.layer.number === layer);
        if (!layerResult) {
          return {
            content: [{
              type: 'text' as const,
              text: `Layer ${layer} not found. Valid layers are 1-8.`,
            }],
            isError: true,
          };
        }
        if (layerResult.detected && layerResult.contentScore >= 80) {
          return {
            content: [{
              type: 'text' as const,
              text: `Layer ${layer} (${layerResult.layer.name}) is already detected with quality score ${layerResult.contentScore}/100. No fix needed.`,
            }],
          };
        }

        // Return guidance on what to create for this layer
        const guidance = getLayerFixGuidance(layer, layerResult);
        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify(guidance, null, 2),
          }],
        };
      } catch (error) {
        return {
          content: [{
            type: 'text' as const,
            text: `Error fixing layer ${layer} in ${dir}: ${error instanceof Error ? error.message : String(error)}`,
          }],
          isError: true,
        };
      }
    }
  );

  return server;
}
