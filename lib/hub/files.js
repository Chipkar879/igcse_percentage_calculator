import { supabase } from '../supabase';
import { safeName } from './util';

export async function uploadFile({ file, title, topic, subject, group_id, me }) {
  if (!file) return 'Choose a file first.';
  if (file.size > 10485760) return 'That file is over 10 MB.';
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session && s.session.user.id;
  if (!uid) return 'Please sign in again.';
  const path = uid + '/' + Date.now() + '-' + safeName(file.name);
  const up = await supabase.storage.from('hub-files').upload(path, file, { contentType: file.type || 'application/octet-stream' });
  if (up.error) return up.error.message;
  const { error } = await supabase.from('hub_files').insert({
    subject: subject || null, topic: topic || null, title: (title || file.name).trim(),
    path, fname: file.name, size: file.size, group_id: group_id || null,
    author_email: me.email.toLowerCase(), author_name: me.name,
  });
  if (error) { await supabase.storage.from('hub-files').remove([path]); return error.message; }
  return null;
}

export async function downloadFile(f) {
  const { data, error } = await supabase.storage.from('hub-files').createSignedUrl(f.path, 120, { download: f.fname });
  if (error) return error.message;
  const a = document.createElement('a');
  a.href = data.signedUrl; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  return null;
}

export async function removeFile(f) {
  const r = await supabase.storage.from('hub-files').remove([f.path]);
  if (r.error) return r.error.message;
  const { error } = await supabase.from('hub_files').delete().eq('id', f.id);
  return error ? error.message : null;
}