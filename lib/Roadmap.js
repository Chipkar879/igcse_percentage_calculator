'use client';
import './train.css';
import { useRef, useState } from 'react';
import { SUBJECTS } from './data';
import { SYLLABUS, SRC } from './syllabus';
import { fireConfetti } from './ui';
import Trainer from './Trainer';

const GR = ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const GCOL = { 'A*': '#0f5132', A: '#86efac', B: '#2563eb', C: '#facc15', D: '#f97316', E: '#dc2626', F: '#7f1d1d', G: '#000000', U: '#000000' };
const GTX = { 'A*': '#fff', A: '#0b3d1f', B: '#fff', C: '#3b2f00', D: '#2b1200', E: '#fff', F: '#fff', G: '#fff', U: '#fff' };
const STAGES = [
  ['l', 'learn', 'Learn it', 'AI mini-lesson and a quick check', 10],
  ['d', 'drill', 'Drill it', '5 exam-style questions, marked by AI', 20],
  ['p', 'prove', 'Prove it', 'Timed exam question, marked like an examiner', 30],
];
const PASS = 60;
const LEVELS = [[0, 'Rookie'], [50, 'Warming up'], [150, 'On a roll'], [300, 'Unstoppable'], [500, 'Legend']];
const BADGES = [[10, '🌱', 'First step'], [100, '🔥', '100 points'], [250, '💎', '250 points'], [500, '🏆', '500 points']];
const MILES = [[0.25, '🥉', 'Warm-up done', 25], [0.5, '🥈', 'Halfway hero', 25], [0.75, '🥇', 'Almost there', 50], [1, '🏆', 'Roadmap cleared', 100]];
const idx = (g) => (g === 'U' ? 8 : GR.indexOf(g));
const short = (k) => SUBJECTS[k].name.split(' (')[0];
const has = (v) => typeof v === 'number';
const unlocked = (m, k) => k === 'l' || (k === 'd' && has(m.l)) || (k === 'p' && has(m.d));
const mastery = (m) => Math.round(((m.l || 0) + (m.d || 0) + (m.p || 0)) / 3);
const passedN = (m) => STAGES.filter(([k]) => (m[k] || 0) >= PASS).length;
const topicIds = (sid) => { const o = {}; (SYLLABUS[sid] || []).forEach((g) => g.t.forEach(([id]) => { o[id] = 1; })); return o; };

