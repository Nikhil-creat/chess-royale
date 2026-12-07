import kb from '../../data/openings.json';
export const onRequestGet = () =>
  Response.json({ status: 'ok', runtime: 'cloudflare-pages', openings: kb.length });
