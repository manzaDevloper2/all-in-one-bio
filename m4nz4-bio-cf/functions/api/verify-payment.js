// /api/verify-payment
// Destructive action: marks a manual-QRIS order as "paid" and triggers the payment.confirmed
// webhook. Only call this from the admin panel, and only after you've actually seen the money
// land in your bank account / e-wallet.
// Required config: TEMANQRIS_API_KEY, ADMIN_API_SECRET (lihat functions/_config.js)
import { env, readJson, json } from '../_env.js';

export async function onRequestPost({ request }) {
  const API_KEY = env('TEMANQRIS_API_KEY');
  const ADMIN_SECRET = env('ADMIN_API_SECRET');

  if (ADMIN_SECRET && request.headers.get('x-admin-secret') !== ADMIN_SECRET) {
    return json({ success: false, error: 'Admin secret salah atau belum diisi di panel Settings.' }, 403);
  }

  let body = {};
  try { body = await request.json(); } catch {}
  const { orderId, payerName, payerNote } = body || {};
  if (!orderId) {
    return json({ success: false, error: 'orderId wajib' }, 400);
  }

  try {
    const resp = await fetch(`https://temanqris.com/api/qris/orders/${encodeURIComponent(orderId)}/verify`, {
      method: 'POST',
      headers: { 'X-API-Key': API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payer_name: payerName || undefined,
        payer_note: payerNote || undefined,
      }),
    });
    const data = await readJson(resp);
    return json(data, resp.status);
  } catch (e) {
    return json({ success: false, error: e.message || 'Network error' }, 500);
  }
}
