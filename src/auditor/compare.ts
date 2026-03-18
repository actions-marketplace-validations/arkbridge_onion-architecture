import { colors } from '../core/colors.js';
import type { OnionReport } from '../core/types.js';
import type { LayerAudit } from './index.js';

export interface CompareResult {
  layerNumber: number;
  layerName: string;
  before: { detected: boolean; quality: number };
  after: { detected: boolean; quality: number };
  change: 'added' | 'removed' | 'improved' | 'regressed' | 'unchanged';
}

export function compareReports(
  before: { report: OnionReport; audits: LayerAudit[] },
  after: { report: OnionReport; audits: LayerAudit[] },
): CompareResult[] {
  const results: CompareResult[] = [];

  for (let i = 0; i < before.report.layers.length; i++) {
    const bLayer = before.report.layers[i];
    const aLayer = after.report.layers[i];
    const bAudit = before.audits.find(a => a.layerNumber === bLayer.layer.number);
    const aAudit = after.audits.find(a => a.layerNumber === aLayer.layer.number);

    const bQuality = bAudit?.qualityScore ?? 0;
    const aQuality = aAudit?.qualityScore ?? 0;

    let change: CompareResult['change'] = 'unchanged';
    if (!bLayer.detected && aLayer.detected) change = 'added';
    else if (bLayer.detected && !aLayer.detected) change = 'removed';
    else if (aQuality > bQuality) change = 'improved';
    else if (aQuality < bQuality) change = 'regressed';

    results.push({
      layerNumber: bLayer.layer.number,
      layerName: bLayer.layer.name,
      before: { detected: bLayer.detected, quality: bQuality },
      after: { detected: aLayer.detected, quality: aQuality },
      change,
    });
  }

  return results;
}

export function formatComparison(results: CompareResult[], beforeLabel: string, afterLabel: string): string {
  const c = colors;
  const lines: string[] = [];

  const beforeScore = results.filter(r => r.before.detected).length;
  const afterScore = results.filter(r => r.after.detected).length;
  const scoreDiff = afterScore - beforeScore;

  const beforeQuality = results.filter(r => r.before.quality > 0);
  const afterQuality = results.filter(r => r.after.quality > 0);
  const avgBefore = beforeQuality.length > 0 ? Math.round(beforeQuality.reduce((s, r) => s + r.before.quality, 0) / beforeQuality.length) : 0;
  const avgAfter = afterQuality.length > 0 ? Math.round(afterQuality.reduce((s, r) => s + r.after.quality, 0) / afterQuality.length) : 0;
  const qualityDiff = avgAfter - avgBefore;

  lines.push('');
  lines.push(c.bold('  COMPARISON'));
  lines.push(c.dim('  ' + '\u2500'.repeat(40)));
  lines.push(`  ${c.dim(beforeLabel)} ${c.dim('\u2192')} ${c.white(afterLabel)}`);
  lines.push('');

  // Score change
  const scoreColor = scoreDiff > 0 ? c.green : scoreDiff < 0 ? c.red : c.dim;
  const scoreArrow = scoreDiff > 0 ? '\u25B2' : scoreDiff < 0 ? '\u25BC' : '\u2500';
  lines.push(`  ${c.bold('Layers:')} ${beforeScore}/8 ${scoreColor(`${scoreArrow} ${afterScore}/8`)} ${scoreDiff !== 0 ? scoreColor(`(${scoreDiff > 0 ? '+' : ''}${scoreDiff})`) : ''}`);

  const qualColor = qualityDiff > 0 ? c.green : qualityDiff < 0 ? c.red : c.dim;
  const qualArrow = qualityDiff > 0 ? '\u25B2' : qualityDiff < 0 ? '\u25BC' : '\u2500';
  lines.push(`  ${c.bold('Quality:')} ${avgBefore}/100 ${qualColor(`${qualArrow} ${avgAfter}/100`)} ${qualityDiff !== 0 ? qualColor(`(${qualityDiff > 0 ? '+' : ''}${qualityDiff})`) : ''}`);
  lines.push('');

  // Per-layer changes
  const changes = results.filter(r => r.change !== 'unchanged');
  if (changes.length > 0) {
    lines.push(c.bold('  Changes:'));
    lines.push('');

    for (const r of changes) {
      switch (r.change) {
        case 'added':
          lines.push(`  ${c.green('\u2713 ADDED')}   Layer ${r.layerNumber}: ${r.layerName} ${c.dim(`(quality: ${r.after.quality}/100)`)}`);
          break;
        case 'removed':
          lines.push(`  ${c.red('\u2717 REMOVED')} Layer ${r.layerNumber}: ${r.layerName}`);
          break;
        case 'improved': {
          const diff = r.after.quality - r.before.quality;
          lines.push(`  ${c.green('\u25B2 IMPROVED')} Layer ${r.layerNumber}: ${r.layerName} ${c.dim(`${r.before.quality} \u2192 ${r.after.quality}`)} ${c.green(`(+${diff})`)}`);
          break;
        }
        case 'regressed': {
          const diff = r.after.quality - r.before.quality;
          lines.push(`  ${c.red('\u25BC REGRESSED')} Layer ${r.layerNumber}: ${r.layerName} ${c.dim(`${r.before.quality} \u2192 ${r.after.quality}`)} ${c.red(`(${diff})`)}`);
          break;
        }
      }
    }
    lines.push('');
  } else {
    lines.push(c.dim('  No changes detected.'));
    lines.push('');
  }

  return lines.join('\n');
}
