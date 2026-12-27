// /api/usage-status — quick health check the admin panel's PAYMENT tab calls:
// confirms the API key works and whether a static QRIS has been uploaded yet.
// Required config: TEMANQRIS_API_KEY (lihat functions/_config.js)
import { env, readJson, envHint, json } from '../_env.js';

export async function onRequestGet() {
  const API_KEY = env('TEMANQRIS_API_KEY');
  if (!API_KEY) {
    return json({ success: false, error: 'TEMANQRIS_API_KEY kosong. ' + envHint() }, 500);
  }
  try {
    const [usageResp, qrisResp] = await Promise.all([
      fetch('https://temanqris.com/api/qris/usage', { headers: { 'X-API-Key': API_KEY } }),
      fetch('https://temanqris.com/api/qris/my-qris', { headers: { 'X-API-Key': API_KEY } }),
    ]);
    const usage = await readJson(usageResp);
    const qris = await readJson(qrisResp);

    if (!qrisResp.ok) {
      return json({ success: false, error: qris.error || 'API key tidak valid' }, qrisResp.status);
    }

    return json({
      success: true,
      usage,
      has_qris: !!qris.has_qris,
      merchant: qris.qris ? qris.qris.merchant_name : null,
    });
  } catch (e) {
    return json({ success: false, error: e.message || 'Network error' }, 500);
  }
}
