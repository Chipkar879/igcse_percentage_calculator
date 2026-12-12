'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import { SUBJECTS } from './data';

const CHIPS = ['Explain it simply', 'Give me 3 practice questions', 'Show the steps', 'What mistakes do people make?'];
const short = (k) => SUBJECTS[k].name.split(' (')[0];

export default function Tutor({ me, seed }) {
  const [sid, setSid] = useState(seed && me.subjects.includes(seed.sid) ? seed.sid : me.subjects[0]);
  const [msgs, setMsgs] = useState([]);
  const [q, setQ] = useState(seed ? seed.text : '');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);
  useEffect(() => { if (msgs.length && end.current) end.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [msgs, busy]);

  const send = async (text) => {
    const question = (text === undefined ? q : text).trim();
    if (!question || busy) return;
    const next = [...msgs, { role: 'user', text: question }];
    setMsgs(next); setQ(''); setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch('/api/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: data.session.access_token, sid, subject: SUBJECTS[sid].name + ' (' + SUBJECTS[sid].code + ')', question, history: msgs.slice(-6) }),
      });
      const j = await r.json();
      setMsgs([...next, { role: 'ai', text: j.error ? '⚠️ ' + j.error : j.answer }]);
    } catch (e) { setMsgs([...next, { role: 'ai', text: '⚠️ ' + e.message }]); }
    setBusy(false);
  };

  return (
    <div>
      <div className="pills">{me.subjects.map((k) => <button key={k} className={sid === k ? 'on' : ''} onClick={() => setSid(k)}>{short(k)}</button>)}</div>
      <section className="card rise">
        <h3>Stuck on {short(sid)}? Ask away.</h3>
        <div className="mut" style={{ marginBottom: 10 }}>Sticks to the 2027 syllabus. It can slip up, so double-check big answers with your teacher.</div>
        <div className="chat">
          {msgs.length === 0 && <div className="tchips">{CHIPS.map((c) => <button key={c} className="tchip" onClick={() => setQ(c + ': ')}>{c}</button>)}</div>}
          {msgs.map((m, i) => <div key={i} className={'bub ' + m.role}>{m.text}</div>)}
          {busy && <div className="bub ai"><span className="mut">Thinking...</span></div>}
          <div ref={end} />
        </div>
        <div className="row" style={{ marginTop: 12, alignItems: 'flex-end' }}>
          <textarea className="ask" placeholder="Type your doubt..." value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
          <button onClick={() => send()} disabled={busy || !q.trim()}>Ask</button>
        </div>
      </section>
    </div>
  );
}