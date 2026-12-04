import { defineMiddleware } from 'astro:middleware';
import { createHmac } from 'node:crypto';
import './lib/db.ts'; // loads .env

export const sessionToken = () => {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || pw === 'change-me') throw new Error('Set ADMIN_PASSWORD in cms/.env');
  return createHmac('sha256', pw).update('story-cms-session').digest('hex');
};

export const onRequest = defineMiddleware((ctx, next) => {
  if (ctx.url.pathname === '/login') return next();
  if (ctx.cookies.get('cms')?.value !== sessionToken()) return ctx.redirect('/login');
  return next();
});
