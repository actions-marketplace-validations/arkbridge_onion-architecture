import { colors } from '../core/colors.js';
import type { OnionReport } from '../core/types.js';

export interface MigrationStep {
  layerNumber: number;
  layerName: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  reason: string;
  effort: string;
}

export function generateMigrationPath(report: OnionReport): MigrationStep[] {
  const steps: MigrationStep[] = [];
  const has = (n: number) => report.layers.find(l => l.layer.number === n)?.detected ?? false;
  const missing = report.layers.filter(l => !l.detected).map(l => l.layer.number);

  if (missing.length === 0) return [];

  for (const layerNum of missing) {
    switch (layerNum) {
      case 1:
        steps.push({
          layerNumber: 1,
          layerName: 'Model',
          priority: 'critical',
          reason: 'No AI model configured. Nothing works without this.',
          effort: '5 minutes — add API key and model config',
        });
        break;

      case 2:
        steps.push({
          layerNumber: 2,
          layerName: 'Context',
          priority: has(1) ? 'critical' : 'high',
          reason: has(1)
            ? 'You have a model but no context. It knows nothing about your business — output will be generic and useless.'
            : 'Add after setting up your model. Context makes the difference between a demo and a tool.',
          effort: '30-60 minutes — write CLAUDE.md with business context, rules, and tone',
        });
        break;

      case 3:
        steps.push({
          layerNumber: 3,
          layerName: 'Skills',
          priority: has(2) ? 'high' : 'medium',
          reason: has(2)
            ? 'You have context but no skills. The AI knows your business but doesn\'t know HOW to do specific work well.'
            : 'Add after context. Skills encode your expertise into repeatable capabilities.',
          effort: '1-2 hours per skill — document your process, quality standards, and edge cases',
        });
        break;

      case 4:
        steps.push({
          layerNumber: 4,
          layerName: 'Tools',
          priority: has(3) ? 'high' : 'medium',
          reason: has(3)
            ? 'The AI can think well but can\'t act. Tools let it interact with your systems (CRM, email, database).'
            : 'Add after skills. Tools without skills means the AI can act but doesn\'t know the right way to act.',
          effort: '1-2 hours — configure MCP servers for your key integrations',
        });
        break;

      case 5:
        steps.push({
          layerNumber: 5,
          layerName: 'Orchestration',
          priority: 'medium',
          reason: has(4)
            ? 'You have tool access through a single agent. As functions grow, one agent doing everything produces mediocre output across all domains.'
            : 'Not urgent until you have tools. One agent is fine when scope is limited.',
          effort: '2-4 hours — define agent roles, routing logic, handoff protocols',
        });
        break;

      case 6: {
        const isCritical = has(4); // Tools without security is dangerous
        steps.push({
          layerNumber: 6,
          layerName: 'Security',
          priority: isCritical ? 'critical' : 'high',
          reason: isCritical
            ? 'URGENT: You have tool access with NO security. Every document the agent processes is a prompt injection vector. Every tool action is unprotected.'
            : 'Add before giving the AI tool access. Security must come before agency, not after.',
          effort: '1-2 hours — security scan script, credential management, permission scoping',
        });
        break;
      }

      case 7: {
        const agentCount = has(5) ? 2 : 1; // rough guess
        steps.push({
          layerNumber: 7,
          layerName: 'Governance',
          priority: has(5) ? 'high' : 'low',
          reason: has(5)
            ? `You have ${agentCount}+ agents making autonomous decisions with no approval workflows. When something goes wrong, there's no audit trail and no accountability.`
            : 'Can wait until you have orchestration or high-stakes tool actions. Light governance (spot-checking) is fine at small scale.',
          effort: '1-2 hours — define approval rules, escalation tiers, and audit requirements',
        });
        break;
      }

      case 8:
        steps.push({
          layerNumber: 8,
          layerName: 'Evaluation',
          priority: has(5) ? 'high' : 'medium',
          reason: has(5)
            ? 'Multi-agent systems drift faster. Without evaluation, quality erodes silently until a client complains.'
            : 'AI output degrades over time without monitoring. The longer you wait, the more invisible drift accumulates.',
          effort: '2-3 hours — quality rubric, benchmark schedule, feedback collection method',
        });
        break;
    }
  }

  // Sort by priority
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  steps.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  return steps;
}

export function formatMigrationPath(steps: MigrationStep[]): string {
  if (steps.length === 0) return '';

  const c = colors;
  const lines: string[] = [];

  lines.push('');
  lines.push(c.bold('  MIGRATION ROADMAP'));
  lines.push(c.dim('  ' + '\u2500'.repeat(40)));
  lines.push(c.dim('  Prioritized by impact. Work top to bottom.'));
  lines.push('');

  let stepNum = 1;
  for (const step of steps) {
    const priorityColor = step.priority === 'critical' ? c.red
      : step.priority === 'high' ? c.yellow
      : step.priority === 'medium' ? c.cyan
      : c.dim;

    const priorityLabel = step.priority.toUpperCase();

    lines.push(`  ${c.bold(`${stepNum}.`)} ${c.white(`Layer ${step.layerNumber}: ${step.layerName}`)} ${priorityColor(`[${priorityLabel}]`)}`);
    lines.push(`     ${step.reason}`);
    lines.push(c.dim(`     Effort: ${step.effort}`));
    lines.push('');
    stepNum++;
  }

  lines.push(c.dim('  Run ') + c.cyan('npx onion-check --fix') + c.dim(' to build each layer interactively.'));
  lines.push('');

  return lines.join('\n');
}
