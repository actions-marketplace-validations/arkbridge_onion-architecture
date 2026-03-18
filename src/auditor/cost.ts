import { colors } from '../core/colors.js';
import type { OnionConfig } from '../core/config.js';
import type { OnionReport } from '../core/types.js';

export interface CostEstimate {
  layer: string;
  description: string;
  monthlyEstimate: string;
  basis: string;
}

// Rough per-1K-token costs (input) as of early 2026
const MODEL_COSTS: Record<string, { input: number; output: number; label: string }> = {
  'opus': { input: 0.015, output: 0.075, label: 'Opus-class' },
  'sonnet': { input: 0.003, output: 0.015, label: 'Sonnet-class' },
  'haiku': { input: 0.0008, output: 0.004, label: 'Haiku-class' },
  'gpt-4o': { input: 0.005, output: 0.015, label: 'GPT-4o' },
  'gpt-4o-mini': { input: 0.00015, output: 0.0006, label: 'GPT-4o-mini' },
  'default': { input: 0.003, output: 0.015, label: 'Mid-tier model' },
};

function getModelTier(modelName: string): { input: number; output: number; label: string } {
  const lower = modelName.toLowerCase();
  if (lower.includes('opus')) return MODEL_COSTS['opus'];
  if (lower.includes('haiku')) return MODEL_COSTS['haiku'];
  if (lower.includes('sonnet')) return MODEL_COSTS['sonnet'];
  if (lower.includes('gpt-4o-mini') || lower.includes('4o-mini')) return MODEL_COSTS['gpt-4o-mini'];
  if (lower.includes('gpt-4o') || lower.includes('gpt-4')) return MODEL_COSTS['gpt-4o'];
  return MODEL_COSTS['default'];
}

export function estimateCosts(report: OnionReport, config: OnionConfig | null): CostEstimate[] {
  const estimates: CostEstimate[] = [];
  const model = config?.layers.model.primary || 'claude-sonnet-4-20250514';
  const tier = getModelTier(model);

  const has = (n: number) => report.layers.find(l => l.layer.number === n)?.detected ?? false;

  // Estimate tasks per month based on what's detected
  const hasTools = has(4);
  const hasOrchestration = has(5);
  const agentCount = config?.layers.orchestration.agents.length || 1;

  // Base volume estimate
  const tasksPerDay = hasOrchestration ? agentCount * 20 : 10;
  const tasksPerMonth = tasksPerDay * 22; // business days
  const avgTokensPerTask = 2000; // ~1K in, ~1K out

  // Layer 1: Model — base cost
  const baseMonthlyCost = tasksPerMonth * (avgTokensPerTask / 1000) * ((tier.input + tier.output) / 2);
  estimates.push({
    layer: 'Layer 1: Model',
    description: `${tier.label} at ~${tasksPerMonth} tasks/month`,
    monthlyEstimate: `$${baseMonthlyCost.toFixed(0)}-${(baseMonthlyCost * 1.5).toFixed(0)}`,
    basis: `${tasksPerDay} tasks/day × ${avgTokensPerTask} avg tokens × ${tier.label} pricing`,
  });

  // Layer 3: Skills — negligible extra (skills are instructions, not extra calls)

  // Layer 5: Orchestration — multiplier for routing + multiple agents
  if (has(5) && agentCount > 1) {
    const routingOverhead = tasksPerMonth * 0.2 * (500 / 1000) * tier.input; // 20% need routing, 500 tokens each
    estimates.push({
      layer: 'Layer 5: Orchestration',
      description: `Routing overhead for ${agentCount} agents`,
      monthlyEstimate: `+$${routingOverhead.toFixed(0)}-${(routingOverhead * 2).toFixed(0)}`,
      basis: '~20% of tasks need routing decisions (~500 tokens each)',
    });
  }

  // Layer 8: Evaluation — benchmark cost
  if (has(8) || config?.layers.evaluation) {
    const auditPct = config?.layers.evaluation.auditPercentage || 5;
    const sampledTasks = Math.ceil(tasksPerMonth * (auditPct / 100));
    const evalTokens = 1500; // re-evaluate output quality
    const evalCost = sampledTasks * (evalTokens / 1000) * ((tier.input + tier.output) / 2);

    estimates.push({
      layer: 'Layer 8: Evaluation',
      description: `${auditPct}% audit rate (${sampledTasks} samples/month)`,
      monthlyEstimate: `+$${evalCost.toFixed(0)}-${(evalCost * 2).toFixed(0)}`,
      basis: `${sampledTasks} sampled outputs × ${evalTokens} tokens per evaluation`,
    });
  } else {
    const auditPct = 5;
    const sampledTasks = Math.ceil(tasksPerMonth * (auditPct / 100));
    const evalTokens = 1500;
    const evalCost = sampledTasks * (evalTokens / 1000) * ((tier.input + tier.output) / 2);

    estimates.push({
      layer: 'Layer 8: Evaluation (if added)',
      description: `${auditPct}% audit rate would cost`,
      monthlyEstimate: `+$${evalCost.toFixed(0)}-${(evalCost * 2).toFixed(0)}`,
      basis: `${sampledTasks} sampled outputs × ${evalTokens} tokens per evaluation`,
    });
  }

  return estimates;
}

export function formatCostEstimates(estimates: CostEstimate[]): string {
  if (estimates.length === 0) return '';

  const c = colors;
  const lines: string[] = [];

  lines.push('');
  lines.push(c.bold('  COST ESTIMATES'));
  lines.push(c.dim('  ' + '\u2500'.repeat(40)));
  lines.push(c.dim('  Rough estimates based on detected config. Actual costs vary.'));
  lines.push('');

  for (const est of estimates) {
    lines.push(`  ${c.white(est.layer)}`);
    lines.push(`    ${c.cyan(est.monthlyEstimate)}/mo ${c.dim('\u2014 ' + est.description)}`);
    lines.push(c.dim(`    Basis: ${est.basis}`));
    lines.push('');
  }

  return lines.join('\n');
}
