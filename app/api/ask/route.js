import { NextResponse } from 'next/server';

export const maxDuration = 60;
const MODELS = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.0-flash'];
const hits = new Map();

const SCOPE = {
  maths: 'Extended Mathematics 0580, 2025 to 2027 syllabus. Matrices, linear programming, box plots and loci are NOT on this syllabus, so do not teach them as exam content.',
  sci: 'Combined Science 0653 (one grade, Extended tier). It covers biology, chemistry and physics only at the level of the Combined syllabus. Nuclear physics and inheritance are NOT on it.',
  esl: 'English as a Second Language 0510, 2027 syllabus: a 2-hour Reading and Writing paper (four reading exercises, an informal email and a formal or semi-formal piece of 120 to 160 words) and a Listening paper.',
  ent: 'Enterprise 0454, 2027 syllabus: a written paper on a pre-released case study (100 marks) and an enterprise project coursework (60 marks).',
  hindi: 'Hindi as a Second Language 0549, 2027 exam: Reading and Writing paper and a Listening paper.',
  gp: 'Global Perspectives 0457: it assesses skills (research, analysis, evaluation, reflection, collaboration, communication), not content knowledge.',
  art: 'Art & Design 0400, 2027: coursework portfolio and an externally set assignment.',
};

async function who(token) {
  const r = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + '/auth/v1/user', {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token },
  });
  if (!r.ok) return null;
  const u = await r.json();
  return (u.email || '').toLowerCase();
}

export async function POST(req) {
  try {
    const b = await req.json();
    const email = await who(String(b.token || ''));
    const admin = (process.env.ADMIN_EMAIL || '').toLowerCase();
    if (!email || !(email.endsWith('@shikhaacademy.org') || email === admin)) return NextResponse.json({ error: 'Please sign in with your school account.' });

    const now = Date.now();
    const recent = (hits.get(email) || []).filter((t) => now - t < 600000);
    if (recent.length >= 15) return NextResponse.json({ error: 'Easy there, speedy. Give it a few minutes and ask again.' });
    recent.push(now); hits.set(email, recent);

    const key = process.env.GEMINI_API_KEY;
    if (!key) return NextResponse.json({ error: 'The AI is not set up yet (GEMINI_API_KEY is missing).' });

    const question = String(b.question || '').slice(0, 1500).trim();
    if (!question) return NextResponse.json({ error: 'Type a question first.' });
    const subject = String(b.subject || 'IGCSE').slice(0, 80);
    const scope = SCOPE[String(b.sid || '')] || '';
    const hist = (Array.isArray(b.history) ? b.history : []).slice(-6).map((m) => ({ role: m.role === 'ai' ? 'model' : 'user', parts: [{ text: String(m.text || '').slice(0, 1500) }] }));
    while (hist.length && hist[0].role === 'model') hist.shift();

    const system =
      `You are a friendly, accurate Cambridge IGCSE tutor for students aged 14 to 16, preparing for the 2027 exams. The subject is ${subject}. ${scope} ` +
      `Explain step by step in simple English with short paragraphs and numbered steps. For maths and science show the working. ` +
      `Stay within the syllabus and say so if the question is outside it or if you are unsure. ` +
      `Help the student learn: do not write whole essays or coursework for them. ` +
      `Keep answers under 350 words, finish with one short check question, and use plain text only (write fractions like 3/4 and powers like x^2).`;

    let last = 'The AI did not answer. Try again in a moment.';
    for (const model of MODELS) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: system }] },
          contents: [...hist, { role: 'user', parts: [{ text: question }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 1000 },
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { last = r.status === 429 ? 'The AI is busy or its free limit is used up. Try again in a minute.' : 'AI error (' + model + '): ' + (j.error?.message || r.status); continue; }
      const txt = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
      if (txt) return NextResponse.json({ answer: txt });
    }
    return NextResponse.json({ error: last });
  } catch (e) {
    return NextResponse.json({ error: String(e.message || e) });
  }
}