import type { LayerResult, ConsistencyIssue } from '../core/types.js';
import type { ProjectContext } from '../interactive/intake.js';
import type { HistoryEntry, ScanDiff } from '../history/tracker.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Alert {
  severity: 'critical' | 'warning' | 'info';
  layer: number;
  title: string;
  message: string;
  action: string;
}

// ---------------------------------------------------------------------------
// Alert Generator
// ---------------------------------------------------------------------------

export function generateAlerts(
  results: LayerResult[],
  context: ProjectContext,
  diff?: ScanDiff,
  lastScan?: HistoryEntry,
): Alert[] {
  const alerts: Alert[] = [];

  const hasLayer = (n: number) => results.some(r => r.layer.number === n && r.detected);
  const layerScore = (n: number) => results.find(r => r.layer.number === n)?.contentScore ?? 0;

  // -------------------------------------------------------------------
  // Cross-layer dependency alerts
  // -------------------------------------------------------------------

  // Tools without security
  if (hasLayer(4) && !hasLayer(6)) {
    alerts.push({
      severity: 'critical',
      layer: 6,
      title: 'Tools detected without security layer',
      message: 'You have tool connections (MCP servers, integrations) but no security infrastructure. Every tool action is an unprotected attack surface. A prompt injection through any input could trigger unauthorized tool actions.',
      action: 'Run `npx onion-check --guard` to install pre-commit hooks. Create security-scan.sh. Add .env to .gitignore. Do this before adding more tools.',
    });
  }

  // Orchestration without evaluation
  if (hasLayer(5) && !hasLayer(8)) {
    alerts.push({
      severity: 'warning',
      layer: 8,
      title: 'Multi-agent orchestration without evaluation',
      message: 'You have multiple agents coordinating work but no evaluation layer to monitor output quality. Agent drift compounds faster across multiple agents — one agent\'s degraded output becomes another agent\'s degraded input.',
      action: 'Create evaluation/quality-rubric.md with benchmarks for each agent\'s output. Add evaluation/benchmarks.md with measurable criteria.',
    });
  }

  // Orchestration without security
  if (hasLayer(5) && !hasLayer(6)) {
    alerts.push({
      severity: 'critical',
      layer: 6,
      title: 'Multi-agent system without security',
      message: 'Each agent is an additional attack surface. Multiple unprotected agents compound the risk — a compromised agent can influence other agents through shared context or tool access.',
      action: 'Add security layer before scaling the agent system. Each agent needs scoped permissions and its actions need audit logging.',
    });
  }

  // High risk without governance
  if ((context.risk === 'high' || context.risk === 'critical') && !hasLayer(7)) {
    alerts.push({
      severity: context.risk === 'critical' ? 'critical' : 'warning',
      layer: 7,
      title: `${context.riskLabel} project without governance`,
      message: `You're ${context.risk === 'critical' ? 'running mission-critical operations' : 'handling money/PII'} with no approval workflows, escalation paths, or compliance framework. When an autonomous action goes wrong, there's no accountability trail.`,
      action: 'Create governance/ directory with approval-rules.md and escalation-policy.md. Define which actions require human approval.',
    });
  }

  // High risk without security (separate from tools check)
  if ((context.risk === 'high' || context.risk === 'critical') && !hasLayer(6)) {
    // Only add if not already covered by tools+security check
    if (!alerts.some(a => a.title === 'Tools detected without security layer')) {
      alerts.push({
        severity: 'critical',
        layer: 6,
        title: `${context.riskLabel} project without security layer`,
        message: `Your risk profile requires robust security infrastructure. Without it, every input is an unguarded attack vector and every output is unvalidated.`,
        action: 'Stop adding features. Set up security-scan.sh, pre-commit hooks, and permission scoping. This is your top priority.',
      });
    }
  }

  // Client-facing with weak context
  if (context.risk === 'medium' && hasLayer(2) && layerScore(2) < 50) {
    alerts.push({
      severity: 'warning',
      layer: 2,
      title: 'Client-facing project with thin context',
      message: `Context layer is at ${layerScore(2)}/100. Every client interaction uses this context to generate output. Thin context means generic, off-brand output reaching your clients.`,
      action: 'Expand context with client-specific preferences, communication style, and quality examples. Generic instructions don\'t count.',
    });
  }

  // Agency without client-specific context
  if (context.type === 'agency' && hasLayer(2) && layerScore(2) < 60) {
    alerts.push({
      severity: 'warning',
      layer: 2,
      title: 'Agency project with insufficient context depth',
      message: `Agency work depends on context more than any other project type. At ${layerScore(2)}/100, your AI is producing work that sounds like a stranger wrote it — technically fine, operationally useless.`,
      action: 'Add client-specific context files with preferences, communication style, institutional knowledge, and known constraints.',
    });
  }

  // -------------------------------------------------------------------
  // Score regression alerts (from diff)
  // -------------------------------------------------------------------

  if (diff) {
    // Score dropped
    if (diff.scoreChange < 0) {
      alerts.push({
        severity: 'warning',
        layer: 0,
        title: 'Architecture score dropped',
        message: `Score dropped by ${Math.abs(diff.scoreChange)} layer${Math.abs(diff.scoreChange) > 1 ? 's' : ''}. ${diff.layersLost.length > 0 ? `Lost: ${diff.layersLost.join(', ')}.` : ''}`,
        action: 'Check what changed. If layers were removed intentionally, update the roadmap. If not, restore them.',
      });
    }

    // Weighted score dropped significantly
    if (diff.weightedChange < -1.5) {
      const pctDrop = lastScan && lastScan.maxWeightedScore > 0
        ? Math.round(Math.abs(diff.weightedChange) / lastScan.maxWeightedScore * 100)
        : 0;
      alerts.push({
        severity: pctDrop >= 15 ? 'critical' : 'warning',
        layer: 0,
        title: 'Weighted score regression',
        message: `Weighted score dropped by ${Math.abs(diff.weightedChange).toFixed(1)} points${pctDrop > 0 ? ` (${pctDrop}%)` : ''}. This indicates a significant architectural regression.`,
        action: 'Review degraded layers and restore quality. Check onion-report/ for specific guidance.',
      });
    }

    // Layers degraded
    for (const degraded of diff.layersDegraded) {
      const drop = degraded.before - degraded.after;
      if (drop >= 20) {
        alerts.push({
          severity: 'warning',
          layer: 0,
          title: `${degraded.name} layer quality dropped`,
          message: `${degraded.name} went from ${degraded.before}/100 to ${degraded.after}/100 (${drop} point drop).`,
          action: `Review onion-report/layer-*-${degraded.name.toLowerCase()}.md for what changed and how to restore quality.`,
        });
      }
    }

    // Skills changed without evaluation
    if (diff.layersImproved.some(l => l.name === 'Skills') || diff.layersDegraded.some(l => l.name === 'Skills')) {
      if (!hasLayer(8)) {
        alerts.push({
          severity: 'info',
          layer: 8,
          title: 'Skills changed without evaluation layer',
          message: 'Skills were modified but there\'s no evaluation layer to verify quality. Changes to skills can drift output quality in ways that aren\'t immediately visible.',
          action: 'Consider adding evaluation/quality-rubric.md to benchmark skill output quality.',
        });
      }
    }
  }

  // -------------------------------------------------------------------
  // Staleness alerts (from history timestamps)
  // -------------------------------------------------------------------

  if (lastScan) {
    const lastDate = new Date(lastScan.timestamp);
    const now = new Date();
    const daysSinceScan = Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

    // Layer hasn't been updated in 30+ days
    if (daysSinceScan >= 30) {
      alerts.push({
        severity: 'warning',
        layer: 0,
        title: `Architecture not scanned in ${daysSinceScan} days`,
        message: `Last scan was ${daysSinceScan} days ago. Configuration drift, dependency updates, and code changes may have impacted your architecture without detection.`,
        action: 'Run `npx onion-check` for a full diagnostic to catch any drift.',
      });
    }

    // Context staleness (14+ days)
    if (daysSinceScan >= 14 && hasLayer(2)) {
      alerts.push({
        severity: 'info',
        layer: 2,
        title: `Context layer is ${daysSinceScan} days old`,
        message: 'Business context should be reviewed at least bi-weekly. Stale context produces output that\'s increasingly disconnected from current reality.',
        action: 'Review and update CLAUDE.md and context/ documents. Verify they reflect current business state.',
      });
    }
  }

  // -------------------------------------------------------------------
  // Growth alerts (from history patterns)
  // -------------------------------------------------------------------

  if (lastScan) {
    // No evaluation after 3+ scans — we check if we have scan count info
    // Use the diff to detect scan patterns
    if (!hasLayer(8) && diff && !diff.layersGained.includes('Evaluation')) {
      // If we have a lastScan, this is at least the 2nd scan
      alerts.push({
        severity: 'info',
        layer: 8,
        title: 'Multiple scans without evaluation layer',
        message: 'You\'ve been scanning your architecture but still have no evaluation layer. Quality drift is invisible without it — the longer you wait, the more drift accumulates.',
        action: 'Create evaluation/quality-rubric.md with benchmarks. Even a simple rubric is better than no evaluation.',
      });
    }
  }

  // -------------------------------------------------------------------
  // Milestone alerts
  // -------------------------------------------------------------------

  if (diff) {
    const currentScore = results.filter(r => r.detected).length;
    const prevScore = currentScore - diff.scoreChange;

    // Hit milestones
    if (prevScore < 4 && currentScore >= 4) {
      alerts.push({
        severity: 'info',
        layer: 0,
        title: 'Milestone reached: Foundation (4/8)',
        message: 'You have enough layers for basic AI work. Your system can think (model), knows your business (context), has capabilities (skills), and can act (tools).',
        action: 'Next milestone: Production (6/8). Focus on orchestration, security, or evaluation.',
      });
    }

    if (prevScore < 6 && currentScore >= 6) {
      alerts.push({
        severity: 'info',
        layer: 0,
        title: 'Milestone reached: Production (6/8)',
        message: 'Your architecture can handle real workloads. You have the layers needed for production AI operations.',
        action: 'Next milestone: Full Stack (8/8). Add the remaining layers to reach enterprise-ready architecture.',
      });
    }

    if (prevScore < 8 && currentScore >= 8) {
      alerts.push({
        severity: 'info',
        layer: 0,
        title: 'Milestone reached: Full Stack (8/8)',
        message: 'All 8 layers are present. Your architecture covers the complete production AI stack.',
        action: 'Focus on deepening quality. Target 80%+ weighted score across all layers.',
      });
    }
  }

  // Sort: critical first, then warning, then info
  const severityOrder: Record<string, number> = { critical: 0, warning: 1, info: 2 };
  alerts.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return alerts;
}

