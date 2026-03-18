import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import { colors } from '../core/colors.js';
import {
  rootReadme,
  gitignoreTemplate,
  getLayerTemplates,
  envExample,
  claudeMd,
  mcpJsonTemplate,
  approvalRulesExample,
} from './templates.js';

export interface ScaffoldOptions {
  projectName: string;
  noGit?: boolean;
}

export async function scaffold(options: ScaffoldOptions): Promise<void> {
  const { projectName, noGit } = options;
  const projectDir = join(process.cwd(), projectName);

  console.log('');
  console.log(colors.bold(`  Creating ${projectName} with the Onion Architecture...`));
  console.log('');

  // Create root directory
  await mkdir(projectDir, { recursive: true });

  // Write root files
  await writeFile(join(projectDir, 'README.md'), rootReadme(projectName));
  await writeFile(join(projectDir, '.gitignore'), gitignoreTemplate());

  // Create layer directories with READMEs and example configs
  const layers = getLayerTemplates(projectName);

  for (const layer of layers) {
    const layerDir = join(projectDir, layer.dirName);
    await mkdir(layerDir, { recursive: true });
    await writeFile(join(layerDir, 'README.md'), layer.readme);

    if (layer.files) {
      for (const [filename, content] of Object.entries(layer.files)) {
        await writeFile(join(layerDir, filename), content);
      }
    }

    const num = layer.dirName.split('-')[0];
    const name = layer.dirName.split('-').slice(1).join('-');
    console.log(colors.green(`  ${'\u2713'} Layer ${num}: ${name}`));
  }

  // Create root-level detection files so onion-check detects all 8 layers
  // Layer 1: Model
  await writeFile(join(projectDir, '.env.example'), envExample());
  // Layer 2: Context
  await writeFile(join(projectDir, 'CLAUDE.md'), claudeMd(projectName));
  // Layer 3: Skills
  await mkdir(join(projectDir, 'skills'), { recursive: true });
  await writeFile(join(projectDir, 'skills', 'README.md'), '# Skills\n\nAdd your AI skills here. Visit https://skillstack.me for production-ready skills.\n');
  // Layer 4: Tools
  await writeFile(join(projectDir, '.mcp.json'), mcpJsonTemplate());
  // Layer 5: Orchestration
  await mkdir(join(projectDir, 'agents'), { recursive: true });
  await writeFile(join(projectDir, 'agents', 'README.md'), '# Agents\n\nDefine your specialized agents here.\n');
  await mkdir(join(projectDir, 'workflows'), { recursive: true });
  await writeFile(join(projectDir, 'workflows', 'README.md'), '# Workflows\n\nDefine your agent workflows and routing logic here.\n');
  // Layer 6: Security
  await writeFile(join(projectDir, 'security-scan.sh'), '#!/bin/bash\n# Security scan placeholder\n# Add your security scanning logic here\necho "Running security scan..."\n');
  // Layer 7: Governance
  await writeFile(join(projectDir, 'approval-rules.json'), approvalRulesExample());
  // Layer 8: Evaluation
  await mkdir(join(projectDir, 'benchmarks'), { recursive: true });
  await writeFile(join(projectDir, 'benchmarks', 'README.md'), '# Benchmarks\n\nDefine quality benchmarks and evaluation criteria here.\n');

  // Initialize git
  if (!noGit) {
    try {
      execSync('git init', { cwd: projectDir, stdio: 'ignore' });
      console.log('');
      console.log(colors.green(`  ${'\u2713'} Git initialized`));
    } catch {
      console.log('');
      console.log(colors.yellow(`  ! Git initialization skipped (git not available)`));
    }
  }

  // Success message
  console.log('');
  console.log(colors.dim('  ' + '\u2500'.repeat(40)));
  console.log('');
  console.log(colors.bold('  Next steps:'));
  console.log('');
  console.log(colors.white(`  1. cd ${projectName}`));
  console.log(colors.white('  2. Add your API keys to .env.example'));
  console.log(colors.white('  3. Add your business context to CLAUDE.md'));
  console.log(colors.white(`  4. Find skills at ${colors.cyan('https://skillstack.me')}`));
  console.log(colors.white('  5. Run npx onion-check to verify your score'));
  console.log('');
  console.log(colors.dim(`  Full spec: ${colors.cyan('https://github.com/arkbridge/onion-architecture')}`));
  console.log('');
}
