// Thousands separators only from 10,000 up, so years read naturally ("1867", not "1,867").
export function formatNumber(n) {
  const x = Number(n);
  return Math.abs(x) >= 10000 ? x.toLocaleString('en-US') : String(x);
}

function fmtNumber(q, n) {
  const s = formatNumber(n);
  return q.unit ? `${s} ${q.unit}` : s;
}

export function describeAnswer(q) {
  switch (q.type) {
    case 'mc':
      return q.options[q.answer];
    case 'tf':
      return q.answer ? 'True' : 'False';
    case 'estimate':
      return fmtNumber(q, q.answer);
    case 'order':
      return q.items.join(' → ');
    case 'match':
      return q.pairs.map(([l, r]) => `${l} → ${r}`).join('; ');
    case 'type':
      return q.answers[0];
    default:
      return '';
  }
}

export function describeResponse(q, response) {
  if (response === null || response === undefined) return 'No answer';
  switch (q.type) {
    case 'mc':
      return q.options[response] ?? 'No answer';
    case 'tf':
      return response ? 'True' : 'False';
    case 'estimate':
      return fmtNumber(q, response);
    case 'order':
      return response.join(' → ');
    case 'match':
      return q.pairs.map(([l]) => `${l} → ${response[l] ?? '—'}`).join('; ');
    case 'type':
      return String(response).trim();
    default:
      return '';
  }
}
