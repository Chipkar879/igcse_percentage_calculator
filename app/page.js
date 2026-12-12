'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import GoogleButton from '@/lib/GoogleButton';
import { buildRoster, SUBJECTS, ADMIN } from '@/lib/data';
import { calc } from '@/lib/pum';
import Roadmap from '@/lib/Roadmap';
import Tutor from '@/lib/Tutor';
import PumInfo from '@/lib/PumInfo';
import { Shell, Nav, ThemeButton, CountUp, fireConfetti } from '@/lib/ui';

const GRADES = ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const SHORT = { maths: 'Maths', esl: 'ESL', hindi: 'Hindi', art: 'Art', gp: 'G.P', ent: 'Enterprise', sci: 'Science' };
const LV = [[0, 'Rookie'], [40, 'Challenger'], [50, 'Rising Star'], [60, 'Ace'], [70, 'Elite'], [80, 'Legend'], [90, 'Mythic']];
const STATUS = { wait: 'Waiting for thresholds', est: 'Estimated · 2026 thresholds', official: 'Official' };
const gcls = (g) => 'g-' + g.replace('*', 's');
const initials = (n) => n.split(' ').map((w) => w[0]).join('').slice(0, 2);
const tint = (n) => `hsl(${[...n].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 360},48%,42%)`;
const clamp = (v, max) => (v === '' ? '' : String(Math.min(max, Math.max(0, +v))));

function level(avg) {
  let i = 0;
  LV.forEach((l, k) => { if (avg >= l[0]) i = k; });
  const n = LV[i + 1];
  return { i, name: LV[i][1], pct: n ? (avg - LV[i][0]) / (n[0] - LV[i][0]) : 1, next: n ? n[1] : null, need: n ? n[0] - avg : 0 };
}

function result(sid, vals, th, act) {
  const S = SUBJECTS[sid];
  const ser = act[sid] && (!S.only || S.only.includes(act[sid])) ? act[sid] : S.def;
  const t = th[sid + '_' + ser];
  const v = vals || {};
  const ok = S.comps.every((c, i) => v[i] !== undefined && v[i] !== '' && +v[i] >= 0 && +v[i] <= c.max);
  const total = S.comps.reduce((a, c) => a + c.w, 0);
  const frac = S.comps.reduce((a, c, i) => a + ((+v[i] || 0) / c.max) * c.w, 0) / total;
  const r = ok && t ? calc(frac, t) : null;
  const status = !t ? 'wait' : ser.includes('2027') ? 'official' : 'est';
  return { S, ser, t, ok, frac, r, status, v, total };
}

function summary(p, data, th, act) {
  const res = {}; const pums = [];
  (p.subjects || []).forEach((sid) => {
    const x = result(sid, (data || {})[sid], th, act);
    res[sid] = x; if (x.r) pums.push(x.r.pum);
  });
  return { res, avg: pums.length ? pums.reduce((a, b) => a + b, 0) / pums.length : null, done: pums.length };
}

function nextHint(r) {
  if (!r) return null;
  if (r.grade === 'A*') return r.pum >= 100 ? 'Perfect score, maximum PUM.' : 'Top band. Push for 100.';
  const up = r.up || 'G';
  return `${Math.max(0, r.hi - r.m).toFixed(1)} more weighted marks to reach ${up}`;
}

function badges(p, s, rank) {
  const rs = p.subjects.map((sid) => s.res[sid].r).filter(Boolean);
  const all = rs.length === p.subjects.length;
  return [
    ['🎯', 'First result', 'Get your first grade', rs.length > 0],
    ['⭐', 'A* hunter', 'Score an A* in any subject', rs.some((r) => r.grade === 'A*')],
    ['💯', 'Perfect 100', 'Reach 100 PUM in a subject', rs.some((r) => r.pum >= 100)],
    ['🔥', 'Straight As', 'A or A* in every subject', all && rs.every((r) => r.grade === 'A*' || r.grade === 'A')],
    ['🧩', 'Full house', 'All subjects completed', all],
    ['🚀', '80+ club', 'Average PUM of 80 or more', s.avg != null && s.avg >= 80],
    ['👑', 'Class leader', 'Rank #1 in the class', rank === 1],
  ];
}

function Ring({ pum }) {
  const C = 2 * Math.PI * 52;
  return (
    <svg className="ring" viewBox="0 0 120 120">
      <circle className="bgc" cx="60" cy="60" r="52" />
      <circle className="fgc" cx="60" cy="60" r="52" transform="rotate(-90 60 60)"
        style={{ strokeDasharray: C, strokeDashoffset: C * (1 - Math.min(100, pum) / 100) }} />
      <text x="60" y="62" textAnchor="middle" className="rnum">{pum}</text>
      <text x="60" y="80" textAnchor="middle" className="rlab">PUM</text>
    </svg>
  );
}

function Badge({ r }) {
  return <span className={'badge ' + gcls(r.grade)}>{r.grade}<small>({r.pum})</small></span>;
}

