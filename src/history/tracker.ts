import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import type { OnionReport } from '../core/types.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface HistoryEntry {
  timestamp: string;
  score: number;
  weightedScore: number;
  maxWeightedScore: number;
  layers: { number: number; name: string; detected: boolean; contentScore: number }[];
  consistencyIssues: number;
  summary: string;
}

export interface ArchitectureHistory {
  entries: HistoryEntry[];
  firstScan: string;
  latestScan: string;
  peakScore: number;
  peakWeightedScore: number;
}

export interface ScanDiff {
  scoreChange: number;
  weightedChange: number;
  layersGained: string[];
  layersLost: string[];
  layersImproved: { name: string; before: number; after: number }[];
  layersDegraded: { name: string; before: number; after: number }[];
  consistencyChange: number;
}

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------

function onionDir(directory: string): string {
  return join(directory, '.onion');
}

function historyPath(directory: string): string {
  return join(onionDir(directory), 'history.json');
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------

export async function initOnionDir(directory: string): Promise<void> {
  const dir = onionDir(directory);

  await mkdir(dir, { recursive: true });

  // Create .gitkeep
  const gitkeepPath = join(dir, '.gitkeep');
  try {
    await access(gitkeepPath);
  } catch {
    await writeFile(gitkeepPath, '');
  }

  // Create history.json if it doesn't exist
  const hp = historyPath(directory);
  try {
    await access(hp);
  } catch {
    await writeFile(hp, JSON.stringify({ entries: [] }, null, 2));
  }

  // Add .onion/ to .gitignore if not already there
  const gitignorePath = join(directory, '.gitignore');
  try {
    const content = await readFile(gitignorePath, 'utf-8');
    if (!content.includes('.onion/') && !content.includes('.onion\n')) {
      const separator = content.endsWith('\n') ? '' : '\n';
      await writeFile(gitignorePath, content + separator + '.onion/\n');
    }
  } catch {
    // .gitignore doesn't exist — create one
    try {
      await writeFile(gitignorePath, '.onion/\n');
    } catch {
      // Can't write .gitignore, that's fine
    }
  }
}

// ---------------------------------------------------------------------------
// Summary Generation
// ---------------------------------------------------------------------------

function generateSummary(
  entry: HistoryEntry,
  previous: HistoryEntry | null,
): string {
  const detected = entry.layers.filter(l => l.detected).length;
  const total = entry.layers.length;

  if (!previous) {
    return `First scan: ${detected}/${total} layers detected`;
  }

  const parts: string[] = [];

  // Layers gained / lost
  const gained: string[] = [];
  const lost: string[] = [];

  for (const layer of entry.layers) {
    const prev = previous.layers.find(l => l.number === layer.number);
    if (prev && !prev.detected && layer.detected) {
      gained.push(`${layer.name} (${layer.contentScore}/100)`);
    } else if (prev && prev.detected && !layer.detected) {
      lost.push(layer.name);
    }
  }

  if (gained.length > 0) {
    parts.push(`Gained ${gained.join(', ')}`);
  }
  if (lost.length > 0) {
    parts.push(`Lost ${lost.join(', ')}`);
  }

  // Score change
  const wBefore = previous.weightedScore;
  const wAfter = entry.weightedScore;
  if (wBefore !== wAfter) {
    const dir = wAfter > wBefore ? '\u2191' : '\u2193';
    parts.push(`Weighted: ${wBefore.toFixed(1)} ${dir} ${wAfter.toFixed(1)}`);
  }

  // Content improvements (only if no layers gained/lost)
  if (gained.length === 0 && lost.length === 0) {
    const improved: string[] = [];
    for (const layer of entry.layers) {
      const prev = previous.layers.find(l => l.number === layer.number);
      if (prev && prev.detected && layer.detected && layer.contentScore !== prev.contentScore) {
        const delta = layer.contentScore - prev.contentScore;
        const sign = delta > 0 ? '+' : '';
        improved.push(`${layer.name}: ${sign}${delta}`);
      }
    }
    if (improved.length > 0) {
      parts.push(improved.join(', '));
    }
  }

  if (parts.length === 0) {
    return 'No changes';
  }

  return parts.join('. ');
}

// ---------------------------------------------------------------------------
// Record
// ---------------------------------------------------------------------------

export async function recordScan(
  directory: string,
  report: OnionReport,
): Promise<HistoryEntry> {
  await initOnionDir(directory);

  const hp = historyPath(directory);
  let data: { entries: HistoryEntry[] } = { entries: [] };

  try {
    const raw = await readFile(hp, 'utf-8');
    data = JSON.parse(raw);
    if (!Array.isArray(data.entries)) {
      data.entries = [];
    }
  } catch {
    data = { entries: [] };
  }

  const previous = data.entries.length > 0 ? data.entries[data.entries.length - 1] : null;

  const entry: HistoryEntry = {
    timestamp: report.timestamp || new Date().toISOString(),
    score: report.score,
    weightedScore: report.weightedScore,
    maxWeightedScore: report.maxWeightedScore,
    layers: report.layers.map(l => ({
      number: l.layer.number,
      name: l.layer.name,
      detected: l.detected,
      contentScore: l.contentScore,
    })),
    consistencyIssues: report.consistencyIssues?.length ?? 0,
    summary: '', // will be set below
  };

  entry.summary = generateSummary(entry, previous);

  data.entries.push(entry);
  await writeFile(hp, JSON.stringify(data, null, 2));

  return entry;
}

// ---------------------------------------------------------------------------
// Read
// ---------------------------------------------------------------------------

export async function getHistory(
  directory: string,
): Promise<ArchitectureHistory | null> {
  const hp = historyPath(directory);

  try {
    const raw = await readFile(hp, 'utf-8');
    const data = JSON.parse(raw);
    const entries: HistoryEntry[] = Array.isArray(data.entries) ? data.entries : [];

    if (entries.length === 0) return null;

    let peakScore = 0;
    let peakWeightedScore = 0;
    for (const e of entries) {
      if (e.score > peakScore) peakScore = e.score;
      if (e.weightedScore > peakWeightedScore) peakWeightedScore = e.weightedScore;
    }

    return {
      entries,
      firstScan: entries[0].timestamp,
      latestScan: entries[entries.length - 1].timestamp,
      peakScore,
      peakWeightedScore,
    };
  } catch {
    return null;
  }
}

export async function getLastScan(
  directory: string,
): Promise<HistoryEntry | null> {
  const history = await getHistory(directory);
  if (!history || history.entries.length === 0) return null;
  return history.entries[history.entries.length - 1];
}

// ---------------------------------------------------------------------------
// Diff
// ---------------------------------------------------------------------------

export function diffScans(before: HistoryEntry, after: HistoryEntry): ScanDiff {
  const layersGained: string[] = [];
  const layersLost: string[] = [];
  const layersImproved: { name: string; before: number; after: number }[] = [];
  const layersDegraded: { name: string; before: number; after: number }[] = [];

  for (const afterLayer of after.layers) {
    const beforeLayer = before.layers.find(l => l.number === afterLayer.number);
    if (!beforeLayer) continue;

    if (!beforeLayer.detected && afterLayer.detected) {
      layersGained.push(afterLayer.name);
    } else if (beforeLayer.detected && !afterLayer.detected) {
      layersLost.push(afterLayer.name);
    } else if (beforeLayer.detected && afterLayer.detected) {
      if (afterLayer.contentScore > beforeLayer.contentScore) {
        layersImproved.push({
          name: afterLayer.name,
          before: beforeLayer.contentScore,
          after: afterLayer.contentScore,
        });
      } else if (afterLayer.contentScore < beforeLayer.contentScore) {
        layersDegraded.push({
          name: afterLayer.name,
          before: beforeLayer.contentScore,
          after: afterLayer.contentScore,
        });
      }
    }
  }

  return {
    scoreChange: after.score - before.score,
    weightedChange: after.weightedScore - before.weightedScore,
    layersGained,
    layersLost,
    layersImproved,
    layersDegraded,
    consistencyChange: after.consistencyIssues - before.consistencyIssues,
  };
}
