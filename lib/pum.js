const ORDER = ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const BAND = { 'A*': [90, 100], A: [80, 89], B: [70, 79], C: [60, 69], D: [50, 59], E: [40, 49], F: [30, 39], G: [20, 29] };

export function calc(frac, t) {
  const m = Math.round(Math.max(0, Math.min(1, frac)) * t.max * 1e4) / 1e4;
  const have = ORDER.filter((g) => typeof t[g] === 'number');
  const idx = have.findIndex((g) => m >= t[g]);
  if (idx === -1) {
    const low = have[have.length - 1];
    const hi = t[low];
    return { grade: 'U', pum: Math.min(19, Math.floor((m / hi) * 20)), m, lo: 0, hi, pos: hi ? Math.min(1, m / hi) : 0, up: low };
  }
  const g = have[idx];
  const lo = t[g];
  const hi = idx === 0 ? t.max : t[have[idx - 1]];
  const [b0, b1] = BAND[g];
  const pos = hi > lo ? Math.min(1, (m - lo) / (hi - lo)) : 1;
  const pum = Math.min(b1, b0 + Math.floor(pos * (g === 'A*' ? b1 - b0 : b1 - b0 + 1)));
  return { grade: g, pum, m, lo, hi, pos, up: idx ? have[idx - 1] : null };
}