function Lock({ onUnhide }) {
  return (
    <div className="card lock rise">
      <div className="lockicon">🔒</div>
      <p><b>You hid your results, so your classmates' results are locked for you too.</b></p>
      <p className="mut" style={{ margin: '6px 0 16px' }}>Show yours to see theirs.</p>
      <button onClick={onUnhide}>Show my results</button>
    </div>
  );
}

function Profile({ me, s, rank, total }) {
  const lv = s.avg == null ? null : level(s.avg);
  const prev = useRef(undefined);
  const li = lv ? lv.i : -1;
  useEffect(() => {
    if (li >= 0) { if (prev.current !== undefined && li > prev.current) fireConfetti(); prev.current = li; }
  }, [li]);
  return (
    <div className="card rise">
      <div className="pro">
        <div className="avatar big" style={{ background: tint(me.name) }}>{initials(me.name)}</div>
        <div><div className="pname">{me.name}</div><div className="mut">{lv ? `Level ${lv.i + 1} · ${lv.name}` : 'No results yet'}</div></div>
      </div>
      {lv ? (<>
        <div className="bignum"><CountUp value={s.avg} decimals={1} /></div>
        <div className="mut">Average PUM</div>
        <div className="xp"><i style={{ width: lv.pct * 100 + '%' }} /></div>
        <div className="mut">{lv.next ? `${lv.need.toFixed(1)} PUM to reach ${lv.next}` : 'Top level reached'}</div>
        {rank && <div className="rankline">Class rank #{rank} of {total}</div>}
      </>) : <div className="mut">Enter all marks for a subject to see your grade and PUM.</div>}
      <ul className="achs">
        {badges(me, s, rank).map(([ic, t, d, on]) => (
          <li key={t} className={on ? 'on' : ''}><span>{ic}</span><div><b>{t}</b><small>{d}</small></div></li>
        ))}
      </ul>
    </div>
  );
}

function MyCard({ sid, vals, set, th, act, idx }) {
  const R = result(sid, vals, th, act);
  const { S, r, t } = R;
  const prev = useRef(undefined);
  const g = r ? r.grade : null;
  useEffect(() => {
    if (prev.current !== undefined && g === 'A*' && prev.current !== 'A*') fireConfetti();
    prev.current = g;
  }, [g]);
  return (
    <section className={'card rise' + (g === 'A*' ? ' astar' : '')} style={{ animationDelay: idx * 70 + 'ms' }}>
      <div className="chead">
        <div><h3>{S.name}</h3><div className="mut">Syllabus {S.code}</div></div>
        <span className="grow" />
        <span className={'st ' + R.status}>{STATUS[R.status]}</span>
      </div>
      {S.comps.map((c, i) => (
        <div className="comp" key={i}>
          <div>
            <div className="cn">{c.n}</div>
            <div className="mut">Worth {c.w} of {R.total} weighted marks</div>
          </div>
          <label className="num">
            <input type="number" inputMode="decimal" min="0" max={c.max} step="any" placeholder="0"
              value={R.v[i] ?? ''} onChange={(e) => set(sid, i, clamp(e.target.value, c.max))} />
            <span>/ {c.max}</span>
          </label>
        </div>
      ))}
      {r ? (
        <div className="result">
          <Ring pum={r.pum} />
          <div className="rbody">
            <Badge r={r} />
            <div className="kvs">
              <div className="kv"><small>Percentage</small><b><CountUp value={R.frac * 100} decimals={1} />%</b></div>
              <div className="kv"><small>Weighted mark</small><b>{r.m.toFixed(1)} / {t.max}</b></div>
              <div className="kv"><small>PUM</small><b>{r.pum}</b></div>
            </div>
            <div className="scale"><i style={{ width: r.pos * 100 + '%' }} /><b style={{ left: r.pos * 100 + '%' }} /></div>
            <div className="scalelab"><span>{r.grade} starts at {r.lo}</span><span>{r.hi}</span></div>
            <div className="hint">{nextHint(r)}</div>
          </div>
        </div>
      ) : (
        <div className="result empty">
          {R.ok && !t ? `Grade and PUM appear once thresholds are available. Your percentage is ${(R.frac * 100).toFixed(1)}%.` : 'Fill in every mark above to see your grade and PUM.'}
        </div>
      )}
    </section>
  );
}

const GR = ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'U'];
const GC = { 'A*': '#0f5132', A: '#86efac', B: '#2563eb', C: '#facc15', D: '#f97316', E: '#dc2626', F: '#7f1d1d', G: '#000000', U: '#000000' };
const TXT = { 'A*': '#fff', A: '#0b3d1f', B: '#fff', C: '#3b2f00', D: '#2b1200', E: '#fff', F: '#fff', G: '#fff', U: '#fff' };

