// Library re-exports
export { LAYERS, colors, scoreColor, printBanner } from './core/index.js';
export { createDefaultConfig, readConfig, writeConfig } from './core/index.js';
export type {
  LayerDefinition,
  DetectionPattern,
  LayerResult,
  OnionReport,
  BadgeInfo,
  OnionConfig,
  ConsistencyIssue,
  ContentValidation,
  FrameworkDetection,
  WatchEvent,
} from './core/index.js';

export { scan, detectLayer, calculateScore, generateBadge } from './scanner/index.js';
export { formatTerminalReport, formatMarkdownReport, formatJsonReport } from './scanner/reporter.js';

export { buildProject, generateLayer, ALL_GENERATORS } from './generators/index.js';
export type { LayerGenerator, GeneratorContext, GeneratedFile } from './generators/types.js';

// v2 exports
export { checkConsistency } from './scanner/consistency.js';
export { validateLayerContent } from './scanner/content-validators.js';
export { getFrameworkPatterns } from './scanner/framework-patterns.js';
export { watchAndReport } from './scanner/watcher.js';
export { generateGoalMd } from './generators/goal.js';
export type { FrameworkPatterns } from './scanner/framework-patterns.js';

// v2.1 — Living Architecture System
export { showStatus } from './history/status.js';
export { getHistory, recordScan, initOnionDir, diffScans, getLastScan } from './history/tracker.js';
export type { HistoryEntry, ArchitectureHistory, ScanDiff } from './history/tracker.js';
export { generateArchitectureContext } from './generators/claude-integration.js';
export { installPreCommitHook, generatePreCommitHook } from './hooks/pre-commit.js';

// v2.2 — Living Operational Layer System
export { generateOperationalDoc } from './generators/operational-docs.js';
export { generateRoadmap } from './generators/roadmap.js';
export { generateAlerts } from './generators/alerts.js';
export type { Alert } from './generators/alerts.js';
