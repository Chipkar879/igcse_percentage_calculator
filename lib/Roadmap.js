'use client';
import { useState } from 'react';
import { SUBJECTS } from './data';
import { SYLLABUS, SRC } from './syllabus';
import { fireConfetti } from './ui';

const GR = ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const GCOL = { 'A*': '#0f5132', A: '#86efac', B: '#2563eb', C: '#facc15', D: '#f97316', E: '#dc2626', F: '#7f1d1d', G: '#000000', U: '#000000' };
const GTX = { 'A*': '#fff', A: '#0b3d1f', B: '#fff', C: '#3b2f00', D: '#2b1200', E: '#fff', F: '#fff', G: '#fff', U: '#fff' };
const STEPS = [['learn', 'Learn it', 10], ['practice', 'Drill it', 20], ['test', 'Prove it', 30]];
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
const MILES = [[0.25, '🥉', 'Warm-up done', 25], [0.5, '🥈', 'Halfway hero', 25], [0.75, '🥇', 'Almost there', 50], [1, '🏆', 'Roadmap cleared', 100]];
const idx = (g) => (g === 'U' ? 8 : GR.indexOf(g));
const short = (k) => SUBJECTS[k].name.split(' (')[0];
const topicIds = (sid) => { const o = {}; (SYLLABUS[sid] || []).forEach((g) => g.t.forEach(([id]) => { o[id] = 1; })); return o; };

function totalPoints(all) {
  let pts = 0;
  Object.entries(all || {}).forEach(([sid, r]) => {
    if (!r || !SUBJECTS[sid]) return;
    const ids = topicIds(sid);
    const weak = (r.weak || []).filter((id) => ids[id]);
    const done = r.done || {};
    let c = 0;
    weak.forEach((id) => STEPS.forEach(([s, , p]) => { if (done[id + ':' + s]) { pts += p; c++; } }));
    const pct = weak.length && r.built ? c / (weak.length * 3) : 0;
    MILES.forEach(([m, , , b]) => { if (pct >= m - 1e-9) pts += b; });
  });
  return pts;
}

function Journey({ rungs, pct }) {
  const n = rungs.length;
  return (
    <div className="jr">
      <div className="jline"><i style={{ width: pct * 100 + '%' }} /></div>
      {rungs.map((g, i) => {
        const at = n > 1 ? i / (n - 1) : 1;
        const lit = pct >= at - 1e-9;
        return (
          <div key={g} className={'jn' + (lit ? ' lit' : '')} style={{ left: at * 100 + '%' }}>
            <span style={lit ? { background: GCOL[g], color: GTX[g], borderColor: GCOL[g] } : null}>{g}</span>
          </div>
        );
      })}
      <div className="climber" style={{ left: pct * 100 + '%' }}>🧗</div>
    </div>
  );
}

function GradeChips({ value, onPick, blocked }) {
  return (
    <div className="gchips">
      {GR.map((g) => (
        <button key={g} disabled={blocked ? blocked(g) : false} className={'gc' + (value === g ? ' on' : '')}
          style={value === g ? { background: GCOL[g], color: GTX[g], borderColor: GCOL[g] } : null} onClick={() => onPick(g)}>{g}</button>
      ))}
    </div>
  );
}

