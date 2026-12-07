// Multi-provider AI coach proxy. Keys live in Cloudflare secrets, never in the browser.
// Secrets: ANTHROPIC_API_KEY, GROQ_API_KEY, GEMINI_API_KEY (any subset). Optional: *_MODEL overrides.
// Falls back to the Workers AI binding (AI) when no key is set.
const SYSTEM = 'You are a concise chess coach. Explain the plan in 2 sentences.';

const providers = {
  anthropic: async (env, trace) => {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: env.ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: 200, system: SYSTEM, messages: [{ role: 'user', content: trace }] }),
    });
    if (!r.ok) throw new Error('anthropic ' + r.status);
    return (await r.json()).content?.find((c) => c.type === 'text')?.text;
  },
  groq: async (env, trace) => {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.GROQ_API_KEY },
      body: JSON.stringify({ model: env.GROQ_MODEL || 'llama-3.3-70b-versatile', max_tokens: 200, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: trace }] }),
    });
    if (!r.ok) throw new Error('groq ' + r.status);
    return (await r.json()).choices?.[0]?.message?.content;
  },
  gemini: async (env, trace) => {
    const model = env.GEMINI_MODEL || 'gemini-2.0-flash';
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents: [{ role: 'user', parts: [{ text: trace }] }], generationConfig: { maxOutputTokens: 200 } }),
    });
    if (!r.ok) throw new Error('gemini ' + r.status);
    return (await r.json()).candidates?.[0]?.content?.parts?.map((p) => p.text).join('');
  },
  workersai: async (env, trace) => {
    const out = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', { messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: trace }], max_tokens: 200 });
    return out.response;
  },
};

export const onRequestPost = async ({ request, env }) => {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host)
    return Response.json({ error: 'forbidden' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const trace = typeof body.trace === 'string' ? body.trace.slice(0, 4000) : '';
  if (!trace) return Response.json({ error: 'trace required' }, { status: 400 });
  const order = [
    env.ANTHROPIC_API_KEY && 'anthropic',
    env.GROQ_API_KEY && 'groq',
    env.GEMINI_API_KEY && 'gemini',
    env.AI && 'workersai',
  ].filter(Boolean);
  if (!order.length) return Response.json({ text: null, provider: null, reason: 'no AI provider configured' });
  for (const p of order) {
    try {
      const text = await providers[p](env, trace);
      if (text) return Response.json({ text: text.trim(), provider: p });
    } catch { /* try next provider */ }
  }
  return Response.json({ text: null, provider: null, reason: 'all providers failed' });
};
