import { resolve } from 'node:path';
import { colors } from '../core/colors.js';
import { readConfig, createDefaultConfig } from '../core/config.js';
import { confirm, closePrompt, heading } from './prompt.js';
import { generateLayer, getGenerator } from '../generators/index.js';
import type { OnionReport } from '../core/types.js';

export async function fixMissingLayers(report: OnionReport): Promise<void> {
  const c = colors;
  const missing = report.layers.filter(r => !r.detected);

  if (missing.length === 0) {
    console.log(c.green('  All 8 layers detected. Nothing to fix.'));
    return;
  }

  console.log('');
  console.log(c.bold(`  ${missing.length} missing layer${missing.length > 1 ? 's' : ''} detected.`));
  console.log(c.dim('  I can generate production-ready files for each one.'));
  console.log('');

  // Load or create config
  const dir = resolve(report.directory);
  let config = await readConfig(dir);
  if (!config) {
    const projectName = dir.split('/').pop() || 'my-project';
    config = createDefaultConfig(projectName);
  }

  let fixed = 0;

  for (const result of missing) {
    const layerNum = result.layer.number;
    const gen = getGenerator(layerNum);
    if (!gen) continue;

    console.log(c.yellow(`  Layer ${layerNum}: ${result.layer.name}`) + c.dim(` — ${result.layer.description}`));
    const shouldFix = await confirm(`  Add Layer ${layerNum} (${result.layer.name})?`, true);

    if (shouldFix) {
      await generateLayer(layerNum, dir, config);
      fixed++;
    } else {
      console.log(c.dim('  Skipped.'));
    }
    console.log('');
  }

  closePrompt();

  if (fixed > 0) {
    console.log(c.dim('  ' + '\u2500'.repeat(50)));
    console.log('');
    console.log(c.bold(`  ${fixed} layer${fixed > 1 ? 's' : ''} added.`) + c.dim(' Run ') + c.cyan('npx onion-check') + c.dim(' to verify your new score.'));
    console.log('');
  }
}
