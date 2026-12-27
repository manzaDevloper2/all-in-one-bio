// /api/webhook
// Receives TemanQRIS webhooks (payment.awaiting_confirmation / payment.confirmed) and verifies
// the HMAC-SHA256 signature against the raw request body, per TemanQRIS's docs.
//
// There's no database in this project — the admin panel always re-reads live order status via
// /api/check-payment and /api/list-orders, so this handler's job is just to verify the
// signature and acknowledge (204).
// Required config: TEMANQRIS_WEBHOOK_SECRET (lihat functions/_config.js)
//
// Catatan: versi Vercel pakai modul `crypto` Node (createHmac, timingSafeEqual) dan body-parser
// stream manual. Di Cloudflare Workers diganti Web Crypto API (crypto.subtle) — dan
// request.text() sudah otomatis memberi raw body, tidak perlu baca stream manual.
import { env, json } from '../_env.js';

async function hmacSha256Hex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualStr(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function onRequestPost({ request }) {
  const secret = env('TEMANQRIS_WEBHOOK_SECRET');
  const raw = await request.text();
  const sigHeader = request.headers.get('x-temanqris-signature') || '';

  if (secret) {
    const expected = 'sha256=' + await hmacSha256Hex(secret, raw);
    if (!timingSafeEqualStr(sigHeader, expected)) {
      return json({ error: 'invalid signature' }, 401);
    }
  }

  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return json({ error: 'bad json' }, 400);
  }

  if (event.data && event.data.mode && event.data.mode !== 'live') {
    return json({ error: 'not a live webhook' }, 400);
  }
  console.log('[TemanQRIS webhook]', event.event, event.data && event.data.order_id);
  return new Response(null, { status: 204 });
}
