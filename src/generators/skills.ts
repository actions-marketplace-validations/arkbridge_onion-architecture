import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { ask, confirm, multiSelect, heading } from '../interactive/prompt.js';
import type { LayerGenerator, GeneratedFile, GeneratorContext } from './types.js';

const SKILL_DOMAINS = [
  'Content Writing',
  'Data Analysis',
  'Customer Support',
  'Sales / Outreach',
  'Code Generation',
  'Research',
  'Reporting',
  'Email / Communications',
  'Social Media',
  'SEO',
  'Project Management',
  'Legal / Compliance',
];

interface SkillExpertise {
  domain: string;
  steps: string[];
  qualityMarkers: string;
  commonMistakes: string;
  escalationRules: string;
  hardRules: string;
}

async function findExistingSkills(dir: string): Promise<{ path: string; content: string; name: string }[]> {
  const found: { path: string; content: string; name: string }[] = [];
  const skillDirs = [
    join(dir, 'skills'),
    join(dir, '.claude', 'skills'),
    join(dir, 'prompts'),
  ];

  for (const skillDir of skillDirs) {
    try {
      const s = await stat(skillDir);
      if (!s.isDirectory()) continue;
      const entries = await readdir(skillDir);
      for (const entry of entries) {
        if (entry.startsWith('.') || entry === 'README.md') continue;
        const filePath = join(skillDir, entry);
        try {
          const content = await readFile(filePath, 'utf-8');
          found.push({ path: filePath, content, name: entry.replace(/\.[^.]+$/, '') });
        } catch {
          // Not readable
        }
      }
    } catch {
      // Directory doesn't exist
    }
  }
  return found;
}

function auditSkill(name: string, content: string): { score: number; issues: string[]; suggestions: string[] } {
  const issues: string[] = [];
  const suggestions: string[] = [];
  let score = 100;

  // Check minimum length
  if (content.length < 200) {
    issues.push('Too short — a production skill needs detailed instructions');
    score -= 30;
  }

  // Check for placeholder text
  const placeholders = ['[Add', '[TODO', '[Your', '[Insert', '[Describe', '[Fill'];
  for (const p of placeholders) {
    if (content.includes(p)) {
      issues.push(`Contains placeholder text: "${p}..." — fill in with real content`);
      score -= 10;
    }
  }

  // Check for decision framework
  if (!content.toLowerCase().includes('decision') && !content.toLowerCase().includes('when to') && !content.toLowerCase().includes('if ') && !content.toLowerCase().includes('framework')) {
    issues.push('Missing decision framework — how should the AI decide between different approaches?');
    suggestions.push('Add a "Decision Framework" section with rules for common judgment calls');
    score -= 15;
  }

  // Check for quality standards
  if (!content.toLowerCase().includes('quality') && !content.toLowerCase().includes('standard') && !content.toLowerCase().includes('checklist') && !content.toLowerCase().includes('criteria')) {
    issues.push('Missing quality standards — what does "good enough" look like?');
    suggestions.push('Add a "Quality Standards" checklist that defines minimum acceptable output');
    score -= 15;
  }

  // Check for edge cases
  if (!content.toLowerCase().includes('edge case') && !content.toLowerCase().includes('exception') && !content.toLowerCase().includes('when ') && !content.toLowerCase().includes('escalat')) {
    issues.push('Missing edge case handling — what happens when things don\'t fit the normal flow?');
    suggestions.push('Add an "Edge Cases" section covering unusual inputs and escalation rules');
    score -= 15;
  }

  // Check for examples
  if (!content.toLowerCase().includes('example') && !content.toLowerCase().includes('sample') && !content.toLowerCase().includes('template')) {
    suggestions.push('Add examples of good vs bad output so the AI knows what you\'re aiming for');
    score -= 5;
  }

  // Check for specificity (no generic buzzwords without substance)
  const genericPhrases = ['best practices', 'industry standard', 'high quality', 'ensure quality', 'optimize for'];
  let genericCount = 0;
  for (const phrase of genericPhrases) {
    if (content.toLowerCase().includes(phrase)) genericCount++;
  }
  if (genericCount >= 3) {
    issues.push('Too generic — uses vague phrases like "best practices" without defining what that means for YOUR business');
    suggestions.push('Replace generic phrases with specific criteria: instead of "high quality," say exactly what makes it good');
    score -= 10;
  }

  return { score: Math.max(0, score), issues, suggestions };
}

