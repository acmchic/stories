import type { APIRoute } from 'astro';
import { SITE } from '../config';
// AdSense authorized sellers file. Only emitted with a real publisher id.
export const GET: APIRoute = () => {
  const pub = SITE.adsenseClient.replace(/^ca-/, '');
  const body = pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : '# Set PUBLIC_ADSENSE_CLIENT to publish ads.txt\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain' } });
};
