import { createInterface } from 'node:readline';

let rl: ReturnType<typeof createInterface> | null = null;

function getRL() {
  if (!rl) {
    rl = createInterface({ input: process.stdin, output: process.stdout });
  }
  return rl;
}

export function closePrompt(): void {
  if (rl) {
    rl.close();
    rl = null;
  }
}

function question(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    getRL().question(prompt, (answer) => resolve(answer.trim()));
  });
}

export async function ask(q: string, defaultValue?: string): Promise<string> {
  const suffix = defaultValue ? ` (${defaultValue})` : '';
  const answer = await question(`  ${q}${suffix}: `);
  return answer || defaultValue || '';
}

export async function confirm(q: string, defaultYes = true): Promise<boolean> {
  const suffix = defaultYes ? ' (Y/n)' : ' (y/N)';
  const answer = await question(`  ${q}${suffix}: `);
  if (!answer) return defaultYes;
  return answer.toLowerCase().startsWith('y');
}

export async function select(q: string, options: string[], defaultIndex = 0): Promise<string> {
  console.log(`  ${q}`);
  options.forEach((opt, i) => {
    const marker = i === defaultIndex ? '\x1b[36m>\x1b[0m' : ' ';
    console.log(`    ${marker} ${i + 1}. ${opt}`);
  });
  const answer = await question(`  Choice (${defaultIndex + 1}): `);
  const idx = parseInt(answer) - 1;
  return options[idx >= 0 && idx < options.length ? idx : defaultIndex];
}

export async function selectValue(q: string, options: { label: string; value: string }[], defaultIndex = 0): Promise<string> {
  console.log(`  ${q}`);
  options.forEach((opt, i) => {
    const marker = i === defaultIndex ? '\x1b[36m>\x1b[0m' : ' ';
    console.log(`    ${marker} ${i + 1}. ${opt.label}`);
  });
  const answer = await question(`  Choice (${defaultIndex + 1}): `);
  const idx = parseInt(answer) - 1;
  return options[idx >= 0 && idx < options.length ? idx : defaultIndex].value;
}

export async function multiSelect(q: string, options: string[], defaults: number[] = []): Promise<string[]> {
  console.log(`  ${q} (comma-separated numbers, or 'all')`);
  options.forEach((opt, i) => {
    const marker = defaults.includes(i) ? '\x1b[36m*\x1b[0m' : ' ';
    console.log(`    ${marker} ${i + 1}. ${opt}`);
  });
  const defaultStr = defaults.length > 0 ? defaults.map(d => d + 1).join(',') : 'all';
  const answer = await question(`  Choices (${defaultStr}): `);
  if (!answer || answer.toLowerCase() === 'all') {
    return options;
  }
  const indices = answer.split(',').map(s => parseInt(s.trim()) - 1);
  return indices.filter(i => i >= 0 && i < options.length).map(i => options[i]);
}

export function heading(title: string): void {
  console.log('');
  console.log(`  \x1b[1m\x1b[33m━━━ ${title} ━━━\x1b[0m`);
  console.log('');
}
