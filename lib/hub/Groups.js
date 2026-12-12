'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../supabase';
import { SUBJECTS } from '../data';
import { ago, fmtSize, COLORS } from './util';
import { uploadFile, downloadFile, removeFile } from './files';

const label = (x) => (x.subject && SUBJECTS[x.subject] ? SUBJECTS[x.subject].name.split(' (')[0] : 'General');

export default function Groups({ me, ids, groups, files, isAdmin, reload, nameOf }) {
  const mail = me.email.toLowerCase();
  const [gid, setGid] = useState(null);
  const [gtab, setGtab] = useState('chat');
  const [form, setForm] = useState({ name: '', subject: 'general' });
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [fm, setFm] = useState({ title: '', file: null });
  const [fk, setFk] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const end = useRef(null);
  const member = (x) => (x.members || []).includes(mail);
  const canOpen = (x) => isAdmin || member(x);
  const g = groups.find((x) => x.id === gid);
  const open = !!g && canOpen(g);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    const go = async () => {
      const { data } = await supabase.from('hub_posts').select('*').eq('group_id', gid).eq('kind', 'gmsg').order('created_at', { ascending: true }).limit(300);
      if (alive && data) setMsgs(data);
    };
    go();
    const id = setInterval(go, 5000);
    return () => { alive = false; clearInterval(id); };
  }, [gid, open]);
  useEffect(() => { if (end.current && gtab === 'chat') end.current.scrollIntoView({ block: 'nearest' }); }, [msgs.length, gtab]);

  const create = async () => {
    const name = form.name.trim();
    if (!name) return;
    setBusy(true); setMsg('');
    const { error } = await supabase.from('hub_groups').insert({ name, subject: form.subject, owner_email: mail, members: [mail] });
    setBusy(false);
    if (error) return setMsg(error.message);
    setForm({ name: '', subject: 'general' }); reload();
  };
  const toggleJoin = async (x) => {
    const { error } = await supabase.rpc('hub_join', { gid: x.id });
    if (error) setMsg(error.message); else reload();
  };
  const delGroup = async (x) => {
    if (!window.confirm('Delete the group "' + x.name + '" with its chat and files?')) return;
    const fl = files.filter((f) => f.group_id === x.id);
    if (fl.length) await supabase.storage.from('hub-files').remove(fl.map((f) => f.path));
    const { error } = await supabase.from('hub_groups').delete().eq('id', x.id);
    if (error) return setMsg(error.message);
    setGid(null); reload();
  };
  const send = async () => {
    const body = text.trim();
    if (!body || !g) return;
    setText('');
    const { data, error } = await supabase.from('hub_posts').insert({ kind: 'gmsg', group_id: g.id, subject: g.subject, body, author_email: mail, author_name: me.name }).select().single();
    if (error) { setMsg(error.message); setText(body); } else setMsgs((m) => [...m, data]);
  };
  const delMsg = async (id) => {
    const { error } = await supabase.from('hub_posts').delete().eq('id', id);
    if (error) setMsg(error.message); else setMsgs((m) => m.filter((x) => x.id !== id));
  };
  const upload = async () => {
    setBusy(true); setMsg('');
    const e = await uploadFile({ file: fm.file, title: fm.title, subject: g.subject, group_id: g.id, me });
    setBusy(false);
    if (e) return setMsg(e);
    setFm({ title: '', file: null }); setFk(fk + 1); reload();
  };
  const dl = async (f) => { const e = await downloadFile(f); if (e) setMsg(e); };
  const rm = async (f) => {
    if (!window.confirm('Delete "' + f.title + '"?')) return;
    const e = await removeFile(f);
    if (e) setMsg(e); else reload();
  };

  if (!open) {
    const mine = groups.filter(canOpen), others = groups.filter((x) => !canOpen(x));
    const card = (x, joined) => (
      <div className="card" key={x.id}>
        <div className="phead" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="grow"><b>{x.name}</b><div className="mut">{label(x)} · {(x.members || []).length} members · by {nameOf(x.owner_email)}</div></div>
          {joined ? <button onClick={() => { setGid(x.id); setGtab('chat'); setMsgs([]); setMsg(''); }}>Open</button> : <button className="ghost" onClick={() => toggleJoin(x)}>Join</button>}
        </div>
      </div>
    );
    return (
      <div>
        {msg && <div className="err">{msg}</div>}
        <div className="card">
          <b>Start a study group</b>
          <div className="mut">For a project or revision. Classmates can join, and only members see the chat and files.</div>
          <input className="hin" placeholder="Group name, e.g. Maths revision crew" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div className="row">
            <select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
              <option value="general">General</option>
              {ids.map((k) => <option key={k} value={k}>{SUBJECTS[k].name.split(' (')[0]}</option>)}
            </select>
            <button disabled={busy || !form.name.trim()} onClick={create}>Create group</button>
          </div>
        </div>
        <h3 style={{ margin: '18px 0 10px' }}>{isAdmin ? 'All groups' : 'Your groups'}</h3>
        {mine.length === 0 && <div className="card mut">No groups yet. Create one above.</div>}
        {mine.map((x) => card(x, true))}
        {others.length > 0 && <h3 style={{ margin: '18px 0 10px' }}>Other groups you can join</h3>}
        {others.map((x) => card(x, false))}
      </div>
    );
  }

  const gfiles = files.filter((f) => f.group_id === g.id);
  const can = (x) => isAdmin || x.author_email === mail;
  return (
    <div>
      <button className="ghost" onClick={() => setGid(null)}>← All groups</button>
      <div className="cbanner" style={{ background: COLORS[g.subject] || '#4b5563' }}><h2>{g.name}</h2><span>{label(g)} · {(g.members || []).length} members</span></div>
      <div className="mut" style={{ margin: '8px 0' }}>Members: {(g.members || []).map(nameOf).join(', ')}</div>
      <div className="row">
        {member(g) && g.owner_email !== mail && <button className="ghost" onClick={async () => { await toggleJoin(g); setGid(null); }}>Leave group</button>}
        {(isAdmin || g.owner_email === mail) && <button className="ghost danger" onClick={() => delGroup(g)}>Delete group</button>}
      </div>
      <div className="tabs">
        {[['chat', 'Chat'], ['files', 'Files']].map(([k, l]) => <button key={k} className={gtab === k ? 'on' : ''} onClick={() => setGtab(k)}>{l}</button>)}
      </div>
      {msg && <div className="err">{msg}</div>}

      {gtab === 'chat' && (
        <div className="card">
          <div className="gchat">
            {msgs.length === 0 && <div className="mut">No messages yet. Say hi.</div>}
            {msgs.map((m) => (
              <div key={m.id} className={'gm' + (m.author_email === mail ? ' me' : '')}>
                <small>{m.author_name} · {ago(m.created_at)}{can(m) && <button className="gx" title="Delete" onClick={() => delMsg(m.id)}>×</button>}</small>
                {m.body}
              </div>
            ))}
            <div ref={end} />
          </div>
          <div className="row" style={{ alignItems: 'flex-end', marginTop: 12 }}>
            <textarea className="hta" style={{ flex: 1, margin: 0 }} rows={2} placeholder="Write a message..." value={text} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
            <button disabled={!text.trim()} onClick={send}>Send</button>
          </div>
          <div className="mut" style={{ marginTop: 6 }}>New messages show up within a few seconds.</div>
        </div>
      )}

      {gtab === 'files' && (<>
        <div className="card">
          <b>Share a file with the group</b>
          <input className="hin" placeholder="Title" value={fm.title} onChange={(e) => setFm({ ...fm, title: e.target.value })} />
          <div className="row">
            <input key={fk} type="file" onChange={(e) => setFm({ ...fm, file: e.target.files[0] || null })} />
            <button disabled={busy || !fm.file} onClick={upload}>{busy ? 'Uploading...' : 'Upload'}</button>
          </div>
        </div>
        <div className="card">
          {gfiles.length === 0 && <div className="mut">No files yet.</div>}
          {gfiles.map((f) => (
            <div className="frow" key={f.id}>
              <div className="ficon">{(f.fname.split('.').pop() || '').slice(0, 4).toUpperCase()}</div>
              <div className="grow"><b>{f.title}</b><div className="mut">{fmtSize(f.size)} · {f.author_name} · {ago(f.created_at)}</div></div>
              <button className="ghost sm" onClick={() => dl(f)}>Download</button>
              {can(f) && <button className="ghost danger sm" onClick={() => rm(f)}>Delete</button>}
            </div>
          ))}
        </div>
      </>)}
    </div>
  );
}