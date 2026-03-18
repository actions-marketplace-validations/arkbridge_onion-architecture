export { LAYERS } from './layers.js';
export { colors, scoreColor } from './colors.js';
export { printBanner } from './banner.js';
export {
  createDefaultConfig,
  readConfig,
  writeConfig,
} from './config.js';
export type {
  LayerDefinition,
  DetectionPattern,
  LayerResult,
  OnionReport,
  BadgeInfo,
  ConsistencyIssue,
  ContentValidation,
  FrameworkDetection,
  WatchEvent,
} from './types.js';
export type { OnionConfig } from './config.js';
