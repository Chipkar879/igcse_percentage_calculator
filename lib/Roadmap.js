'use client';
import { useState } from 'react';
import { SUBJECTS } from './data';
import { SYLLABUS, SRC } from './syllabus';
import { fireConfetti } from './ui';

const GR = ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const STEPS = [['learn', 'Learn it', 10], ['practice', 'Drill it', 20], ['test', 'Prove it', 30]];
const PT = { learn: 10, practice: 20, test: 30 };
const HOW = {
  maths: ['Study 2 worked examples, then write a 5-line method note', 'Do 10 questions on it, mark them, redo the ones you missed', 'Do 2 past-paper questions on it, timed, no notes'],
  sci: ['Summarise it on one page: key terms, units, diagrams', 'Do 10 questions and mark them with the mark scheme', 'Do past-paper questions on it, timed'],
  esl: ['Collect 10 useful phrases and one model answer', 'Do one exercise on it and fix your mistakes', 'Do it as a timed past-paper task'],
  ent: ['Write a 5-point summary with one real-life example', 'Answer 3 exam-style questions on it', 'Apply it to the pre-release case study, or to your own project'],
  hindi: ['Note 10 new words and the key patterns', 'Do one exercise on it and correct it', 'Do it as a timed past-paper task'],
  gp: ['Read the criteria for it and one model answer', 'Practise it on a source or one section of your report', 'Do a timed version and check it against the criteria'],
  art: ['Study 2 artists or techniques that suit it', 'Make a quick study or experiment', 'Put it in your sketchbook with notes on what you learned'],
};
const LEVELS = [[0, 'Rookie'], [50, 'Warming up'], [150, 'On a roll'], [300, 'Unstoppable'], [500, 'Legend']];
const BADGES = [[10, '🌱', 'First step'], [100, '🔥', '100 points'], [250, '💎', '250 points'], [500, '🏆', '500 points']];
const idx = (g) => (g === 'U' ? 8 : GR.indexOf(g));
const short = (k) => SUBJECTS[k].name.split(' (')[0];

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
  const names = {}, tags = {};
  groups.forEach((g) => g.t.forEach(([id, n, p]) => { names[id] = n; tags[id] = p || []; }));
  const R = res[sid];
  const r = R && R.r;
  const cur = road.cur || (r ? r.grade : '');
  const target = road.target || '';
  const weak = (road.weak || []).filter((id) => names[id]);
  const done = road.done || {};
  const built = road.built && !edit && weak.length > 0;
  const pts = points(all);
  const lv = LEVELS.filter((l) => pts >= l[0]).pop();
  const nx = LEVELS.find((l) => l[0] > pts);
  const ok = !!cur && !!target && weak.length > 0 && (idx(target) < idx(cur) || cur === 'A*');
  const how = HOW[sid] || HOW.maths;

  let weakest = null;
  if (R && R.ok) S.comps.forEach((c, i) => { const f = (+R.v[i]) / c.max; if (!weakest || f < weakest.f) weakest = { i, f, c, raw: +R.v[i] }; });
  const ids = Object.keys(names);
  const matches = (id) => !!weakest && tags[id].includes(weakest.i);
  const allMatch = ids.every(matches);
  const picks = ids.filter(matches).slice(0, 6);
  const gap = R && R.t && r && target && typeof R.t[target] === 'number' ? R.t[target] - r.m : null;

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
          <div><div className="mut">Your points</div><div className="bignum">{pts}</div></div>
          <div style={{ textAlign: 'right' }}><b>{lv[1]}</b><div className="mut">{nx ? (nx[0] - pts) + ' to ' + nx[1] : 'Top level. Respect.'}</div></div>
        </div>
        <div className="xp"><i style={{ width: (nx ? ((pts - lv[0]) / (nx[0] - lv[0])) * 100 : 100) + '%' }} /></div>
        <div className="ach2">{BADGES.map(([n, ic, t]) => <span key={t} className={'a2' + (pts >= n ? ' on' : '')}>{ic} {t}</span>)}</div>
      </section>

      <div className="pills">{me.subjects.map((k) => <button key={k} className={sid === k ? 'on' : ''} onClick={() => { setSid(k); setEdit(false); }}>{short(k)}</button>)}</div>

      {!built && (
        <section className="card rise">
          <h3>{short(sid)}: let's get you there</h3>
          <div className="mut">Built on the 2027 syllabus. {SRC[sid]}.</div>
          {R && R.ok && r && (
            <div className="snap">
              <div>Right now: <b>{r.grade}</b> ({r.pum} PUM)</div>
              {weakest && <div>Weakest paper: <b>{weakest.c.n}</b> ({weakest.raw} / {weakest.c.max})</div>}
            </div>
          )}
          {R && !R.ok && <div className="snap"><div>Enter every paper in the calculator and this gets personal: we will find your weakest paper for you.</div></div>}
          <div className="row"><b>1. I am at</b>
            <select value={cur} onChange={(e) => setRoad(sid, { cur: e.target.value })}>
              <option value="">Pick a grade</option>{[...GR, 'U'].map((g) => <option key={g}>{g}</option>)}
            </select>
            {r && !road.cur && <span className="mut">taken from your marks</span>}
          </div>
          <div className="row"><b>2. I want</b>
            <select value={target} onChange={(e) => setRoad(sid, { target: e.target.value })}>
              <option value="">Pick a grade</option>{GR.map((g) => <option key={g}>{g}</option>)}
            </select>
            {gap !== null && gap > 0 && <span className="mut">that is {gap.toFixed(1)} weighted marks away (of {R.t.max})</span>}
            {cur && target && !ok && weak.length > 0 && <span className="mut">Aim higher than where you are.</span>}
          </div>
          <div className="row"><b>3. I struggle with</b>
            {weakest && !allMatch && <button className="ghost sm" onClick={() => setRoad(sid, { weak: picks })}>✨ Pick for my weakest paper</button>}
            {weak.length > 0 && <button className="ghost sm" onClick={() => setRoad(sid, { weak: [] })}>Clear</button>}
          </div>
          {groups.map((g) => (
            <div key={g.g} style={{ marginTop: 10 }}>
              <div className="mut" style={{ fontWeight: 600, marginBottom: 6 }}>{g.g}</div>
              <div className="tchips">
                {g.t.map(([id, n]) => <button key={id} className={'tchip' + (weak.includes(id) ? ' on' : '')} onClick={() => toggleWeak(id)}>{!allMatch && matches(id) ? '★ ' : ''}{n}</button>)}
              </div>
            </div>
          ))}
          <div className="row" style={{ marginTop: 16 }}>
            <button disabled={!ok} onClick={build}>Build my roadmap</button>
            {!ok && <span className="mut">Pick a grade, a higher target and at least one topic.</span>}
          </div>
        </section>
      )}

      {built && (<>
        <section className="card rise">
          <div className="chead"><div><h3>{short(sid)}: {cur} → {target}</h3><div className="mut">{count} of {total} steps done across {weak.length} topics</div></div><span className="grow" /><button className="ghost sm" onClick={() => setEdit(true)}>Change plan</button></div>
          <div className="ladder">
            <div className="ltrack"><i style={{ width: pct * 100 + '%' }} /></div>
            <div className="lrungs">
              {rungs.map((g, i) => (
                <span key={g} className={'lr' + (pct >= (rungs.length > 1 ? i / (rungs.length - 1) : 1) - 1e-9 ? ' lit' : '')}>{g}</span>
              ))}
            </div>
          </div>
          <div className="mut" style={{ marginTop: 10 }}>{pct >= 1 ? 'Roadmap cleared. Update your marks and see how far you moved.' : Math.round(pct * 100) + '% done. This tracks your effort, not a predicted mark.'}</div>
        </section>
        {weak.map((id) => {
          const dn = STEPS.filter(([s]) => done[id + ':' + s]).length;
          const pap = tags[id].map((i) => S.comps[i] && S.comps[i].n).filter(Boolean).join(' · ');
          return (
            <section className="card rise" key={id}>
              <div className="chead"><div style={{ flex: 1 }}><h3>{names[id]}</h3>{pap && <div className="mut">Shows up in: {pap}</div>}</div>{dn === 3 ? <span className="st official">Nailed it</span> : <span className="mut">{dn} / 3</span>}</div>
              {STEPS.map(([s, t, p], i) => (
                <label className={'stp' + (done[id + ':' + s] ? ' ck' : '')} key={s}>
                  <input type="checkbox" checked={!!done[id + ':' + s]} onChange={() => toggle(id, s)} />
                  <span><b>{t}</b><small>{how[i]}</small></span>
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