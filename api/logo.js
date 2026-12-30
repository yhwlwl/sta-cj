import { serveProtectedAsset } from '../lib/host-auth.js';
export default { fetch(request) { return serveProtectedAsset(request, 'sta-logo.webp', 'image/webp'); } };
