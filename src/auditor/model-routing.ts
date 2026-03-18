import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { colors } from '../core/colors.js';

export interface ModelRecommendation {
  skillName: string;
  currentComplexity: 'simple' | 'moderate' | 'complex' | 'unknown';
  recommendedTier: string;
  reasoning: string;
  costImpact: string;
}

interface SkillAnalysis {
  name: string;
  hasDecisionFramework: boolean;
  hasMultiStep: boolean;
  hasCreativeOutput: boolean;
  hasDataAnalysis: boolean;
  hasSimpleClassification: boolean;
  hasTemplating: boolean;
  complexity: 'simple' | 'moderate' | 'complex' | 'unknown';
}

function analyzeSkillContent(name: string, content: string): SkillAnalysis {
  const lower = content.toLowerCase();

  const hasDecisionFramework = lower.includes('decision') || lower.includes('judgment') || lower.includes('framework') || lower.includes('evaluate');
  const hasMultiStep = (lower.match(/step \d|phase \d|\d\./g) || []).length >= 3;
  const hasCreativeOutput = lower.includes('write') || lower.includes('draft') || lower.includes('create') || lower.includes('design') || lower.includes('content');
  const hasDataAnalysis = lower.includes('analy') || lower.includes('data') || lower.includes('metric') || lower.includes('report') || lower.includes('calculate');
  const hasSimpleClassification = lower.includes('classif') || lower.includes('categoriz') || lower.includes('triage') || lower.includes('route') || lower.includes('sort');
  const hasTemplating = lower.includes('template') || lower.includes('fill in') || lower.includes('format') || lower.includes('standard');

  let complexity: 'simple' | 'moderate' | 'complex' | 'unknown' = 'unknown';

  const complexSignals = [hasDecisionFramework, hasMultiStep, hasCreativeOutput && hasDataAnalysis].filter(Boolean).length;
  const simpleSignals = [hasSimpleClassification, hasTemplating, !hasDecisionFramework && !hasMultiStep].filter(Boolean).length;

  if (complexSignals >= 2) complexity = 'complex';
  else if (simpleSignals >= 2) complexity = 'simple';
  else if (hasCreativeOutput || hasDataAnalysis) complexity = 'moderate';
  else complexity = 'moderate';

  return { name, hasDecisionFramework, hasMultiStep, hasCreativeOutput, hasDataAnalysis, hasSimpleClassification, hasTemplating, complexity };
}

function getRecommendation(analysis: SkillAnalysis): ModelRecommendation {
  switch (analysis.complexity) {
    case 'simple':
      return {
        skillName: analysis.name,
        currentComplexity: 'simple',
        recommendedTier: 'Fast/Cheap (Haiku, GPT-4o-mini, Flash)',
        reasoning: analysis.hasSimpleClassification
          ? 'Classification and routing tasks don\'t need deep reasoning — a fast model handles this at 90%+ lower cost'
          : 'Template-based output with minimal judgment calls — a fast model produces equivalent quality',
        costImpact: '~90% cost reduction vs top-tier model',
      };

    case 'moderate':
      return {
        skillName: analysis.name,
        currentComplexity: 'moderate',
        recommendedTier: 'Balanced (Sonnet, GPT-4o, Gemini Pro)',
        reasoning: analysis.hasCreativeOutput
          ? 'Creative output needs good language ability but not maximum reasoning — mid-tier gives the best quality/cost ratio'
          : 'Structured analysis with some judgment calls — mid-tier handles this well',
        costImpact: '~50-70% cost reduction vs top-tier model',
      };

    case 'complex':
      return {
        skillName: analysis.name,
        currentComplexity: 'complex',
        recommendedTier: 'Top-tier (Opus, o3, Gemini Ultra)',
        reasoning: analysis.hasDecisionFramework && analysis.hasMultiStep
          ? 'Multi-step process with judgment calls at each stage — needs maximum reasoning to maintain quality'
          : 'Complex decision-making where errors compound — worth paying for the best model',
        costImpact: 'Keep on top-tier — quality drop from cheaper models costs more than the savings',
      };

    default:
      return {
        skillName: analysis.name,
        currentComplexity: 'unknown',
        recommendedTier: 'Balanced (Sonnet, GPT-4o, Gemini Pro)',
        reasoning: 'Couldn\'t determine complexity from the skill definition — start with mid-tier and adjust based on output quality',
        costImpact: 'Monitor quality at mid-tier, upgrade to top-tier if needed',
      };
  }
}

