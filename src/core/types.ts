export interface LayerDefinition {
  number: number;
  name: string;
  slug: string;
  description: string;
  whyCritical: string;
  gapAnalysis: string;
  detectionPatterns: DetectionPattern[];
  weight: number; // Base weight for scoring. Model=2.0, default=1.0
}

export interface DetectionPattern {
  type: 'file' | 'directory' | 'glob' | 'content';
  pattern: string;
  contentPattern?: string;
  description: string;
  minEntries?: number;
}

export interface LayerResult {
  layer: LayerDefinition;
  detected: boolean;
  evidence: string[];
  contentScore: number;        // 0-100, quality of detected content
  weightedScore: number;       // detected ? weight * (contentScore/100) : 0
  consistencyIssues: ConsistencyIssue[];
}

export interface OnionReport {
  directory: string;
  timestamp: string;
  score: number;               // Raw count of detected layers (backward compat)
  totalLayers: number;
  layers: LayerResult[];
  badge: BadgeInfo;
  shareText: string;
  weightedScore: number;       // Sum of all weighted scores
  maxWeightedScore: number;    // Sum of all possible weights (with dynamic adjustments)
  consistencyIssues: ConsistencyIssue[];  // Aggregate cross-layer issues
}

export interface BadgeInfo {
  score: number;
  color: string;
  label: string;
  url: string;
}

export interface ConsistencyIssue {
  severity: 'error' | 'warning';
  sourceLayer: number;
  targetLayer: number;
  message: string;
  fix: string;
}

export interface ContentValidation {
  isSubstantive: boolean;
  score: number;              // 0-100
  reasons: string[];
}

export interface FrameworkDetection {
  framework: string;          // 'langchain' | 'crewai' | 'autogen' | 'openai-assistants' | 'semantic-kernel'
  version?: string;
  evidence: string[];
}

export interface WatchEvent {
  type: 'change' | 'add' | 'remove';
  path: string;
  layer?: number;
}
