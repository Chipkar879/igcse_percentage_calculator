'use client';
import { useState } from 'react';
import { supabase } from '../supabase';
import { SUBJECTS } from '../data';
import { SYLLABUS, SRC } from '../syllabus';
import { initials, tint, ago, fmtSize, COLORS } from './util';
import { uploadFile, downloadFile, removeFile } from './files';

const topicNames = (sid) => { const o = {}; (SYLLABUS[sid] || []).forEach((g) => g.t.forEach(([i, n]) => { o[i] = n; })); return o; };
const EMPTY = { title: '', body: '', topic: '', file: null };
const short = (k) => SUBJECTS[k].name.split(' (')[0];

function Av({ name }) { return <div className="avatar" style={{ background: tint(name) }}>{initials(name)}</div>; }

function TopicSelect({ sid, value, onChange, all }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{all ? 'All topics' : 'Pick a topic (optional)'}</option>
      {(SYLLABUS[sid] || []).map((g) => (
        <optgroup key={g.g} label={g.g}>{g.t.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</optgroup>
      ))}
    </select>
  );
}

export default function Classes({ me, ids, posts, files, isAdmin, reload, start }) {
  const [sid, setSid] = useState(start ? start.sid : null);
  const [tab, setTab] = useState(start ? start.tab : 'stream');
  const [topic, setTopic] = useState(start ? start.topic : '');
  const [flt, setFlt] = useState('all');
  const [open, setOpen] = useState(null);
  const [compose, setCompose] = useState(null);
  const [cmp, setCmp] = useState(EMPTY);
  const [ans, setAns] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [fk, setFk] = useState(0);
  const mail = me.email.toLowerCase();
  const can = (x) => isAdmin || x.author_email === mail;

  const enter = (id) => { setSid(id); setTab('stream'); setTopic(''); setFlt('all'); setCmp(EMPTY); setCompose(null); setOpen(null); setMsg(''); };
  const goTab = (t) => { setTab(t); setCmp(EMPTY); setCompose(null); setAns(''); setOpen(null); setMsg(''); };
  const toggleCompose = (k) => { setCompose(compose === k ? null : k); setCmp(EMPTY); };

  const add = async (row) => {
    setBusy(true); setMsg('');
    const { error } = await supabase.from('hub_posts').insert({ author_email: mail, author_name: me.name, ...row });
    setBusy(false);
    if (error) { setMsg(error.message); return false; }
    await reload();
    return true;
  };
  const del = async (id) => {
    if (!window.confirm('Delete this?')) return;
    const { error } = await supabase.from('hub_posts').delete().eq('id', id);
    if (error) setMsg(error.message); else reload();
  };
  const vote = async (id) => {
    const { error } = await supabase.rpc('hub_vote', { pid: id });
    if (error) setMsg(error.message); else reload();
  };
  const toggleSolved = async (d) => {
    const { error } = await supabase.from('hub_posts').update({ solved: !d.solved }).eq('id', d.id);
    if (error) setMsg(error.message); else reload();
  };
  const askAI = async (d) => {
    setBusy(true); setMsg('');
    try {
      const { data } = await supabase.auth.getSession();
      const S = SUBJECTS[d.subject];
      const r = await fetch('/api/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: data.session.access_token, sid: d.subject, subject: S.name + ' (' + S.code + ')', question: (d.title ? d.title + '\n' : '') + (d.body || ''), history: [] }),
      });
      const j = await r.json();
      if (j.error) setMsg(j.error);
      else await add({ kind: 'answer', subject: d.subject, topic: d.topic, parent_id: d.id, body: j.answer, is_ai: true, author_name: 'AI Tutor' });
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  const upload = async () => {
    setBusy(true); setMsg('');
    const e = await uploadFile({ file: cmp.file, title: cmp.title, topic: cmp.topic, subject: sid, me });
    setBusy(false);
    if (e) return setMsg(e);
    setCmp(EMPTY); setCompose(null); setFk(fk + 1); reload();
  };
  const dl = async (f) => { const e = await downloadFile(f); if (e) setMsg(e); };
  const rm = async (f) => {
    if (!window.confirm('Delete "' + f.title + '"?')) return;
    const e = await removeFile(f);
    if (e) setMsg(e); else reload();
  };

  if (!sid) {
    return (
      <div>
        <div className="mut" style={{ marginBottom: 12 }}>Pick your class. Ask, share, steal good notes.</div>
        <div className="ctiles">
          {ids.map((k) => {
            const S = SUBJECTS[k];
            const nOpen = posts.filter((p) => p.subject === k && p.kind === 'doubt' && !p.solved).length;
            const nn = posts.filter((p) => p.subject === k && p.kind === 'note').length;
            const nf = files.filter((f) => f.subject === k && !f.group_id).length;
            return (
              <div key={k} className="ctile rise" onClick={() => enter(k)}>
                <div className="chd" style={{ background: COLORS[k] || '#6a5bb8' }}><b>{short(k)}</b><span>{S.code}</span></div>
                <div className="cbd">
                  <div><b>{nOpen}</b> open {nOpen === 1 ? 'doubt' : 'doubts'}</div>
                  <div><b>{nn}</b> tips · <b>{nf}</b> files</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const S = SUBJECTS[sid];
  const tn = topicNames(sid);
  const byTopic = (x) => !topic || x.topic === topic;
  const notes = posts.filter((p) => p.kind === 'note' && p.subject === sid && byTopic(p));
  const doubts = posts.filter((p) => p.kind === 'doubt' && p.subject === sid && byTopic(p) && (flt === 'all' || (flt === 'open' ? !p.solved : p.solved)));
  const mats = files.filter((f) => f.subject === sid && !f.group_id && byTopic(f));
  const answersOf = (id) => posts.filter((a) => a.kind === 'answer' && a.parent_id === id)
    .sort((a, b) => (b.helpful || []).length - (a.helpful || []).length || new Date(a.created_at) - new Date(b.created_at));

  return (
    <div>
      <button className="ghost sm" onClick={() => setSid(null)}>← All classes</button>
      <div className="cbanner" style={{ background: COLORS[sid] || '#6a5bb8' }}><h2>{short(sid)}</h2><span>{S.code} · 2027 syllabus</span></div>
      <div className="tabs">
        {[['stream', 'Tips'], ['doubts', 'Doubts'], ['materials', 'Files'], ['syllabus', 'Syllabus']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => goTab(k)}>{l}</button>
        ))}
      </div>
      {tab !== 'syllabus' && <div className="row"><TopicSelect sid={sid} value={topic} onChange={setTopic} all /></div>}
      {msg && <div className="err">{msg}</div>}

      {tab === 'stream' && (<>
        <button className="newbtn" onClick={() => toggleCompose('note')}>{compose === 'note' ? '✕ Never mind' : '＋ Share a tip'}</button>
        {compose === 'note' && (
          <div className="card rise">
            <textarea className="hta" placeholder="Got a trick, a summary or a useful link? Drop it here." value={cmp.body} onChange={(e) => setCmp({ ...cmp, body: e.target.value })} />
            <div className="row">
              <TopicSelect sid={sid} value={cmp.topic} onChange={(v) => setCmp({ ...cmp, topic: v })} />
              <button disabled={busy || !cmp.body.trim()} onClick={async () => { if (await add({ kind: 'note', subject: sid, topic: cmp.topic || null, body: cmp.body.trim() })) { setCmp(EMPTY); setCompose(null); } }}>Post it</button>
            </div>
          </div>
        )}
        {notes.length === 0 && <div className="card empty">🦗 Nothing here yet. Be the first to share something useful.</div>}
        {notes.map((p) => (
          <div className="card post" key={p.id}>
            <div className="phead">
              <Av name={p.author_name} />
              <div className="grow"><b>{p.author_name}</b><div className="mut">{ago(p.created_at)}{p.topic && tn[p.topic] ? ' · ' + tn[p.topic] : ''}</div></div>
              {can(p) && <button className="ghost danger sm" onClick={() => del(p.id)}>Delete</button>}
            </div>
            <div className="pbody">{p.body}</div>
          </div>
        ))}
      </>)}

      {tab === 'doubts' && (<>
        <button className="newbtn" onClick={() => toggleCompose('doubt')}>{compose === 'doubt' ? '✕ Never mind' : '＋ Ask a doubt'}</button>
        {compose === 'doubt' && (
          <div className="card rise">
            <input className="hin" placeholder="What are you stuck on?" value={cmp.title} onChange={(e) => setCmp({ ...cmp, title: e.target.value })} />
            <textarea className="hta" placeholder="Add details: what you tried, where it broke (optional)" value={cmp.body} onChange={(e) => setCmp({ ...cmp, body: e.target.value })} />
            <div className="row">
              <TopicSelect sid={sid} value={cmp.topic || topic} onChange={(v) => setCmp({ ...cmp, topic: v })} />
              <button disabled={busy || !cmp.title.trim()} onClick={async () => { if (await add({ kind: 'doubt', subject: sid, topic: cmp.topic || topic || null, title: cmp.title.trim(), body: cmp.body.trim() || cmp.title.trim() })) { setCmp(EMPTY); setCompose(null); } }}>Post doubt</button>
            </div>
          </div>
        )}
        <div className="pills">{[['all', 'All'], ['open', 'Open'], ['solved', 'Solved']].map(([k, l]) => <button key={k} className={flt === k ? 'on' : ''} onClick={() => setFlt(k)}>{l}</button>)}</div>
        {doubts.length === 0 && <div className="card empty">🎉 No doubts here. Either everyone is a genius, or nobody asked yet.</div>}
        {doubts.map((d) => {
          const a = answersOf(d.id);
          const isOpen = open === d.id;
          return (
            <div className="card post" key={d.id}>
              <div className="phead" style={{ cursor: 'pointer' }} onClick={() => { setOpen(isOpen ? null : d.id); setAns(''); }}>
                <Av name={d.author_name} />
                <div className="grow"><b>{d.title}</b><div className="mut">{d.author_name} · {ago(d.created_at)}{d.topic && tn[d.topic] ? ' · ' + tn[d.topic] : ''}</div></div>
                {d.solved ? <span className="st official">Solved</span> : <span className="st wait">Open</span>}
                <span className="mut">{a.length} 💬</span>
              </div>
              {isOpen && (
                <div style={{ marginTop: 10 }}>
                  {d.body && d.body !== d.title && <div className="pbody">{d.body}</div>}
                  {a.map((x) => {
                    const voted = (x.helpful || []).includes(mail);
                    return (
                      <div className={'ans' + (x.is_ai ? ' ai' : '')} key={x.id}>
                        <div className="phead">
                          <Av name={x.is_ai ? 'AI Tutor' : x.author_name} />
                          <div className="grow"><b>{x.is_ai ? '🤖 AI Tutor' : x.author_name}</b>{x.is_ai && <span className="mut"> · can be wrong, double-check</span>}<div className="mut">{ago(x.created_at)}</div></div>
                          {can(x) && <button className="ghost danger sm" onClick={() => del(x.id)}>Delete</button>}
                        </div>
                        <div className="pbody">{x.body}</div>
                        <button className={'tchip' + (voted ? ' on' : '')} onClick={() => vote(x.id)}>👍 Helpful · {(x.helpful || []).length}</button>
                      </div>
                    );
                  })}
                  <textarea className="hta" placeholder="Know it? Write your answer." value={ans} onChange={(e) => setAns(e.target.value)} />
                  <div className="row">
                    <button disabled={busy || !ans.trim()} onClick={async () => { if (await add({ kind: 'answer', subject: sid, topic: d.topic, parent_id: d.id, body: ans.trim() })) setAns(''); }}>Answer</button>
                    <button className="ghost" disabled={busy} onClick={() => askAI(d)}>{busy ? 'Working...' : '🤖 Ask the AI'}</button>
                    {can(d) && <button className="ghost" onClick={() => toggleSolved(d)}>{d.solved ? 'Reopen' : 'Mark solved'}</button>}
                    {can(d) && <button className="ghost danger" onClick={() => del(d.id)}>Delete</button>}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </>)}

      {tab === 'materials' && (<>
        <button className="newbtn" onClick={() => toggleCompose('file')}>{compose === 'file' ? '✕ Never mind' : '＋ Upload a file'}</button>
        {compose === 'file' && (
          <div className="card rise">
            <input className="hin" placeholder="Give it a name, e.g. Quadratics worksheet 1" value={cmp.title} onChange={(e) => setCmp({ ...cmp, title: e.target.value })} />
            <div className="row">
              <input key={fk} type="file" onChange={(e) => setCmp({ ...cmp, file: e.target.files[0] || null })} />
              <TopicSelect sid={sid} value={cmp.topic || topic} onChange={(v) => setCmp({ ...cmp, topic: v })} />
              <button disabled={busy || !cmp.file} onClick={upload}>{busy ? 'Uploading...' : 'Upload'}</button>
            </div>
            <div className="mut">PDFs, docs, slides or images. Up to 10 MB.</div>
          </div>
        )}
        <div className="card">
          {mats.length === 0 && <div className="empty" style={{ padding: 0 }}>📂 No files yet. Got a good worksheet? Share it.</div>}
          {mats.map((f) => (
            <div className="frow" key={f.id}>
              <div className="ficon">{(f.fname.split('.').pop() || '').slice(0, 4).toUpperCase()}</div>
              <div className="grow"><b>{f.title}</b><div className="mut">{fmtSize(f.size)} · {f.author_name} · {ago(f.created_at)}{f.topic && tn[f.topic] ? ' · ' + tn[f.topic] : ''}</div></div>
              <button className="ghost sm" onClick={() => dl(f)}>Get</button>
              {can(f) && <button className="ghost danger sm" onClick={() => rm(f)}>Delete</button>}
            </div>
          ))}
        </div>
      </>)}

      {tab === 'syllabus' && (<>
        <div className="mut" style={{ marginBottom: 10 }}>{SRC[sid]}. Tap a topic to see its doubts or files.</div>
        {(SYLLABUS[sid] || []).map((g) => (
          <div className="card" key={g.g}>
            <b>{g.g}</b>
            {g.t.map(([id, n]) => {
              const nd = posts.filter((p) => p.kind === 'doubt' && p.subject === sid && p.topic === id).length;
              const nf = files.filter((f) => f.subject === sid && !f.group_id && f.topic === id).length;
              return (
                <div className="rrow" key={id}>
                  <div className="grow">{n}{(nd > 0 || nf > 0) && <div className="mut">{nd} doubts · {nf} files</div>}</div>
                  <button className="ghost sm" onClick={() => { goTab('doubts'); setTopic(id); }}>Doubts</button>
                  <button className="ghost sm" onClick={() => { goTab('materials'); setTopic(id); }}>Files</button>
                </div>
              );
            })}
          </div>
        ))}
      </>)}
    </div>
  );
}