import { colors } from '../core/colors.js';
import type { OnionReport } from '../core/types.js';

export interface DependencyWarning {
  severity: 'critical' | 'warning';
  message: string;
  explanation: string;
}

export function checkDependencies(report: OnionReport): DependencyWarning[] {
  const warnings: DependencyWarning[] = [];
  const has = (n: number) => report.layers.find(l => l.layer.number === n)?.detected ?? false;

  // Tools without Security — most dangerous combination
  if (has(4) && !has(6)) {
    warnings.push({
      severity: 'critical',
      message: 'Tools (Layer 4) without Security (Layer 6)',
      explanation: 'Every tool is an unprotected attack surface. A model that can act can break things. Prompt injection through any document the agent reads can trigger unauthorized tool actions. Add security BEFORE giving the AI tool access.',
    });
  }

  // Orchestration without Evaluation — drift compounds across agents
  if (has(5) && !has(8)) {
    warnings.push({
      severity: 'warning',
      message: 'Orchestration (Layer 5) without Evaluation (Layer 8)',
      explanation: 'Multi-agent systems drift faster than single agents because errors compound across handoffs. Without evaluation, you won\'t detect degradation until a client complains.',
    });
  }

  // Orchestration without Governance — no accountability
  if (has(5) && !has(7)) {
    warnings.push({
      severity: 'warning',
      message: 'Orchestration (Layer 5) without Governance (Layer 7)',
      explanation: 'Multiple agents making autonomous decisions with no approval workflows. When an agent makes a wrong call that costs money, nobody is accountable and there\'s no audit trail.',
    });
  }

  // Tools without Governance — autonomous actions with no oversight
  if (has(4) && !has(7)) {
    warnings.push({
      severity: 'warning',
      message: 'Tools (Layer 4) without Governance (Layer 7)',
      explanation: 'The AI can take actions (send emails, modify data) with no approval workflow. Consider which tool actions need human sign-off.',
    });
  }

  // Skills without Context — expertise without direction
  if (has(3) && !has(2)) {
    warnings.push({
      severity: 'warning',
      message: 'Skills (Layer 3) without Context (Layer 2)',
      explanation: 'Skills encode HOW to do work, but Context tells the AI WHO you are. Without context, skills produce technically correct but operationally useless output — it won\'t know your business.',
    });
  }

  // Security without Evaluation — security with no verification
  if (has(6) && !has(8)) {
    warnings.push({
      severity: 'warning',
      message: 'Security (Layer 6) without Evaluation (Layer 8)',
      explanation: 'You have security rules, but no way to verify they\'re actually working. Add quality monitoring to confirm security measures are catching what they should.',
    });
  }

  // Model only — the demo problem
  if (has(1) && !has(2) && !has(3)) {
    warnings.push({
      severity: 'warning',
      message: 'Model with no Context or Skills — you have a demo, not a system',
      explanation: 'A model by itself produces generic output. Add context (Layer 2) to make it specific to your business, then skills (Layer 3) to make it competent in your domain.',
    });
  }

  return warnings;
}

export function formatDependencyWarnings(warnings: DependencyWarning[]): string {
  if (warnings.length === 0) return '';

  const c = colors;
  const lines: string[] = [];

  lines.push('');
  lines.push(c.bold('  LAYER DEPENDENCY WARNINGS'));
  lines.push(c.dim('  ' + '\u2500'.repeat(40)));
  lines.push('');

  for (const w of warnings) {
    const icon = w.severity === 'critical' ? c.red('\u26A0 CRITICAL') : c.yellow('\u25B8 WARNING');
    lines.push(`  ${icon} ${c.bold(w.message)}`);
    lines.push(c.dim(`    ${w.explanation}`));
    lines.push('');
  }

  return lines.join('\n');
}
