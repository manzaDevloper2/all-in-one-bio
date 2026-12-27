// /api/list-orders — feeds the admin panel's "PESANAN" tab.
// Protected by the same ADMIN_API_SECRET as verify-payment.js.
// Required config: TEMANQRIS_API_KEY, ADMIN_API_SECRET (lihat functions/_config.js)
import { env, readJson, json } from '../_env.js';

export async function onRequestGet({ request }) {
  const API_KEY = env('TEMANQRIS_API_KEY');
  const ADMIN_SECRET = env('ADMIN_API_SECRET');

  if (ADMIN_SECRET && request.headers.get('x-admin-secret') !== ADMIN_SECRET) {
    return json({ success: false, error: 'Admin secret salah atau belum diisi di panel Settings.' }, 403);
  }

  const url = new URL(request.url);
  const status = url.searchParams.get('status') || 'awaiting_confirmation';
  const limit = url.searchParams.get('limit') || 20;

  try {
    const resp = await fetch(
      `https://temanqris.com/api/qris/orders?status=${encodeURIComponent(status)}&limit=${encodeURIComponent(limit)}`,
      { headers: { 'X-API-Key': API_KEY } }
    );
    const data = await readJson(resp);
    return json(data, resp.status);
  } catch (e) {
    return json({ success: false, error: e.message || 'Network error' }, 500);
  }
}
