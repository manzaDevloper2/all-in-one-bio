// /api/confirm-payment
// Proxies the buyer's "Saya Sudah Bayar" click to TemanQRIS's public endpoint
// POST /api/pay/:code/confirm (no API key needed — it's a public customer-facing action).
import { readJson, json } from '../_env.js';

export async function onRequestPost({ request }) {
  let body = {};
  try { body = await request.json(); } catch {}
  const { linkCode } = body || {};
  if (!linkCode) {
    return json({ success: false, error: 'linkCode wajib' }, 400);
  }
  try {
    const resp = await fetch(`https://temanqris.com/api/pay/${encodeURIComponent(linkCode)}/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await readJson(resp);
    return json(data, resp.status);
  } catch (e) {
    return json({ success: false, error: e.message || 'Network error' }, 500);
  }
}