function buildSkillFromExpertise(expertise: SkillExpertise, ctx: GeneratorContext): string {
  const company = ctx.config.layers.context.companyName;
  const industry = ctx.config.layers.context.industry;

  const stepsBlock = expertise.steps.length > 0
    ? expertise.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')
    : '1. [Defined during interview]';

  return `# ${expertise.domain}

## Purpose

Handle ${expertise.domain.toLowerCase()} for ${company} (${industry}).

## Process

${stepsBlock}

## Quality Standards

${expertise.qualityMarkers || 'Define what "good" looks like for this domain.'}

**Checklist before delivering:**
- [ ] Follows the process steps above
- [ ] Meets the quality markers
- [ ] Avoids the common mistakes listed below
- [ ] Specific to ${company}, not generic
- [ ] Actionable — recipient knows what to do next

## Common Mistakes to Avoid

${expertise.commonMistakes || 'Document the mistakes that happen most often.'}

## Decision Framework

| Situation | Action |
|-----------|--------|
| Clear request, sufficient context | Execute using the process above |
| Ambiguous request | Ask ONE clarifying question, then execute |
| Missing critical information | List what's needed before proceeding |
| Conflicts with company rules | Follow the rules, explain why |
| Outside this skill's scope | Escalate (see below) |

## Escalation Rules

${expertise.escalationRules || 'Define when the AI should hand off to a human.'}

## Hard Rules

${expertise.hardRules || 'Any non-negotiable constraints for this domain.'}

## Examples

### What Good Output Looks Like
[Add 1-2 examples of excellent work in this domain]

### What Bad Output Looks Like
[Add 1-2 examples of common failures to avoid]
`;
}

