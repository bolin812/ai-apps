/**
 * Simple, robust Longest Common Subsequence (LCS) word token-level diffing.
 * For providing premium red/green inline comparison between correct english sentences and user draft dictations.
 */

export interface DiffPart {
  type: 'correct' | 'missing' | 'extra' | 'wrong';
  text: string;
}

// Function to strip common punctuation for fair word extraction comparisons
function cleanWord(word: string): string {
  return word.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'’]/g, "").toLowerCase().trim();
}

export function diffWords(original: string, user: string): DiffPart[] {
  // Split strings into word tokens, retaining original casing for display
  const origTokens = original.split(/\s+/).filter(Boolean);
  const userTokens = user.split(/\s+/).filter(Boolean);

  const n = origTokens.length;
  const m = userTokens.length;

  // dp[i][j] stores the length of LCS between origTokens[0...i-1] and userTokens[0...j-1]
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (cleanWord(origTokens[i - 1]) === cleanWord(userTokens[j - 1])) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const result: DiffPart[] = [];
  let i = n;
  let j = m;

  // Backtracking path
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && cleanWord(origTokens[i - 1]) === cleanWord(userTokens[j - 1])) {
      result.unshift({ type: 'correct', text: origTokens[i - 1] });
      i--;
      j--;
    } else {
      // Prioritize identifying omissions/insertions to build a logical diff
      if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        result.unshift({ type: 'extra', text: userTokens[j - 1] });
        j--;
      } else {
        result.unshift({ type: 'missing', text: origTokens[i - 1] });
        i--;
      }
    }
  }

  // Combine consecutive 'missing' followed by 'extra' into 'wrong' (substitution) to improve readability
  const optimized: DiffPart[] = [];
  let idx = 0;
  while (idx < result.length) {
    const cur = result[idx];
    const next = result[idx + 1];

    if (cur.type === 'missing' && next && next.type === 'extra') {
      optimized.push({
        type: 'wrong',
        text: `${next.text} (应为: ${cur.text})`
      });
      idx += 2;
    } else {
      optimized.push(cur);
      idx++;
    }
  }

  return optimized;
}
