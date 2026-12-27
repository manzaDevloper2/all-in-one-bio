// Helper Supabase lewat REST (tanpa npm). Butuh SUPABASE_URL dan SUPABASE_SERVICE_KEY
// di functions/_config.js.
import { env } from './_env.js';

export function supaCfg() {
  const url = env('SUPABASE_URL').replace(/\/+$/, '');
  const key = env('SUPABASE_SERVICE_KEY');
  return { url, key, ok: !!(url && key), bucket: env('SUPABASE_BUCKET') || 'site' };
}

export function supaHeaders(key, extra = {}) {
  const h = { apikey: key, ...extra };
  if (key.startsWith('eyJ')) h.Authorization = `Bearer ${key}`; // key lama (JWT); key baru sb_secret_ cukup apikey
  return h;
}

// Wajib ada ADMIN_API_SECRET dan cocok dengan header X-Admin-Secret (gagal-tutup: kalau kosong, ditolak).
export function adminOk(request) {
  const s = env('ADMIN_API_SECRET');
  return !!s && request.headers.get('x-admin-secret') === s;
}