export const skillsGenerator: LayerGenerator = {
  name: 'Skills',
  number: 3,

  async interview(ctx) {
    heading('Layer 3: Skills — Your encoded expertise');

    // Step 1: Check for existing skills
    const hasExisting = await confirm('Do you have existing skill files, prompts, or process docs?', false);

    if (hasExisting) {
      const skillPath = await ask('Where are they? (directory path)', './skills');
      const existing = await findExistingSkills(join(ctx.projectDir, '..', skillPath));

      if (existing.length > 0) {
        console.log(`\n  Found ${existing.length} existing skill file${existing.length > 1 ? 's' : ''}. Auditing quality...\n`);

        for (const skill of existing) {
          const audit = auditSkill(skill.name, skill.content);
          const scoreColor = audit.score >= 80 ? '\x1b[32m' : audit.score >= 50 ? '\x1b[33m' : '\x1b[31m';

          console.log(`  ${scoreColor}${skill.name}\x1b[0m — ${audit.score}/100`);

          if (audit.issues.length > 0) {
            for (const issue of audit.issues) {
              console.log(`    \x1b[31m✗\x1b[0m ${issue}`);
            }
          }
          if (audit.suggestions.length > 0) {
            for (const suggestion of audit.suggestions) {
              console.log(`    \x1b[33m→\x1b[0m ${suggestion}`);
            }
          }
          if (audit.score >= 80) {
            console.log('    \x1b[32m✓ Production ready\x1b[0m');
          }
          console.log('');
        }
      } else {
        console.log('\n  No skill files found at that path.\n');
      }
    }

    // Step 2: Build skills from expertise
    const domains = await multiSelect(
      'What domains does your AI work in?',
      SKILL_DOMAINS,
      [0, 1, 7],
    );
    ctx.config.layers.skills.domains = domains;

    const expertiseList: SkillExpertise[] = [];

    const buildFromExpertise = await confirm(
      'Want to build skills from your expertise? (I\'ll walk you through each domain)',
      true,
    );

    if (buildFromExpertise) {
      for (const domain of domains) {
        console.log(`\n  \x1b[1mBuilding skill: ${domain}\x1b[0m\n`);

        const steps: string[] = [];
        console.log('  Walk me through your process. What are the steps? (empty line to finish)');
        let stepNum = 1;
        while (true) {
          const step = await ask(`  Step ${stepNum}`);
          if (!step) break;
          steps.push(step);
          stepNum++;
        }

        const qualityMarkers = await ask('  What makes the difference between good and bad output in this domain?');
        const commonMistakes = await ask('  What are the most common mistakes?');
        const escalationRules = await ask('  When should the AI hand off to a human instead of handling it?');
        const hardRules = await ask('  Any hard rules or non-negotiables? (leave blank if none)');

        expertiseList.push({
          domain,
          steps,
          qualityMarkers,
          commonMistakes,
          escalationRules,
          hardRules,
        });
      }
    }

    // Store expertise for generation phase
    ctx.interviewData['skillExpertise'] = expertiseList;

    // SkillStack as last resort, not first option
    if (domains.length > expertiseList.length) {
      const remainingDomains = domains.filter(d => !expertiseList.find(e => e.domain === d));
      if (remainingDomains.length > 0) {
        console.log(`\n  \x1b[90mFor domains where you don't have in-house expertise yet (${remainingDomains.join(', ')}),`);
        console.log('  you can find pre-built production skills at https://skillstack.me\x1b[0m\n');
        ctx.config.layers.skills.marketplace = true;
      }
    } else {
      ctx.config.layers.skills.marketplace = false;
    }
  },

  generate(ctx): GeneratedFile[] {
    const s = ctx.config.layers.skills;
    const expertiseList = (ctx.interviewData['skillExpertise'] as SkillExpertise[]) || [];
    const files: GeneratedFile[] = [];

    files.push({
      path: 'skills/README.md',
      description: 'Skills layer guide',
      content: `# Skills Layer

Packaged capabilities that encode YOUR domain expertise into repeatable, deployable units.

## Active Skills

${s.domains.map(d => {
  const slug = d.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const hasExpertise = expertiseList.find(e => e.domain === d);
  return `- **${d}** — \`skills/${slug}.md\`${hasExpertise ? ' (built from your expertise)' : ' (template — needs your input)'}`;
}).join('\n')}

## Skill Quality Standard

A production-ready skill MUST have:
- [ ] Specific process steps (not generic instructions)
- [ ] Quality standards with measurable criteria
- [ ] Decision framework for judgment calls
- [ ] Edge case handling and escalation rules
- [ ] Examples of good and bad output
- [ ] Business-specific terminology and context

Run \`npx onion-check\` to audit your skills.

## Building Better Skills

The best skills come from encoding what your best person does:
1. Shadow the process — document every decision point
2. Capture the "why" — not just steps, but reasoning
3. Include the exceptions — edge cases are where expertise lives
4. Define "done" — what does the output look like when it's right?
5. Test with real work — run the skill on actual tasks and refine
`,
    });

    // Generate skill files
    for (const domain of s.domains) {
      const slug = domain.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const expertise = expertiseList.find(e => e.domain === domain);

      if (expertise) {
        // Built from user's actual expertise
        files.push({
          path: `skills/${slug}.md`,
          description: `${domain} skill (from your expertise)`,
          content: buildSkillFromExpertise(expertise, ctx),
        });
      } else {
        // Template that needs filling — clearly marked
        files.push({
          path: `skills/${slug}.md`,
          description: `${domain} skill (template — needs your input)`,
          content: buildSkillFromExpertise({
            domain,
            steps: [],
            qualityMarkers: '',
            commonMistakes: '',
            escalationRules: '',
            hardRules: '',
          }, ctx),
        });
      }
    }

    return files;
  },
};
