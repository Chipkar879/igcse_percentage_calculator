import { NextResponse } from 'next/server';
import { SCOPE, STYLE } from '@/lib/scope';

export const maxDuration = 60;
const MODELS = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.0-flash'];
const hits = new Map();
const str = (x, n) => String(x == null ? '' : x).slice(0, n);

async function who(token) {
  const r = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + '/auth/v1/user', {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token },
  });
  if (!r.ok) return null;
  const u = await r.json();
  return (u.email || '').toLowerCase();
}

async function gem(key, system, user, temp) {
  let last = 'The AI did not answer. Try again in a moment.';
  for (const model of MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: temp, maxOutputTokens: 8000, responseMimeType: 'application/json' },
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { last = r.status === 429 ? 'The AI is busy or its free limit is used up. Try again in a minute.' : 'AI error (' + model + '): ' + (j.error?.message || r.status); continue; }
    const txt = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
    try { return { data: JSON.parse(txt.replace(/^```json|```$/g, '').trim()) }; } catch (e) { last = 'The AI sent something unreadable. Try again.'; }
  }
  return { error: last };
}

const cleanQs = (d) => (Array.isArray(d && d.questions) ? d.questions : []).slice(0, 8)
  .map((q, i) => ({ id: 'q' + (i + 1), q: str(q.q, 1800), marks: Math.max(1, Math.min(6, parseInt(q.marks) || 1)) }))
  .filter((q) => q.q);
const list = (a, n, m) => (Array.isArray(a) ? a : []).slice(0, n).map((x) => str(x, m)).filter(Boolean);

