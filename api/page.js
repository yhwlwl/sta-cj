import { serveProtectedAsset } from '../lib/host-auth.js';
export default { fetch(request) { return serveProtectedAsset(request, 'index.html', 'text/html; charset=utf-8'); } };
