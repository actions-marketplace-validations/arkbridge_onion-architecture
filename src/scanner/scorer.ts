import type { LayerResult, OnionReport, BadgeInfo, ConsistencyIssue } from '../core/types.js';

function getBadgeColor(score: number): string {
  if (score <= 2) return 'red';
  if (score <= 4) return 'orange';
  if (score <= 6) return 'yellow';
  return 'brightgreen';
}

function getBadgeLabel(score: number): string {
  if (score <= 2) return 'Getting Started';
  if (score <= 4) return 'Foundation';
  if (score <= 6) return 'Production Ready';
  return 'Full Stack';
}

export function generateBadge(score: number, total: number): BadgeInfo {
  const color = getBadgeColor(score);
  const label = getBadgeLabel(score);
  const url = `https://img.shields.io/badge/onion--score-${score}%2F${total}-${color}?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHRleHQgeT0iMTgiIGZvbnQtc2l6ZT0iMTgiPvCfp4U8L3RleHQ+PC9zdmc+`;

  return { score, color, label, url };
}

export function generateShareText(score: number, total: number, directory: string): string {
  const projectName = directory.split('/').pop() || 'my-project';

  if (score >= 7) {
    return `My project scores ${score}/${total} on the Onion Test 🧅\n\nMost people are running on 1-2 layers and wondering why their AI breaks in production.\n\nnpx onion-check\n\nhttps://github.com/arkbridge/onion-architecture`;
  } else if (score >= 4) {
    return `My project scores ${score}/${total} on the Onion Test 🧅\n\nFound some gaps I didn't know I had. Time to add some layers.\n\nnpx onion-check\n\nhttps://github.com/arkbridge/onion-architecture`;
  } else {
    return `Just ran the Onion Test on my AI project. ${score}/${total}. Humbling. 🧅\n\nTurns out deploying AI is 8 decisions, not 1.\n\nnpx onion-check\n\nhttps://github.com/arkbridge/onion-architecture`;
  }
}

export function calculateScore(
  results: LayerResult[],
  directory?: string,
  consistencyIssues?: ConsistencyIssue[]
): OnionReport {
  const score = results.filter(r => r.detected).length;
  const total = results.length;
  const dir = directory || process.cwd();
  const badge = generateBadge(score, total);
  const shareText = generateShareText(score, total, dir);

  // Dynamic weight: Security worth 1.5x when Tools present
  const toolsDetected = results.some(r => r.layer.number === 4 && r.detected);
  const adjustedResults = results.map(r => {
    if (r.layer.number === 6 && toolsDetected) {
      const adjustedWeight = 1.5;
      return {
        ...r,
        weightedScore: r.detected ? adjustedWeight * (r.contentScore / 100) : 0,
      };
    }
    return r;
  });

  const weightedScore = adjustedResults.reduce((sum, r) => sum + r.weightedScore, 0);
  const maxWeightedScore = adjustedResults.reduce((sum, r) => {
    if (r.layer.number === 6 && toolsDetected) return sum + 1.5;
    return sum + r.layer.weight;
  }, 0);

  return {
    directory: dir,
    timestamp: new Date().toISOString(),
    score,
    totalLayers: total,
    layers: adjustedResults,
    badge,
    shareText,
    weightedScore,
    maxWeightedScore,
    consistencyIssues: consistencyIssues ?? [],
  };
}
