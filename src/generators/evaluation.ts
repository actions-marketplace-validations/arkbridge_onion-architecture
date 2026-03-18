import { multiSelect, select, ask, confirm, heading } from '../interactive/prompt.js';
import type { LayerGenerator, GeneratedFile, GeneratorContext } from './types.js';

export const evaluationGenerator: LayerGenerator = {
  name: 'Evaluation',
  number: 8,

  async interview(ctx) {
    heading('Layer 8: Evaluation — Catching drift before it compounds');

    const metrics = await multiSelect(
      'What quality metrics matter most?',
      [
        'Accuracy (factual correctness)',
        'Relevance (on-topic, useful)',
        'Tone consistency',
        'Response speed',
        'Cost per task',
        'Client satisfaction',
        'Escalation rate',
        'Task completion rate',
      ],
      [0, 1, 4],
    );
    ctx.config.layers.evaluation.metrics = metrics.map(m => m.split('(')[0].trim().toLowerCase());

    const frequency = await select('How often should benchmarks run?', [
      'Daily',
      'Weekly',
      'Bi-weekly',
      'Monthly',
    ], 1);
    ctx.config.layers.evaluation.benchmarkFrequency = frequency.toLowerCase();

    const auditPct = await ask('What percentage of outputs should be human-reviewed?', '5');
    ctx.config.layers.evaluation.auditPercentage = Math.max(1, Math.min(100, parseInt(auditPct) || 5));

    const feedback = await select('How will feedback be collected?', [
      'In-app rating (thumbs up/down)',
      'Review queue (manual sampling)',
      'Client surveys',
      'Automated quality scoring',
    ], 1);
    ctx.config.layers.evaluation.feedbackMethod = feedback.split('(')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const costTracking = await confirm('Track cost per task?', true);
    ctx.config.layers.evaluation.costTracking = costTracking;

    const driftDetection = await confirm('Enable drift detection (alert when quality changes)?', true);
    ctx.config.layers.evaluation.driftDetection = driftDetection;
  },

  generate(ctx): GeneratedFile[] {
    const e = ctx.config.layers.evaluation;
    const company = ctx.config.layers.context.companyName;
    const files: GeneratedFile[] = [];

    // Quality rubric
    files.push({
      path: 'evaluation/quality-rubric.md',
      description: 'Output quality scoring rubric',
      content: `# ${company} — Quality Rubric

## Scoring Scale

| Score | Label | Definition |
|-------|-------|-----------|
| 5 | Excellent | Could go to a client as-is. No changes needed. |
| 4 | Good | Minor tweaks needed. Substance is solid. |
| 3 | Acceptable | Usable but needs meaningful edits. |
| 2 | Below Standard | Major issues. Significant rework required. |
| 1 | Unacceptable | Fundamentally wrong. Restart from scratch. |

## Evaluation Criteria

${e.metrics.map(m => {
  switch (m) {
    case 'accuracy': return `### Accuracy
- Are all facts correct and verifiable?
- Are any claims unsupported or fabricated?
- Are numbers, dates, and references accurate?`;
    case 'relevance': return `### Relevance
- Does the output address what was actually asked?
- Is every section useful to the recipient?
- Is there filler content that adds no value?`;
    case 'tone consistency': return `### Tone Consistency
- Does it match the company's communication style?
- Is the formality level appropriate for the audience?
- Are there jarring tone shifts within the output?`;
    case 'response speed': return `### Response Speed
- Was the output delivered within acceptable time?
- Did complexity match the time taken?
- Could it have been faster without quality loss?`;
    case 'cost per task': return `### Cost Efficiency
- Was the token usage proportional to output value?
- Were expensive models used only when necessary?
- Could cheaper routing have achieved the same result?`;
    case 'client satisfaction': return `### Client Satisfaction
- Would the client be satisfied receiving this?
- Does it demonstrate understanding of their needs?
- Would they trust this system based on this output?`;
    case 'escalation rate': return `### Escalation Rate
- Was escalation necessary? Was it done appropriately?
- Were there missed escalations (should have but didn't)?
- Were there unnecessary escalations (could have handled)?`;
    case 'task completion rate': return `### Task Completion
- Was the full task completed, not just part of it?
- Are there loose ends or missing deliverables?
- Did it require follow-up that shouldn't have been needed?`;
    default: return `### ${m}\n- [Define scoring criteria]`;
  }
}).join('\n\n')}

## Benchmark Schedule

**Frequency:** ${e.benchmarkFrequency}
**Sample size:** ${e.auditPercentage}% of outputs
**Method:** ${e.feedbackMethod}

## Process

1. Select random sample of outputs from the period
2. Score each output against this rubric
3. Calculate average scores per metric
4. Compare against previous period
5. Flag any metric that dropped > 10%
6. Investigate root cause of any decline
7. Update context/skills if drift detected
`,
    });

    // Metrics config
    files.push({
      path: 'evaluation/metrics.json',
      description: 'Metrics tracking configuration',
      content: JSON.stringify({
        metrics: e.metrics.map(m => ({
          name: m,
          target: 4.0,
          alertThreshold: 3.5,
          weight: 1.0,
        })),
        schedule: {
          benchmarkFrequency: e.benchmarkFrequency,
          auditPercentage: e.auditPercentage,
        },
        feedback: {
          method: e.feedbackMethod,
          enabled: true,
        },
        tracking: {
          costPerTask: e.costTracking,
          driftDetection: e.driftDetection,
          driftAlertThreshold: 0.1,
        },
      }, null, 2) + '\n',
    });

    // Evaluation README
    files.push({
      path: 'evaluation/README.md',
      description: 'Evaluation layer guide',
      content: `# Evaluation Layer

Output quality monitoring, benchmarks, and feedback loops that catch drift before it compounds.

## Key Principle

AI systems don't fail loudly. They erode silently. The evaluation layer is how you detect erosion before your clients do.

## Components

### Quality Rubric (\`quality-rubric.md\`)
Scoring criteria for human review of AI outputs. Every metric has a 1-5 scale with clear definitions.

### Metrics Configuration (\`metrics.json\`)
Automated tracking setup. Defines what to measure, alert thresholds, and schedule.

## Current Configuration

- **Metrics tracked:** ${e.metrics.join(', ')}
- **Benchmark frequency:** ${e.benchmarkFrequency}
- **Audit percentage:** ${e.auditPercentage}% of outputs
- **Feedback method:** ${e.feedbackMethod}
- **Cost tracking:** ${e.costTracking ? 'Enabled' : 'Disabled'}
- **Drift detection:** ${e.driftDetection ? 'Enabled' : 'Disabled'}

## Drift Detection

${e.driftDetection ? `When a metric drops more than 10% from its baseline:

1. Alert is triggered
2. Review recent context/skill changes
3. Check if external factors changed (API updates, data schema changes)
4. Update context or skills to compensate
5. Re-benchmark to confirm fix` : 'Drift detection is currently disabled. Enable in metrics.json.'}

## Adding Metrics

1. Define the metric in \`metrics.json\`
2. Add scoring criteria to \`quality-rubric.md\`
3. Set target score and alert threshold
4. Include in next benchmark cycle
`,
    });

    // Sample audit template
    files.push({
      path: 'evaluation/sample-audit-template.md',
      description: 'Template for conducting quality audits',
      content: `# Quality Audit — [Date]

## Audit Details

- **Period:** [Start date] to [End date]
- **Sample size:** [N] outputs (${e.auditPercentage}% of total)
- **Reviewer:** [Name]

## Scores

| Output ID | ${e.metrics.map(m => m.charAt(0).toUpperCase() + m.slice(1)).join(' | ')} | Overall |
|-----------|${e.metrics.map(() => '---').join('|')}|---------|
| [ID] | ${e.metrics.map(() => '[1-5]').join(' | ')} | [avg] |

## Summary

- **Average overall score:** [X.X] / 5.0
- **Previous period:** [X.X] / 5.0
- **Trend:** [Improving / Stable / Declining]

## Issues Found

1. [Describe any quality issues]

## Actions Taken

1. [What was done to address issues]

## Recommendations

1. [Changes to context, skills, or configuration]
`,
    });

    return files;
  },
};
