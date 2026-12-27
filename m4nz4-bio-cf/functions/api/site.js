// /api/site
//  GET  -> data situs (nama, foto, link, tema, dll) untuk SEMUA pengunjung
//  POST -> simpan data situs (hanya admin: header X-Admin-Secret = ADMIN_API_SECRET)
import { supaCfg, supaHeaders } from '../_supa.js';
import { env, json } from '../_env.js';

export async function onRequestGet() {
  const c = supaCfg();
  if (!c.ok) return json({ success: true, configured: false, data: null });
  try {
    const r = await fetch(`${c.url}/rest/v1/site_config?id=eq.1&select=data,updated_at`, { headers: supaHeaders(c.key) });
    const rows = await r.json();
    if (!r.ok) return json({ success: false, error: rows?.message || `Supabase HTTP ${r.status}` }, 502);
    return json({ success: true, configured: true, data: rows[0]?.data || null, updated_at: rows[0]?.updated_at || null });
  } catch (e) {
    return json({ success: false, error: e.message }, 500);
  }
}

export async function onRequestPost({ request }) {
  const ADMIN_SECRET = env('ADMIN_API_SECRET');
  if (!ADMIN_SECRET || request.headers.get('x-admin-secret') !== ADMIN_SECRET) {
    return json({ success: false, error: 'Admin secret salah / belum diisi.' }, 403);
  }

  const c = supaCfg();
  if (!c.ok) return json({ success: false, error: 'SUPABASE_URL / SUPABASE_SERVICE_KEY belum diisi di functions/_config.js' }, 500);

  let body = {};
  try { body = await request.json(); } catch {}
  const data = body && body.data;
  if (!data || typeof data !== 'object' || !data.profil) return json({ success: false, error: 'Data tidak valid' }, 400);
  delete data.password; delete data.adminSecret; delete data._ok;
  if (JSON.stringify(data).length > 900000) return json({ success: false, error: 'Data terlalu besar (foto belum jadi URL?)' }, 413);

  try {
    const r = await fetch(`${c.url}/rest/v1/site_config`, {
      method: 'POST',
      headers: supaHeaders(c.key, { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({ id: 1, data, updated_at: new Date().toISOString() }),
    });
    if (!r.ok) { const t = await r.text(); return json({ success: false, error: `Supabase HTTP ${r.status}: ${t.slice(0, 200)}` }, 502); }
    return json({ success: true });
  } catch (e) {
    return json({ success: false, error: e.message }, 500);
  }
}
