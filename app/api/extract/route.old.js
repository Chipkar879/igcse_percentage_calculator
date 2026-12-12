export async function POST(req) {
  try {
    const fd = await req.formData();
    const u = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${fd.get('token')}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
    }).then((r) => r.json());
    if ((u.email || '').toLowerCase() !== process.env.ADMIN_EMAIL) return Response.json({ error: 'Not admin' }, { status: 403 });
    const b64 = Buffer.from(await fd.get('file').arrayBuffer()).toString('base64');
    const hint = fd.get('hint') ? ` Use the ${fd.get('hint')} tier option.` : '';
    const prompt = `This is a Cambridge IGCSE grade threshold table for syllabus ${fd.get('code')}.${hint} Read the OVERALL option thresholds (not individual components). Return only JSON: {"code":"<syllabus code>","max":<maximum mark after weighting>,"A*":n,"A":n,"B":n,"C":n,"D":n,"E":n,"F":n,"G":n} using minimum marks for each grade.`;
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: 'application/pdf', data: b64 } }, { text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }),
    }).then((x) => x.json());
    const text = r.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return Response.json({ error: r.error?.message || 'Gemini returned nothing' }, { status: 500 });
    return Response.json(JSON.parse(text));
  } catch (e) { return Response.json({ error: e.message }, { status: 500 }); }
}