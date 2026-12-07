export function normalize(s) {
  let t = String(s)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/đ/g, 'd')
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // Drop one leading English or German article, unless only a single character would remain ('a b').
  return t.replace(/^(the|a|an|der|die|das|den|dem|des|ein|eine|einen|einem|einer) (?=.{2})/, '');
}

// Optimal string alignment distance (Damerau, adjacent transpositions).
export function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

export function matchesTyped(input, answers) {
  const typed = normalize(input);
  if (!typed) return false;
  return answers.some((ans) => {
    const target = normalize(ans);
    if (!target) return false;
    if (typed === target) return true;
    if (/^[0-9 ]+$/.test(target)) return false; // numbers/years: exact only
    if (/[0-9]/.test(target) || target.length <= 3) return false; // short or numeric: exact only
    const allowed = target.length <= 6 ? 1 : 2;
    return editDistance(typed, target) <= allowed;
  });
}
