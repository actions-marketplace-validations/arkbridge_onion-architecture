import type { OnionConfig } from '../core/config.js';

export interface GeneratedFile {
  path: string;
  content: string;
  description: string;
}

export interface GeneratorContext {
  projectDir: string;
  projectName: string;
  config: OnionConfig;
  interviewData: Record<string, unknown>;
}

export interface LayerGenerator {
  name: string;
  number: number;
  interview(ctx: GeneratorContext): Promise<void>;
  generate(ctx: GeneratorContext): GeneratedFile[];
}
