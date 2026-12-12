'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import GoogleButton from '@/lib/GoogleButton';
import { ROSTER, SUBJECTS, ADMIN } from '@/lib/data';
import { calc } from '@/lib/pum';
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
  const ser = act[sid] || S.def;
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
  const up = r.grade === 'U' ? (r.up || 'G') : GRADES[GRADES.indexOf(r.grade) - 1];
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
    <section className="card rise" style={{ animationDelay: idx * 70 + 'ms' }}>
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
      rows.push({ p, score: r.pum + r.m / 10000, label: r.grade + ' (' + r.pum + ')', note: '' });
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
  const latest = useRef({}), timer = useRef(null);
  const email = (user?.email || '').toLowerCase();
  const me = ROSTER.find((r) => r.email === email && r.subjects);
  const isAdmin = email === ADMIN;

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
  const toggleHide = () => {
    const n = { ...latest.current, _hidden: !latest.current._hidden };
    latest.current = n; setMarks(n); schedule();
  };

  const dataFor = (e) => (e === email ? marks : all[e] || {});
  const locked = !!marks._hidden && !isAdmin;
  const vis = (p) => (p.email === email || isAdmin ? 'ok' : locked ? 'locked' : dataFor(p.email)._hidden ? 'hidden' : 'ok');

  if (user === undefined) return <Shell><div className="spin" /></Shell>;

  if (!user) {
    return (
      <Shell><div className="loginwrap">
        <div className="card logincard rise">
          <img src="/logo.png" alt="Shikha Academy" className="logo lg" />
          <h1>IGCSE PUM Calculator</h1>
          <p className="mut">Enter your marks to see your percentage, estimated grade and PUM, and compare with your class.</p>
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

  const students = ROSTER.filter((p) => p.subjects);
  const gone = ROSTER.filter((p) => p.removed);
  const ranked = locked ? [] : students
    .map((p) => ({ p, a: summary(p, dataFor(p.email), th, act).avg }))
    .filter((x) => x.a != null && vis(x.p) === 'ok')
    .sort((a, b) => b.a - a.a);
  const classAvg = ranked.length ? ranked.reduce((s, x) => s + x.a, 0) / ranked.length : 0;
  const rankIdx = me && !locked ? ranked.findIndex((x) => x.p.email === email) : -1;
  const rank = rankIdx >= 0 ? rankIdx + 1 : null;
  const mySum = me ? summary(me, marks, th, act) : null;
  const leader = ranked[0] ? ranked[0].p.email : null;
  const first = me ? me.name.split(' ')[0] : 'Admin';
  const tabs = [...(me ? [['mine', 'My marks']] : []), ['class', 'Class'], ['board', 'Leaderboard']];
  const openP = open && ROSTER.find((r) => r.email === open);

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
                <p className="mut" style={{ marginTop: 8 }}>Hiding yours also hides everyone else's from you.</p>
              </div>
              <div>
                {me.subjects.map((sid, i) => <MyCard key={sid} idx={i} sid={sid} vals={marks[sid]} set={set} th={th} act={act} />)}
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
              {students.map((p, i) => <StudentCard key={p.email} p={p} idx={i} d={dataFor(p.email)} th={th} act={act} isMe={p.email === email} v={vis(p)} leader={!locked && leader === p.email} onOpen={setOpen} />)}
            </div>
            {gone.length > 0 && (<>
              <div className="sep">Removed from class</div>
              <div className="sgrid">
                {gone.map((p, i) => <StudentCard key={p.email} p={p} idx={i} d={{}} th={th} act={act} isMe={false} v="ok" onOpen={() => {}} />)}
              </div>
            </>)}
          </>)}

          {tab === 'board' && <Leaderboard students={students} vis={vis} dataFor={dataFor} th={th} act={act} locked={locked} onUnhide={toggleHide} />}
          <p className="mut" style={{ marginTop: 32 }}>Grades marked "Estimated" use 2026 thresholds and may differ from official 2027 results.</p>
        </>)}
        {openP && openP.subjects && <Detail p={openP} d={dataFor(openP.email)} th={th} act={act} onClose={() => setOpen(null)} />}
      </main>
    </Shell>
  );
}