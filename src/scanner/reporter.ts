import { colors, scoreColor } from '../core/colors.js';
import type { OnionReport } from '../core/types.js';
import type { LayerAudit } from '../auditor/index.js';

const CHECK = '\u2713';
const CROSS = '\u2717';
const DOT = '\u00B7';

const LAYER_SCANS: Record<number, string> = {
  1: 'API keys, model configs, AI SDKs, Claude Code settings...',
  2: 'CLAUDE.md, system prompts, context directories, knowledge bases...',
  3: 'Skill definitions, .claude/skills/, domain expertise files...',
  4: '.mcp.json, tool configs, API integrations, MCP servers...',
  5: 'Agent directories (2+), workflows, routing configs, AGENTS.md...',
  6: 'Security scans, pre-commit hooks, sandbox configs, audit rules...',
  7: 'Approval workflows, escalation policies, compliance configs...',
  8: 'Benchmarks, quality rubrics, metrics configs, feedback loops...',
};

const LAYER_IMPACT: Record<number, string> = {
  1: 'Without a model, there is no AI system. But the model alone is just a demo.',
  2: 'Without context, the model produces technically competent but operationally useless output. It knows nothing about your business.',
  3: 'Without skills, the AI is a generalist with context — consistent, on-brand, and mediocre. Skills encode HOW to do specific work well.',
  4: 'Without tools, the AI is a brain in a jar. It can think about your business but it cannot act — can\'t check your CRM, send an email, or query your database.',
  5: 'Without orchestration, you have agents in silos. You become the integration layer, manually moving information between agents.',
  6: 'Without security, every document the agent processes is a prompt injection vector. Every tool action is unprotected. This is the most expensive layer to skip.',
  7: 'Without governance, nobody is responsible when the AI makes a decision that costs money. No approval workflows, no audit trail, no accountability.',
  8: 'Without evaluation, quality erodes silently. The AI keeps producing output that looks fine at a glance but the substance drifts. You won\'t catch it until a client complains.',
};

