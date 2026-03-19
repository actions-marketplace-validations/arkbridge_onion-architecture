import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { colors } from '../core/colors.js';
import { LAYERS } from '../core/layers.js';
import { detectLayer } from '../scanner/detectors.js';
import { calculateScore } from '../scanner/scorer.js';
import { checkConsistency } from '../scanner/consistency.js';
import { printBanner } from '../core/banner.js';
import { readConfig, createDefaultConfig } from '../core/config.js';
import { generateLayer, getGenerator } from '../generators/index.js';
import { ask, confirm, closePrompt } from './prompt.js';
import { saveSummaryDoc } from '../generators/layer-docs.js';
import { generateOperationalDoc } from '../generators/operational-docs.js';
import { generateRoadmap } from '../generators/roadmap.js';
import { generateAlerts, formatAlertsMarkdown } from '../generators/alerts.js';
import { runIntake, loadContext, saveContext } from './intake.js';
import { getLayerBriefing, getContextualRecommendations } from './consultant.js';
import type { Recommendation } from './consultant.js';
import type { ProjectContext } from './intake.js';
import type { LayerResult, ConsistencyIssue } from '../core/types.js';
import type { HistoryEntry, ScanDiff } from '../history/tracker.js';
import type { Alert } from '../generators/alerts.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function priorityBadge(p: Recommendation['priority']): string {
  const c = colors;
  switch (p) {
    case 'critical':   return c.bold(c.red('CRITICAL'));
    case 'important':  return c.bold(c.yellow('IMPORTANT'));
    case 'suggestion': return c.dim('SUGGESTION');
  }
}

function scoreBar(score: number): string {
  const c = colors;
  const filled = Math.round(score / 5);   // 0-20 blocks
  const empty = 20 - filled;
  let color: (t: string) => string;
  if (score < 30) color = c.red;
  else if (score < 60) color = c.yellow;
  else if (score < 80) color = c.cyan;
  else color = c.green;
  return color('\u2588'.repeat(filled)) + c.dim('\u2591'.repeat(empty)) + ' ' + c.bold(`${score}/100`);
}

async function waitForEnter(): Promise<void> {
  await ask('Press Enter to continue...', '');
}

// ---------------------------------------------------------------------------
// Main Diagnostic Flow
// ---------------------------------------------------------------------------

