import { SUBJECTS } from './data';
import { calc } from './pum';

export function result(sid, vals, th, act) {
  const S = SUBJECTS[sid];
  const ser = act[sid] && (!S.only || S.only.includes(act[sid])) ? act[sid] : S.def;
  const t = th[sid + '_' + ser];
  const v = vals || {};
  const ok = S.comps.every((c, i) => v[i] !== undefined && v[i] !== '' && +v[i] >= 0 && +v[i] <= c.max);
  const total = S.comps.reduce((a, c) => a + c.w, 0);
  const frac = S.comps.reduce((a, c, i) => a + ((+v[i] || 0) / c.max) * c.w, 0) / total;
  const r = ok && t ? calc(frac, t) : null;
  return { S, ser, t, ok, frac, r, v, total };
}

export function summary(p, data, th, act) {
  const res = {};
  (p.subjects || []).forEach((sid) => { res[sid] = result(sid, (data || {})[sid], th, act); });
  return { res };
}