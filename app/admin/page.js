'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import GoogleButton from '@/lib/GoogleButton';
import { ADMIN, SUBJECTS, SERIES, buildRoster, sortSubs } from '@/lib/data';
import { Shell, Nav, ThemeButton, CountUp, fireConfetti } from '@/lib/ui';

const G = ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const seriesFor = (k) => SUBJECTS[k].only || Object.keys(SERIES);

export default function Admin() {
  const [u, setU] = useState(undefined), [act, setAct] = useState({}), [have, setHave] = useState([]);
  const [sid, setSid] = useState('maths'), [ser, setSer] = useState('may-jun-2026');
  const [draft, setDraft] = useState(''), [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false), [over, setOver] = useState(false);
  const [rcfg, setRcfg] = useState({}), [nm, setNm] = useState(''), [em, setEm] = useState(''), [subs, setSubs] = useState([]);
  const isAdmin = (u?.email || '').toLowerCase() === ADMIN;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setU(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setU(s?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const refresh = async () => {
    const a = await supabase.from('config').select('data').eq('id', 'active').maybeSingle();
    const t = await supabase.from('thresholds').select('id');
    setAct(a.data?.data || {});
    setHave((t.data || []).map((r) => r.id));
    const ro = await supabase.from('config').select('data').eq('id', 'roster').maybeSingle();
    setRcfg((ro.data && ro.data.data) || {});
  };
  useEffect(() => { if (isAdmin) refresh(); }, [isAdmin]);

  if (u === undefined) return <Shell><div className="spin" /></Shell>;
  if (!u) return (
    <Shell><div className="loginwrap"><div className="card logincard rise">
      <img src="/logo.png" alt="Shikha Academy" className="logo lg" />
      <h1>Admin</h1>
      <p className="mut">Sign in with the admin Google account.</p>
      <GoogleButton />
    </div></div></Shell>
  );
  if (!isAdmin) return (
    <Shell><div className="loginwrap"><div className="card logincard">
      <h1 style={{ fontSize: '1.3rem' }}>Not allowed</h1>
      <p className="mut">This page is for the admin only.</p>
      <button onClick={() => supabase.auth.signOut()}>Sign out</button>
    </div></div></Shell>
  );

  const total = Object.keys(SUBJECTS).reduce((a, k) => a + seriesFor(k).length, 0);
  const validHave = have.filter((id) => Object.keys(SUBJECTS).some((k) => seriesFor(k).some((s) => id === k + '_' + s))).length;
  const expected = SUBJECTS[sid].comps.reduce((a, c) => a + c.w, 0);

  const SH = { maths: 'Maths', esl: 'ESL', hindi: 'Hindi', art: 'Art', gp: 'G.P', ent: 'Enterprise', sci: 'Science' };
  const OPT = ['sci', 'ent', 'hindi', 'gp', 'art'];
  const guess = (n) => { const w = n.trim().toLowerCase().split(/\s+/).filter(Boolean); return w.length ? w.join('.') + '@shikhaacademy.org' : ''; };
  const roster = buildRoster(rcfg);
  const saveRoster = async (n, ok) => {
    const { error } = await supabase.from('config').upsert({ id: 'roster', data: n });
    if (error) { setMsg(error.message); return false; }
    setRcfg(n); setMsg(ok); return true;
  };
  const removeStudent = (p) => {
    if (!window.confirm('Remove ' + p.name + ' from the class? Their marks are kept and you can restore them later.')) return;
    const label = 'Removed on ' + new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) + ' IST';
    saveRoster({ ...rcfg, removed: { ...(rcfg.removed || {}), [p.email]: { label } } }, p.name + ' removed from the class.');
  };
  const restoreStudent = (p) => {
    const rm = { ...(rcfg.removed || {}) };
    if (rm[p.email]) { delete rm[p.email]; saveRoster({ ...rcfg, removed: rm }, p.name + ' restored.'); }
    else { setNm(p.name); setEm(p.email); setSubs([]); setMsg('Tick ' + p.name + "'s optional subjects below, then press Add student to bring them back."); }
  };
  const addStudent = () => {
    const name = nm.trim(), email = em.trim().toLowerCase();
    if (!name) return setMsg('Enter the student name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setMsg('Enter a valid email address.');
    const list = (rcfg.added || []).filter((x) => x.email !== email);
    const rm = { ...(rcfg.removed || {}) }; delete rm[email];
    saveRoster({ ...rcfg, added: [...list, { name, email, subjects: sortSubs(['maths', 'esl', ...subs]) }], removed: rm }, name + ' added to the class.')
      .then((ok) => { if (ok) { setNm(''); setEm(''); setSubs([]); } });
  };

  const pickSubject = (k) => {
    setSid(k);
    if (!seriesFor(k).includes(ser)) setSer(seriesFor(k)[0]);
  };

  const setActive = async (s, v) => {
    const n = { ...act, [s]: v }; setAct(n);
    const { error } = await supabase.from('config').upsert({ id: 'active', data: n });
    setMsg(error ? error.message : SUBJECTS[s].name + ' now uses ' + SERIES[v]);
  };

  const extract = async (f) => {
    if (!f) return;
    if (f.type !== 'application/pdf') return setMsg('Please choose a PDF file.');
    setBusy(true); setMsg('Reading PDF with Gemini...');
    try {
      const { data } = await supabase.auth.getSession();
      const fd = new FormData();
      fd.append('file', f); fd.append('token', data.session.access_token);
      fd.append('code', SUBJECTS[sid].code); fd.append('hint', SUBJECTS[sid].hint); fd.append('combo', SUBJECTS[sid].comps.map((c) => (c.n.match(/\d+/) || [''])[0]).join(', '));
      const j = await (await fetch('/api/extract', { method: 'POST', body: fd })).json();
      if (j.error) setMsg(j.error);
      else { setDraft(JSON.stringify(j, null, 1)); setMsg('Check these numbers against the PDF, edit if needed, then Publish.'); }
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  const publish = async () => {
    try {
      const t = JSON.parse(draft);
      if (t.code && t.code !== SUBJECTS[sid].code) throw new Error('PDF is for syllabus ' + t.code);
      let prevv = null;
      G.forEach((g) => {
        const v = t[g];
        if (v === null || v === undefined) return;
        if (typeof v !== 'number') throw new Error(g + ' must be a number or null');
        if (prevv !== null && v >= prevv) throw new Error(g + ' must be lower than the grade above it');
        prevv = v;
      });
      if (typeof t['A*'] !== 'number') throw new Error('Missing A*');
      if (!(t.max >= t['A*'])) throw new Error('max must be at least the A* threshold');
      const { error } = await supabase.from('thresholds').upsert({ id: sid + '_' + ser, data: t });
      if (error) throw error;
      setMsg('Published ' + SUBJECTS[sid].name + ' for ' + SERIES[ser] + '.' +
        (t.max !== expected ? ' Note: the PDF max (' + t.max + ') differs from the components total (' + expected + '). Check the weightings.' : ''));
      setDraft(''); fireConfetti(); refresh();
    } catch (e) { setMsg(e.message); }
  };

  return (
    <Shell>
      <Nav>
        <a className="ghost" href="/">Class view</a>
        <ThemeButton />
        <button className="ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </Nav>
      <main className="wrap">
        <div className="pagehead rise"><h1>Admin</h1></div>
        <div className="mut" style={{ marginBottom: 18 }}>Upload threshold PDFs and choose which series each subject uses.</div>

        <div className="stats">
          <div className="stat rise"><small>Thresholds published</small><b><CountUp value={validHave} /> / {total}</b></div>
          <div className="stat rise" style={{ animationDelay: '70ms' }}><small>Subjects</small><b><CountUp value={Object.keys(SUBJECTS).length} /></b></div>
        </div>

        <div className="card rise">
          <b>Threshold status</b> <span className="mut">Tick = published. Dot = active series. Click a cell to select it for upload. A dash means that series does not exist for the subject.</span>
          <div className="mxwrap">
            <table className="matrix">
              <thead><tr><th>Subject</th>{Object.entries(SERIES).map(([v, l]) => <th key={v}>{l}</th>)}</tr></thead>
              <tbody>
                {Object.entries(SUBJECTS).map(([k, S]) => (
                  <tr key={k}>
                    <td>{S.name}</td>
                    {Object.keys(SERIES).map((v) => {
                      if (!seriesFor(k).includes(v)) return <td key={v} className="na">–</td>;
                      const ok = have.includes(k + '_' + v);
                      return (
                        <td key={v} className={(ok ? 'yes ' : '') + (sid === k && ser === v ? 'sel' : '')} onClick={() => { setSid(k); setSer(v); }}>
                          {ok ? '✓' : '·'}{(act[k] || S.def) === v ? ' ●' : ''}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card rise">
          <b>Active series per subject</b>
          {Object.entries(SUBJECTS).map(([k, S]) => (
            <div className="row" key={k}><label>{S.name}</label>
              <select value={act[k] || S.def} onChange={(e) => setActive(k, e.target.value)}>
                {seriesFor(k).map((v) => <option key={v} value={v}>{SERIES[v]}</option>)}
              </select></div>
          ))}
        </div>

        <div className="card rise">
          <b>Upload a threshold PDF</b>
          <div className="row">
            <select value={sid} onChange={(e) => pickSubject(e.target.value)}>{Object.entries(SUBJECTS).map(([k, S]) => <option key={k} value={k}>{S.name}</option>)}</select>
            <select value={ser} onChange={(e) => setSer(e.target.value)}>{seriesFor(sid).map((v) => <option key={v} value={v}>{SERIES[v]}</option>)}</select>
          </div>
          <div className="mut">Expected maximum weighted mark for this subject: <b>{expected}</b></div>
          <label className={'drop' + (over ? ' over' : '')}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); extract(e.dataTransfer.files[0]); }}>
            <input type="file" accept="application/pdf" hidden onChange={(e) => { extract(e.target.files[0]); e.target.value = ''; }} />
            {busy ? <div className="spin" style={{ margin: '6px auto' }} /> : (<>
              <div style={{ fontSize: '2rem' }}>📄</div>
              <b>Drop the PDF here</b>
              <div className="mut">or click to choose a file</div>
            </>)}
          </label>
          {draft && (<>
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} />
            <div className="row"><button onClick={publish}>Publish {SUBJECTS[sid].name} · {SERIES[ser]}</button></div>
          </>)}
          {msg && <div className="msg">{msg}</div>}
        </div>
      <div className="card rise">
          <b>Class roster</b> <span className="mut">Remove a student or add a new one. Marks of removed students are kept, so you can restore them.</span>
          <div style={{ marginTop: 8 }}>
            {roster.filter((p) => p.subjects).map((p) => (
              <div className="rrow" key={p.email}>
                <div className="grow"><b>{p.name}</b><div className="mut">{p.email} · {p.subjects.map((k) => SH[k]).join(', ')}</div></div>
                <button className="ghost danger" onClick={() => removeStudent(p)}>Remove</button>
              </div>
            ))}
          </div>
          {roster.some((p) => p.removed) && (<>
            <div className="sep">Removed</div>
            {roster.filter((p) => p.removed).map((p) => (
              <div className="rrow" key={p.email}>
                <div className="grow"><b>{p.name}</b><div className="mut">{p.removed}</div></div>
                <button className="ghost" onClick={() => restoreStudent(p)}>Restore</button>
              </div>
            ))}
          </>)}
          <div className="sep">Add a student</div>
          <div className="row">
            <input className="txt" placeholder="Full name" value={nm} onChange={(e) => { const v = e.target.value; setEm((old) => (!old || old === guess(nm) ? guess(v) : old)); setNm(v); }} />
            <input className="txt" placeholder="School email" value={em} onChange={(e) => setEm(e.target.value)} />
          </div>
          <div className="row">
            <span className="mut">Maths and ESL are added automatically. Also takes:</span>
            {OPT.map((k) => (
              <label key={k} className="chk"><input type="checkbox" checked={subs.includes(k)} onChange={() => setSubs(subs.includes(k) ? subs.filter((x) => x !== k) : [...subs, k])} /> {SH[k]}</label>
            ))}
          </div>
          <button onClick={addStudent}>Add student</button>
        </div>
      </main>
    </Shell>
  );
}