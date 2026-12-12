import { NextResponse } from 'next/server';

export const maxDuration = 60;
const MODELS = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.0-flash'];
const G = ['A*', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const norm = (s) => (String(s).match(/\d+/g) || []).map((x) => String(+x)).sort().join(',');

async function adminEmail(token) {
  const r = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + '/auth/v1/user', {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token },
  });
  if (!r.ok) return null;
  const u = await r.json();
  return (u.email || '').toLowerCase();
}

export async function POST(req) {
  try {
    const fd = await req.formData();
    const email = await adminEmail(String(fd.get('token') || ''));
    if (!email || email !== (process.env.ADMIN_EMAIL || '').toLowerCase()) return NextResponse.json({ error: 'Not allowed' });

    const key = process.env.GEMINI_API_KEY;
    if (!key) return NextResponse.json({ error: 'GEMINI_API_KEY is missing from .env.local. Add it, then stop and restart npm run dev.' });

    const file = fd.get('file');
    if (!file || typeof file === 'string') return NextResponse.json({ error: 'No PDF received' });
    const code = String(fd.get('code') || ''), hint = String(fd.get('hint') || ''), combo = String(fd.get('combo') || '');
    const b64 = Buffer.from(await file.arrayBuffer()).toString('base64');

    const prompt =
      `This PDF is a Cambridge IGCSE grade threshold table. Find the syllabus ${code}${hint ? ' (' + hint + ' tier)' : ''}. ` +
      `Several rows or columns give different option/component combinations. I need ONLY the combination made of exactly these components: ${combo}. ` +
      `Do not return any other combination, and do not return a combination that has extra components. ` +
      `Return ONE JSON object and nothing else, in this shape: {"max": <maximum weighted mark>, "A*": n, "A": n, "B": n, "C": n, "D": n, "E": n, "F": n, "G": n}. ` +
      `Use null for any grade that has no threshold in the table. Numbers only, no text.`;

    let lastErr = 'No response from Gemini';
    for (const model of MODELS) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ parts: [{ inline_data: { mime_type: 'application/pdf', data: b64 } }, { text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0 },
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { lastErr = `Gemini (${model}) ${r.status}: ${j.error?.message || 'request failed'}`; continue; }
      const txt = j.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      let o;
      try { o = JSON.parse(txt.replace(/^```json|```$/g, '').trim()); } catch (e) { lastErr = `Gemini (${model}) returned text that is not JSON`; continue; }
      if (Array.isArray(o)) {
        const f = o.find((x) => norm(x.code ?? x.combo ?? '') === norm(combo));
        if (!f) { lastErr = 'Gemini returned a list and none matched ' + combo; continue; }
        o = f;
      }
      const out = { code, max: Number(o.max) };
      G.forEach((g) => { const v = o[g]; out[g] = v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v); });
      if (!(out.max > 0) || out['A*'] === null) { lastErr = `Gemini (${model}) did not find the thresholds. Fill them in by hand.`; continue; }
      return NextResponse.json(out);
    }
    return NextResponse.json({ error: lastErr });
  } catch (e) {
    return NextResponse.json({ error: String(e.message || e) });
  }
}