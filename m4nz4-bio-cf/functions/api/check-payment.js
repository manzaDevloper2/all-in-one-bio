// /api/check-payment — read-only order status lookup (no daily quota consumed).
// Required config: TEMANQRIS_API_KEY (lihat functions/_config.js)
import { env, readJson, envHint, json } from '../_env.js';

export async function onRequestGet({ request }) {
  const API_KEY = env('TEMANQRIS_API_KEY');
  if (!API_KEY) {
    return json({ success: false, error: 'TEMANQRIS_API_KEY kosong. ' + envHint() }, 500);
  }

  const url = new URL(request.url);
  const orderId = url.searchParams.get('orderId');
  if (!orderId) {
    return json({ success: false, error: 'orderId wajib' }, 400);
  }

  try {
    const resp = await fetch(`https://temanqris.com/api/qris/orders/${encodeURIComponent(orderId)}`, {
      headers: { 'X-API-Key': API_KEY },
    });
    const data = await readJson(resp);
    return json(data, resp.status);
  } catch (e) {
    return json({ success: false, error: e.message || 'Network error' }, 500);
  }
}
