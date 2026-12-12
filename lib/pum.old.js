const G = ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const BASE = { 'A*': 90, A: 80, B: 70, C: 60, D: 50, E: 40, F: 30, G: 20 };
// frac = weighted fraction 0..1, t = { max, 'A*', A, ... G } (minimum weighted marks)
export function calc(frac, t) {
  const m = frac * t.max;
  for (let i = 0; i < G.length; i++) {
    const g = G[i], lo = t[g];
    if (m >= lo) {
      const hi = i === 0 ? t.max : t[G[i - 1]];
      const pos = hi > lo ? Math.min(1, (m - lo) / (hi - lo)) : 1;
      const pum = m >= t.max ? 100 : Math.floor(BASE[g] + pos * 10 + 1e-9);
      return { grade: g, pum, pos, m, lo, hi };
    }
  }
  return { grade: 'U', pum: Math.min(19, Math.floor((m / t.G) * 20)), pos: m / t.G, m, lo: 0, hi: t.G };
}