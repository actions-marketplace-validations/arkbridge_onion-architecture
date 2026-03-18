import { LAYERS } from '../core/layers.js';
import { detectLayer } from './detectors.js';
import { calculateScore } from './scorer.js';
import { checkConsistency } from './consistency.js';
import type { OnionReport } from '../core/types.js';

export async function scan(directory: string): Promise<OnionReport> {
  // Phase 1: Detect all layers
  const results = await Promise.all(
    LAYERS.map(layer => detectLayer(layer, directory))
  );

  // Phase 2: Cross-layer consistency validation
  const consistencyIssues = await checkConsistency(results, directory);

  // Phase 3: Calculate weighted score with consistency issues
  const report = calculateScore(results, directory, consistencyIssues);

  return report;
}

export { detectLayer } from './detectors.js';
export { calculateScore, generateBadge, generateShareText } from './scorer.js';
export { formatTerminalReport, formatMarkdownReport, formatJsonReport } from './reporter.js';
export { checkConsistency } from './consistency.js';
