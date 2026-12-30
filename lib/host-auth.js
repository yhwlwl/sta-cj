import { pbkdf2Sync, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ALGORITHM = 'sha256';
const ITERATIONS = 600000;
const base = {
  'Cache-Control': 'private, no-store, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Vary': 'Authorization',
  'X-Robots-Tag': 'noindex, nofollow',
};
function check(request) {
  const verifier = process.env.STA_HOST_VERIFIER || '';
  const parts = verifier.split('$');
  if (parts.length !== 3 || parts[0] !== 'v1' ||
      !/^[0-9a-f]{32}$/.test(parts[1]) || !/^[0-9a-f]{64}$/.test(parts[2])) return false;
  const h = request.headers.get('authorization') || '';
  if (!/^Basic [A-Za-z0-9+/=]+$/i.test(h) || h.length > 3000) return false;
  let value;
  try { value = Buffer.from(h.slice(6), 'base64'); } catch { return false; }
  if (value.length < 6 || value.length > 1024 || !value.subarray(0, 5).equals(Buffer.from('host:'))) return false;
  const actual = pbkdf2Sync(value.subarray(5), Buffer.from(parts[1], 'hex'), ITERATIONS, 32, ALGORITHM);
  return timingSafeEqual(actual, Buffer.from(parts[2], 'hex'));
}
export function serveProtectedAsset(request, file, type) {
  if (!check(request)) return new Response('Host authentication required.', {
    status: 401, headers: {...base, 'WWW-Authenticate': 'Basic realm="STA Annual Draw", charset="UTF-8"'},
  });
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, {status:405, headers:{...base, Allow:'GET, HEAD'}});
  try {
    const data = readFileSync(join(process.cwd(), 'dist', file));
    return new Response(request.method === 'HEAD' ? null : data, {status:200, headers:{...base, 'Content-Type':type}});
  } catch {
    return new Response('Site content is unavailable.', {status:503, headers:base});
  }
}
