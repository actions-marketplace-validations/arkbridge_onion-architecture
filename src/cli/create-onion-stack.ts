#!/usr/bin/env node

import { Command } from 'commander';
import { join, dirname, resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(await readFile(resolve(__dirname, '..', '..', 'package.json'), 'utf-8'));
import { printBanner } from '../core/banner.js';
import { colors } from '../core/colors.js';
import { buildProject, ALL_GENERATORS } from '../generators/index.js';
import { createDefaultConfig } from '../core/config.js';

const program = new Command();

program
  .name('create-onion-stack')
  .description('Build a production AI system with all 8 layers of the Onion Architecture')
  .version(pkg.version)
  .argument('<project-name>', 'Name of the project to create')
  .option('--template <type>', 'Start from a template: agency, saas, content, support')
  .option('--dry-run', 'Preview what files would be created without writing them')
  .option('--no-git', 'Skip git initialization')
  .option('--no-banner', 'Skip the ASCII banner')
  .option('--no-interview', 'Skip interactive questions (use defaults)')
  .action(async (projectName: string, options: { git: boolean; banner: boolean; interview: boolean; dryRun: boolean; template?: string }) => {
    if (options.banner) {
      printBanner();
    }

    const validTemplates = ['agency', 'saas', 'content', 'support'];
    if (options.template && !validTemplates.includes(options.template)) {
      console.error(`  Invalid template: ${options.template}`);
      console.error(`  Available: ${validTemplates.join(', ')}`);
      process.exit(1);
    }

    if (options.dryRun) {
      const c = colors;
      const config = createDefaultConfig(projectName);

      // Apply template defaults if specified (reuse the logic)
      const { applyTemplate } = await import('../generators/index.js');
      if (options.template) {
        applyTemplate(config, options.template);
      }

      const ctx = { projectDir: join(process.cwd(), projectName), projectName, config, interviewData: {} };

      console.log('');
      console.log(c.bold(`  Dry run — files that would be created for "${projectName}":`));
      if (options.template) console.log(c.dim(`  Template: ${options.template}`));
      console.log('');

      let totalFiles = 0;
      for (const gen of ALL_GENERATORS) {
        const files = gen.generate(ctx);
        console.log(c.yellow(`  Layer ${gen.number}: ${gen.name}`) + c.dim(` (${files.length} files)`));
        for (const file of files) {
          console.log(c.dim(`    ${file.path}`) + c.dim(` — ${file.description}`));
        }
        totalFiles += files.length;
      }

      console.log('');
      console.log(c.dim(`  + onion.config.json, README.md, .gitignore`));
      totalFiles += 3;
      console.log('');
      console.log(c.bold(`  Total: ${totalFiles} files`) + c.dim(' (no files written)'));
      console.log(c.dim(`  Remove --dry-run to create the project.`));
      console.log('');
      return;
    }

    await buildProject({
      projectName,
      projectDir: join(process.cwd(), projectName),
      noGit: !options.git,
      skipInterview: !options.interview,
      template: options.template,
    });
  });

program.parse();
