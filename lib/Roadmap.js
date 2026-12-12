'use client';
import { useState } from 'react';
import { SUBJECTS } from './data';
import { SYLLABUS } from './syllabus';
import { fireConfetti } from './ui';

const GR = ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const STEPS = [
  ['learn', 'Learn', 'Read the notes and write a one-page summary', 10],
  ['practice', 'Practise', 'Do 10 topic questions and mark them', 20],
  ['test', 'Test', 'Do timed past-paper questions on it', 30],
];
const PT = { learn: 10, practice: 20, test: 30 };
const LEVELS = [[0, 'Starter'], [50, 'Learner'], [150, 'Grinder'], [300, 'Pro'], [500, 'Master']];
const BADGES = [[10, '🌱', 'First step'], [100, '🔥', '100 points'], [250, '💎', '250 points'], [500, '🏆', '500 points']];
const idx = (g) => (g === 'U' ? 8 : GR.indexOf(g));

function points(all) {
  let p = 0;
  Object.values(all || {}).forEach((r) => Object.keys((r && r.done) || {}).forEach((k) => { p += PT[k.split(':')[1]] || 0; }));
  return p;
}

export default function Roadmap({ me, res, marks, setRoad }) {
  const [sid, setSid] = useState(me.subjects[0]);
  const [edit, setEdit] = useState(false);
  const all = marks._road || {};
  const road = all[sid] || {};
  const S = SUBJECTS[sid];
  const groups = SYLLABUS[sid] || [];
  const names = {};
  groups.forEach((g) => g.t.forEach(([id, n]) => { names[id] = n; }));
  const r = res[sid] && res[sid].r;
  const cur = road.cur || (r ? r.grade : '');
  const target = road.target || '';
  const weak = (road.weak || []).filter((id) => names[id]);
  const done = road.done || {};
  const built = road.built && !edit && weak.length > 0;
  const pts = points(all);
  const lv = LEVELS.filter((l) => pts >= l[0]).pop();
  const nx = LEVELS.find((l) => l[0] > pts);
  const ok = !!cur && !!target && weak.length > 0 && (idx(target) < idx(cur) || cur === 'A*');

  const total = weak.length * 3;
  const count = weak.reduce((a, id) => a + STEPS.filter(([s]) => done[id + ':' + s]).length, 0);
  const pct = total ? count / total : 0;
  const rungs = [];
  if (cur && target) { for (let i = idx(cur); i >= Math.min(idx(target), idx(cur)); i--) rungs.push(i === 8 ? 'U' : GR[i]); }

  const toggle = (id, st) => {
    const k = id + ':' + st;
    const nd = { ...done };
    if (nd[k]) delete nd[k]; else nd[k] = true;
    setRoad(sid, { done: nd });
    if (!done[k] && STEPS.every(([s]) => s === st || nd[id + ':' + s])) fireConfetti();
  };
  const toggleWeak = (id) => setRoad(sid, { weak: weak.includes(id) ? weak.filter((x) => x !== id) : [...weak, id] });
  const build = () => { setRoad(sid, { cur, target, weak, built: true }); setEdit(false); };

  return (
    <div>
      <section className="card rise">
        <div className="rhead">
          <div><div className="mut">Total points</div><div className="bignum">{pts}</div></div>
          <div style={{ textAlign: 'right' }}><b>{lv[1]}</b><div className="mut">{nx ? (nx[0] - pts) + ' points to ' + nx[1] : 'Top level reached'}</div></div>
        </div>
        <div className="xp"><i style={{ width: (nx ? ((pts - lv[0]) / (nx[0] - lv[0])) * 100 : 100) + '%' }} /></div>
        <div className="ach2">{BADGES.map(([n, ic, t]) => <span key={t} className={'a2' + (pts >= n ? ' on' : '')}>{ic} {t}</span>)}</div>
      </section>

      <div className="pills">{me.subjects.map((k) => <button key={k} className={sid === k ? 'on' : ''} onClick={() => { setSid(k); setEdit(false); }}>{k === 'maths' ? 'Maths' : SUBJECTS[k].name.split(' (')[0]}</button>)}</div>

      {!built && (
        <section className="card rise">
          <h3>{S.name}: set up your roadmap</h3>
          <div className="mut" style={{ marginBottom: 12 }}>Tell us where you are, where you want to be, and what feels weak.</div>
          <div className="row"><b>1. Current grade</b>
            <select value={cur} onChange={(e) => setRoad(sid, { cur: e.target.value })}>
              <option value="">Choose</option>{[...GR, 'U'].map((g) => <option key={g}>{g}</option>)}
            </select>
            {r && !road.cur && <span className="mut">filled from your marks</span>}
          </div>
          <div className="row"><b>2. Target grade</b>
            <select value={target} onChange={(e) => setRoad(sid, { target: e.target.value })}>
              <option value="">Choose</option>{GR.map((g) => <option key={g}>{g}</option>)}
            </select>
            {cur && target && !ok && weak.length > 0 && <span className="mut">The target should be above your current grade.</span>}
          </div>
          <div style={{ marginTop: 6 }}><b>3. Weak topics</b> <span className="mut">Tick everything you find hard.</span></div>
          {groups.map((g) => (
            <div key={g.g} style={{ marginTop: 10 }}>
              <div className="mut" style={{ fontWeight: 600, marginBottom: 6 }}>{g.g}</div>
              <div className="tchips">
                {g.t.map(([id, n]) => <button key={id} className={'tchip' + (weak.includes(id) ? ' on' : '')} onClick={() => toggleWeak(id)}>{n}</button>)}
              </div>
            </div>
          ))}
          <div className="row" style={{ marginTop: 16 }}>
            <button disabled={!ok} onClick={build}>Build my roadmap</button>
            {!ok && <span className="mut">Choose a current grade, a higher target and at least one topic.</span>}
          </div>
        </section>
      )}

      {built && (<>
        <section className="card rise">
          <div className="chead"><div><h3>{S.name}: {cur} → {target}</h3><div className="mut">{count} of {total} steps done · {weak.length} topics</div></div><span className="grow" /><button className="ghost" onClick={() => setEdit(true)}>Edit setup</button></div>
          <div className="ladder">
            <div className="ltrack"><i style={{ width: pct * 100 + '%' }} /></div>
            <div className="lrungs">
              {rungs.map((g, i) => (
                <span key={g} className={'lr' + (pct >= (rungs.length > 1 ? i / (rungs.length - 1) : 1) - 1e-9 ? ' lit' : '')}>{g}</span>
              ))}
            </div>
          </div>
          <div className="mut" style={{ marginTop: 10 }}>{pct >= 1 ? 'Roadmap complete. Now check your real marks and see how far you moved.' : Math.round(pct * 100) + '% of the roadmap done. This shows your study progress, not a predicted mark.'}</div>
        </section>
        {weak.map((id) => {
          const dn = STEPS.filter(([s]) => done[id + ':' + s]).length;
          return (
            <section className="card rise" key={id}>
              <div className="chead"><h3 style={{ flex: 1 }}>{names[id]}</h3>{dn === 3 ? <span className="st official">Mastered</span> : <span className="mut">{dn} / 3</span>}</div>
              {STEPS.map(([s, t, d, p]) => (
                <label className={'stp' + (done[id + ':' + s] ? ' ck' : '')} key={s}>
                  <input type="checkbox" checked={!!done[id + ':' + s]} onChange={() => toggle(id, s)} />
                  <span><b>{t}</b><small>{d}</small></span>
                  <em>+{p}</em>
                </label>
              ))}
            </section>
          );
        })}
      </>)}
    </div>
  );
}