// DODO CloudBase client bootstrap. The Publishable Key is public client
// configuration supplied by the HTML pages; never put a secret key here.
(function (root) {
  'use strict';
  const config = root.DODO_CLOUDBASE_CONFIG || { env: 'bestdodo-prod-d9g1zpltm7cdfea39', region: 'ap-shanghai', accessKey: '' };
  let app = null, session = null, readyResolve;
  const ready = new Promise(resolve => { readyResolve = resolve; });
  function remember(next) { session = next || null; try { if (session?.user?.id) localStorage.setItem('dodo-cloud-user-id', session.user.id); else localStorage.removeItem('dodo-cloud-user-id'); } catch {} root.dispatchEvent(new CustomEvent('dodo-auth-changed', { detail: session })); }
  async function bootstrap() { if (!root.cloudbase) throw Error('CloudBase SDK 未加载'); app = root.cloudbase.init({ env: config.env, region: config.region, accessKey: config.accessKey, auth: { detectSessionInUrl: true } }); const auth = app.auth; const current = await auth.getSession(); remember(current?.data?.session || null); if (auth.onAuthStateChange) auth.onAuthStateChange((_event, next) => remember(next || null)); readyResolve(); }
  const api = { config, ready, get app() { return app; }, get auth() { return app?.auth; }, get db() { return app?.rdb ? app.rdb() : null; }, get session() { return session; }, get user() { return session?.user || null; }, get userId() { return session?.user?.id || ''; }, async login(identifier, password) { await ready; const key = String(identifier || '').includes('@') ? 'email' : 'username'; const result = await api.auth.signInWithPassword({ [key]: identifier, password }); if (result.error) throw Error(result.error.message || '登录失败'); remember(result.data?.session || null); return result.data; }, async logout() { await ready; const result = await api.auth.signOut(); if (result.error) throw Error(result.error.message || '退出失败'); remember(null); } };
  root.DodoCloud = api; bootstrap().catch(error => { api.error = error; readyResolve(); root.dispatchEvent(new CustomEvent('dodo-cloud-error', { detail: error })); });
})(window);
