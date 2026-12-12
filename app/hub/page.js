'use client';
import './hub.css';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import GoogleButton from '@/lib/GoogleButton';
import { buildRoster, SUBJECTS, ADMIN } from '@/lib/data';
import { summary } from '@/lib/grades';
import { Shell, Nav, ThemeButton } from '@/lib/ui';
import Roadmap from '@/lib/Roadmap';
import Tutor from '@/lib/Tutor';
import Classes from '@/lib/hub/Classes';
import Groups from '@/lib/hub/Groups';

export default function Hub() {
  const [user, setUser] = useState(undefined);
  const [rcfg, setRcfg] = useState({}), [rready, setRready] = useState(false);
  const [th, setTh] = useState({}), [act, setAct] = useState({}), [marks, setMarks] = useState({}), [prog, setProg] = useState({});
  const [posts, setPosts] = useState([]), [files, setFiles] = useState([]), [groups, setGroups] = useState([]);
  const [section, setSection] = useState('classes'), [err, setErr] = useState(''), [ready, setReady] = useState(false);
  const [seed, setSeed] = useState(null), [start, setStart] = useState(null);
  const progRef = useRef({}), timer = useRef(null);
  const uid = user ? user.id : '';
  const email = (user?.email || '').toLowerCase();
  const roster = buildRoster(rcfg);
  const student = roster.find((r) => r.email === email && r.subjects);
  const isAdmin = email === ADMIN;
  const allowed = !!(student || isAdmin);
  const me = student ? { name: student.name, email, subjects: student.subjects } : isAdmin ? { name: 'Admin', email, subjects: Object.keys(SUBJECTS) } : null;
  const nameOf = (e) => (roster.find((r) => r.email === e) || {}).name || (e === ADMIN ? 'Admin' : String(e).split('@')[0]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    (async () => {
      const ro = await supabase.from('config').select('data').eq('id', 'roster').maybeSingle();
      if (!alive) return;
      setRcfg((ro.data && ro.data.data) || {}); setRready(true);
    })();
    return () => { alive = false; };
  }, [uid]);

  const load = async () => {
    const [p, f, g] = await Promise.all([
      supabase.from('hub_posts').select('*').neq('kind', 'gmsg').order('created_at', { ascending: false }).limit(600),
      supabase.from('hub_files').select('*').order('created_at', { ascending: false }).limit(300),
      supabase.from('hub_groups').select('*').order('created_at', { ascending: false }),
    ]);
    const e = p.error || f.error || g.error;
    if (e) { setErr(String(e.message).includes('hub_') ? 'The hub tables are missing. Run the hub SQL in Supabase first.' : e.message); return; }
    setErr(''); setPosts(p.data || []); setFiles(f.data || []); setGroups(g.data || []);
  };

  useEffect(() => {
    if (!uid || !allowed) return;
    let alive = true;
    (async () => {
      const [t, a, m, pg] = await Promise.all([
        supabase.from('thresholds').select('id,data'),
        supabase.from('config').select('data').eq('id', 'active').maybeSingle(),
        supabase.from('marks').select('marks').eq('email', email).maybeSingle(),
        supabase.from('hub_progress').select('data').eq('email', email).maybeSingle(),
      ]);
      if (!alive) return;
      const o = {}; (t.data || []).forEach((r) => { o[r.id] = r.data; }); setTh(o);
      setAct((a.data && a.data.data) || {});
      setMarks((m.data && m.data.marks) || {});
      const p0 = (pg.data && pg.data.data) || {};
      progRef.current = p0; setProg(p0);
      await load();
      if (alive) setReady(true);
    })();
    const id = setInterval(load, 12000);
    return () => { alive = false; clearInterval(id); };
  }, [uid, allowed]);

  const setRoad = (sid, patch) => {
    const n = { ...progRef.current, [sid]: { ...(progRef.current[sid] || {}), ...patch } };
    progRef.current = n; setProg(n);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const { error } = await supabase.from('hub_progress').upsert({ email, data: progRef.current, updated_at: new Date().toISOString() });
      if (error) setErr(error.message);
    }, 600);
  };
  const goSection = (k) => { if (k === 'classes') setStart(null); if (k === 'tutor') setSeed(null); setSection(k); };
  const onAsk = (sid, text) => { setSeed({ sid, text }); setSection('tutor'); };
  const onTopic = (sid, topic, tab) => { setStart({ sid, topic, tab }); setSection('classes'); };

  if (user === undefined) return <Shell><div className="spin" /></Shell>;
  if (!user) return (
    <Shell><div className="loginwrap"><div className="card logincard rise">
      <img src="/logo.png" alt="Shikha Academy" className="logo lg" />
      <h1>Shikha's Study Hub</h1>
      <p className="mut">Ask doubts, swap notes, study in groups and get a roadmap to your target grade.</p>
      <GoogleButton />
      <p className="mut" style={{ marginTop: 18, marginBottom: 0, fontSize: '.8rem' }}>Use your school Google account.</p>
    </div></div></Shell>
  );
  if (!rready) return <Shell><div className="spin" /></Shell>;
  if (!allowed) return (
    <Shell><div className="loginwrap"><div className="card logincard">
      <h1 style={{ fontSize: '1.3rem' }}>You are not on the list</h1>
      <p className="mut"><b>{user.email}</b> is not on the class list. Ask your teacher to add you.</p>
      <button onClick={() => supabase.auth.signOut()}>Sign out</button>
    </div></div></Shell>
  );

  const res = student ? summary(student, marks, th, act).res : {};
  const tabs = [['classes', 'Classes'], ['groups', 'Groups'], ...(student ? [['roadmap', 'Roadmap']] : []), ['tutor', 'AI Tutor']];

  return (
    <Shell>
      <Nav title="Shikha's Study Hub">
        <a className="ghost" href="/">PUM calculator</a>
        {isAdmin && <a className="ghost" href="/admin">Admin</a>}
        <ThemeButton />
        <button className="ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </Nav>
      <main className="wrap">
        <div className="hero rise"><h1>Hey {me.name.split(' ')[0]} 👋</h1></div>
        <div className="mut">Doubts, notes, worksheets and a plan to your target grade. All in one place.</div>
        {err && <div className="err">{err}</div>}
        {!ready ? <div className="spin" /> : (<>
          <div className="tabs">
            {tabs.map(([k, l]) => <button key={k} className={section === k ? 'on' : ''} onClick={() => goSection(k)}>{l}</button>)}
          </div>
          {section === 'classes' && <Classes key={start ? start.sid + start.topic + start.tab : 'x'} me={me} ids={me.subjects} posts={posts} files={files} isAdmin={isAdmin} reload={load} start={start} />}
          {section === 'groups' && <Groups me={me} ids={me.subjects} groups={groups} files={files} isAdmin={isAdmin} reload={load} nameOf={nameOf} />}
          {section === 'roadmap' && student && <Roadmap me={me} res={res} marks={{ _road: prog }} setRoad={setRoad} posts={posts} files={files} onAsk={onAsk} onTopic={onTopic} />}
          {section === 'tutor' && <Tutor key={seed ? seed.text : 't'} me={me} seed={seed} />}
        </>)}
      </main>
    </Shell>
  );
}