export async function analyzeModelRouting(dir: string): Promise<ModelRecommendation[]> {
  const recommendations: ModelRecommendation[] = [];

  // Scan skills directory
  const skillDirs = [join(dir, 'skills'), join(dir, '.claude', 'skills')];

  for (const skillDir of skillDirs) {
    try {
      const entries = await readdir(skillDir);
      for (const entry of entries) {
        if (entry === 'README.md' || entry.startsWith('.')) continue;
        try {
          const content = await readFile(join(skillDir, entry), 'utf-8');
          const analysis = analyzeSkillContent(entry.replace(/\.[^.]+$/, ''), content);
          recommendations.push(getRecommendation(analysis));
        } catch {
          // Can't read file
        }
      }
    } catch {
      // Directory doesn't exist
    }
  }

  // Scan agents directory
  try {
    const agents = await readdir(join(dir, 'agents'));
    for (const agent of agents) {
      if (agent.startsWith('.')) continue;
      try {
        const readme = await readFile(join(dir, 'agents', agent, 'README.md'), 'utf-8');
        const analysis = analyzeSkillContent(`agent:${agent}`, readme);
        recommendations.push(getRecommendation(analysis));
      } catch {
        // No README for this agent
      }
    }
  } catch {
    // No agents directory
  }

  return recommendations;
}

export function formatModelRouting(recommendations: ModelRecommendation[]): string {
  if (recommendations.length === 0) return '';

  const c = colors;
  const lines: string[] = [];

  lines.push('');
  lines.push(c.bold('  MODEL ROUTING RECOMMENDATIONS'));
  lines.push(c.dim('  ' + '\u2500'.repeat(40)));
  lines.push('');

  const grouped = {
    simple: recommendations.filter(r => r.currentComplexity === 'simple'),
    moderate: recommendations.filter(r => r.currentComplexity === 'moderate'),
    complex: recommendations.filter(r => r.currentComplexity === 'complex'),
    unknown: recommendations.filter(r => r.currentComplexity === 'unknown'),
  };

  if (grouped.simple.length > 0) {
    lines.push(c.green('  \u25BC DOWNGRADE — save money, same quality'));
    for (const r of grouped.simple) {
      lines.push(`    ${c.white(r.skillName)} ${c.dim('\u2192')} ${c.green(r.recommendedTier)}`);
      lines.push(c.dim(`      ${r.reasoning}`));
      lines.push(c.green(`      ${r.costImpact}`));
    }
    lines.push('');
  }

  if (grouped.moderate.length > 0) {
    lines.push(c.cyan('  \u25CF BALANCED — good quality/cost ratio'));
    for (const r of grouped.moderate) {
      lines.push(`    ${c.white(r.skillName)} ${c.dim('\u2192')} ${c.cyan(r.recommendedTier)}`);
      lines.push(c.dim(`      ${r.reasoning}`));
    }
    lines.push('');
  }

  if (grouped.complex.length > 0) {
    lines.push(c.yellow('  \u25B2 KEEP TOP-TIER — complexity requires it'));
    for (const r of grouped.complex) {
      lines.push(`    ${c.white(r.skillName)} ${c.dim('\u2192')} ${c.yellow(r.recommendedTier)}`);
      lines.push(c.dim(`      ${r.reasoning}`));
    }
    lines.push('');
  }

  const downgradeCount = grouped.simple.length + grouped.moderate.length;
  if (downgradeCount > 0) {
    lines.push(c.dim('  ' + '\u2500'.repeat(40)));
    lines.push(`  ${c.bold('Potential savings:')} ${c.green(`${downgradeCount} of ${recommendations.length} functions`)} could run on cheaper models.`);
    lines.push('');
  }

  return lines.join('\n');
}
