// One admin password (ADMIN_PASSWORD in cms/.env). The cookie is an HMAC of it, so changing the password logs everyone out.
import { createHmac, timingSafeEqual, createHash } from 'node:crypto';

const secret = () => {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || pw === 'change-me') throw new Error('Set ADMIN_PASSWORD in cms/.env');
  return pw;
};
const token = () => `admin.${createHmac('sha256', secret()).update('admin').digest('hex')}`;
const same = (a: string, b: string) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export const login = (password: string) => (same(password, secret()) ? token() : null);
export const loggedIn = (cookie: string | undefined) => !!cookie && same(cookie, token());