export async function runInteractiveDiagnostic(directory: string): Promise<void> {
  const c = colors;

  // 1. Banner
  printBanner();

  // 2. Intake — gather project context before scanning
  let projectContext: ProjectContext | null = await loadContext(directory);

  if (projectContext) {
    // Saved context exists — confirm it's still accurate
    console.log(c.bold('  THE ONION DIAGNOSTIC'));
    console.log('');
    const summary = `${projectContext.typeLabel} on ${projectContext.stackLabel}, ${projectContext.scaleLabel}, ${projectContext.riskLabel}`;
    console.log(c.dim(`  Last time you told me you're building: ${summary}`));
    console.log('');
    const stillAccurate = await confirm('Still accurate?', true);
    if (!stillAccurate) {
      projectContext = await runIntake();
      await saveContext(directory, projectContext);
    }
  } else {
    // No saved context — run intake interview
    console.log(c.bold('  THE ONION DIAGNOSTIC'));
    console.log('');
    projectContext = await runIntake();
    await saveContext(directory, projectContext);
  }

  // 3. Context-aware intro
  console.log(c.dim('  Scanning your project against the 8 layers of production'));
  console.log(c.dim('  AI architecture. Each layer gets checked and scored.'));
  console.log('');

  // Tailored emphasis based on risk profile
  if (projectContext.risk === 'critical' || projectContext.risk === 'high') {
    console.log(c.yellow(`  Given your risk profile (${projectContext.riskLabel.toLowerCase()}), I'll be paying`));
    console.log(c.yellow('  extra attention to security and governance.'));
    console.log('');
  } else if (projectContext.scale === 'solo') {
    console.log(c.dim('  For a solo builder, I\'ll focus on what moves the needle'));
    console.log(c.dim('  and skip the enterprise overhead you don\'t need yet.'));
    console.log('');
  }

  console.log(c.dim('  Results saved to onion-report/ as permanent references.'));
  console.log('');
  await ask('Press Enter to begin the diagnostic...', '');

  // 4. Scan layers one at a time
  const results: LayerResult[] = [];
  const allDocPaths: string[] = [];

  // Load or create config for potential fixes
  let config = await readConfig(directory);
  if (!config) {
    const projectName = directory.split('/').pop() || 'my-project';
    config = createDefaultConfig(projectName);
  }

  for (const layer of LAYERS) {
    // ---- Visual separator ----
    console.log('');
    console.log(c.bold(c.yellow('  \u2550'.repeat(55))));
    console.log(c.bold(c.yellow(`  LAYER ${layer.number}: ${layer.name.toUpperCase()}`)));
    console.log(c.bold(c.yellow('  \u2550'.repeat(55))));
    console.log('');

    // ---- Consultant briefing (context-aware) ----
    const briefing = getLayerBriefing(layer.number, projectContext);

    // Wrap long text at ~70 chars for terminal readability
    const wrapText = (text: string, prefix: string): string[] => {
      const words = text.split(' ');
      const lines: string[] = [];
      let current = prefix;
      for (const word of words) {
        if (current.length + word.length + 1 > 76) {
          lines.push(current);
          current = prefix + word;
        } else {
          current += (current === prefix ? '' : ' ') + word;
        }
      }
      if (current !== prefix) lines.push(current);
      return lines;
    };

    for (const line of wrapText(briefing.intro, '  ')) {
      console.log(c.white(line));
    }
    console.log('');

    console.log(c.bold('  For your setup:'));
    for (const line of wrapText(briefing.whyForYou, '  ')) {
      console.log(c.cyan(line));
    }
    console.log('');

    if (briefing.modelAdvice) {
      console.log(c.dim('  Stack-specific:'));
      for (const line of wrapText(briefing.modelAdvice, '  ')) {
        console.log(c.dim(line));
      }
      console.log('');
    }

    // ---- Scanning animation ----
    process.stdout.write(c.dim('  Scanning...'));
    await sleep(600);
    process.stdout.write('\r' + ' '.repeat(50) + '\r');

    // ---- Detect ----
    const result = await detectLayer(layer, directory);
    results.push(result);

    // ---- Show results ----
    if (result.detected) {
      console.log(c.green(c.bold('  \u2713 DETECTED')) + c.dim(` \u2014 quality: `) + scoreBar(result.contentScore));
      console.log('');

      if (result.evidence.length > 0) {
        console.log(c.dim('  Evidence found:'));
        for (const ev of result.evidence) {
          console.log(c.dim(`    \u2022 ${ev}`));
        }
        console.log('');
      }
    } else {
      console.log(c.red(c.bold('  \u2717 NOT FOUND')));
      console.log('');
      console.log(c.dim('  Gap analysis:'));
      console.log(c.dim(`  ${layer.gapAnalysis}`));
      console.log('');
    }

    // ---- Recommendations (context-aware) ----
    const recs = getContextualRecommendations(layer.number, result.detected, result.contentScore, projectContext, result.evidence);

    if (recs.length > 0) {
      console.log(c.bold('  Recommendations:'));
      console.log('');
      for (const rec of recs) {
        console.log(`  ${priorityBadge(rec.priority)}: ${c.white(rec.message)}`);
        console.log(c.dim(`    \u2192 ${rec.action}`));
        console.log('');
      }
    }

    // ---- Fix prompt ----
    const gen = getGenerator(layer.number);
    let fixed = false;
    let fixedFiles: string[] = [];

    if (gen) {
      const fixLabel = result.detected
        ? `Regenerate Layer ${layer.number} (${layer.name}) to improve it?`
        : `Add Layer ${layer.number} (${layer.name}) now?`;
      const shouldFix = await confirm(fixLabel, !result.detected);

      if (shouldFix) {
        await generateLayer(layer.number, directory, config);
        fixed = true;
        // Collect generated file paths
        const ctx = {
          projectDir: directory,
          projectName: config.name,
          config,
          interviewData: {} as Record<string, unknown>,
        };
        fixedFiles = gen.generate(ctx).map(f => f.path);
      }
    }

    // ---- Save operational doc ----
    const reportDir = join(directory, 'onion-report');
    await mkdir(reportDir, { recursive: true });
    const opDocFilename = `layer-${layer.number}-${layer.slug}.md`;
    const opDocPath = join(reportDir, opDocFilename);
    const opDocContent = generateOperationalDoc(layer.number, result, projectContext, undefined);
    await writeFile(opDocPath, opDocContent);
    allDocPaths.push(opDocPath);
    console.log(c.dim(`  \u2192 Saved: ${opDocPath.replace(directory + '/', '')}`));

    // ---- Continue prompt ----
    console.log('');
    await waitForEnter();
  }

  // 5. Consistency checks
  console.log('');
  console.log(c.bold(c.yellow('  \u2550'.repeat(55))));
  console.log(c.bold(c.yellow('  CROSS-LAYER CONSISTENCY')));
  console.log(c.bold(c.yellow('  \u2550'.repeat(55))));
  console.log('');

  const consistencyIssues = await checkConsistency(results, directory);

  if (consistencyIssues.length === 0) {
    console.log(c.green('  \u2713 No cross-layer consistency issues detected.'));
  } else {
    console.log(c.yellow(`  ${consistencyIssues.length} issue${consistencyIssues.length > 1 ? 's' : ''} found:`));
    console.log('');

    for (const issue of consistencyIssues) {
      const sevColor = issue.severity === 'error' ? c.red : c.yellow;
      const sevLabel = issue.severity === 'error' ? 'ERROR' : 'WARNING';
      console.log(sevColor(`  [${sevLabel}] Layer ${issue.sourceLayer} \u2192 Layer ${issue.targetLayer}`));
      console.log(c.white(`  ${issue.message}`));
      console.log(c.dim(`    Fix: ${issue.fix}`));
      console.log('');
    }
  }

  // 6. Final score summary
  const report = calculateScore(results, directory, consistencyIssues);

  console.log('');
  console.log(c.bold(c.yellow('  \u2550'.repeat(55))));
  console.log(c.bold(c.yellow('  FINAL SCORE')));
  console.log(c.bold(c.yellow('  \u2550'.repeat(55))));
  console.log('');
  console.log(`  Layers detected: ${c.bold(`${report.score}/${report.totalLayers}`)}`);
  console.log(`  Weighted score:  ${c.bold(`${report.weightedScore.toFixed(1)}/${report.maxWeightedScore.toFixed(1)}`)}`);
  console.log(`  Grade:           ${c.bold(report.badge.label)}`);
  console.log('');

  // Per-layer summary table
  console.log(c.bold('  Layer Summary:'));
  console.log('');
  for (const r of report.layers) {
    const status = r.detected
      ? c.green(`\u2713 ${r.contentScore}/100`)
      : c.red('\u2717 missing');
    const weight = c.dim(`(${r.layer.weight}x)`);
    console.log(`  ${c.dim(String(r.layer.number) + '.')} ${c.white(r.layer.name.padEnd(16))} ${status}  ${weight}`);
  }
  console.log('');

  // 7. Save summary doc
  const summaryPath = await saveSummaryDoc(directory, report, consistencyIssues);

  // 7b. Generate and save roadmap
  const roadmapContent = generateRoadmap(report, projectContext, consistencyIssues);
  const roadmapDir = join(directory, 'onion-report');
  await mkdir(roadmapDir, { recursive: true });
  const roadmapPath = join(roadmapDir, 'ROADMAP.md');
  await writeFile(roadmapPath, roadmapContent);

  // 7c. Generate alerts
  let lastScanEntry: HistoryEntry | undefined;
  let scanDiff: ScanDiff | undefined;
  try {
    const { getLastScan, diffScans } = await import('../history/tracker.js');
    const prev = await getLastScan(directory);
    if (prev) {
      lastScanEntry = prev;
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
      scanDiff = diffScans(prev, currentEntry);
    }
  } catch {
    // Non-fatal — history may not exist yet
  }

  const alerts = generateAlerts(results, projectContext, scanDiff, lastScanEntry);

  // Save alerts
  const alertsContent = formatAlertsMarkdown(alerts);
  const alertsPath = join(roadmapDir, 'ALERTS.md');
  await writeFile(alertsPath, alertsContent);

  // Display alerts
  if (alerts.length > 0) {
    console.log('');
    console.log(c.bold(c.yellow('  \u2550'.repeat(55))));
    console.log(c.bold(c.yellow('  ALERTS')));
    console.log(c.bold(c.yellow('  \u2550'.repeat(55))));
    console.log('');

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
      console.log(c.dim(`    ${alert.action}`));
      console.log('');
    }
  }

  console.log(c.dim('  \u2500'.repeat(50)));
  console.log('');
  console.log(c.bold('  Reports saved to:'));
  console.log(c.cyan(`  ${summaryPath.replace(directory + '/', '')}`));
  console.log(c.cyan(`  ${roadmapPath.replace(directory + '/', '')}`));
  console.log(c.cyan(`  ${alertsPath.replace(directory + '/', '')}`));
  for (const dp of allDocPaths) {
    console.log(c.dim(`  ${dp.replace(directory + '/', '')}`));
  }
  console.log('');
  console.log(c.dim('  These documents are living references for your project.'));
  console.log(c.dim('  Re-run ') + c.cyan('npx onion-check') + c.dim(' any time to update them.'));
  console.log('');

  // 8. Record scan in history
  try {
    const { initOnionDir, recordScan } = await import('../history/tracker.js');
    await initOnionDir(directory);
    await recordScan(directory, report);
  } catch {
    // Non-fatal — history is a nice-to-have
  }

  // 9. Offer to integrate with CLAUDE.md
  console.log(c.dim('  ' + '\u2500'.repeat(50)));
  console.log('');
  const shouldIntegrate = await confirm('Add architecture context to CLAUDE.md?', true);
  if (shouldIntegrate) {
    try {
      const { generateArchitectureContext } = await import('../generators/claude-integration.js');
      const section = generateArchitectureContext(report, consistencyIssues);

      const { readFile: rf, writeFile: wf } = await import('node:fs/promises');
      const { resolve: res } = await import('node:path');
      const claudePath = res(directory, 'CLAUDE.md');
      try {
        const existing = await rf(claudePath, 'utf-8');
        if (existing.includes('## Architecture (Onion Framework)')) {
          const before = existing.split('## Architecture (Onion Framework)')[0];
          const afterMatch = existing.split('## Architecture (Onion Framework)')[1];
          const nextHeading = afterMatch.indexOf('\n## ');
          const after = nextHeading >= 0 ? afterMatch.slice(nextHeading) : '';
          await wf(claudePath, before + section + after);
        } else {
          await wf(claudePath, existing + '\n' + section);
        }
        console.log(c.green('  \u2713 Architecture section updated in CLAUDE.md'));
      } catch {
        await wf(claudePath, '# Project Instructions\n\n' + section);
        console.log(c.green('  \u2713 CLAUDE.md created with architecture section'));
      }
    } catch {
      console.log(c.dim('  Could not generate architecture context.'));
    }
  }

  // 10. Offer to install pre-commit guard
  const shouldGuard = await confirm('Install pre-commit hook to guard your architecture?', false);
  if (shouldGuard) {
    try {
      const { installPreCommitHook } = await import('../hooks/pre-commit.js');
      const success = await installPreCommitHook(directory);
      if (success) {
        console.log(c.green('  \u2713 Pre-commit guard installed'));
      } else {
        console.log(c.dim('  Could not install \u2014 not a git repository.'));
      }
    } catch {
      console.log(c.dim('  Could not install pre-commit hook.'));
    }
  }

  // 11. Final message
  console.log('');
  console.log(c.dim('  ' + '\u2500'.repeat(50)));
  console.log('');
  console.log(c.bold('  Your onion architecture is documented and protected.'));
  console.log('');
  console.log(c.dim('  Quick commands:'));
  console.log(c.dim('    npx onion-check --status    ') + c.white('Architecture status'));
  console.log(c.dim('    npx onion-check             ') + c.white('Full diagnostic'));
  console.log(c.dim('    npx onion-check --watch     ') + c.white('Live monitoring'));
  console.log(c.dim('    npx onion-check --goal      ') + c.white('Generate GOAL.md for agents'));
  console.log('');

  closePrompt();
}
