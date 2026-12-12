'use client';
import './train.css';
import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import { SUBJECTS } from './data';

const NAMES = { learn: 'Learn it', drill: 'Drill it', prove: 'Prove it' };
const LOAD = { learn: 'Writing your lesson...', drill: 'Setting 5 questions just for you...', prove: 'Setting your exam question...' };

async function call(body) {
  const { data } = await supabase.auth.getSession();
  const r = await fetch('/api/train', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: data.session.access_token, ...body }) });
  return r.json();
}

export default function Trainer({ job, onClose, onResult, onAsk }) {
  const [phase, setPhase] = useState('loading');
  const [data, setData] = useState(null);
  const [ans, setAns] = useState({});
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [left, setLeft] = useState(null);
  const S = SUBJECTS[job.sid];
  const ctx = { sid: job.sid, subject: S.name + ' (' + S.code + ')', topic: job.topic, cur: job.cur, target: job.target, papers: job.papers, gaps: job.gaps };
  const alive = useRef(true);

  const gen = async () => {
    setPhase('loading'); setAns({}); setRes(null); setErr(''); setLeft(null);
    const j = await call({ action: job.stage, ...ctx });
    if (!alive.current) return;
    if (j.error) { setErr(j.error); setPhase('error'); return; }
    setData(j);
    if (job.stage === 'prove' && j.mins) setLeft(j.mins * 60);
    setPhase('work');
  };
  useEffect(() => { alive.current = true; gen(); return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (phase !== 'work' || left === null) return;
    const id = setInterval(() => setLeft((x) => (x === null ? x : Math.max(0, x - 1))), 1000);
    return () => clearInterval(id);
  }, [phase, left === null]);

  const submit = async () => {
    setPhase('marking'); setErr('');
    const j = await call({ action: 'mark', ...ctx, questions: data.questions, answers: ans, scenario: data.scenario || '' });
    if (!alive.current) return;
    if (j.error) { setErr(j.error); setPhase('work'); return; }
    setRes(j); setPhase('result'); setLeft(null);
    onResult(job, j.max ? Math.round((100 * j.total) / j.max) : 0, j.gaps || []);
  };

  const pct = res && res.max ? Math.round((100 * res.total) / res.max) : 0;
  const mm = left === null ? '' : String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
  const any = Object.values(ans).some((x) => String(x || '').trim());

  return (
    <div className="overlay" onClick={(e) => { if (e.target === e.currentTarget && phase !== 'marking') onClose(); }}>
      <div className="modal wide">
        <div className="thead">
          <div><b>{NAMES[job.stage]}</b><div className="mut">{job.topic}</div></div>
          <span className="grow" />
          {phase === 'work' && left !== null && <span className="timer">⏱ {mm}</span>}
          <button className="ghost sm" onClick={onClose} disabled={phase === 'marking'}>✕</button>
        </div>

        {phase === 'loading' && <div className="tload"><div className="spin" style={{ margin: '12px auto' }} /><div className="mut">{LOAD[job.stage]}</div></div>}
        {phase === 'error' && <div><div className="err">{err}</div><button onClick={gen}>Try again</button></div>}

        {(phase === 'work' || phase === 'marking') && data && (<>
          {job.stage === 'learn' && (<>
            <h3>{data.title}</h3>
            <div className="lbox"><h4>Key points</h4><ul>{data.points.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
            {data.example && data.example.q && <div className="lbox"><h4>Worked example</h4><p><b>Q:</b> {data.example.q}</p><p><b>A:</b> {data.example.a}</p></div>}
            {data.traps.length > 0 && <div className="lbox"><h4>Where marks get lost</h4><ul>{data.traps.map((p, i) => <li key={i}>{p}</li>)}</ul></div>}
            <h4 style={{ margin: '14px 0 0' }}>Quick check</h4>
          </>)}
          {job.stage === 'prove' && <div className="mut" style={{ margin: '4px 0 8px' }}>Suggested time: {data.mins} minutes. Treat it like the real paper.</div>}
          {data.scenario && <div className="lbox"><p>{data.scenario}</p></div>}
          {data.questions.map((q, i) => (
            <div className="qb" key={q.id}>
              <div className="qh"><b>Q{i + 1}</b><span>[{q.marks} {q.marks === 1 ? 'mark' : 'marks'}]</span></div>
              <div className="qt">{q.q}</div>
              <textarea className="qa" placeholder="Your answer. Show your working." value={ans[q.id] || ''} onChange={(e) => setAns({ ...ans, [q.id]: e.target.value })} disabled={phase === 'marking'} />
            </div>
          ))}
          {err && <div className="err">{err}</div>}
          <div className="row"><button onClick={submit} disabled={phase === 'marking' || !any}>{phase === 'marking' ? 'Marking like an examiner...' : 'Mark my answers'}</button></div>
        </>)}

        {phase === 'result' && res && (<>
          <div className="scoreline"><b>{res.total} / {res.max}</b><span className="mut">{pct}%</span>{pct >= 60 ? <span className="st official">Stage passed</span> : <span className="st wait">Not yet, go again</span>}</div>
          {res.next && <div className="snap"><div>{res.next}</div></div>}
          {data.questions.map((q, i) => {
            const r = res.results.find((x) => x.id === q.id) || { got: 0, max: q.marks, feedback: '', model: '' };
            return (
              <div className={'rq ' + (r.got === r.max ? 'full' : r.got === 0 ? 'zero' : 'part')} key={q.id}>
                <div className="qh"><b>Q{i + 1}</b><span>{r.got} / {r.max}</span></div>
                <div>{r.feedback}</div>
                {r.model && <details><summary>Model answer</summary><div style={{ whiteSpace: 'pre-wrap', marginTop: 4 }}>{r.model}</div></details>}
              </div>
            );
          })}
          {res.gaps && res.gaps.length > 0 && <div className="gapchips"><span className="mut">Fix next:</span>{res.gaps.map((g) => <span className="g" key={g}>{g}</span>)}</div>}
          <div className="row" style={{ marginTop: 14 }}>
            <button onClick={gen}>New set of questions</button>
            <button className="ghost" onClick={() => onAsk(job.sid, 'I just did ' + job.topic + ' practice and I am weak on: ' + ((res.gaps || []).join('; ') || job.topic) + '. Teach me these step by step.')}>🤖 Teach me my gaps</button>
            <button className="ghost" onClick={onClose}>Done</button>
          </div>
          <div className="mut" style={{ marginTop: 8 }}>AI marking is a strong guide, not the official mark. If a mark looks wrong, check it with your teacher.</div>
        </>)}
      </div>
    </div>
  );
}