function shareCard(me, s, rank) {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const F = 'Inter, system-ui, Segoe UI, sans-serif';
  const finish = (logo) => {
    x.fillStyle = '#faf8f7'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#37373d'; x.fillRect(0, 0, W, 18);
    if (logo && logo.height) { const h = 140, w = (h * logo.width) / logo.height; x.fillStyle = '#fff'; x.fillRect(60, 60, w, h); x.drawImage(logo, 60, 60, w, h); }
    x.textAlign = 'left';
    x.fillStyle = '#37373d'; x.font = '700 62px ' + F; x.fillText(me.name, 60, 290);
    x.fillStyle = '#6f6f78'; x.font = '500 30px ' + F;
    x.fillText('IGCSE PUM Calculator' + (rank ? '  ·  Class rank #' + rank : ''), 60, 340);
    if (s.avg != null) {
      x.fillStyle = '#e85d66'; x.font = '800 150px ' + F; x.fillText(s.avg.toFixed(1), 60, 510);
      x.fillStyle = '#6f6f78'; x.font = '500 30px ' + F; x.fillText('Average PUM', 60, 555);
    }
    let y = 610;
    me.subjects.forEach((sid) => {
      const r = s.res[sid].r;
      x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(60, y, W - 120, 74, 16); x.fill();
      x.fillStyle = '#37373d'; x.font = '600 30px ' + F; x.textAlign = 'left'; x.fillText(SUBJECTS[sid].name, 90, y + 48);
      if (r) {
        x.fillStyle = GC[r.grade]; x.beginPath(); x.roundRect(W - 330, y + 12, 250, 50, 12); x.fill();
        x.fillStyle = TXT[r.grade]; x.font = '800 30px ' + F; x.textAlign = 'center'; x.fillText(r.grade + '  ·  ' + r.pum, W - 205, y + 48);
      } else {
        x.fillStyle = '#6f6f78'; x.font = '500 28px ' + F; x.textAlign = 'right'; x.fillText('no result yet', W - 90, y + 47);
      }
      y += 84;
    });
    x.textAlign = 'left'; x.fillStyle = '#6f6f78'; x.font = '500 26px ' + F;
    x.fillText('Estimated results  ·  Shikha Academy', 60, 1300);
    c.toBlob((b) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = me.name.replace(/\s+/g, '-') + '-PUM.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
  };
  const img = new Image();
  img.onload = () => finish(img); img.onerror = () => finish(null); img.src = '/logo.png';
}

function Planner({ me, marks, th, act, set }) {
  const [sid, setSid] = useState(me.subjects[0]);
  const [tg, setTg] = useState('A');
  const [sim, setSim] = useState({});
  const S = SUBJECTS[sid];
  const saved = marks[sid] || {};
  const cur = sim[sid] || {};
  const v = {}, blank = {}, zeros = {};
  S.comps.forEach((c, i) => {
    if (cur[i] !== undefined) v[i] = cur[i];
    else if (saved[i] !== undefined && saved[i] !== '') v[i] = +saved[i];
    else { v[i] = 0; blank[i] = true; zeros[i] = 0; }
  });
  const complete = S.comps.every((c, i) => !blank[i]);
  const R = result(sid, complete ? v : {}, th, act);
  const { t, r, total } = R;
  const grades = t ? GRADES.filter((g) => typeof t[g] === 'number') : [];
  const goal = grades.includes(tg) ? tg : grades[grades.length > 1 ? 1 : 0];
  const need = t && goal ? t[goal] : null;
  const needW = need != null ? need * (total / t.max) : null;
  const sc = t ? t.max / total : 1;
  const wsum = (arr) => S.comps.reduce((a, c, i) => a + (arr[i] / c.max) * c.w, 0);
  const half = (x) => Math.ceil(x * 2 - 1e-9) / 2;
  let routes = [], singles = [], gapW = null;
  if (complete && need != null) {
    gapW = needW - wsum(v);
    if (gapW > 0) {
      const p = needW / total;
      if (p <= 1) routes.push({ title: 'Same percentage in every paper', raw: S.comps.map((c) => Math.min(c.max, half(p * c.max))) });
      const d = gapW / total;
      routes.push({ title: 'Raise every paper by the same share of its maximum', raw: S.comps.map((c, i) => Math.min(c.max, half(v[i] + d * c.max))) });
      singles = S.comps.map((c, i) => {
        const other = wsum(v) - (v[i] / c.max) * c.w;
        return { c, i, raw: ((needW - other) / c.w) * c.max };
      });
    }
  }
  return (
    <div>
      <div className="pills">{me.subjects.map((k) => <button key={k} className={sid === k ? 'on' : ''} onClick={() => setSid(k)}>{SHORT[k]}</button>)}</div>
      <section className="card rise">
        <div className="chead"><div><h3>What-if simulator · {S.name}</h3><div className="mut">Drag the sliders to try different marks. Nothing is saved unless you press Save.</div></div></div>
        {S.comps.map((c, i) => (
          <div className="comp plan" key={i}>
            <div style={{ flex: 1 }}>
              <div className="cn">{c.n}{blank[i] ? <span className="mut"> · not entered yet</span> : null}</div>
              <input className="rng" type="range" min="0" max={c.max} step="0.5" value={v[i]}
                onChange={(e) => setSim({ ...sim, [sid]: { ...cur, [i]: +e.target.value } })} />
            </div>
            <b className="pv">{v[i]} / {c.max}</b>
          </div>
        ))}
        {r ? (
          <div className="result">
            <Ring pum={r.pum} />
            <div className="rbody">
              <Badge r={r} />
              <div className="kvs">
                <div className="kv"><small>Weighted mark</small><b>{r.m.toFixed(1)} / {t.max}</b></div>
                <div className="kv"><small>Percentage</small><b>{(R.frac * 100).toFixed(1)}%</b></div>
              </div>
              <div className="hint">{nextHint(r)}</div>
            </div>
          </div>
        ) : (
          <div className="result empty">
            {!complete ? 'Some papers have no mark yet. Enter them in My marks, move their sliders, or press "Treat empty papers as 0".' : 'Thresholds for this subject are not published yet, so there is no grade to simulate.'}
          </div>
        )}
        <div className="row" style={{ marginTop: 12 }}>
          <button className="ghost" onClick={() => setSim({ ...sim, [sid]: {} })}>Reset sliders</button>
          {!complete && <button className="ghost" onClick={() => setSim({ ...sim, [sid]: { ...cur, ...zeros } })}>Treat empty papers as 0</button>}
          <button onClick={() => S.comps.forEach((c, i) => set(sid, i, String(v[i])))}>Save these as my marks</button>
        </div>
      </section>
      {t && (
        <section className="card rise">
          <h3>Target planner</h3>
          <div className="row"><span className="mut">I want a grade of</span>
            <select value={goal} onChange={(e) => setTg(e.target.value)}>{grades.map((g) => <option key={g}>{g}</option>)}</select>
          </div>
          <div className="mut" style={{ marginBottom: 10 }}>
            {goal} needs <b>{need}</b> of {t.max} weighted marks ({((need / t.max) * 100).toFixed(1)}%).
          </div>
          {!complete && <div className="mut">Fill in every paper (or press "Treat empty papers as 0") to see routes to {goal}.</div>}
          {complete && gapW <= 0 && <div className="mut">You are already at or above {goal}, with {(-gapW * sc).toFixed(1)} weighted marks to spare.</div>}
          {complete && gapW > 0 && (<>
            <div className="mut" style={{ marginBottom: 6 }}>You are {(gapW * sc).toFixed(1)} weighted marks short. Each route below reaches {goal} when you score all of its papers together:</div>
            {routes.map((rt) => {
              const tot = wsum(rt.raw) * sc;
              const ok = tot >= need - 1e-6;
              return (
                <div className="msub" key={rt.title}>
                  <b>{rt.title}</b>
                  {S.comps.map((c, i) => <div className="mrow" key={c.n}><span>{c.n}</span><b>{rt.raw[i]} / {c.max}</b></div>)}
                  <div className="mrow"><span>Combined total</span><b style={{ color: ok ? 'var(--ok)' : '#c8303a' }}>{tot.toFixed(1)} / need {need} {ok ? '✓' : '✗ not enough'}</b></div>
                </div>
              );
            })}
            <div className="msub">
              <b>If only one paper changes</b>
              <div className="mut">The other papers stay as they are now. These lines cannot be added together.</div>
              {singles.map(({ c, i, raw }) => (
                <div className="mrow" key={c.n}><span>{c.n} (you have {v[i]})</span>
                  <b>{raw <= c.max ? 'Need ' + half(raw) + ' / ' + c.max : 'Out of reach alone'}</b>
                </div>
              ))}
            </div>
          </>)}
        </section>
      )}
    </div>
  );
}
function Radar({ axes, a, b }) {
  const n = axes.length, cx = 170, cy = 170, R = 110;
  const pt = (k, val) => { const ang = -Math.PI / 2 + (2 * Math.PI * k) / n; return [cx + R * (val / 100) * Math.cos(ang), cy + R * (val / 100) * Math.sin(ang)]; };
  const poly = (vals) => vals.map((val, k) => pt(k, val || 0).join(',')).join(' ');
  return (
    <svg viewBox="0 0 340 340" className="radar">
      {[25, 50, 75, 100].map((l) => <polygon key={l} className="rgrid" points={axes.map((_, k) => pt(k, l).join(',')).join(' ')} />)}
      {axes.map((_, k) => { const [x, y] = pt(k, 100); return <line key={k} className="rgrid" x1={cx} y1={cy} x2={x} y2={y} />; })}
      {axes.map((s, k) => { const [x, y] = pt(k, 124); return <text key={s} x={x} y={y + 4} textAnchor="middle" className="rlbl">{SHORT[s]}</text>; })}
      <polygon className="rme" points={poly(a)} />
      <polygon className="rother" points={poly(b)} />
    </svg>
  );
}

function Compare({ students, vis, dataFor, th, act, email }) {
  const list = students.filter((p) => vis(p) === 'ok');
  const first = list.find((p) => p.email === email) || list[0];
  const second = list.find((p) => p !== first);
  const [a, setA] = useState(first && first.email);
  const [b, setB] = useState(second && second.email);
  const pa = list.find((p) => p.email === a), pb = list.find((p) => p.email === b);
  if (!pa || !pb) return <div className="card mut">Not enough visible results to compare yet.</div>;
  const common = pa.subjects.filter((k) => pb.subjects.includes(k));
  const sa = summary(pa, dataFor(pa.email), th, act), sb = summary(pb, dataFor(pb.email), th, act);
  const va = common.map((k) => (sa.res[k].r ? sa.res[k].r.pum : null));
  const vb = common.map((k) => (sb.res[k].r ? sb.res[k].r.pum : null));
  let la = 0, lb = 0;
  common.forEach((_, i) => { if (va[i] != null && vb[i] != null) { if (va[i] > vb[i]) la++; else if (vb[i] > va[i]) lb++; } });
  const fa = pa.name.split(' ')[0], fb = pb.name.split(' ')[0];
  return (
    <div>
      <div className="row">
        <select value={a} onChange={(e) => setA(e.target.value)}>{list.map((p) => <option key={p.email} value={p.email}>{p.name}</option>)}</select>
        <span className="mut">vs</span>
        <select value={b} onChange={(e) => setB(e.target.value)}>{list.map((p) => <option key={p.email} value={p.email}>{p.name}</option>)}</select>
      </div>
      <section className="card rise" key={a + b}>
        {common.length >= 3 ? <Radar axes={common} a={va} b={vb} /> : null}
        <div className="legend"><span><i style={{ background: 'var(--pri)' }} />{fa}</span><span><i style={{ background: 'var(--cyan)' }} />{fb}</span></div>
        <div className="mut" style={{ textAlign: 'center', margin: '8px 0 14px' }}>
          {la === lb ? 'All square on shared subjects.' : (la > lb ? fa : fb) + ' leads in ' + Math.max(la, lb) + ' of ' + common.length + ' shared subjects.'}
        </div>
        {common.map((k, i) => (
          <div className="mrow" key={k}><span>{SHORT[k]}</span><b>{fa} {va[i] ?? '·'} · {fb} {vb[i] ?? '·'}</b></div>
        ))}
      </section>
    </div>
  );
}

function Insights({ students, vis, dataFor, th, act }) {
  const keys = Object.keys(SUBJECTS);
  const rows = students.map((p) => ({ p, ok: vis(p) === 'ok' })).map((x) => ({ ...x, s: x.ok ? summary(x.p, dataFor(x.p.email), th, act) : null }));
  const counts = {}; GR.forEach((g) => { counts[g] = 0; });
  const sums = {}, ns = {};
  rows.forEach(({ s }) => {
    if (!s) return;
    Object.entries(s.res).forEach(([sid, x]) => {
      if (!x.r) return;
      counts[x.r.grade] = (counts[x.r.grade] || 0) + 1;
      sums[sid] = (sums[sid] || 0) + x.r.pum; ns[sid] = (ns[sid] || 0) + 1;
    });
  });
  const mx = Math.max(1, ...GR.map((g) => counts[g]));
  const avgs = keys.filter((k) => ns[k]).map((k) => [k, sums[k] / ns[k]]).sort((x, y) => y[1] - x[1]);
  return (
    <div>
      <section className="card rise">
        <h3 style={{ marginBottom: 12 }}>Grade distribution (all results)</h3>
        <div className="dist">
          {GR.map((g, i) => (
            <div className="drow" key={g}>
              <b>{g}</b>
              <div className="dbar"><i style={{ '--w': (counts[g] / mx) * 100 + '%', background: GC[g], animationDelay: i * 60 + 'ms' }} /></div>
              <span>{counts[g]}</span>
            </div>
          ))}
        </div>
        {avgs.length > 0 && <div className="mut" style={{ marginTop: 12 }}>Highest class average: <b>{SHORT[avgs[0][0]]}</b> ({avgs[0][1].toFixed(1)}) · Lowest: <b>{SHORT[avgs[avgs.length - 1][0]]}</b> ({avgs[avgs.length - 1][1].toFixed(1)})</div>}
      </section>
      <section className="card rise">
        <h3 style={{ marginBottom: 10 }}>Subject heatmap (PUM)</h3>
        <div className="mxwrap">
          <table className="heat">
            <thead><tr><th>Student</th>{keys.map((k) => <th key={k}>{SHORT[k]}</th>)}</tr></thead>
            <tbody>
              {rows.map(({ p, ok, s }) => (
                <tr key={p.email}>
                  <td>{p.name}</td>
                  {!ok ? <td colSpan={keys.length} className="no">🔒 hidden</td> : keys.map((k) => {
                    if (!p.subjects.includes(k)) return <td key={k} className="no">–</td>;
                    const r = s.res[k].r;
                    return r ? <td key={k} style={{ background: GC[r.grade], color: TXT[r.grade] }}>{r.pum}</td> : <td key={k} className="no">·</td>;
                  })}
                </tr>
              ))}
              <tr className="avgrow"><td><b>Class average</b></td>{keys.map((k) => <td key={k}><b>{ns[k] ? (sums[k] / ns[k]).toFixed(1) : '·'}</b></td>)}</tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
function StudentCard({ p, d, th, act, idx, isMe, v, leader, onOpen }) {
  const s = p.subjects ? summary(p, d, th, act) : null;
  const clickable = v === 'ok' && !p.removed;
  return (
    <div className={'scard rise' + (isMe ? ' me' : '') + (p.removed ? ' gone' : '') + (clickable ? ' click' : '')}
      style={{ animationDelay: idx * 40 + 'ms' }} onClick={() => clickable && onOpen(p.email)}>
      <div className="shead">
        <div className="avatar" style={{ background: tint(p.name) }}>{initials(p.name)}</div>
        <div>
          <div className="sname">{p.name}</div>
          {isMe && <span className="tag">You</span>}{leader && <span className="tag gold">Class leader</span>}
        </div>
      </div>
      {p.removed ? <div className="mut">{p.removed}</div>
        : v === 'hidden' ? <div className="mut">🔒 Results hidden</div>
        : v === 'locked' ? <div className="mut">🔒 Show yours to see theirs</div>
        : (<>
          <div className="chips">
            {p.subjects.map((sid) => {
              const r = s.res[sid].r;
              return <span key={sid} className={'chip ' + (r ? gcls(r.grade) : 'none')}>{SHORT[sid]} {r ? r.grade + ' (' + r.pum + ')' : '·'}</span>;
            })}
          </div>
          <div className="avg">{s.avg == null ? 'No results yet' : <>Average PUM <b><CountUp value={s.avg} decimals={1} /></b></>}</div>
        </>)}
    </div>
  );
}

function Detail({ p, d, th, act, onClose }) {
  const s = summary(p, d, th, act);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="shead">
          <div className="avatar big" style={{ background: tint(p.name) }}>{initials(p.name)}</div>
          <b style={{ fontSize: '1.2rem' }}>{p.name}</b><span className="grow" />
          <button className="ghost" onClick={onClose}>Close</button>
        </div>
        {p.subjects.map((sid) => {
          const x = s.res[sid];
          return (
            <div className="msub" key={sid}>
              <div className="chead" style={{ marginBottom: 4 }}><b>{x.S.name}</b><span className="grow" />
                {x.r ? <Badge r={x.r} /> : <span className="mut">No result yet</span>}
              </div>
              {x.S.comps.map((c, i) => (
                <div className="mrow" key={i}><span>{c.n}</span><b>{x.v[i] === undefined || x.v[i] === '' ? '·' : x.v[i]} / {c.max}</b></div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Leaderboard({ students, vis, dataFor, th, act, locked, onUnhide }) {
  const [sub, setSub] = useState('overall');
  if (locked) return <Lock onUnhide={onUnhide} />;
  const rows = []; let hidden = 0;
  students.forEach((p) => {
    if (sub !== 'overall' && !p.subjects.includes(sub)) return;
    const v = vis(p);
    if (v === 'hidden') { hidden++; return; }
    const s = summary(p, dataFor(p.email), th, act);
    if (sub === 'overall') {
      if (s.avg != null) rows.push({ p, score: s.avg, label: s.avg.toFixed(1), note: s.done + ' subjects' });
    } else if (s.res[sub] && s.res[sub].r) {
      const r = s.res[sub].r;
      rows.push({ p, score: r.pum + s.res[sub].frac / 100, label: r.grade + ' (' + r.pum + ')', note: '' });
    }
  });
  rows.sort((a, b) => b.score - a.score);
  const top = rows.slice(0, 3);
  const order = top.length === 3 ? [1, 0, 2] : top.map((_, i) => i);
  const heights = [150, 110, 80];
  return (
    <div>
      <div className="pills">
        {['overall', ...Object.keys(SUBJECTS)].map((k) => (
          <button key={k} className={sub === k ? 'on' : ''} onClick={() => setSub(k)}>{k === 'overall' ? 'Overall' : SHORT[k]}</button>
        ))}
      </div>
      {rows.length === 0 ? <div className="card mut">No results yet. Enter some marks to start the leaderboard.</div> : (<>
        <div className="podium" key={sub}>
          {order.map((i) => (
            <div key={i} className={'pod p' + (i + 1)}>
              <div className="nm">{top[i].p.name.split(' ')[0]}</div>
              <div className="sc">{top[i].label}</div>
              <div className="blk" style={{ height: heights[i], animationDelay: i * 120 + 'ms' }}>{['🥇', '🥈', '🥉'][i]}</div>
            </div>
          ))}
        </div>
        <div className="lb" key={sub + 'l'}>
          {rows.map((x, i) => (
            <div className="lbrow" key={x.p.email}>
              <b>#{i + 1}</b>
              <div>{x.p.name} <span className="mut">{x.note}</span>
                <div className="lbbar"><i style={{ '--w': Math.min(100, Math.floor(x.score)) + '%', animationDelay: i * 60 + 'ms' }} /></div>
              </div>
              <b style={{ textAlign: 'right' }}>{x.label}</b>
            </div>
          ))}
        </div>
      </>)}
      {hidden > 0 && <p className="mut" style={{ marginTop: 12 }}>{hidden} classmate{hidden > 1 ? 's have' : ' has'} hidden their results.</p>}
    </div>
  );
}

export default function Home() {
  const [user, setUser] = useState(undefined);
  const [th, setTh] = useState({}), [act, setAct] = useState({}), [marks, setMarks] = useState({}), [all, setAll] = useState({});
  const [ready, setReady] = useState(false), [err, setErr] = useState(''), [tab, setTab] = useState(null);
  const [open, setOpen] = useState(null), [saving, setSaving] = useState('');
  const [rcfg, setRcfg] = useState({}), [rready, setRready] = useState(false);
  const latest = useRef({}), timer = useRef(null);
  const email = (user?.email || '').toLowerCase();
  const roster = buildRoster(rcfg);
  const me = roster.find((r) => r.email === email && r.subjects);
  const isAdmin = email === ADMIN;
  const allowed = !!(me || isAdmin);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !(me || isAdmin)) return;
    let alive = true;
    const loadAll = async () => {
      const { data, error } = await supabase.from('marks').select('email,marks');
      if (!alive) return null;
      if (error) { setErr(error.message); return null; }
      const o = {}; (data || []).forEach((r) => { o[r.email] = r.marks || {}; });
      setAll(o); return o;
    };
    (async () => {
      const t = await supabase.from('thresholds').select('id,data');
      const a = await supabase.from('config').select('data').eq('id', 'active').maybeSingle();
      const e = t.error || a.error; if (e) setErr(e.message);
      const o = {}; (t.data || []).forEach((r) => { o[r.id] = r.data; }); setTh(o);
      setAct(a.data?.data || {});
      const everyone = await loadAll();
      const mine = (everyone && everyone[email]) || {};
      latest.current = mine; setMarks(mine);
      setTab(me ? 'mine' : 'class'); setReady(true);
    })();
    const id = setInterval(loadAll, 20000);
    return () => { alive = false; clearInterval(id); };
  }, [user, allowed]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    const go = async () => {
      const ro = await supabase.from('config').select('data').eq('id', 'roster').maybeSingle();
      if (!alive) return;
      setRcfg((ro.data && ro.data.data) || {});
      setRready(true);
    };
    go();
    const id = setInterval(go, 30000);
    return () => { alive = false; clearInterval(id); };
  }, [user]);

  const schedule = () => {
    clearTimeout(timer.current); setSaving('saving');
    timer.current = setTimeout(async () => {
      const { error } = await supabase.from('marks').upsert({ email, marks: latest.current });
      if (error) { setErr(error.message); setSaving('error'); } else setSaving('saved');
    }, 700);
  };
  const set = (sid, i, v) => {
    const n = { ...latest.current, [sid]: { ...(latest.current[sid] || {}), [i]: v } };
    latest.current = n; setMarks(n); schedule();
  };
  const setRoad = (sid, patch) => {
    const road = { ...(latest.current._road || {}) };
    road[sid] = { ...(road[sid] || {}), ...patch };
    const n = { ...latest.current, _road: road };
    latest.current = n; setMarks(n); schedule();
  };
  const toggleHide = () => {
    const n = { ...latest.current, _hidden: !latest.current._hidden };
    latest.current = n; setMarks(n); schedule();
  };

  const dataFor = (e) => (e === email ? marks : all[e] || {});
  const locked = !!marks._hidden && !isAdmin;
  const vis = (p) => (p.email === email || isAdmin ? 'ok' : locked ? 'locked' : dataFor(p.email)._hidden ? 'hidden' : 'ok');

  if (user === undefined) return <Shell><div className="spin" /></Shell>;
  if (user && !rready) return <Shell><div className="spin" /></Shell>;

  if (!user) {
    return (
      <Shell><div className="loginwrap">
        <div className="card logincard rise">
          <img src="/logo.png" alt="Shikha Academy" className="logo lg" />
          <h1>IGCSE PUM Calculator</h1>
          <p className="mut">PUM (Percentage Uniform Mark) turns your grade into a 0 to 100 score. Enter your marks, set a target, follow a study roadmap and compare with your class.</p>
          <GoogleButton />
          <p className="mut" style={{ marginTop: 18, marginBottom: 0, fontSize: '.8rem' }}>Sign in with your school Google account.</p>
        </div>
      </div></Shell>
    );
  }

  if (!me && !isAdmin) return (
    <Shell><div className="loginwrap"><div className="card logincard">
      <h1 style={{ fontSize: '1.3rem' }}>Not on the class list</h1>
      <p className="mut"><b>{user.email}</b> is not on the class list. Ask your teacher.</p>
      <button onClick={() => supabase.auth.signOut()}>Sign out</button>
    </div></div></Shell>
  );

  const students = roster.filter((p) => p.subjects);
  const gone = roster.filter((p) => p.removed);
  const ranked = locked ? [] : students
    .map((p) => ({ p, a: summary(p, dataFor(p.email), th, act).avg }))
    .filter((x) => x.a != null && vis(x.p) === 'ok')
    .sort((a, b) => b.a - a.a);
  const classAvg = ranked.length ? ranked.reduce((s, x) => s + x.a, 0) / ranked.length : 0;
  const rankIdx = me && !locked ? ranked.findIndex((x) => x.p.email === email) : -1;
  const rank = rankIdx >= 0 ? ranked.filter((x) => x.a > ranked[rankIdx].a).length + 1 : null;
  const mySum = me ? summary(me, marks, th, act) : null;
  const leader = ranked[0] ? ranked[0].p.email : null;
  const first = me ? me.name.split(' ')[0] : 'Admin';
  const tabs = [...(me ? [['mine', 'My marks'], ['plan', 'Planner'], ['road', 'Roadmap'], ['tutor', 'AI Tutor']] : []), ['class', 'Class'], ['insights', 'Insights'], ['compare', 'Compare'], ['board', 'Leaderboard']];
  const openP = open && roster.find((r) => r.email === open);

  return (
    <Shell>
      <Nav>
        {saving && <span className={'pill ' + saving}>{saving === 'saving' ? 'Saving...' : saving === 'saved' ? 'Saved ✓' : 'Save failed'}</span>}
        {isAdmin && <a className="ghost" href="/admin">Admin</a>}
        <ThemeButton />
        <button className="ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </Nav>
      <main className="wrap">
        <div className="pagehead rise"><h1>Welcome, {first}</h1></div>
        <div className="mut">Marks save automatically and update live for the whole class.</div>
        {err && <div className="err">{err}</div>}
        {!ready ? <div className="spin" /> : (<>
          <div className="tabs">
            {tabs.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
          </div>

          {tab === 'mine' && me && (
            <div className="layout">
              <div className="side">
                <Profile me={me} s={mySum} rank={rank} total={ranked.length} />
                <button className="ghost sidebtn" onClick={toggleHide}>
                  {marks._hidden ? '🔒 Results hidden. Click to show' : '👁 Hide my results from classmates'}
                </button>
                <p className="mut" style={{ marginTop: 8 }}>Hiding yours also hides everyone else's from you.</p><button className="ghost sidebtn" style={{ marginTop: 10 }} onClick={() => shareCard(me, mySum, rank)}>📸 Download result card</button>
              </div>
              <div>
                <PumInfo />{me.subjects.map((sid, i) => <MyCard key={sid} idx={i} sid={sid} vals={marks[sid]} set={set} th={th} act={act} />)}
              </div>
            </div>
          )}

          {tab === 'class' && (<>
            {locked && <Lock onUnhide={toggleHide} />}
            {!locked && (
              <div className="stats">
                <div className="stat rise"><small>Class average PUM</small><b><CountUp value={classAvg} decimals={1} /></b></div>
                <div className="stat rise" style={{ animationDelay: '70ms' }}><small>Students with results</small><b><CountUp value={ranked.length} /> / {students.length}</b></div>
                <div className="stat rise" style={{ animationDelay: '140ms' }}><small>Top average</small><b>{ranked[0] ? ranked[0].p.name.split(' ')[0] : '·'}</b></div>
              </div>
            )}
            <div className="sgrid">
              {students.map((p, i) => <StudentCard key={p.email} p={p} idx={i} d={dataFor(p.email)} th={th} act={act} isMe={p.email === email} v={vis(p)} leader={!locked && !!ranked[0] && ranked[0].a === (ranked.find((x) => x.p.email === p.email) || {}).a} onOpen={setOpen} />)}
            </div>
            {gone.length > 0 && (<>
              <div className="sep">Removed from class</div>
              <div className="sgrid">
                {gone.map((p, i) => <StudentCard key={p.email} p={p} idx={i} d={{}} th={th} act={act} isMe={false} v="ok" onOpen={() => {}} />)}
              </div>
            </>)}
          </>)}

          {tab === 'road' && me && <Roadmap me={me} res={mySum.res} marks={marks} setRoad={setRoad} />}
          {tab === 'tutor' && me && <Tutor me={me} />}
          {tab === 'plan' && me && <Planner me={me} marks={marks} th={th} act={act} set={set} />}
          {tab === 'insights' && (locked ? <Lock onUnhide={toggleHide} /> : <Insights students={students} vis={vis} dataFor={dataFor} th={th} act={act} />)}
          {tab === 'compare' && (locked ? <Lock onUnhide={toggleHide} /> : <Compare students={students} vis={vis} dataFor={dataFor} th={th} act={act} email={email} />)}
          {tab === 'board' && <Leaderboard students={students} vis={vis} dataFor={dataFor} th={th} act={act} locked={locked} onUnhide={toggleHide} />}
          <p className="mut" style={{ marginTop: 32 }}>Grades marked "Estimated" use 2026 thresholds and may differ from official 2027 results.</p>
        </>)}
        {openP && openP.subjects && <Detail p={openP} d={dataFor(openP.email)} th={th} act={act} onClose={() => setOpen(null)} />}
      </main>
    </Shell>
  );
}