import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (!ctx.url.pathname.startsWith('/admin')) return next();
  const user = await ctx.session?.get('user');
  if (!user) return ctx.redirect('/login');
  return next();
});
