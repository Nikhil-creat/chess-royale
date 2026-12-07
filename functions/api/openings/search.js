import kb from '../../../data/openings.json';
import { search } from '../../_lib/rag.js';
export const onRequestGet = ({ request }) => {
  const q = new URL(request.url).searchParams.get('q') || '';
  if (!q || q.length > 200) return Response.json({ error: 'q required (max 200 chars)' }, { status: 400 });
  return Response.json({ results: search(kb, q) }, { headers: { 'Cache-Control': 'public, max-age=300' } });
};