export function formatTerminalReport(report: OnionReport): string {
  const lines: string[] = [];
  const colorFn = scoreColor(report.score);
  const c = colors;

  lines.push('');

  // Walk through each layer in depth
  for (const result of report.layers) {
    const num = result.layer.number;

    // Layer heading
    lines.push(c.bold(c.yellow(`  \u2501\u2501\u2501 Layer ${num}: ${result.layer.name} \u2501\u2501\u2501`)));
    lines.push('');

    // What this layer is
    lines.push(c.white(`  ${result.layer.description}`));
    lines.push('');

    // What we scanned for
    lines.push(c.dim(`  Scanning for: ${LAYER_SCANS[num]}`));
    lines.push('');

    if (result.detected) {
      // DETECTED — show evidence with quality score
      if (result.contentScore < 100) {
        lines.push(c.green(`  ${CHECK} DETECTED`) + c.dim(` (quality: ${result.contentScore}/100)`));
      } else {
        lines.push(c.green(`  ${CHECK} DETECTED`));
      }
      lines.push('');
      for (const e of result.evidence) {
        lines.push(c.white(`    ${DOT} ${e}`));
      }
    } else {
      // MISSING — show what's needed
      lines.push(c.red(`  ${CROSS} NOT FOUND`));
      lines.push('');
      lines.push(c.dim(`    ${result.layer.gapAnalysis}`));
    }

    lines.push('');

    // Why this matters
    const impactColor = result.detected ? c.dim : c.yellow;
    lines.push(impactColor(`  ${LAYER_IMPACT[num]}`));

    lines.push('');
    lines.push(c.dim('  ' + '\u2500'.repeat(50)));
    lines.push('');
  }

  // Consistency Issues (before final score explanation)
  if (report.consistencyIssues.length > 0) {
    lines.push(c.bold(c.yellow('  \u2501\u2501\u2501 Consistency Issues \u2501\u2501\u2501')));
    lines.push('');

    for (const issue of report.consistencyIssues) {
      if (issue.severity === 'error') {
        lines.push(c.red(`  ${CROSS} ERROR: ${issue.message}`));
      } else {
        lines.push(c.yellow(`  \u25B8 WARNING: ${issue.message}`));
      }
      lines.push(c.dim(`    Fix: ${issue.fix}`));
      lines.push('');
    }

    lines.push(c.dim('  ' + '\u2500'.repeat(50)));
    lines.push('');
  }

  // Final score
  lines.push(c.bold('  FINAL SCORE'));
  lines.push('');

  const scoreStr = `${report.score}/${report.totalLayers}`;
  lines.push(`  ${colorFn(c.bold(scoreStr))} ${c.dim(`(${report.badge.label})`)}`);

  // Weighted score
  const weightedPct = report.maxWeightedScore > 0
    ? report.weightedScore / report.maxWeightedScore
    : 0;
  const weightedPctDisplay = Math.round(weightedPct * 100);
  lines.push(`  ${c.dim('Weighted:')} ${colorFn(`${report.weightedScore.toFixed(1)}/${report.maxWeightedScore.toFixed(1)}`)} ${c.dim(`(${weightedPctDisplay}%)`)}`);
  lines.push('');

  // Score bar — uses weighted percentage for fill
  const barLength = 24;
  const filledCount = Math.round(weightedPct * barLength);
  const filled = '\u2588'.repeat(filledCount);
  const empty = c.dim('\u2591'.repeat(barLength - filledCount));
  lines.push(`  ${colorFn(filled)}${empty}`);
  lines.push('');

  // Score breakdown
  const detected = report.layers.filter(r => r.detected);
  const missing = report.layers.filter(r => !r.detected);

  if (detected.length > 0) {
    lines.push(c.green(`  Present: ${detected.map(r => r.layer.name).join(', ')}`));
  }
  if (missing.length > 0) {
    lines.push(c.red(`  Missing: ${missing.map(r => r.layer.name).join(', ')}`));
  }
  lines.push('');

  // What the score means
  lines.push(c.dim('  ' + '\u2500'.repeat(50)));
  lines.push('');
  if (report.score <= 2) {
    lines.push(c.white('  You have the surface layer. Most people stop here.'));
    lines.push(c.white('  The 6-7 layers underneath are what separate a demo from a system.'));
  } else if (report.score <= 4) {
    lines.push(c.white('  You have a foundation. Your AI can think about your business.'));
    lines.push(c.white('  The next layers give it the ability to act, coordinate, and self-correct.'));
  } else if (report.score <= 6) {
    lines.push(c.white('  Production capable. Your system can do real work.'));
    lines.push(c.white('  The missing layers are what prevent silent failures and liability gaps.'));
  } else {
    lines.push(c.green('  Full stack. You built the whole onion.'));
    lines.push(c.white('  Most AI deployments never get past layer 2. This is rare.'));
  }
  lines.push('');

  // Share block
  lines.push(c.dim('  ' + '\u2500'.repeat(50)));
  lines.push('');
  lines.push(c.bold('  SHARE YOUR SCORE'));
  lines.push('');
  lines.push(c.dim('  Badge (add to README):'));
  lines.push(c.cyan(`  ![Onion Score](${report.badge.url})`));
  lines.push('');
  lines.push(c.dim('  Tweet:'));
  const tweetLines = report.shareText.split('\n');
  for (const tl of tweetLines) {
    lines.push(c.white(`  ${tl}`));
  }
  lines.push('');

  // Next steps
  lines.push(c.dim('  ' + '\u2500'.repeat(50)));
  lines.push('');
  if (missing.length > 0) {
    lines.push(c.white('  Run ') + c.cyan('npx onion-check --fix') + c.white(' to build the missing layers interactively.'));
    lines.push(c.white('  Run ') + c.cyan('npx onion-check --audit') + c.white(' for deep quality analysis of existing layers.'));
  } else {
    lines.push(c.white('  Run ') + c.cyan('npx onion-check --audit') + c.white(' for deep quality analysis.'));
  }
  lines.push('');

  return lines.join('\n');
}