// ---------------------------------------------------------------------------
// Alert Formatting (Markdown)
// ---------------------------------------------------------------------------

export function formatAlertsMarkdown(alerts: Alert[]): string {
  if (alerts.length === 0) {
    return '# Alerts\n\nNo active alerts. Architecture is in good shape.\n';
  }

  const lines: string[] = [];
  const date = new Date().toISOString().split('T')[0];

  lines.push('# Architecture Alerts');
  lines.push('');
  lines.push(`> Generated: ${date}`);
  lines.push(`> Active alerts: ${alerts.length}`);
  lines.push('');

  const critical = alerts.filter(a => a.severity === 'critical');
  const warnings = alerts.filter(a => a.severity === 'warning');
  const info = alerts.filter(a => a.severity === 'info');

  if (critical.length > 0) {
    lines.push('## Critical');
    lines.push('');
    for (const alert of critical) {
      const layerRef = alert.layer > 0 ? ` (Layer ${alert.layer})` : '';
      lines.push(`### ${alert.title}${layerRef}`);
      lines.push('');
      lines.push(alert.message);
      lines.push('');
      lines.push(`**Action:** ${alert.action}`);
      lines.push('');
    }
  }

  if (warnings.length > 0) {
    lines.push('## Warnings');
    lines.push('');
    for (const alert of warnings) {
      const layerRef = alert.layer > 0 ? ` (Layer ${alert.layer})` : '';
      lines.push(`### ${alert.title}${layerRef}`);
      lines.push('');
      lines.push(alert.message);
      lines.push('');
      lines.push(`**Action:** ${alert.action}`);
      lines.push('');
    }
  }

  if (info.length > 0) {
    lines.push('## Info');
    lines.push('');
    for (const alert of info) {
      const layerRef = alert.layer > 0 ? ` (Layer ${alert.layer})` : '';
      lines.push(`### ${alert.title}${layerRef}`);
      lines.push('');
      lines.push(alert.message);
      lines.push('');
      lines.push(`**Action:** ${alert.action}`);
      lines.push('');
    }
  }

  lines.push('---');
  lines.push('*Generated by `npx onion-check`. Re-run to update alerts.*');
  lines.push('');

  return lines.join('\n');
}
