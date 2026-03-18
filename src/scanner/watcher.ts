import { watch } from 'node:fs';
import { colors, scoreColor } from '../core/colors.js';
import { scan } from './index.js';
import type { OnionReport, LayerResult } from '../core/types.js';

const IGNORE_PATTERNS = [
  'node_modules', '.git', 'dist', 'build', 'coverage', '__pycache__', '.omc',
];

interface WatchOptions {
  quiet?: boolean;
}

function timestamp(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function shouldIgnore(filename: string | null): boolean {
  if (!filename) return true;
  return IGNORE_PATTERNS.some(p => filename.includes(p));
}

function compactScoreLine(report: OnionReport): string {
  const colorFn = scoreColor(report.score);
  return colorFn(`${report.score}/${report.totalLayers}`);
}

function printInitial(report: OnionReport, directory: string): void {
  process.stdout.write(
    `\n  Watching ${colors.cyan(directory)} for changes...\n` +
    `  Current score: ${compactScoreLine(report)} | Press Ctrl+C to stop\n\n`,
  );
}

function printUpdate(prev: OnionReport, next: OnionReport): void {
  const ts = colors.dim(`[${timestamp()}]`);
  const scoreDelta = next.score - prev.score;

  // Find layers whose detected status changed
  const changedLayers: string[] = [];
  for (let i = 0; i < next.layers.length; i++) {
    const prevLayer = prev.layers[i];
    const nextLayer = next.layers[i];
    if (!prevLayer || !nextLayer) continue;
    if (prevLayer.detected !== nextLayer.detected) {
      const verb = nextLayer.detected ? colors.green('DETECTED') : colors.red('LOST');
      changedLayers.push(`${nextLayer.layer.name} ${verb}`);
    }
  }

  if (scoreDelta !== 0) {
    const prevScore = scoreColor(prev.score)(`${prev.score}/${prev.totalLayers}`);
    const nextScore = scoreColor(next.score)(`${next.score}/${next.totalLayers}`);
    const delta = scoreDelta > 0
      ? colors.green(`+${scoreDelta}`)
      : colors.red(`${scoreDelta}`);
    const layerInfo = changedLayers.length > 0
      ? ` | ${changedLayers.join(', ')}`
      : '';
    process.stdout.write(
      `${ts} Score: ${prevScore} ${colors.dim('→')} ${nextScore} (${delta})${layerInfo}\n`,
    );
  } else {
    const scoreStr = scoreColor(next.score)(`${next.score}/${next.totalLayers}`);
    const layerInfo = changedLayers.length > 0
      ? changedLayers.join(', ')
      : colors.dim('no layer changes');
    process.stdout.write(
      `${ts} Score: ${scoreStr} ${colors.dim('(unchanged)')} | ${layerInfo}\n`,
    );
  }
}

export function watchAndReport(directory: string, options: WatchOptions = {}): void {
  let prevReport: OnionReport | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  // Run a rescan, compare, and print update
  async function rescan(): Promise<void> {
    try {
      const next = await scan(directory);
      if (prevReport === null) {
        // First run — just store, initial output already printed
        prevReport = next;
        return;
      }
      printUpdate(prevReport, next);
      prevReport = next;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      process.stdout.write(`${colors.dim(`[${timestamp()}]`)} ${colors.red('Scan error:')} ${msg}\n`);
      // Keep watching even if scan throws (e.g., transient FS state)
    }
  }

  function handleChange(filename: string | null): void {
    if (shouldIgnore(filename)) return;

    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      void rescan();
    }, 500);
  }

  // Run initial scan and start watcher
  scan(directory)
    .then(initial => {
      prevReport = initial;
      if (!options.quiet) {
        printInitial(initial, directory);
      }

      let watcher: ReturnType<typeof watch>;

      try {
        // Recursive mode works on macOS and Windows (Node 18.11+)
        watcher = watch(directory, { recursive: true }, (_event, filename) => {
          handleChange(filename);
        });
      } catch {
        // Linux fallback: recursive not supported — watch top-level only
        process.stdout.write(
          `${colors.yellow('  Warning:')} Recursive watch not supported on this platform.\n` +
          `  Watching top-level directory only. Nested changes may not trigger rescan.\n\n`,
        );
        watcher = watch(directory, (_event, filename) => {
          handleChange(filename);
        });
      }

      watcher.on('error', (err: Error) => {
        process.stdout.write(`${colors.red('  Watch error:')} ${err.message}\n`);
      });

      // Clean exit on Ctrl+C
      process.on('SIGINT', () => {
        if (debounceTimer !== null) clearTimeout(debounceTimer);
        watcher.close();
        process.stdout.write(`\n  ${colors.dim('Stopped watching.')}\n\n`);
        process.exit(0);
      });
    })
    .catch(err => {
      const msg = err instanceof Error ? err.message : String(err);
      process.stderr.write(`${colors.red('Error:')} Initial scan failed: ${msg}\n`);
      process.exit(1);
    });
}