export default function Roadmap({ me, res, marks, setRoad, posts, files, onAsk, onTopic }) {
  const [sid, setSid] = useState(me.subjects[0]);
  const [edit, setEdit] = useState(false);
  const [openId, setOpenId] = useState(undefined);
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
  const pts = totalPoints(all);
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

  const stepsDone = (id) => STEPS.filter(([s]) => done[id + ':' + s]).length;
  const total = weak.length * 3;
  const count = weak.reduce((a, id) => a + stepsDone(id), 0);
  const pct = total ? count / total : 0;
  const nailed = weak.filter((id) => stepsDone(id) === 3).length;
  const rungs = [];
  if (cur && target && idx(target) <= idx(cur)) { for (let i = idx(cur); i >= idx(target); i--) rungs.push(i === 8 ? 'U' : GR[i]); }
  const auto = weak.find((id) => stepsDone(id) < 3) || null;
  const focus = openId === undefined ? auto : openId;

  const toggle = (id, st) => {
    const k = id + ':' + st;
    const nd = { ...done };
    if (nd[k]) delete nd[k]; else nd[k] = true;
    setRoad(sid, { done: nd });
    if (!done[k]) {
      const topicDone = STEPS.every(([s]) => s === st || nd[id + ':' + s]);
      const newPct = (count + 1) / total;
      const crossed = MILES.some(([m]) => newPct >= m - 1e-9 && pct < m - 1e-9);
      if (topicDone || crossed) fireConfetti();
    }
  };
  const toggleWeak = (id) => setRoad(sid, { weak: weak.includes(id) ? weak.filter((x) => x !== id) : [...weak, id] });
  const build = () => { setRoad(sid, { cur, target, weak, built: true }); setEdit(false); setOpenId(undefined); };
  const nDoubts = (id) => posts.filter((p) => p.kind === 'doubt' && p.subject === sid && p.topic === id).length;
  const nFiles = (id) => files.filter((f) => f.subject === sid && !f.group_id && f.topic === id).length;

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

      <div className="pills">{me.subjects.map((k) => <button key={k} className={sid === k ? 'on' : ''} onClick={() => { setSid(k); setEdit(false); setOpenId(undefined); }}>{short(k)}</button>)}</div>

      {!built && (
        <section className="card rise">
          <h3>{short(sid)}: plan your climb</h3>
          <div className="mut">Built on the 2027 syllabus. {SRC[sid]}.</div>
          {R && R.ok && r && (
            <div className="snap">
              <div>Right now: <b>{r.grade}</b> ({r.pum} PUM)</div>
              {weakest && <div>Weakest paper: <b>{weakest.c.n}</b> ({weakest.raw} / {weakest.c.max})</div>}
            </div>
          )}
          {R && !R.ok && <div className="snap"><div>Enter every paper in the calculator and we will find your weakest paper for you.</div></div>}

          <div className="stg"><span className="sn">1</span><b>Where are you now?</b>{r && !road.cur && <span className="mut">filled from your marks</span>}</div>
          <GradeChips value={cur} onPick={(g) => setRoad(sid, { cur: g })} />

          <div className="stg"><span className="sn">2</span><b>Where do you want to be?</b>
            {gap !== null && gap > 0 && <span className="mut">{gap.toFixed(1)} weighted marks away (of {R.t.max})</span>}</div>
          <GradeChips value={target} onPick={(g) => setRoad(sid, { target: g })} blocked={(g) => !!cur && idx(g) >= idx(cur) && !(cur === 'A*' && g === 'A*')} />

          {rungs.length > 0 && <Journey rungs={rungs} pct={0} />}

          <div className="stg"><span className="sn">3</span><b>What feels shaky?</b>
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
            <button disabled={!ok} onClick={build}>Build my roadmap 🚀</button>
            {!ok && <span className="mut">Pick a grade, a higher target and at least one topic.</span>}
          </div>
        </section>
      )}

      {built && (<>
        <section className="card rise">
          <div className="chead"><div><h3>{short(sid)}: {cur} → {target}</h3><div className="mut">{count} of {total} steps done · {nailed} of {weak.length} topics nailed</div></div><span className="grow" /><button className="ghost sm" onClick={() => setEdit(true)}>Change plan</button></div>
          <Journey rungs={rungs} pct={pct} />
          <div className="jstats">
            <div><b>{Math.round(pct * 100)}%</b><small>of the way to {target}</small></div>
            <div><b>{total - count}</b><small>steps to go</small></div>
            <div><b>{nailed}</b><small>topics nailed</small></div>
          </div>
          <div className="mut" style={{ marginTop: 8 }}>{pct >= 1 ? 'Roadmap cleared. Update your marks and see how far you moved.' : 'Every tick moves you up. This tracks your prep, your marks still decide the grade.'}</div>
        </section>

        <div className="trail" style={{ '--p': pct * 100 + '%' }}>
          <div className="tline"><i /></div>
          {weak.map((id, i) => {
            const dn = stepsDone(id);
            const st = dn === 3 ? 'done' : dn > 0 ? 'part' : 'todo';
            const side = i % 2 ? 'r' : 'l';
            const isOpen = focus === id;
            const pap = tags[id].map((k) => S.comps[k] && S.comps[k].n).filter(Boolean).join(' · ');
            const lab = <div className={'tlab ' + side}><b>{names[id]}</b><span>{'★'.repeat(dn)}{'☆'.repeat(3 - dn)}</span></div>;
            return (
              <div className={'tn ' + side} key={id}>
                {side === 'l' ? lab : <span />}
                <button className={'node ' + st + (isOpen ? ' sel' : '')} style={{ '--d': dn }} onClick={() => setOpenId(isOpen ? null : id)}><b>{dn === 3 ? '✓' : i + 1}</b></button>
                {side === 'r' ? lab : <span />}
                {isOpen && (
                  <div className="card tcard rise">
                    <div className="chead"><div style={{ flex: 1 }}><h3>{names[id]}</h3>{pap && <div className="mut">Shows up in: {pap}</div>}</div>{dn === 3 ? <span className="st official">Nailed it</span> : <span className="mut">{dn} / 3</span>}</div>
                    {STEPS.map(([s, t, p], k) => (
                      <label className={'stp' + (done[id + ':' + s] ? ' ck' : '')} key={s}>
                        <input type="checkbox" checked={!!done[id + ':' + s]} onChange={() => toggle(id, s)} />
                        <span><b>{t}</b><small>{how[k]}</small></span>
                        <em>+{p}</em>
                      </label>
                    ))}
                    <div className="row" style={{ marginTop: 8 }}>
                      <button className="ghost sm" onClick={() => onAsk(sid, 'Explain "' + names[id] + '" simply and give me 3 practice questions')}>🤖 Ask AI</button>
                      <button className="ghost sm" onClick={() => onTopic(sid, id, 'doubts')}>💬 Doubts ({nDoubts(id)})</button>
                      <button className="ghost sm" onClick={() => onTopic(sid, id, 'materials')}>📂 Files ({nFiles(id)})</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <div className="tn"><span /><div className={'node flag' + (pct >= 1 ? ' done' : '')}><b>🏁</b></div><div className="tlab r"><b>{target}</b><span>{pct >= 1 ? 'Prep complete' : 'Finish line'}</span></div></div>
        </div>

        <section className="card">
          <h3>Rewards on this roadmap</h3>
          <div className="chests">
            {MILES.map(([m, ic, t, b]) => {
              const on = pct >= m - 1e-9;
              return <div key={t} className={'chest' + (on ? ' on' : '')}><span>{on ? ic : '🔒'}</span><b>{t}</b><small>{Math.round(m * 100)}% · +{b} pts</small></div>;
            })}
          </div>
        </section>
      </>)}
    </div>
  );
}