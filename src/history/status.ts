import { colors } from '../core/colors.js';
import { scan } from '../scanner/index.js';
import { checkConsistency } from '../scanner/consistency.js';
import { getLastScan, diffScans, recordScan, initOnionDir } from './tracker.js';
import { generateAlerts } from '../generators/alerts.js';
import { loadContext } from '../interactive/intake.js';
import type { HistoryEntry } from './tracker.js';
import type { OnionReport } from '../core/types.js';

export async function showStatus(directory: string): Promise<void> {
  const c = colors;

  // Run current scan
  const report = await scan(directory);
  const consistencyIssues = report.consistencyIssues;

  // Get history (before recording this scan)
  const lastScan = await getLastScan(directory);

  // Record this scan
  await initOnionDir(directory);
  await recordScan(directory, report);

  // Header
  console.log('');
  console.log(c.bold('  ONION STATUS'));
  console.log(c.dim('  ' + '\u2500'.repeat(50)));
  console.log('');

  // Current score
  const pct = report.maxWeightedScore > 0
    ? Math.round((report.weightedScore / report.maxWeightedScore) * 100)
    : 0;
  console.log(`  Score: ${c.bold(`${report.score}/8`)} layers | Weighted: ${c.bold(`${report.weightedScore.toFixed(1)}/${report.maxWeightedScore.toFixed(1)}`)} (${pct}%)`);
  console.log('');

  // Layer quick view — compact one-line-per-layer
  for (const r of report.layers) {
    const icon = r.detected ? c.green('\u25CF') : c.red('\u25CB');
    const quality = r.detected ? c.dim(`${r.contentScore}/100`) : c.red('missing');
    const name = r.layer.name.padEnd(16);

    // Show delta if we have history
    let delta = '';
    if (lastScan) {
      const prevLayer = lastScan.layers.find(l => l.number === r.layer.number);
      if (prevLayer) {
        if (!prevLayer.detected && r.detected) {
          delta = c.green(' \u25B2 NEW');
        } else if (prevLayer.detected && !r.detected) {
          delta = c.red(' \u25BC LOST');
        } else if (prevLayer.detected && r.detected && r.contentScore !== prevLayer.contentScore) {
          const d = r.contentScore - prevLayer.contentScore;
          delta = d > 0 ? c.green(` \u25B2 +${d}`) : c.red(` \u25BC ${d}`);
        }
      }
    }

    console.log(`  ${icon} ${c.white(name)} ${quality}${delta}`);
  }
  console.log('');

  // Consistency issues (compact)
  if (consistencyIssues.length > 0) {
    const errors = consistencyIssues.filter(i => i.severity === 'error').length;
    const warnings = consistencyIssues.length - errors;
    let issueStr = '';
    if (errors > 0) issueStr += c.red(`${errors} error${errors > 1 ? 's' : ''}`);
    if (errors > 0 && warnings > 0) issueStr += ', ';
    if (warnings > 0) issueStr += c.yellow(`${warnings} warning${warnings > 1 ? 's' : ''}`);
    console.log(`  Issues: ${issueStr}`);
    console.log('');
  }

  // Change since last scan
  if (lastScan) {
    const current: HistoryEntry = {
      timestamp: report.timestamp,
      score: report.score,
      weightedScore: report.weightedScore,
      maxWeightedScore: report.maxWeightedScore,
      layers: report.layers.map(l => ({
        number: l.layer.number,
        name: l.layer.name,
        detected: l.detected,
        contentScore: l.contentScore,
      })),
      consistencyIssues: consistencyIssues.length,
      summary: '',
    };
    const diff = diffScans(lastScan, current);

    if (diff.layersGained.length > 0 || diff.layersLost.length > 0 ||
        diff.layersImproved.length > 0 || diff.layersDegraded.length > 0) {
      console.log(c.bold('  Changes since last scan:'));
      for (const name of diff.layersGained) console.log(c.green(`    + ${name} layer added`));
      for (const name of diff.layersLost) console.log(c.red(`    - ${name} layer lost`));
      for (const l of diff.layersImproved) console.log(c.green(`    \u2191 ${l.name}: ${l.before} \u2192 ${l.after}`));
      for (const l of diff.layersDegraded) console.log(c.red(`    \u2193 ${l.name}: ${l.before} \u2192 ${l.after}`));
      console.log('');
    } else {
      console.log(c.dim('  No changes since last scan.'));
      console.log('');
    }
  } else {
    console.log(c.dim('  First scan recorded. Run again later to see changes.'));
    console.log('');
  }

  // Next recommended action — pick the highest-impact thing to do
  const missing = report.layers.filter(r => !r.detected).sort((a, b) => b.layer.weight - a.layer.weight);
  const weak = report.layers.filter(r => r.detected && r.contentScore < 60).sort((a, b) => a.contentScore - b.contentScore);

  console.log(c.bold('  Next action:'));
  if (missing.length > 0) {
    const next = missing[0];
    console.log(`  ${c.cyan('\u2192')} Add Layer ${next.layer.number} (${next.layer.name}) \u2014 worth ${next.layer.weight}x points`);
    console.log(c.dim(`    Run: npx onion-check --fix`));
  } else if (weak.length > 0) {
    const next = weak[0];
    console.log(`  ${c.cyan('\u2192')} Improve ${next.layer.name} \u2014 currently ${next.contentScore}/100`);
    console.log(c.dim(`    See: onion-report/layer-${next.layer.number}-${next.layer.slug}.md`));
  } else if (consistencyIssues.length > 0) {
    console.log(`  ${c.cyan('\u2192')} Fix ${consistencyIssues.length} consistency issue${consistencyIssues.length > 1 ? 's' : ''}`);
    console.log(c.dim(`    Run: npx onion-check to see details`));
  } else {
    console.log(c.green(`  \u2713 All layers present and healthy. You built the whole onion.`));
  }
  console.log('');

  // Alerts
  const projectContext = await loadContext(directory);
  if (projectContext) {
    let scanDiff = undefined;
    if (lastScan) {
      const currentEntry: HistoryEntry = {
        timestamp: report.timestamp,
        score: report.score,
        weightedScore: report.weightedScore,
        maxWeightedScore: report.maxWeightedScore,
        layers: report.layers.map(l => ({
          number: l.layer.number,
          name: l.layer.name,
          detected: l.detected,
          contentScore: l.contentScore,
        })),
        consistencyIssues: consistencyIssues.length,
        summary: '',
      };
      scanDiff = diffScans(lastScan, currentEntry);
    }

    const alerts = generateAlerts(report.layers, projectContext, scanDiff, lastScan ?? undefined);

    if (alerts.length > 0) {
      console.log(c.bold('  Alerts:'));
      for (const alert of alerts) {
        let icon: string;
        let colorFn: (t: string) => string;
        switch (alert.severity) {
          case 'critical':
            icon = '\u26A0';
            colorFn = c.red;
            break;
          case 'warning':
            icon = '\u26A0';
            colorFn = c.yellow;
            break;
          case 'info':
            icon = '\u2139';
            colorFn = c.cyan;
            break;
        }
        console.log(colorFn(`  ${icon} ${alert.severity.toUpperCase()}: ${alert.title}`));
      }
      console.log('');
    }
  }
}
