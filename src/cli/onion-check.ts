#!/usr/bin/env node

import { Command } from 'commander';
import { resolve, dirname } from 'node:path';
import { writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(await readFile(resolve(__dirname, '..', '..', 'package.json'), 'utf-8'));
import { printBanner } from '../core/banner.js';
import { colors } from '../core/colors.js';
import { scan } from '../scanner/index.js';
import { formatTerminalReport, formatMarkdownReport, formatJsonReport, formatQualityReport } from '../scanner/reporter.js';
import { auditAllLayers } from '../auditor/index.js';
import { checkDependencies, formatDependencyWarnings } from '../auditor/dependencies.js';
import { analyzeModelRouting, formatModelRouting } from '../auditor/model-routing.js';
import { detectTechStack, getTechRecommendations, formatTechStack } from '../auditor/techstack.js';
import { estimateCosts, formatCostEstimates } from '../auditor/cost.js';
import { generateMigrationPath, formatMigrationPath } from '../auditor/migration.js';
import { compareReports, formatComparison } from '../auditor/compare.js';
import { readConfig } from '../core/config.js';
import { fixMissingLayers } from '../interactive/fixer.js';
import { watchAndReport } from '../scanner/watcher.js';
import { generateGoalMd } from '../generators/goal.js';
import { runInteractiveDiagnostic } from '../interactive/diagnostic.js';
import { showStatus } from '../history/status.js';
import { installPreCommitHook } from '../hooks/pre-commit.js';
import { generateArchitectureContext } from '../generators/claude-integration.js';

const program = new Command();

program
  .name('onion-check')
  .description('Diagnose your AI system against the 8-layer Onion Architecture')
  .version(pkg.version)
  .argument('[directory]', 'Directory to scan', '.')
  .option('--report', 'Generate onion-report.md')
  .option('--json', 'Output as JSON')
  .option('--fix', 'Interactively fix missing layers')
  .option('--audit', 'Deep quality audit of existing layers')
  .option('--routing', 'Analyze model routing per skill/agent')
  .option('--costs', 'Estimate monthly costs per layer')
  .option('--compare <snapshot>', 'Compare against a saved snapshot (JSON file)')
  .option('--save-snapshot <file>', 'Save current scan as a snapshot for later comparison')
  .option('--init', 'Generate onion.config.json interactively (no scaffold)')
  .option('--quiet', 'Single-line output (for CI pipelines)')
  .option('--no-banner', 'Skip the ASCII banner')
  .option('--watch', 'Watch for file changes and show live score updates')
  .option('--goal', 'Generate GOAL.md fitness function for autonomous improvement')
  .option('--all', 'Run full diagnostic in non-interactive mode (legacy output)')
  .option('--status', 'Show architecture status (like git status)')
  .option('--guard', 'Install pre-commit hook to protect architecture score')
  .option('--integrate', 'Generate architecture section for CLAUDE.md')
  .action(async (directory: string, options: {
    banner: boolean; report: boolean; json: boolean; fix: boolean;
    audit: boolean; routing: boolean; costs: boolean; quiet: boolean;
    init: boolean; compare?: string; saveSnapshot?: string;
    watch: boolean; goal: boolean; all: boolean;
    status: boolean; guard: boolean; integrate: boolean;
  }) => {
    const targetDir = resolve(directory);

    // If no flags passed, run interactive diagnostic as default
    const hasFlags = options.json || options.audit || options.fix || options.watch ||
      options.goal || options.quiet || options.report || options.init ||
      options.compare || options.saveSnapshot || options.routing || options.costs || options.all ||
      options.status || options.guard || options.integrate;

    if (!hasFlags) {
      await runInteractiveDiagnostic(targetDir);
      return;
    }

    // Status mode
    if (options.status) {
      await showStatus(targetDir);
      return;
    }

    // Guard mode — install pre-commit hook
    if (options.guard) {
      if (options.banner) printBanner();
      const success = await installPreCommitHook(targetDir);
      if (success) {
        console.log(colors.green('  \u2713 Pre-commit guard installed'));
        console.log(colors.dim('  Your architecture score will be checked on every commit.'));
        console.log(colors.dim('  Set ONION_MIN_SCORE=N to enforce a minimum. Default: warn only.'));
      } else {
        console.log(colors.red('  \u2717 Could not install pre-commit hook.'));
        console.log(colors.dim('  Make sure this is a git repository (run git init first).'));
      }
      console.log('');
      return;
    }

    // Integrate mode — generate CLAUDE.md section
    if (options.integrate) {
      if (options.banner) printBanner();
      const report = await scan(targetDir);
      const consistencyIssues = (await import('../scanner/consistency.js')).checkConsistency(report.layers, targetDir);
      const section = generateArchitectureContext(report, await consistencyIssues);

      const claudePath = resolve(targetDir, 'CLAUDE.md');
      try {
        const existing = await readFile(claudePath, 'utf-8');
        if (existing.includes('## Architecture (Onion Framework)')) {
          // Replace the existing section
          const before = existing.split('## Architecture (Onion Framework)')[0];
          const afterMatch = existing.split('## Architecture (Onion Framework)')[1];
          const nextHeading = afterMatch.indexOf('\n## ');
          const after = nextHeading >= 0 ? afterMatch.slice(nextHeading) : '';
          await writeFile(claudePath, before + section + after);
          console.log(colors.green('  \u2713 Architecture section updated in CLAUDE.md'));
        } else {
          await writeFile(claudePath, existing + '\n' + section);
          console.log(colors.green('  \u2713 Architecture section added to CLAUDE.md'));
        }
      } catch {
        await writeFile(claudePath, '# Project Instructions\n\n' + section);
        console.log(colors.green('  \u2713 CLAUDE.md created with architecture section'));
      }
      console.log(colors.dim('  AI agents will now understand your architecture when working on this project.'));
      console.log('');
      return;
    }

    // JSON mode
    if (options.json) {
      const report = await scan(targetDir);
      const jsonData: Record<string, unknown> = { ...report };
      if (options.audit) {
        jsonData.quality = await auditAllLayers(targetDir);
      }
      if (options.routing) {
        jsonData.routing = await analyzeModelRouting(targetDir);
      }
      jsonData.dependencyWarnings = checkDependencies(report);
      console.log(JSON.stringify(jsonData, null, 2));
      return;
    }

    // Watch mode — continuous monitoring
    if (options.watch) {
      if (options.json || options.report || options.fix || options.init || options.goal) {
        console.error(colors.red('  --watch cannot be combined with --json, --report, --fix, --init, or --goal'));
        process.exit(1);
      }
      if (options.banner) printBanner();
      watchAndReport(targetDir);
      return;
    }

    // Init mode — generate onion.config.json only
    if (options.init) {
      const { createDefaultConfig, writeConfig } = await import('../core/config.js');
      const { ALL_GENERATORS } = await import('../generators/index.js');
      const { closePrompt, heading } = await import('../interactive/prompt.js');

      if (options.banner) printBanner();

      const projectName = targetDir.split('/').pop() || 'my-project';
      const config = createDefaultConfig(projectName);
      const ctx = { projectDir: targetDir, projectName, config, interviewData: {} as Record<string, unknown> };

      console.log('');
      console.log(colors.bold('  Generating onion.config.json for this project.'));
      console.log(colors.dim('  I\'ll ask a few questions to configure each layer.'));

      for (const gen of ALL_GENERATORS) {
        await gen.interview(ctx);
      }
      closePrompt();

      await writeConfig(targetDir, config);
      heading('Done');
      console.log(colors.green('  \u2713 onion.config.json created'));
      console.log(colors.dim('  Run ') + colors.cyan('npx onion-check --fix') + colors.dim(' to generate files for each layer.'));
      console.log('');
      return;
    }

    const report = await scan(targetDir);

    // Quiet mode — single line for CI
    if (options.quiet) {
      const depWarnings = checkDependencies(report);
      const warnings = depWarnings.filter(w => w.severity === 'critical').length;
      let line = `Score: ${report.score}/${report.totalLayers} | Weighted: ${report.weightedScore.toFixed(1)}/${report.maxWeightedScore.toFixed(1)} (${report.badge.label})`;
      if (warnings > 0) line += ` | ${warnings} critical warning(s)`;
      console.log(line);
      process.exit(report.score < (parseInt(process.env['ONION_MIN_SCORE'] || '0') || 0) ? 1 : 0);
      return;
    }

    if (options.banner) {
      printBanner();
    }

    console.log(formatTerminalReport(report));

    // Dependency warnings — always run
    const depWarnings = checkDependencies(report);
    if (depWarnings.length > 0) {
      console.log(formatDependencyWarnings(depWarnings));
    }

    // Migration path — show when layers are missing
    const missingCount = report.layers.filter(r => !r.detected).length;
    if (missingCount > 0 && missingCount < 8) {
      const migration = generateMigrationPath(report);
      if (migration.length > 0) {
        console.log(formatMigrationPath(migration));
      }
    }

    // Quality audit — opt-in only
    let audits = null;
    if (options.audit) {
      audits = await auditAllLayers(targetDir);
      console.log(formatQualityReport(audits));
    }

    // Model routing — opt-in
    if (options.routing || options.audit) {
      const routing = await analyzeModelRouting(targetDir);
      if (routing.length > 0) {
        console.log(formatModelRouting(routing));
      }
    }

    // Tech stack — opt-in
    if (options.audit) {
      const stack = await detectTechStack(targetDir);
      if (stack.detected.length > 0) {
        const recs = getTechRecommendations(stack);
        console.log(formatTechStack(stack, recs));
      }
    }

    // Cost estimates — opt-in
    if (options.costs || options.audit) {
      const config = await readConfig(targetDir);
      const estimates = estimateCosts(report, config);
      if (estimates.length > 0) {
        console.log(formatCostEstimates(estimates));
      }
    }

    // Compare against snapshot
    if (options.compare) {
      try {
        const snapshotRaw = await readFile(resolve(options.compare), 'utf-8');
        const snapshot = JSON.parse(snapshotRaw);
        const currentAudits = audits || await auditAllLayers(targetDir);
        const beforeAudits = snapshot.quality || [];
        const comparison = compareReports(
          { report: snapshot, audits: beforeAudits },
          { report, audits: currentAudits },
        );
        console.log(formatComparison(comparison, options.compare, 'current'));
      } catch (err) {
        console.error(`  Could not load snapshot: ${options.compare}`);
      }
    }

    // Save snapshot
    if (options.saveSnapshot) {
      const currentAudits = audits || await auditAllLayers(targetDir);
      const snapshotData = { ...report, quality: currentAudits };
      const snapshotPath = resolve(options.saveSnapshot);
      await writeFile(snapshotPath, JSON.stringify(snapshotData, null, 2));
      console.log(`  Snapshot saved to ${snapshotPath}`);
      console.log('');
    }

    // GOAL.md generation
    if (options.goal) {
      const goalContent = generateGoalMd(report);
      const goalPath = resolve(targetDir, 'GOAL.md');
      await writeFile(goalPath, goalContent);
      console.log(colors.green('  ✓ GOAL.md generated'));
      console.log(colors.dim('  AI agents can now use this as a fitness function to improve your architecture.'));
      console.log(colors.dim('  Run ') + colors.cyan('npx onion-check --json | jq \'.weightedScore\'') + colors.dim(' to check progress.'));
      console.log('');
    }

    // Markdown report
    if (options.report) {
      const markdown = formatMarkdownReport(report);
      const reportPath = resolve('onion-report.md');
      await writeFile(reportPath, markdown);
      console.log(`  Report saved to ${reportPath}`);
      console.log('');
    }

    // Interactive fix
    if (options.fix) {
      await fixMissingLayers(report);
    }
  });

program.parse();
