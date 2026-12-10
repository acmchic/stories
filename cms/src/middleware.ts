import { defineMiddleware } from 'astro:middleware';
import { loggedIn } from './lib/auth.ts';

try { process.loadEnvFile(); } catch {}

export const onRequest = defineMiddleware((ctx, next) => {
  if (ctx.url.pathname === '/login' || ctx.url.pathname.startsWith('/_') || /^\/(favicon\.(ico|svg)|apple-touch-icon\.png)$/.test(ctx.url.pathname)) return next();
  if (!loggedIn(ctx.cookies.get('cms')?.value)) return ctx.redirect('/login');
  return next();
});
