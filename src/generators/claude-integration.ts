import type { OnionReport, ConsistencyIssue } from '../core/types.js';

export function generateArchitectureContext(
  report: OnionReport,
  consistencyIssues: ConsistencyIssue[],
): string {
  const lines: string[] = [];

  lines.push('## Architecture (Onion Framework)');
  lines.push('');
  lines.push('This project follows the 8-layer Onion Architecture for production AI systems.');
  lines.push(`Current score: ${report.score}/8 layers | Weighted: ${report.weightedScore.toFixed(1)}/${report.maxWeightedScore.toFixed(1)}`);
  lines.push('');

  // Present layers
  const present = report.layers.filter(r => r.detected);
  const missing = report.layers.filter(r => !r.detected);

  if (present.length > 0) {
    lines.push('### Active Layers');
    lines.push('');
    for (const r of present) {
      const quality = r.contentScore >= 80 ? 'strong' : r.contentScore >= 50 ? 'needs work' : 'minimal';
      lines.push(`- **Layer ${r.layer.number} (${r.layer.name})**: ${quality} (${r.contentScore}/100)`);
    }
    lines.push('');
  }

  if (missing.length > 0) {
    lines.push('### Missing Layers');
    lines.push('');
    for (const r of missing) {
      lines.push(`- **Layer ${r.layer.number} (${r.layer.name})**: ${r.layer.gapAnalysis}`);
    }
    lines.push('');
  }

  // Architecture rules based on what exists
  lines.push('### Architecture Rules');
  lines.push('');

  // Dynamic rules based on detected layers
  const hasTools = report.layers.some(r => r.layer.number === 4 && r.detected);
  const hasSecurity = report.layers.some(r => r.layer.number === 6 && r.detected);
  const hasOrch = report.layers.some(r => r.layer.number === 5 && r.detected);
  const hasGov = report.layers.some(r => r.layer.number === 7 && r.detected);
  const hasEval = report.layers.some(r => r.layer.number === 8 && r.detected);

  if (hasTools && !hasSecurity) {
    lines.push('- **CRITICAL**: This project has tool access WITHOUT a security layer. Every tool action is unprotected. Do not add new tools until security is in place.');
  }
  if (hasTools && hasSecurity) {
    lines.push('- When adding new tools or MCP servers, update the security scan to cover them.');
  }
  if (hasOrch) {
    lines.push('- When creating new agents, add them to AGENTS.md and ensure they have clear role boundaries.');
  }
  if (!hasGov && hasTools) {
    lines.push('- High-stakes actions (sending emails, modifying databases, financial transactions) should require human approval until a governance layer is added.');
  }
  if (!hasEval) {
    lines.push('- Monitor output quality manually until an evaluation layer is added. Check for drift weekly.');
  }

  // Consistency warnings
  if (consistencyIssues.length > 0) {
    lines.push('');
    lines.push('### Known Issues');
    lines.push('');
    for (const issue of consistencyIssues) {
      const prefix = issue.severity === 'error' ? 'WARNING' : 'NOTE';
      lines.push(`- **${prefix}**: ${issue.message}`);
    }
  }

  lines.push('');
  lines.push('### Layer Reference Documents');
  lines.push('');
  lines.push('Detailed architecture documentation for each layer is in `onion-report/`:');
  for (const r of report.layers) {
    const status = r.detected ? '\u2713' : '\u2717';
    lines.push(`- ${status} [Layer ${r.layer.number}: ${r.layer.name}](onion-report/layer-${r.layer.number}-${r.layer.slug}.md)`);
  }
  lines.push('');
  lines.push('Run `npx onion-check` to update this section and the layer documents.');
  lines.push('');

  return lines.join('\n');
}
