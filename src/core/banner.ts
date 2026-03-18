import { colors } from './colors.js';

function pad(str: string, width: number): string {
  const visible = str.replace(/\x1b\[[0-9;]*m/g, '');
  return str + ' '.repeat(Math.max(0, width - visible.length));
}

function colorizeRow(row: string, c: typeof colors): string {
  let result = '';
  let i = 0;
  while (i < row.length) {
    const ch = row[i];
    if (ch === ' ') {
      result += ' ';
      i++;
    } else {
      let run = '';
      while (i < row.length && row[i] === ch) {
        run += '\u2588';
        i++;
      }
      switch (ch) {
        case '4': result += c.green(run); break;
        case '3': result += c.magenta(run); break;
        case '2': result += c.cyan(run); break;
        case '1': result += c.bold(c.white(run)); break;
        default: result += run;
      }
    }
  }
  return result;
}

export function printBanner(): void {
  const c = colors;

  // Title
  console.log('');
  console.log(c.yellow(' \u2588\u2588\u2588\u2588\u2588\u2588\u2557  \u2588\u2588\u2588\u2557   \u2588\u2588\u2557 \u2588\u2588\u2557  \u2588\u2588\u2588\u2588\u2588\u2588\u2557  \u2588\u2588\u2588\u2557   \u2588\u2588\u2557'));
  console.log(c.yellow('\u2588\u2588\u2554\u2550\u2550\u2550\u2588\u2588\u2557 \u2588\u2588\u2588\u2588\u2557  \u2588\u2588\u2551 \u2588\u2588\u2551 \u2588\u2588\u2554\u2550\u2550\u2550\u2588\u2588\u2557 \u2588\u2588\u2588\u2588\u2557  \u2588\u2588\u2551'));
  console.log(c.yellow('\u2588\u2588\u2551   \u2588\u2588\u2551 \u2588\u2588\u2554\u2588\u2588\u2557 \u2588\u2588\u2551 \u2588\u2588\u2551 \u2588\u2588\u2551   \u2588\u2588\u2551 \u2588\u2588\u2554\u2588\u2588\u2557 \u2588\u2588\u2551'));
  console.log(c.yellow('\u2588\u2588\u2551   \u2588\u2588\u2551 \u2588\u2588\u2551\u255a\u2588\u2588\u2557\u2588\u2588\u2551 \u2588\u2588\u2551 \u2588\u2588\u2551   \u2588\u2588\u2551 \u2588\u2588\u2551\u255a\u2588\u2588\u2557\u2588\u2588\u2551'));
  console.log(c.yellow('\u255a\u2588\u2588\u2588\u2588\u2588\u2588\u2554\u255d \u2588\u2588\u2551 \u255a\u2588\u2588\u2588\u2588\u2551 \u2588\u2588\u2551 \u255a\u2588\u2588\u2588\u2588\u2588\u2588\u2554\u255d \u2588\u2588\u2551 \u255a\u2588\u2588\u2588\u2588\u2551'));
  console.log(c.yellow(' \u255a\u2550\u2550\u2550\u2550\u2550\u255d  \u255a\u2550\u255d  \u255a\u2550\u2550\u2550\u255d \u255a\u2550\u255d  \u255a\u2550\u2550\u2550\u2550\u2550\u255d  \u255a\u2550\u255d  \u255a\u2550\u2550\u2550\u255d'));
  console.log(c.bold(c.white('           A R C H I T E C T U R E')));
  console.log('');

  // Onion cross-section (generated from elliptical ring computation)
  const rows = [
    '            444444444',
    '        44444   3   44444',
    '      444 3333333333333 444',
    '    444 333 222222222 333 444',
    '   444333 222 11111 222 333444',
    '   44 33 22 111111111 22 33 44',
    '  44433322211111111111222333444',
    '   44 33 22 111111111 22 33 44',
    '   444333222211111112222333444',
    '    444333 22222222222 333444',
    '     444 3333 22222 3333 444',
    '      4444 33333333333 4444',
    '        4444444   4444444',
    '            444444444',
  ];

  const labels: Record<number, string> = {
    0: c.green('8. Evaluation'),
    1: c.green('7. Governance'),
    2: c.magenta('6. Security'),
    3: c.magenta('5. Orchestration'),
    4: c.cyan('4. Tools'),
    5: c.cyan('3. Skills'),
    6: c.bold(c.white('2. Context')),
    7: c.bold(c.white('1. Model')),
  };

  const P = 40;
  for (let i = 0; i < rows.length; i++) {
    const colored = colorizeRow(rows[i], c);
    const label = labels[i];
    if (label) {
      console.log(pad(colored, P) + '  ' + label);
    } else {
      console.log(colored);
    }
  }
  console.log(' '.repeat(16) + c.dim('\u2551\u2551'));

  console.log('');
  console.log(c.dim('          8 layers. Production AI.'));
  console.log(c.dim('             by Michael Davidson'));
  console.log('');
}