export async function POST(req) {
  try {
    const b = await req.json();
    const email = await who(str(b.token, 4000));
    const admin = (process.env.ADMIN_EMAIL || '').toLowerCase();
    if (!email || !(email.endsWith('@shikhaacademy.org') || email === admin)) return NextResponse.json({ error: 'Please sign in with your school account.' });

    const now = Date.now();
    const recent = (hits.get(email) || []).filter((t) => now - t < 600000);
    if (recent.length >= 40) return NextResponse.json({ error: 'Big training streak! Take a 5 minute break and come back.' });
    recent.push(now); hits.set(email, recent);

    const key = process.env.GEMINI_API_KEY;
    if (!key) return NextResponse.json({ error: 'The AI is not set up yet (GEMINI_API_KEY is missing).' });

    const sid = str(b.sid, 12);
    const subject = str(b.subject, 80), topic = str(b.topic, 120), cur = str(b.cur, 3), target = str(b.target, 3);
    const papers = (Array.isArray(b.papers) ? b.papers : []).slice(0, 4).map((x) => str(x, 60)).join(', ') || 'all papers';
    const gaps = list(b.gaps, 4, 120);
    const ctx = `Subject: ${subject}. Scope: ${SCOPE[sid] || ''} Style: ${STYLE[sid] || ''} Topic: ${topic}. Papers it appears in: ${papers}. The student is at grade ${cur || 'unknown'} and aims for ${target || 'a higher grade'}.` + (gaps.length ? ` Known weak spots to target: ${gaps.join('; ')}.` : '');
    const system = `You are a strict but kind Cambridge IGCSE examiner and tutor preparing a student for the 2027 exams. ${ctx} Use plain text only, no markdown and no asterisks. Write fractions like 3/4 and powers like x^2. Reply with JSON only.`;
    const action = str(b.action, 10);

    if (action === 'lesson') {
      const out = await gem(key, system,
        'Write a compact, exam-focused lesson on this topic. Return JSON: {"title": string, "points": [5 to 7 short key points], "example": {"q": string, "a": string}, "traps": [3 short common mistakes], "questions": [3 quick-check questions, each {"q": string, "marks": 1}]}. The quick-check questions must be answerable in one or two lines. Never include the answers to the questions.', 0.4);
      if (out.error) return NextResponse.json(out);
      const d = out.data, questions = cleanQs(d);
      if (!questions.length) return NextResponse.json({ error: 'The AI did not write the questions. Try again.' });
      return NextResponse.json({ title: str(d.title, 120), points: list(d.points, 8, 300), example: { q: str(d.example && d.example.q, 800), a: str(d.example && d.example.a, 1200) }, traps: list(d.traps, 4, 250), questions });
    }

    if (action === 'drill') {
      const out = await gem(key, system,
        'Write 5 exam-style questions on this topic in the style of the paper(s) named, getting harder from first to last, and stretching a student aiming for the target grade. Each is worth 1 to 4 marks. If weak spots are given, aim two questions at them. Return JSON: {"questions": [{"q": string, "marks": number}]}. Never include answers.', 0.6);
      if (out.error) return NextResponse.json(out);
      const questions = cleanQs(out.data);
      if (!questions.length) return NextResponse.json({ error: 'The AI did not write the questions. Try again.' });
      return NextResponse.json({ questions });
    }

    if (action === 'prove') {
      const out = await gem(key, system,
        'Write ONE timed exam-style question set on this topic, with 2 to 4 parts worth 10 to 12 marks in total, at the level of the target grade. Include a short original scenario or source only if the style needs one. Return JSON: {"mins": number between 8 and 20, "scenario": string or empty, "questions": [{"q": string, "marks": number}]}, where each question is one part labelled like (a), (b). Never include answers.', 0.6);
      if (out.error) return NextResponse.json(out);
      const questions = cleanQs(out.data);
      if (!questions.length) return NextResponse.json({ error: 'The AI did not write the questions. Try again.' });
      return NextResponse.json({ mins: Math.max(8, Math.min(20, parseInt(out.data.mins) || 15)), scenario: str(out.data.scenario, 2500), questions });
    }

    if (action === 'mark') {
      const qs = (Array.isArray(b.questions) ? b.questions : []).slice(0, 8).map((q, i) => ({ id: str(q.id, 6) || 'q' + (i + 1), q: str(q.q, 1800), marks: Math.max(1, Math.min(6, parseInt(q.marks) || 1)) }));
      const ans = b.answers && typeof b.answers === 'object' ? b.answers : {};
      if (!qs.length) return NextResponse.json({ error: 'Nothing to mark.' });
      const items = qs.map((q) => ({ ...q, answer: str(ans[q.id], 2500) }));
      const scen = str(b.scenario, 2500);
      const out = await gem(key, system,
        'Mark the student answers strictly as a Cambridge examiner, using a mark scheme you derive from the question. Give no marks for blank, irrelevant or guessed answers, and award method marks only where the working shows it. ' + (scen ? 'Context shown to the student: ' + scen + ' ' : '') +
        'Return JSON: {"results": [{"id": string, "got": integer between 0 and the marks, "feedback": one or two specific sentences on what earned or lost marks, "model": the ideal short answer}], "gaps": [up to 3 short skills or sub-topics the student should fix], "next": one sentence of advice}. Questions and answers: ' + JSON.stringify(items), 0);
      if (out.error) return NextResponse.json(out);
      const rs = Array.isArray(out.data.results) ? out.data.results : [];
      const results = qs.map((q) => {
        const f = rs.find((x) => str(x.id, 6) === q.id) || {};
        const got = Math.max(0, Math.min(q.marks, Math.round(Number(f.got) || 0)));
        return { id: q.id, got, max: q.marks, feedback: str(f.feedback, 600), model: str(f.model, 900) };
      });
      return NextResponse.json({ results, total: results.reduce((a, x) => a + x.got, 0), max: results.reduce((a, x) => a + x.max, 0), gaps: list(out.data.gaps, 3, 120), next: str(out.data.next, 300) });
    }

    return NextResponse.json({ error: 'Unknown action.' });
  } catch (e) {
    return NextResponse.json({ error: String(e.message || e) });
  }
}