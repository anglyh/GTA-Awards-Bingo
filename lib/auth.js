const crypto = require('crypto');

const SESSION_COOKIE = 'bingo_sid';
const STATE_COOKIE = 'bingo_oauth_state';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const STATE_TTL_MS = 10 * 60 * 1000;
const DISCORD_API = 'https://discord.com/api/v10';

function parseCookies(header) {
  const out = {};
  if (typeof header !== 'string' || !header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (!key || key in out) continue;
    try {
      out[key] = decodeURIComponent(part.slice(idx + 1).trim());
    } catch {
      out[key] = part.slice(idx + 1).trim();
    }
  }
  return out;
}

function serializeCookie(name, value, { maxAgeMs, secure, path = '/' } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`, 'HttpOnly', 'SameSite=Lax'];
  if (secure) parts.push('Secure');
  if (typeof maxAgeMs === 'number') parts.push(`Max-Age=${Math.max(0, Math.floor(maxAgeMs / 1000))}`);
  return parts.join('; ');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

function sanitizeReturnTo(raw) {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return '/';
  return raw.slice(0, 300);
}

function parseIdList(raw) {
  return new Set(
    String(raw || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d{5,25}$/.test(s))
  );
}

function discordAvatarUrl(id, avatar) {
  if (avatar && /^(a_)?[a-f0-9]{32}$/.test(avatar)) {
    return `https://cdn.discordapp.com/avatars/${id}/${avatar}.png?size=64`;
  }
  let index = 0;
  try {
    index = Number((BigInt(id) >> 22n) % 6n);
  } catch {
    index = 0;
  }
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

