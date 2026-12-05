// Admin logs in with ADMIN_PASSWORD (.env). Workers log in with name + PIN and only see "Việc của tôi".
import { createHmac, scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { one } from './db.ts';

export type User = { id: number; name: string; role: 'admin' | 'worker' };

const secret = () => {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || pw === 'change-me') throw new Error('Set ADMIN_PASSWORD in cms/.env');
  return pw;
};
const sign = (s: string) => createHmac('sha256', secret()).update(s).digest('hex');

export const hashPin = (pin: string) => {
  const salt = randomBytes(8).toString('hex');
  return `${salt}:${scryptSync(pin, salt, 32).toString('hex')}`;
};
const pinOk = (pin: string, stored: string) => {
  const [salt, h] = stored.split(':');
  return !!h && timingSafeEqual(scryptSync(pin, salt, 32), Buffer.from(h, 'hex'));
};
const same = (a: string, b: string) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

/** Cookie value for a user. A worker's cookie is tied to their PIN hash, so changing the PIN logs them out. */
const token = (u: { id: number; pin_hash?: string }) =>
  u.id === 0 ? `admin.${sign('admin')}` : `w${u.id}.${sign(`w${u.id}:${u.pin_hash}`)}`;

export function login(name: string, password: string): string | null {
  if (!name) return same(password, secret()) ? token({ id: 0 }) : null;
  const w = one('SELECT * FROM workers WHERE name = ? COLLATE NOCASE AND active = 1', name);
  return w && pinOk(password, w.pin_hash) ? token(w) : null;
}

export function userFromCookie(v: string | undefined): User | null {
  if (!v) return null;
  if (v.startsWith('admin.')) return v === token({ id: 0 }) ? { id: 0, name: 'Admin', role: 'admin' } : null;
  const id = Number(v.match(/^w(\d+)\./)?.[1]);
  const w = id && one('SELECT * FROM workers WHERE id = ? AND active = 1', id);
  return w && v === token(w) ? { id: w.id, name: w.name, role: 'worker' } : null;
}