function totalPoints(all) {
  let pts = 0;
  Object.entries(all || {}).forEach(([sid, r]) => {
    if (!r || !SUBJECTS[sid]) return;
    const ids = topicIds(sid);
    const weak = (r.weak || []).filter((id) => ids[id]);
    const M = r.m || {};
    let ps = 0;
    weak.forEach((id) => { const m = M[id] || {}; STAGES.forEach(([k, , , , p]) => { pts += Math.round(((m[k] || 0) / 100) * p); }); ps += passedN(m); });
    const pct = weak.length && r.built ? ps / (weak.length * 3) : 0;
    MILES.forEach(([x, , , b]) => { if (pct >= x - 1e-9) pts += b; });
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
  const [job, setJob] = useState(null);
  const all = marks._road || {};
  const roadRef = useRef(all);
  roadRef.current = all;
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
  const M = road.m || {};
  const mm = (id) => M[id] || {};
  const built = road.built && !edit && weak.length > 0;
  const pts = totalPoints(all);
  const lv = LEVELS.filter((l) => pts >= l[0]).pop();
  const nx = LEVELS.find((l) => l[0] > pts);
  const ok = !!cur && !!target && weak.length > 0 && (idx(target) < idx(cur) || cur === 'A*');

  let weakest = null;
  if (R && R.ok) S.comps.forEach((c, i) => { const f = (+R.v[i]) / c.max; if (!weakest || f < weakest.f) weakest = { i, f, c, raw: +R.v[i] }; });
  const ids = Object.keys(names);
  const matches = (id) => !!weakest && tags[id].includes(weakest.i);
  const allMatch = ids.every(matches);
  const picks = ids.filter(matches).slice(0, 6);
  const gap = R && R.t && r && target && typeof R.t[target] === 'number' ? R.t[target] - r.m : null;

  const total = weak.length * 3;
  const passedCount = weak.reduce((a, id) => a + passedN(mm(id)), 0);
  const pct = total ? passedCount / total : 0;
  const nailed = weak.filter((id) => passedN(mm(id)) === 3).length;
  const ready = weak.length ? Math.round(weak.reduce((a, id) => a + mastery(mm(id)), 0) / weak.length) : 0;
  const rungs = [];
  if (cur && target && idx(target) <= idx(cur)) { for (let i = idx(cur); i >= idx(target); i--) rungs.push(i === 8 ? 'U' : GR[i]); }

  let next = null;
  weak.forEach((id) => {
    const m = mm(id);
    const st = STAGES.find(([k]) => (m[k] || 0) < PASS && unlocked(m, k));
    if (!st) return;
    const ms = mastery(m);
    if (!next || ms < next.ms) next = { id, st, ms };
  });
  const focus = openId === undefined ? (next ? next.id : null) : openId;

  const start = (id, stage) => setJob({
    sid, topicId: id, topic: names[id], stage, cur, target,
    papers: tags[id].map((k) => S.comps[k] && S.comps[k].n).filter(Boolean),
    gaps: mm(id).gaps || [],
  });
  const onResult = (j, score, gaps) => {
    const cr = roadRef.current[j.sid] || {};
    const m = { ...(cr.m || {}) };
    const old = m[j.topicId] || {};
    const k = STAGES.find((s) => s[1] === j.stage)[0];
    const was = (old[k] || 0) >= PASS;
    m[j.topicId] = { ...old, [k]: Math.max(has(old[k]) ? old[k] : 0, score), gaps: gaps.length ? gaps : old.gaps || [], n: (old.n || 0) + 1 };
    setRoad(j.sid, { m });
    if (score >= PASS && !was) fireConfetti();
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
            <button disabled={!ok} onClick={build}>Start training 🚀</button>
            {!ok && <span className="mut">Pick a grade, a higher target and at least one topic.</span>}
          </div>
        </section>
      )}

      {built && (<>
        <section className="card rise">
          <div className="chead"><div><h3>{short(sid)}: {cur} → {target}</h3><div className="mut">{passedCount} of {total} stages passed · {nailed} of {weak.length} topics nailed</div></div><span className="grow" /><button className="ghost sm" onClick={() => setEdit(true)}>Change plan</button></div>
          <Journey rungs={rungs} pct={pct} />
          <div className="jstats">
            <div><b>{Math.round(pct * 100)}%</b><small>of the way to {target}</small></div>
            <div><b>{ready}%</b><small>exam-ready (avg score)</small></div>
            <div><b>{nailed}</b><small>topics nailed</small></div>
          </div>
          <div className="mut" style={{ marginTop: 8 }}>You only move up by passing AI-marked stages (60%+). Your real marks still decide the grade.</div>
        </section>

        {next ? (
          <section className="card upnext rise">
            <div style={{ flex: 1 }}><b>Up next: {next.st[2]}</b><div className="mut">{names[next.id]}, your weakest topic right now</div></div>
            <button onClick={() => start(next.id, next.st[1])}>🎯 Train me</button>
          </section>
        ) : (
          <section className="card upnext rise"><div><b>Every stage passed 🎉</b><div className="mut">Update your marks in the calculator to see how far you moved, or change your plan for a new target.</div></div></section>
        )}

        <div className="trail" style={{ '--p': pct * 100 + '%' }}>
          <div className="tline"><i /></div>
          {weak.map((id, i) => {
            const m = mm(id);
            const dn = passedN(m);
            const st = dn === 3 ? 'done' : dn > 0 ? 'part' : 'todo';
            const side = i % 2 ? 'r' : 'l';
            const isOpen = focus === id;
            const pap = tags[id].map((k) => S.comps[k] && S.comps[k].n).filter(Boolean).join(' · ');
            const lab = <div className={'tlab ' + side}><b>{names[id]}</b><span>{has(m.l) || has(m.d) || has(m.p) ? mastery(m) + '% ready' : 'not started'}</span></div>;
            return (
              <div className={'tn ' + side} key={id}>
                {side === 'l' ? lab : <span />}
                <button className={'node ' + st + (isOpen ? ' sel' : '')} style={{ '--d': dn }} onClick={() => setOpenId(isOpen ? null : id)}><b>{dn === 3 ? '✓' : i + 1}</b></button>
                {side === 'r' ? lab : <span />}
                {isOpen && (
                  <div className="card tcard rise">
                    <div className="chead"><div style={{ flex: 1 }}><h3>{names[id]}</h3>{pap && <div className="mut">Shows up in: {pap}</div>}</div>{dn === 3 ? <span className="st official">Nailed it</span> : <span className="mut">{dn} / 3 passed</span>}</div>
                    {STAGES.map(([k, name, label, desc]) => {
                      const sc = m[k];
                      const done = has(sc);
                      const open = unlocked(m, k);
                      return (
                        <div className="stg2" key={k}>
                          <div className="sinfo"><b>{label}</b><small>{open ? desc : 'Do the stage before this one first'}</small></div>
                          {done && <span className={'score ' + (sc >= PASS ? 'ok' : 'no')}>{sc}%</span>}
                          <button className={done ? 'ghost sm' : 'sm'} disabled={!open} onClick={() => start(id, name)}>{!open ? '🔒' : done ? 'Retry' : 'Start'}</button>
                        </div>
                      );
                    })}
                    {(m.gaps || []).length > 0 && <div className="gapchips"><span className="mut">Fix next:</span>{m.gaps.map((g) => <span className="g" key={g}>{g}</span>)}</div>}
                    <div className="row" style={{ marginTop: 10 }}>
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
            {MILES.map(([x, ic, t, b]) => {
              const on = pct >= x - 1e-9;
              return <div key={t} className={'chest' + (on ? ' on' : '')}><span>{on ? ic : '🔒'}</span><b>{t}</b><small>{Math.round(x * 100)}% · +{b} pts</small></div>;
            })}
          </div>
        </section>
      </>)}

      {job && <Trainer job={job} onClose={() => setJob(null)} onResult={onResult} onAsk={(s, t) => { setJob(null); onAsk(s, t); }} />}
    </div>
  );
}