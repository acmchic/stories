import { defineMiddleware } from 'astro:middleware';
import './lib/db.ts'; // loads .env
import { userFromCookie } from './lib/auth.ts';

// Workers only get their queue; everything else is admin.
const WORKER_OK = ['/me', '/logout', '/media'];

export const onRequest = defineMiddleware((ctx, next) => {
  if (ctx.url.pathname === '/login' || ctx.url.pathname.startsWith('/_') || /^\/(favicon\.(ico|svg)|apple-touch-icon\.png)$/.test(ctx.url.pathname)) return next();
  const user = userFromCookie(ctx.cookies.get('cms')?.value);
  if (!user) return ctx.redirect('/login');
  ctx.locals.user = user;
  if (user.role === 'worker' && !WORKER_OK.some((p) => ctx.url.pathname === p || ctx.url.pathname.startsWith(p + '/'))) return ctx.redirect('/me');
  return next();
});
