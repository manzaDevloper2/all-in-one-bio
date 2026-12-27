// /api/create-payment
// Creates a dynamic QRIS via TemanQRIS's MANUAL route (/api/qris/payment-link) — this is the
// merchant's own QRIS, so there's no gateway service fee and no KYC requirement, which means
// it supports nominal amounts starting from Rp1.
// Required config: TEMANQRIS_API_KEY (lihat functions/_config.js)
import { env, readJson, envHint, json } from '../_env.js';

export async function onRequestPost({ request }) {
  const API_KEY = env('TEMANQRIS_API_KEY');
  if (!API_KEY) {
    return json({ success: false, error: 'TEMANQRIS_API_KEY kosong. ' + envHint() }, 500);
  }

  try {
    let body = {};
    try { body = await request.json(); } catch {}
    const { amount, description, orderId } = body || {};
    const amt = parseInt(amount, 10);
    if (!amt || amt < 1 || amt > 100000000) {
      return json({ success: false, error: 'Nominal harus 1 - 100.000.000' }, 400);
    }

    const payload = {
      amount: amt,
      description: String(description || 'Pembayaran').slice(0, 255),
    };
    if (orderId) payload.order_id = String(orderId).slice(0, 30);

    // Point TemanQRIS's webhook back at this same deployment.
    const reqUrl = new URL(request.url);
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || reqUrl.host;
    if (host && !/^(localhost|127\.|\d+\.\d+\.\d+\.\d+)/.test(host)) {
      payload.webhook_url = `https://${host}/api/webhook`;
    }

    const call = (b) => fetch('https://temanqris.com/api/qris/payment-link', {
      method: 'POST',
      headers: { 'X-API-Key': API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(b),
    });
    let resp = await call(payload);
    let data = await readJson(resp);
    // Kalau TemanQRIS menolak webhook_url (bukan alamat publik/HTTPS), ulangi tanpa webhook.
    if (!data.success && payload.webhook_url && /webhook/i.test(data.error || data.message || '')) {
      delete payload.webhook_url;
      resp = await call(payload);
      data = await readJson(resp);
    }

    if (!resp.ok || !data.success) {
      return json({
        success: false,
        error: data.error || data.message || 'Gagal membuat QRIS',
        code: data.code,
      }, resp.status || 500);
    }

    const lnk = data.payment_link;
    return json({
      success: true,
      order_id: lnk.order_id,
      link_code: lnk.link_code,
      payment_link: {
        url: lnk.url,
        qr_image: lnk.qr_image,
        amount: lnk.amount,
        totalAmount: lnk.total_amount,
        expires_at: lnk.expires_at,
        existing: !!data.existing,
      },
    });
  } catch (e) {
    return json({ success: false, error: e.message || 'Network error' }, 500);
  }
}