function createAuth({ db, palette, env = process.env }) {
  const clientId = env.DISCORD_CLIENT_ID || '';
  const clientSecret = env.DISCORD_CLIENT_SECRET || '';
  const redirectUri = env.DISCORD_REDIRECT_URI || '';
  const enabled = Boolean(clientId && clientSecret && redirectUri);
  const secureCookies = redirectUri.startsWith('https://');
  const adminIds = parseIdList(env.ADMIN_DISCORD_IDS);

  const stmt = {
    getUser: db.prepare('SELECT * FROM users WHERE id = ?'),
    insertUser: db.prepare(`
      INSERT INTO users (id, username, display_name, avatar, color, created_at, last_login_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `),
    updateLogin: db.prepare(`
      UPDATE users SET username = ?, display_name = ?, avatar = ?, last_login_at = ? WHERE id = ?
    `),
    insertSession: db.prepare('INSERT INTO sessions (id_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'),
    getSessionUser: db.prepare(`
      SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id
      WHERE sessions.id_hash = ? AND sessions.expires_at > ?
    `),
    deleteSession: db.prepare('DELETE FROM sessions WHERE id_hash = ?'),
    deleteExpired: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    setTheme: db.prepare('UPDATE users SET theme = ? WHERE id = ?')
  };

  function pickColor(id) {
    const digest = crypto.createHash('sha256').update(String(id)).digest();
    return palette[digest[0] % palette.length];
  }

  function isAdmin(userId) {
    return Boolean(userId) && adminIds.has(String(userId));
  }

  function parseTheme(raw) {
    if (!raw) return null;
    try {
      const value = JSON.parse(raw);
      return value && typeof value === 'object' ? value : null;
    } catch {
      return null;
    }
  }

  function setUserTheme(userId, theme) {
    stmt.setTheme.run(theme ? JSON.stringify(theme) : null, String(userId));
  }

  function toPublicUser(row) {
    if (!row) return null;
    return {
      theme: parseTheme(row.theme),
      id: row.id,
      username: row.username,
      name: row.display_name,
      avatarUrl: discordAvatarUrl(row.id, row.avatar),
      color: row.color,
      isAdmin: isAdmin(row.id)
    };
  }

  function getUser(id) {
    return stmt.getUser.get(String(id)) || null;
  }

  function ensureUser({ id, name, color }) {
    const existing = getUser(id);
    if (existing) return existing;
    const displayName = String(name || 'Jugador').slice(0, 32);
    stmt.insertUser.run(String(id), displayName, displayName, null, color || pickColor(id), Date.now(), null);
    return getUser(id);
  }

  function upsertDiscordUser(profile) {
    const id = String(profile.id);
    const username = String(profile.username || 'discord').slice(0, 32);
    const displayName = String(profile.global_name || profile.username || 'Jugador').slice(0, 32);
    const avatar = typeof profile.avatar === 'string' ? profile.avatar : null;
    const now = Date.now();
    if (getUser(id)) {
      stmt.updateLogin.run(username, displayName, avatar, now, id);
    } else {
      stmt.insertUser.run(id, username, displayName, avatar, pickColor(id), now, now);
    }
    return getUser(id);
  }

  function getUserFromCookieHeader(header) {
    const token = parseCookies(header)[SESSION_COOKIE];
    if (!token || token.length > 128) return null;
    return stmt.getSessionUser.get(hashToken(token), Date.now()) || null;
  }

  function createSession(userId) {
    const token = crypto.randomBytes(32).toString('base64url');
    const now = Date.now();
    stmt.insertSession.run(hashToken(token), userId, now, now + SESSION_TTL_MS);
    return token;
  }

  async function exchangeCode(code) {
    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri
    });
    const tokenResp = await fetch(`${DISCORD_API}/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body,
      signal: AbortSignal.timeout(10000)
    });
    if (!tokenResp.ok) throw new Error(`Discord token HTTP ${tokenResp.status}`);
    const token = await tokenResp.json();
    if (!token.access_token) throw new Error('Discord no devolvió access_token');

    const meResp = await fetch(`${DISCORD_API}/users/@me`, {
      headers: { Authorization: `Bearer ${token.access_token}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(10000)
    });
    if (!meResp.ok) throw new Error(`Discord users/@me HTTP ${meResp.status}`);
    const profile = await meResp.json();
    if (!profile || !/^\d{5,25}$/.test(String(profile.id))) throw new Error('Perfil de Discord inválido');
    return profile;
  }

  function attachRoutes(app, { onLogin } = {}) {
    app.get('/api/me', (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const row = getUserFromCookieHeader(req.headers.cookie);
      res.json({ user: toPublicUser(row), loginEnabled: enabled });
    });

    app.get('/auth/discord/login', (req, res) => {
      if (!enabled) return res.status(503).send('Login con Discord no configurado');
      const state = crypto.randomBytes(16).toString('hex');
      const returnTo = sanitizeReturnTo(req.query.next);
      res.setHeader(
        'Set-Cookie',
        serializeCookie(STATE_COOKIE, `${state}|${returnTo}`, {
          maxAgeMs: STATE_TTL_MS,
          secure: secureCookies,
          path: '/auth'
        })
      );
      const url = new URL('https://discord.com/oauth2/authorize');
      url.search = new URLSearchParams({
        response_type: 'code',
        client_id: clientId,
        scope: 'identify',
        redirect_uri: redirectUri,
        state,
        prompt: 'none'
      }).toString();
      res.redirect(url.toString());
    });

    app.get('/auth/discord/callback', async (req, res) => {
      if (!enabled) return res.status(503).send('Login con Discord no configurado');
      const stored = parseCookies(req.headers.cookie)[STATE_COOKIE] || '';
      const sep = stored.indexOf('|');
      const expectedState = sep === -1 ? '' : stored.slice(0, sep);
      const returnTo = sanitizeReturnTo(sep === -1 ? '/' : stored.slice(sep + 1));
      const clearState = serializeCookie(STATE_COOKIE, '', { maxAgeMs: 0, secure: secureCookies, path: '/auth' });

      const { code, state, error } = req.query;
      if (error || typeof code !== 'string' || typeof state !== 'string' || !expectedState || !safeEqual(state, expectedState)) {
        res.setHeader('Set-Cookie', clearState);
        return res.redirect('/?login=error');
      }

      try {
        const profile = await exchangeCode(code);
        const row = upsertDiscordUser(profile);
        const token = createSession(row.id);
        res.setHeader('Set-Cookie', [
          clearState,
          serializeCookie(SESSION_COOKIE, token, { maxAgeMs: SESSION_TTL_MS, secure: secureCookies })
        ]);
        if (onLogin) onLogin(toPublicUser(row));
        res.redirect(returnTo);
      } catch (err) {
        console.error('Error en login con Discord:', err.message);
        res.setHeader('Set-Cookie', clearState);
        res.redirect('/?login=error');
      }
    });

    app.post('/auth/logout', (req, res) => {
      const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
      if (token) stmt.deleteSession.run(hashToken(token));
      res.setHeader('Set-Cookie', serializeCookie(SESSION_COOKIE, '', { maxAgeMs: 0, secure: secureCookies }));
      res.status(204).end();
    });
  }

  function requireUser(req, res, next) {
    const row = getUserFromCookieHeader(req.headers.cookie);
    if (!row) return res.status(401).json({ error: 'Inicia sesión con Discord para participar' });
    req.user = toPublicUser(row);
    next();
  }

  setInterval(() => stmt.deleteExpired.run(Date.now()), 60 * 60 * 1000).unref();

  return {
    enabled,
    isAdmin,
    toPublicUser,
    setUserTheme,
    getUser,
    ensureUser,
    getUserFromCookieHeader,
    attachRoutes,
    requireUser
  };
}

module.exports = { createAuth, parseCookies, discordAvatarUrl };
