// TF-IDF + move-prefix retrieval shared by the Cloudflare Pages Functions.
const tok = (t) => t.toLowerCase().match(/[a-z0-9]+/g) || [];
export function search(kb, q, limit = 3) {
  const df = {};
  const docs = kb.map((k) => ({ k, t: tok(`${k.name} ${k.text}`) }));
  docs.forEach((d) => new Set(d.t).forEach((w) => (df[w] = (df[w] || 0) + 1)));
  const idf = (w) => Math.log(1 + kb.length / (df[w] || 0.5));
  const vec = (ts) => ts.reduce((v, w) => ((v[w] = (v[w] || 0) + idf(w)), v), {});
  const cos = (a, b) => {
    let d = 0, x = 0, y = 0;
    for (const k in a) { x += a[k] ** 2; if (b[k]) d += a[k] * b[k]; }
    for (const k in b) y += b[k] ** 2;
    return x && y ? d / Math.sqrt(x * y) : 0;
  };
  const qv = vec(tok(q));
  return docs
    .map((d) => ({ k: d.k, s: cos(qv, vec(d.t)) }))
    .filter((r) => r.s > 0.05)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((r) => r.k);
}
