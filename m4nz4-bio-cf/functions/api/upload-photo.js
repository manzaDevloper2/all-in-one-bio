// /api/upload-photo (admin saja) — body: { dataUrl: "data:image/jpeg;base64,..." }
// Menyimpan ke Supabase Storage (bucket publik) dan mengembalikan URL publik.
// Catatan: versi Vercel pakai modul `crypto` dan `Buffer` dari Node. Cloudflare Workers
// tidak punya keduanya secara default, jadi diganti Web Crypto API (crypto.subtle) dan
// atob()/Uint8Array biasa.
import { supaCfg, supaHeaders } from '../_supa.js';
import { env, json } from '../_env.js';

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function sha1Hex(bytes) {
  const digest = await crypto.subtle.digest('SHA-1', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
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
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec((body && body.dataUrl) || '');
  if (!m) return json({ success: false, error: 'Format gambar tidak valid' }, 400);

  const bytes = base64ToBytes(m[2]);
  if (bytes.length > 2.5 * 1024 * 1024) return json({ success: false, error: 'Gambar terlalu besar' }, 413);

  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[m[1]];
  const hash = await sha1Hex(bytes); // isi sama = nama sama (tidak dobel)
  const name = `img/${hash}.${ext}`;

  try {
    const r = await fetch(`${c.url}/storage/v1/object/${c.bucket}/${name}`, {
      method: 'POST',
      headers: supaHeaders(c.key, { 'Content-Type': m[1], 'x-upsert': 'true', 'Cache-Control': 'max-age=31536000' }),
      body: bytes,
    });
    if (!r.ok) { const t = await r.text(); return json({ success: false, error: `Storage HTTP ${r.status}: ${t.slice(0, 200)}` }, 502); }
    return json({ success: true, url: `${c.url}/storage/v1/object/public/${c.bucket}/${name}` });
  } catch (e) {
    return json({ success: false, error: e.message }, 500);
  }
}
