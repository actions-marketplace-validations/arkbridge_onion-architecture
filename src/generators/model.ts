import { ask, select, heading } from '../interactive/prompt.js';
import type { LayerGenerator, GeneratedFile, GeneratorContext } from './types.js';

const PROVIDERS: Record<string, { models: string[]; envVar: string }> = {
  Anthropic: { models: ['claude-sonnet-4-20250514', 'claude-opus-4-20250514', 'claude-haiku-4-5-20251001'], envVar: 'ANTHROPIC_API_KEY' },
  OpenAI: { models: ['gpt-4o', 'gpt-4o-mini', 'o3-mini'], envVar: 'OPENAI_API_KEY' },
  Google: { models: ['gemini-2.0-flash', 'gemini-2.0-pro'], envVar: 'GOOGLE_API_KEY' },
};

export const modelGenerator: LayerGenerator = {
  name: 'Model',
  number: 1,

  async interview(ctx) {
    heading('Layer 1: Model — The engine powering your system');

    const provider = await select('Which AI provider?', Object.keys(PROVIDERS), 0);
    const providerConfig = PROVIDERS[provider] || PROVIDERS['Anthropic'];
    ctx.config.layers.model.provider = provider.toLowerCase();
    ctx.config.layers.model.envVar = providerConfig.envVar;

    const model = await select('Primary model?', providerConfig.models, 0);
    ctx.config.layers.model.primary = model;

    const fallback = await ask('Fallback model? (leave blank for none)');
    if (fallback) ctx.config.layers.model.fallback = fallback;

    const tokens = await ask('Max tokens per request?', '4096');
    ctx.config.layers.model.maxTokens = parseInt(tokens) || 4096;
  },

  generate(ctx): GeneratedFile[] {
    const m = ctx.config.layers.model;
    const files: GeneratedFile[] = [];

    files.push({
      path: '.env.example',
      description: 'Environment variables template',
      content: `# Layer 1: Model Configuration
# Copy this to .env and fill in your API key

${m.envVar}=your-api-key-here

# Model Selection
AI_PROVIDER=${m.provider}
AI_MODEL=${m.primary}
${m.fallback ? `AI_FALLBACK_MODEL=${m.fallback}` : '# AI_FALLBACK_MODEL='}
AI_MAX_TOKENS=${m.maxTokens}
`,
    });

    files.push({
      path: 'model.config.json',
      description: 'Model configuration',
      content: JSON.stringify({
        provider: m.provider,
        models: {
          primary: m.primary,
          ...(m.fallback ? { fallback: m.fallback } : {}),
        },
        defaults: {
          maxTokens: m.maxTokens,
          temperature: 0.7,
        },
        routing: {
          complexTasks: m.primary,
          simpleTasks: m.fallback || m.primary,
        },
      }, null, 2) + '\n',
    });

    return files;
  },
};
