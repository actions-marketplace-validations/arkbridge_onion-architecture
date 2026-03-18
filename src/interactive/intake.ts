import { ask, selectValue } from './prompt.js';
import { colors } from '../core/colors.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ProjectContext {
  type: 'saas' | 'agency' | 'internal' | 'content' | 'support' | 'marketplace' | 'other';
  typeLabel: string;
  stack: 'node' | 'python' | 'both' | 'other';
  stackLabel: string;
  scale: 'solo' | 'small' | 'mid' | 'enterprise';
  scaleLabel: string;
  risk: 'low' | 'medium' | 'high' | 'critical';
  riskLabel: string;
  industry?: string;
}

// ---------------------------------------------------------------------------
// Label Maps
// ---------------------------------------------------------------------------

const TYPE_LABELS: Record<string, string> = {
  saas: 'SaaS product',
  agency: 'Agency / client services',
  internal: 'Internal tool',
  content: 'Content platform',
  support: 'Support system',
  marketplace: 'Marketplace',
  other: 'Custom project',
};

const STACK_LABELS: Record<string, string> = {
  node: 'JavaScript/TypeScript',
  python: 'Python',
  both: 'Mixed stack',
  other: 'Other stack',
};

const SCALE_LABELS: Record<string, string> = {
  solo: 'Solo founder',
  small: 'Small team (2-10)',
  mid: 'Mid-size (10-100)',
  enterprise: 'Enterprise (100+)',
};

const RISK_LABELS: Record<string, string> = {
  low: 'Internal only',
  medium: 'Client-facing',
  high: 'Handles money/PII',
  critical: 'Mission-critical',
};

// ---------------------------------------------------------------------------
// Intake Interview
// ---------------------------------------------------------------------------

export async function runIntake(): Promise<ProjectContext> {
  const c = colors;

  console.log('');
  console.log(c.bold('  Before we scan, a few quick questions.'));
  console.log(c.dim('  This helps me give you specific recommendations'));
  console.log(c.dim('  for your situation, not generic advice.'));
  console.log('');

  // Q1: What are you building?
  const typeChoice = await selectValue('What are you building?', [
    { label: 'SaaS product', value: 'saas' },
    { label: 'Agency / client services', value: 'agency' },
    { label: 'Internal tool / operations', value: 'internal' },
    { label: 'Content / media platform', value: 'content' },
    { label: 'Customer support system', value: 'support' },
    { label: 'Marketplace / platform', value: 'marketplace' },
    { label: 'Something else', value: 'other' },
  ]);

  // Q2: What's your primary stack?
  const stackChoice = await selectValue('Primary tech stack?', [
    { label: 'JavaScript / TypeScript (Node)', value: 'node' },
    { label: 'Python', value: 'python' },
    { label: 'Both / mixed', value: 'both' },
    { label: 'Other', value: 'other' },
  ]);

  // Q3: What's your scale?
  const scaleChoice = await selectValue('Team size?', [
    { label: 'Solo founder / 1 person', value: 'solo' },
    { label: 'Small team (2-10)', value: 'small' },
    { label: 'Mid-size (10-100)', value: 'mid' },
    { label: 'Enterprise (100+)', value: 'enterprise' },
  ]);

  // Q4: Risk profile
  const riskChoice = await selectValue('What does this system touch?', [
    { label: 'Internal only \u2014 no client/customer exposure', value: 'low' },
    { label: 'Client-facing content or communications', value: 'medium' },
    { label: 'Handles money, PII, or regulated data', value: 'high' },
    { label: 'Mission-critical \u2014 downtime or errors = immediate impact', value: 'critical' },
  ]);

  // Q5: Industry (optional, free text)
  const industry = await ask('Industry? (optional, press Enter to skip)', '');

  const context: ProjectContext = {
    type: typeChoice as ProjectContext['type'],
    typeLabel: TYPE_LABELS[typeChoice] || typeChoice,
    stack: stackChoice as ProjectContext['stack'],
    stackLabel: STACK_LABELS[stackChoice] || stackChoice,
    scale: scaleChoice as ProjectContext['scale'],
    scaleLabel: SCALE_LABELS[scaleChoice] || scaleChoice,
    risk: riskChoice as ProjectContext['risk'],
    riskLabel: RISK_LABELS[riskChoice] || riskChoice,
    industry: industry || undefined,
  };

  console.log('');
  console.log(c.dim('  Got it. Tailoring the diagnostic to your setup.'));
  console.log('');

  return context;
}

// ---------------------------------------------------------------------------
// Context Persistence
// ---------------------------------------------------------------------------

export async function loadContext(directory: string): Promise<ProjectContext | null> {
  try {
    const { readFile } = await import('node:fs/promises');
    const { join } = await import('node:path');
    const raw = await readFile(join(directory, '.onion', 'context.json'), 'utf-8');
    return JSON.parse(raw) as ProjectContext;
  } catch {
    return null;
  }
}

export async function saveContext(directory: string, context: ProjectContext): Promise<void> {
  const { mkdir, writeFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  await mkdir(join(directory, '.onion'), { recursive: true });
  await writeFile(join(directory, '.onion', 'context.json'), JSON.stringify(context, null, 2));
}