export function formatMarkdownReport(report: OnionReport): string {
  const lines: string[] = [];

  const weightedPct = report.maxWeightedScore > 0
    ? Math.round((report.weightedScore / report.maxWeightedScore) * 100)
    : 0;

  lines.push('# Onion Architecture Report');
  lines.push('');
  lines.push(`**Score:** ${report.score}/${report.totalLayers} (${report.badge.label})`);
  lines.push(`**Weighted Score:** ${report.weightedScore.toFixed(1)}/${report.maxWeightedScore.toFixed(1)} (${weightedPct}%)`);
  lines.push(`**Scanned:** ${report.directory}`);
  lines.push(`**Date:** ${new Date(report.timestamp).toLocaleDateString()}`);
  lines.push('');
  lines.push(`![Onion Score](${report.badge.url})`);
  lines.push('');

  lines.push('## Layer Results');
  lines.push('');

  for (const result of report.layers) {
    const icon = result.detected ? CHECK : CROSS;
    lines.push(`### ${icon} Layer ${result.layer.number}: ${result.layer.name}`);
    lines.push('');
    lines.push(`**${result.detected ? 'Detected' : 'Missing'}** — ${result.layer.description}`);
    if (result.detected && result.contentScore < 100) {
      lines.push(`**Quality:** ${result.contentScore}/100`);
    }
    lines.push('');
    if (result.detected) {
      lines.push('Evidence:');
      for (const e of result.evidence) {
        lines.push(`- ${e}`);
      }
    } else {
      lines.push(result.layer.gapAnalysis);
    }
    lines.push('');
    lines.push(`> ${LAYER_IMPACT[result.layer.number]}`);
    lines.push('');
  }

  // Consistency Issues
  if (report.consistencyIssues.length > 0) {
    lines.push('## Consistency Issues');
    lines.push('');
    for (const issue of report.consistencyIssues) {
      const icon = issue.severity === 'error' ? CROSS : '\u26A0\uFE0F';
      lines.push(`- **${icon} ${issue.severity.toUpperCase()}** (Layer ${issue.sourceLayer} \u2192 Layer ${issue.targetLayer}): ${issue.message}`);
      lines.push(`  - **Fix:** ${issue.fix}`);
    }
    lines.push('');
  }

  const gaps = report.layers.filter(r => !r.detected);
  if (gaps.length > 0) {
    lines.push('## Recommended Next Steps');
    lines.push('');
    lines.push('Run `npx onion-check --fix` to build missing layers interactively.');
    lines.push('');
  }

  lines.push('---');
  lines.push('');
  lines.push(`Generated by [onion-architecture](https://github.com/arkbridge/onion-architecture) | [The Onion Architecture](https://docs.google.com/document/d/1a-PB__hxkDaPkZHsW2tZg2DmwdopNdxEzB9gczk8UTs/edit) by Michael Davidson`);
  lines.push('');

  return lines.join('\n');
}

export function formatJsonReport(report: OnionReport): string {
  return JSON.stringify(report, null, 2);
}

export function formatQualityReport(audits: LayerAudit[]): string {
  const lines: string[] = [];
  const totalIssues = audits.reduce((sum, a) => sum + a.issues.length, 0);
  const present = audits.filter(a => a.qualityScore > 0);
  const avgScore = present.length > 0
    ? Math.round(present.reduce((sum, a) => sum + a.qualityScore, 0) / present.length)
    : 0;

  const qualityColor = avgScore >= 80 ? colors.green : avgScore >= 50 ? colors.yellow : colors.red;

  lines.push('');
  lines.push(colors.bold('  QUALITY AUDIT'));
  lines.push(colors.dim('  ' + '\u2500'.repeat(50)));
  lines.push('');

  for (const audit of audits) {
    if (audit.qualityScore === 0 && audit.issues.length === 0) continue;

    const scoreStr = `${audit.qualityScore}/100`;
    const sc = audit.qualityScore >= 80 ? colors.green : audit.qualityScore >= 50 ? colors.yellow : colors.red;

    if (audit.issues.length === 0) {
      lines.push(`  ${colors.green(CHECK)} ${colors.white(`Layer ${audit.layerNumber}: ${audit.layerName}`)} ${sc(scoreStr)}`);
    } else {
      lines.push(`  ${colors.yellow('\u25CB')} ${colors.white(`Layer ${audit.layerNumber}: ${audit.layerName}`)} ${sc(scoreStr)}`);
      for (const issue of audit.issues) {
        const icon = issue.severity === 'error' ? colors.red('\u2717')
          : issue.severity === 'warning' ? colors.yellow('\u25B8')
          : colors.dim('\u2192');
        lines.push(`      ${icon} ${issue.message}`);
        lines.push(colors.dim(`        Fix: ${issue.fix}`));
      }
    }
    lines.push('');
  }

  lines.push(colors.dim('  ' + '\u2500'.repeat(50)));
  lines.push('');
  lines.push(`  ${colors.bold('QUALITY:')} ${qualityColor(`${avgScore}/100`)} ${colors.dim(`(${totalIssues} issue${totalIssues !== 1 ? 's' : ''} found)`)}`);

  if (avgScore >= 80) {
    lines.push(colors.green('  Production ready.'));
  } else if (avgScore >= 50) {
    lines.push(colors.yellow('  Needs improvement before production.'));
  } else {
    lines.push(colors.red('  Not production ready. Fix errors above.'));
  }

  lines.push('');
  lines.push(colors.dim('  Run ') + colors.cyan('npx onion-check --fix') + colors.dim(' to address issues interactively.'));
  lines.push('');

  return lines.join('\n');
}
