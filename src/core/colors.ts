const NO_COLOR = !!(
  process.env['NO_COLOR'] ||
  process.env['TERM'] === 'dumb' ||
  !process.stdout.isTTY
);

function wrap(code: string, text: string): string {
  if (NO_COLOR) return text;
  return `\x1b[${code}m${text}\x1b[0m`;
}

export const colors = {
  red: (t: string) => wrap('31', t),
  green: (t: string) => wrap('32', t),
  yellow: (t: string) => wrap('33', t),
  blue: (t: string) => wrap('34', t),
  magenta: (t: string) => wrap('35', t),
  cyan: (t: string) => wrap('36', t),
  white: (t: string) => wrap('37', t),
  gray: (t: string) => wrap('90', t),
  bold: (t: string) => wrap('1', t),
  dim: (t: string) => wrap('2', t),
  underline: (t: string) => wrap('4', t),
};

export function scoreColor(score: number): (t: string) => string {
  if (score <= 2) return colors.red;
  if (score <= 4) return colors.yellow;
  if (score <= 6) return colors.cyan;
  return colors.green;
}
