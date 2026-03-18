import { ask, select, heading } from '../interactive/prompt.js';
import type { LayerGenerator, GeneratedFile, GeneratorContext } from './types.js';

export const contextGenerator: LayerGenerator = {
  name: 'Context',
  number: 2,

  async interview(ctx) {
    heading('Layer 2: Context — Your business knowledge');

    const companyName = await ask('Company or project name?', ctx.projectName);
    ctx.config.layers.context.companyName = companyName;

    const industry = await select('What industry?', [
      'Agency / Services',
      'SaaS / Software',
      'E-commerce / Retail',
      'Finance / Fintech',
      'Healthcare / Biotech',
      'Education',
      'Content / Media',
      'Real Estate',
      'Legal',
      'Other',
    ], 0);
    ctx.config.layers.context.industry = industry;

    const description = await ask('What does this AI system do?');
    ctx.config.layers.context.description = description;

    const audience = await ask('Who are the end users?');
    ctx.config.layers.context.audience = audience;

    const tone = await select('Communication tone?', [
      'Professional',
      'Casual',
      'Technical',
      'Friendly but authoritative',
      'Direct and concise',
    ], 0);
    ctx.config.layers.context.tone = tone;

    const rulesInput = await ask('Any hard rules? (comma-separated, or leave blank)');
    if (rulesInput) {
      ctx.config.layers.context.rules = rulesInput.split(',').map(r => r.trim()).filter(Boolean);
    }
  },

  generate(ctx): GeneratedFile[] {
    const c = ctx.config.layers.context;
    const files: GeneratedFile[] = [];

    const rulesBlock = c.rules.length > 0
      ? c.rules.map(r => `- ${r}`).join('\n')
      : '- [Add your specific rules here]';

    files.push({
      path: 'CLAUDE.md',
      description: 'AI system instructions',
      content: `# ${c.companyName}

## What This System Does

${c.description || '[Describe what the AI system does]'}

## Industry

${c.industry}

## Who Uses This

${c.audience || '[Describe your end users]'}

## Communication Style

**Tone:** ${c.tone}

Write all outputs in a ${c.tone.toLowerCase()} tone. Match the vocabulary and communication patterns of ${c.industry.toLowerCase()} professionals.

## Rules

${rulesBlock}

## Key Context

### Company Background
${c.companyName} operates in the ${c.industry.toLowerCase()} space. All AI outputs should reflect this domain expertise.

### Quality Standards
- Every output must be actionable, not generic
- Reference specific ${c.industry.toLowerCase()} terminology where appropriate
- When uncertain, flag for human review rather than guessing
- Never fabricate data, statistics, or references

### What Good Output Looks Like
- Specific to our business, not generic advice
- Uses our terminology and frameworks
- Considers our audience's experience level
- Includes concrete next steps when applicable

## Reference Documents

See \`context/\` for additional knowledge base files.
`,
    });

    files.push({
      path: 'context/company-profile.md',
      description: 'Company profile reference',
      content: `# ${c.companyName} — Company Profile

## Overview
${c.description || '[Add company overview]'}

## Industry
${c.industry}

## Target Audience
${c.audience || '[Describe target audience]'}

## Key Differentiators
- [What makes you different from competitors]
- [Your unique approach or methodology]
- [Your track record or credentials]

## Products / Services
- [List your main offerings]

## Terminology
| Term | Definition |
|------|-----------|
| [Add industry-specific terms the AI should know] | |

## Clients / Segments
- [Describe your client segments]
- [Common client needs]
- [Typical engagement patterns]
`,
    });

    files.push({
      path: 'context/README.md',
      description: 'Context layer guide',
      content: `# Context Layer

This directory contains the institutional knowledge that makes your AI system specific to your business.

## Files

- \`company-profile.md\` — Company background, audience, and positioning
- \`../CLAUDE.md\` — Primary AI system instructions

## Adding Context

The more context you provide, the better your AI performs. Add files for:

- **Client profiles** — Individual client preferences and history
- **Process docs** — How your team does specific tasks
- **Style guides** — Brand voice, formatting rules
- **Past examples** — Good outputs to use as reference
- **Domain knowledge** — Industry-specific frameworks and terminology
`,
    });

    return files;
  },
};
