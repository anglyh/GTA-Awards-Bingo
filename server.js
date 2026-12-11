const express = require('express');
const compression = require('compression');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const dns = require('dns');
const net = require('net');
const AWARDS_2026 = require('./data/awards2026');
const DEFAULT_BINGO_CARDS = require('./data/defaultCards');
const GTA6_RADIO_STATIONS = require('./data/gta6Radio');
const { openDatabase, createRoomStore } = require('./lib/db');
const { createAuth } = require('./lib/auth');
const { parseLegacyMap, migrateLegacyVoters, syncUserSnapshots } = require('./lib/legacy');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const STORAGE_DIR = process.env.STORAGE_DIR || DATA_DIR;
const DATA_FILE = path.join(STORAGE_DIR, 'rooms.json');
const DB_FILE = process.env.DB_FILE || path.join(STORAGE_DIR, 'bingo.db');
const SEED_FILE = path.join(DATA_DIR, 'seed-rooms.json');
const MIGRATION_VERSION = '2026-12-10-backup-v1';
const DEDUP_PUK_VERSION = '2026-12-10-dedup-puk-v1';
const ORIGINAL_PUK_ID = 'v_q33b7e69mxh2rct0';
const AWARDS_IMG_CACHE_FILE = path.join(DATA_DIR, 'awards-images.json');
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');
const CUSTOM_UPLOADS_DIR = process.env.UPLOADS_DIR || UPLOADS_DIR;

const MAX_UPLOAD_BYTES = 350 * 1024; // 350 KB strict limit
const GIPHY_API_KEY = process.env.GIPHY_API_KEY || '';
const MAX_REMOTE_IMAGE_BYTES = 12 * 1024 * 1024; // 12 MB raw fetch cap before client compression
const MAX_VISIBLE_CURSORS = 30;
const MAX_PRESENCE_AVATARS = 20;
const MAX_SEARCH_CACHE_ENTRIES = 300;
const SAVE_DEBOUNCE_MS = 2000;

const METACRITIC_API_KEY = '1MOZgmNFxvmljaQR1X9KAij9Mo4xAY3u';
const METACRITIC_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  Accept: 'application/json'
};

const RUMORED_SEED_QUERIES = [
  'Intergalactic: The Heretic Prophet',
  "Marvel's Blade",
  'Judas',
  'Persona 6',
  'Subnautica 2',
  'Light No Fire',
  'Clockwork Revolution',
  'Exodus',
  'Okami Sequel',
  'The Elder Scrolls VI',
  'The Witcher IV',
  'Kingdom Hearts IV',
  'Star Wars Eclipse',
  'State of Decay 3',
  'Beyond Good & Evil 2',
  'Physint',
  'OD',
  'Danganronpa 2x2',
  'Pokemon Waves',
  'Pokemon Winds'
];

const CURSOR_COLORS = [
  '#f3d98b',
  '#60a5fa',
  '#f472b6',
  '#34d399',
  '#a78bfa',
  '#fb923c',
  '#22d3ee',
  '#f87171'
];

const ANON_COLOR = '#8b8f9c';

function parseEnvTime(name) {
  const value = Date.parse(process.env[name] || '');
  return Number.isFinite(value) ? value : null;
}

const SHOW_START_MS = parseEnvTime('SHOW_START') ?? Date.UTC(2026, 11, 11, 0, 30, 0);
const LOCK_AT_MS = parseEnvTime('VOTING_DEADLINE') ?? SHOW_START_MS - 30 * 60 * 1000;
const BOARD_LOCK_AT_MS = parseEnvTime('BOARD_DEADLINE') ?? LOCK_AT_MS;
const OFFICIAL_LIVE_VIDEO_ID = '2BzzL39yxYU';
const LIVE_CONTROLLER_IDS = new Set(
  String(process.env.LIVE_CONTROLLER_IDS || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
);

function isVotingFinal() {
  return Date.now() >= LOCK_AT_MS;
}

function isBoardLocked() {
  return Date.now() >= BOARD_LOCK_AT_MS;
}

function canControlLive(userId) {
  if (!userId || !auth.isAdmin(userId)) return false;
  return LIVE_CONTROLLER_IDS.size === 0 || LIVE_CONTROLLER_IDS.has(String(userId));
}

function isShowStarted() {
  return Date.now() >= SHOW_START_MS;
}

const db = openDatabase(DB_FILE);
const roomStore = createRoomStore(db);
const auth = createAuth({ db, palette: CURSOR_COLORS });
if (!auth.enabled) {
  console.warn('Login con Discord deshabilitado: faltan DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET o DISCORD_REDIRECT_URI');
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  transports: ['websocket', 'polling'],
  perMessageDeflate: false, // saves significant CPU & RAM at 1000+ concurrent sockets
  maxHttpBufferSize: 64 * 1024, // 64 KB max WS payload
  pingInterval: 25000,
  pingTimeout: 20000
});

// Gzip/Brotli compression for HTTP responses
app.use(compression({ threshold: 1024 }));
app.use(express.json({ limit: '550kb' }));
auth.attachRoutes(app, { onLogin: handleUserLogin });

// Immutable long-lived cache for uploaded & default card images
const uploadsStaticOptions = { maxAge: '365d', immutable: true, etag: true };
app.use('/uploads', express.static(UPLOADS_DIR, uploadsStaticOptions));
if (CUSTOM_UPLOADS_DIR !== UPLOADS_DIR) {
  app.use('/uploads', express.static(CUSTOM_UPLOADS_DIR, uploadsStaticOptions));
}

// Static frontend assets with smart caching
app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: '1h',
    etag: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html') || filePath.endsWith('.js') || filePath.endsWith('.css')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    }
  })
);

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    sockets: io.engine.clientsCount
  });
});

// --- Per-IP Upload Rate Limiter (max 12/min) ---
const uploadRateMap = new Map(); // ip -> { count, resetAt }
function checkUploadRateLimit(ip) {
  const now = Date.now();
  let entry = uploadRateMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + 60 * 1000 };
    uploadRateMap.set(ip, entry);
  }
  entry.count++;
  // Periodic cleanup to prevent memory growth
  if (uploadRateMap.size > 5000) {
    for (const [k, v] of uploadRateMap.entries()) {
      if (v.resetAt <= now) uploadRateMap.delete(k);
    }
  }
  return entry.count <= 12;
}

app.post('/api/upload', auth.requireUser, (req, res) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkUploadRateLimit(ip)) {
      return res.status(429).json({ error: 'Demasiadas subidas. Espera un minuto.' });
    }

    const dataUrl = req.body && typeof req.body.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = dataUrl.match(/^data:image\/(webp|jpeg|jpg|png);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return res.status(400).json({ error: 'Formato inválido (usa JPG, PNG o WebP)' });
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length > MAX_UPLOAD_BYTES) {
      return res.status(413).json({ error: 'Imagen demasiado pesada (máx 350 KB)' });
    }
    if (!fs.existsSync(CUSTOM_UPLOADS_DIR)) {
      fs.mkdirSync(CUSTOM_UPLOADS_DIR, { recursive: true });
    }
    const filename = `custom-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    fs.promises
      .writeFile(path.join(CUSTOM_UPLOADS_DIR, filename), buf)
      .then(() => res.json({ url: `/uploads/${filename}`, bytes: buf.length }))
      .catch((err) => {
        console.error('Error guardando upload:', err.message);
        res.status(500).json({ error: 'No se pudo guardar la imagen' });
      });
  } catch (err) {
    console.error('Error subiendo imagen:', err.message);
    res.status(500).json({ error: 'No se pudo guardar la imagen' });
  }
});

const gifCache = new Map();
const GIF_CACHE_TTL_MS = 5 * 60 * 1000;

function toGifItem(g) {
  const images = (g && g.images) || {};
  const full = images.fixed_height || images.downsized;
  const preview = images.fixed_height_small || full;
  if (!full || !full.url || !preview || !preview.url) return null;
  return {
    id: g.id,
    title: typeof g.title === 'string' ? g.title.slice(0, 120) : '',
    url: full.url,
    preview: preview.url,
    width: Number(full.width) || 0,
    height: Number(full.height) || 0
  };
}

app.get('/api/gifs', auth.requireUser, async (req, res) => {
  if (!GIPHY_API_KEY) return res.status(503).json({ error: 'Los GIFs no están configurados' });
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
  const cacheKey = q.toLowerCase();
  const cached = gifCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return res.json(cached.data);

  const params = new URLSearchParams({ api_key: GIPHY_API_KEY, limit: '24', rating: 'pg-13' });
  if (q) {
    params.set('q', q);
    params.set('lang', 'es');
  }
  try {
    const resp = await fetch(`https://api.giphy.com/v1/gifs/${q ? 'search' : 'trending'}?${params}`, {
      signal: AbortSignal.timeout(8000)
    });
    if (!resp.ok) throw new Error(`GIPHY respondió ${resp.status}`);
    const json = await resp.json();
    const data = { gifs: (Array.isArray(json.data) ? json.data : []).map(toGifItem).filter(Boolean) };
    gifCache.set(cacheKey, { data, expires: Date.now() + GIF_CACHE_TTL_MS });
    if (gifCache.size > 300) gifCache.delete(gifCache.keys().next().value);
    res.json(data);
  } catch (err) {
    console.error('Error buscando GIFs:', err.message);
    res.status(502).json({ error: 'No se pudieron cargar los GIFs' });
  }
});

// --- SSRF-safe Remote Image Proxy (for pasting image URLs / HTML <img>) ---
function isPrivateIp(ip) {
  if (!ip) return true;
  if (ip.startsWith('::ffff:')) {
    return isPrivateIp(ip.slice(7));
  }
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const norm = ip.toLowerCase();
    if (norm === '::' || norm === '::1') return true;
    if (norm.startsWith('fc') || norm.startsWith('fd')) return true;
    if (norm.startsWith('fe8') || norm.startsWith('fe9') || norm.startsWith('fea') || norm.startsWith('feb')) return true;
    if (norm.startsWith('ff')) return true;
    return false;
  }
  return true;
}

async function assertSafeRemoteUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.length > 2048) {
    throw new Error('URL de imagen inválida');
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('URL de imagen inválida');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Solo se permiten URLs http o https');
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Host no permitido');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('IP no permitida');
  } else {
    const addrs = await dns.promises.lookup(host, { all: true });
    if (!addrs || addrs.length === 0) throw new Error('No se pudo resolver el host');
    for (const addr of addrs) {
      if (isPrivateIp(addr.address)) throw new Error('Host no permitido');
    }
  }
  return parsed.toString();
}

const ALLOWED_REMOTE_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/bmp'
]);

app.post('/api/fetch-image', auth.requireUser, async (req, res) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkUploadRateLimit(ip)) {
      return res.status(429).json({ error: 'Demasiadas subidas. Espera un minuto.' });
    }

    let currentUrl = await assertSafeRemoteUrl(req.body && req.body.url);
    let resp = null;
    for (let redirects = 0; redirects < 4; redirects++) {
      resp = await fetch(currentUrl, {
        redirect: 'manual',
        signal: AbortSignal.timeout(10000),
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8'
        }
      });
      if (resp.status >= 300 && resp.status < 400 && resp.headers.get('location')) {
        const nextUrl = new URL(resp.headers.get('location'), currentUrl).toString();
        currentUrl = await assertSafeRemoteUrl(nextUrl);
        continue;
      }
      break;
    }

    if (!resp || !resp.ok) {
      return res.status(400).json({ error: 'No se pudo descargar la imagen desde ese enlace' });
    }

    const contentType = (resp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_REMOTE_IMAGE_TYPES.has(contentType)) {
      return res.status(400).json({ error: 'El enlace no apunta a una imagen compatible' });
    }

    const contentLength = Number(resp.headers.get('content-length') || 0);
    if (contentLength > MAX_REMOTE_IMAGE_BYTES) {
      return res.status(413).json({ error: 'Imagen demasiado grande (máx 12 MB)' });
    }

    const chunks = [];
    let total = 0;
    const reader = resp.body && resp.body.getReader ? resp.body.getReader() : null;
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_REMOTE_IMAGE_BYTES) {
          reader.cancel().catch(() => {});
          return res.status(413).json({ error: 'Imagen demasiado grande (máx 12 MB)' });
        }
        chunks.push(Buffer.from(value));
      }
    } else {
      const ab = await resp.arrayBuffer();
      if (ab.byteLength > MAX_REMOTE_IMAGE_BYTES) {
        return res.status(413).json({ error: 'Imagen demasiado grande (máx 12 MB)' });
      }
      chunks.push(Buffer.from(ab));
    }

    const buf = Buffer.concat(chunks);
    if (!buf.length) {
      return res.status(400).json({ error: 'La imagen está vacía' });
    }
    res.set('Content-Type', contentType);
    res.set('Cache-Control', 'no-store');
    res.send(buf);
  } catch (err) {
    res.status(400).json({ error: err.message || 'No se pudo obtener la imagen' });
  }
});

// --- Metacritic API Helpers & Bounded Cache ---
const searchCache = new Map(); // query -> { expiresAt, items }
let rumoredCache = { expiresAt: 0, items: [] };

function buildMetacriticImage(imgObj) {
  if (!imgObj) return null;
  if (imgObj.imageUrl && /^https?:\/\//i.test(imgObj.imageUrl)) {
    return imgObj.imageUrl;
  }
  if (imgObj.bucketPath) {
    const bucketType = imgObj.bucketType || 'catalog';
    const cleanPath = imgObj.bucketPath.startsWith('/')
      ? imgObj.bucketPath
      : `/${imgObj.bucketPath}`;
    return `https://www.metacritic.com/a/img/${bucketType}${cleanPath}`;
  }
  return null;
}

function normalizeMetacriticItem(item) {
  if (!item || !item.title) return null;
  const rawImg = item.image || (Array.isArray(item.images) ? item.images[0] : null);
  const image = buildMetacriticImage(rawImg);
  return {
    metacriticId: item.id || null,
    title: String(item.title).trim(),
    slug: item.slug || String(item.title).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    image,
    releaseDate: item.releaseDate || (item.premiereYear ? String(item.premiereYear) : 'TBA'),
    year: item.premiereYear || null,
    platforms: Array.isArray(item.platforms)
      ? item.platforms.map((p) => p && p.name).filter(Boolean).slice(0, 3)
      : []
  };
}

async function fetchMetacriticSearch(query) {
  const cleanQ = String(query || '').trim();
  if (!cleanQ) return [];

  const cacheKey = cleanQ.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.items;
  }

  const url = `https://backend.metacritic.com/finder/metacritic/autosuggest/${encodeURIComponent(cleanQ)}?apiKey=${METACRITIC_API_KEY}`;
  const resp = await fetch(url, { headers: METACRITIC_HEADERS });
  if (!resp.ok) {
    throw new Error(`Metacritic HTTP ${resp.status}`);
  }
  const json = await resp.json();
  const rawItems = json.data && Array.isArray(json.data.items) ? json.data.items : [];

  const items = rawItems
    .filter((i) => i && i.type === 'game-title')
    .map(normalizeMetacriticItem)
    .filter(Boolean)
    .slice(0, 10);

  if (searchCache.size >= MAX_SEARCH_CACHE_ENTRIES) {
    const oldestKey = searchCache.keys().next().value;
    searchCache.delete(oldestKey);
  }
  searchCache.set(cacheKey, {
    expiresAt: Date.now() + 5 * 60 * 1000,
    items
  });

  return items;
}

async function fetchMetacriticRumored() {
  if (rumoredCache.expiresAt > Date.now() && rumoredCache.items.length > 0) {
    return rumoredCache.items;
  }

  const bySlug = new Map();

  const seedPromises = RUMORED_SEED_QUERIES.map(async (q) => {
    try {
      const results = await fetchMetacriticSearch(q);
      const match = results.find(
        (g) =>
          g.image &&
          (String(g.releaseDate || '').toUpperCase().includes('TBA') || Number(g.year) >= 2027)
      );
      if (match) bySlug.set(match.slug, match);
    } catch {
      // ignore
    }
  });

  const upcomingPromise = (async () => {
    try {
      const url = `https://backend.metacritic.com/finder/metacritic/web?productType=games&releaseYearMin=2027&releaseYearMax=2030&limit=30&apiKey=${METACRITIC_API_KEY}`;
      const resp = await fetch(url, { headers: METACRITIC_HEADERS });
      if (!resp.ok) return;
      const json = await resp.json();
      const rawItems = json.data && Array.isArray(json.data.items) ? json.data.items : [];
      for (const raw of rawItems) {
        const normalized = normalizeMetacriticItem(raw);
        if (normalized && normalized.image && !bySlug.has(normalized.slug)) {
          bySlug.set(normalized.slug, normalized);
        }
      }
    } catch {
      // ignore
    }
  })();

  await Promise.all([...seedPromises, upcomingPromise]);

  const items = [...bySlug.values()].slice(0, 32);
  if (items.length > 0) {
    rumoredCache = {
      expiresAt: Date.now() + 15 * 60 * 1000,
      items
    };
  }
  return items;
}

app.get('/api/metacritic/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ items: [] });
  try {
    const items = await fetchMetacriticSearch(q);
    res.setHeader('Cache-Control', 'public, max-age=120');
    res.json({ items });
  } catch (err) {
    console.error('Error buscando en Metacritic:', err.message);
    res.status(502).json({ items: [], error: 'No se pudo consultar Metacritic' });
  }
});

app.get('/api/metacritic/rumored', async (_req, res) => {
  try {
    const items = await fetchMetacriticRumored();
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({ items });
  } catch (err) {
    console.error('Error cargando rumoreados de Metacritic:', err.message);
    res.status(502).json({ items: [], error: 'No se pudo cargar la lista de Metacritic' });
  }
});

// --- Awards 2026 + Metacritic Cover Enrichment ---
let awardsImageMap = {};
try {
  if (fs.existsSync(AWARDS_IMG_CACHE_FILE)) {
    awardsImageMap = JSON.parse(fs.readFileSync(AWARDS_IMG_CACHE_FILE, 'utf8'));
  }
} catch {
  awardsImageMap = {};
}

let awardsEnriching = false;
async function enrichAwardsImages() {
  if (awardsEnriching) return;
  awardsEnriching = true;

  const uniqueQueries = new Set();
  for (const cat of AWARDS_2026) {
    for (const nom of cat.nominees) {
      if (nom.searchQuery && !(nom.searchQuery in awardsImageMap)) {
        uniqueQueries.add(nom.searchQuery);
      }
    }
  }

  const list = [...uniqueQueries];
  const BATCH_SIZE = 6;
  let updated = false;

  for (let i = 0; i < list.length; i += BATCH_SIZE) {
    const batch = list.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (query) => {
        try {
          const results = await fetchMetacriticSearch(query);
          const match = results.find((g) => g.image) || results[0];
          awardsImageMap[query] = match ? match.image : null;
          updated = true;
        } catch {
          // ignore
        }
      })
    );
  }

  if (updated) {
    try {
      await fs.promises.mkdir(DATA_DIR, { recursive: true });
      await fs.promises.writeFile(AWARDS_IMG_CACHE_FILE, JSON.stringify(awardsImageMap, null, 2), 'utf8');
    } catch {
      // ignore
    }
  }
  awardsEnriching = false;
}

function getEnrichedAwards() {
  return AWARDS_2026.map((cat) => ({
    ...cat,
    nominees: cat.nominees.map((nom) => ({
      id: nom.id,
      name: nom.name,
      subtitle: nom.subtitle,
      image: nom.searchQuery ? awardsImageMap[nom.searchQuery] || null : null
    }))
  }));
}

app.get('/api/awards', (_req, res) => {
  enrichAwardsImages().catch(() => {});
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.json({ categories: getEnrichedAwards() });
});

// --- Room Persistence (SQLite) ---
function persistRoomsNow() {
  roomStore.saveAll(rooms);
}

let rooms = roomStore.loadAll();
if (Object.keys(rooms).length === 0 && fs.existsSync(DATA_FILE)) {
  try {
    rooms = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    persistRoomsNow();
    fs.renameSync(DATA_FILE, `${DATA_FILE}.imported-${Date.now()}`);
    console.log(`Salas importadas desde rooms.json a SQLite (${Object.keys(rooms).length})`);
  } catch (err) {
    console.error('No se pudo importar rooms.json, iniciando limpio:', err.message);
    rooms = {};
  }
}
Object.values(rooms).forEach((room) => {
  if (room && room.title === 'Bingo Cooperativo') room.title = 'BINGO';
});

// One-time idempotent migration from seed-rooms.json (preserves existing new votes)
try {
  if (fs.existsSync(SEED_FILE)) {
    const seedRooms = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
    let migratedAny = false;
    for (const [roomId, seedRoom] of Object.entries(seedRooms)) {
      if (!seedRoom || typeof seedRoom !== 'object') continue;
      const existing = rooms[roomId];
      if (!existing || existing.migratedFrom !== MIGRATION_VERSION) {
        const mergedVotes = { ...(seedRoom.votes || {}) };
        if (existing && existing.votes && typeof existing.votes === 'object') {
          for (const [catId, catVotes] of Object.entries(existing.votes)) {
            mergedVotes[catId] = { ...(mergedVotes[catId] || {}), ...(catVotes || {}) };
          }
        }
        const mergedProfiles = {
          ...(seedRoom.voterProfiles || {}),
          ...((existing && existing.voterProfiles) || {})
        };
        const mergedHistory = [
          ...((existing && Array.isArray(existing.voteHistory)) ? existing.voteHistory : []),
          ...(Array.isArray(seedRoom.voteHistory) ? seedRoom.voteHistory : [])
        ].slice(0, 100);

        rooms[roomId] = {
          ...seedRoom,
          votes: mergedVotes,
          voterProfiles: mergedProfiles,
          voteHistory: mergedHistory,
          winners: { ...(seedRoom.winners || {}), ...((existing && existing.winners) || {}) },
          migratedFrom: MIGRATION_VERSION
        };
        migratedAny = true;
      }
    }
    if (migratedAny) {
      persistRoomsNow();
      console.log(`Estado migrado desde seed-rooms.json (${MIGRATION_VERSION})`);
    }
  }
} catch (err) {
  console.error('Error aplicando seed-rooms.json:', err.message);
}

// One-time cleanup: remove any duplicate "Puk" created on the new domain, keeping ORIGINAL_PUK_ID
try {
  let cleanedDup = false;
  for (const room of Object.values(rooms)) {
    if (!room || typeof room !== 'object' || room.dedupPuk === DEDUP_PUK_VERSION) continue;
    const dupIds = new Set();
    if (room.voterProfiles && typeof room.voterProfiles === 'object') {
      for (const [vid, info] of Object.entries(room.voterProfiles)) {
        if (vid !== ORIGINAL_PUK_ID && info && typeof info.name === 'string' && info.name.trim().toLowerCase() === 'puk') {
          dupIds.add(vid);
          delete room.voterProfiles[vid];
        }
      }
    }
    if (room.votes && typeof room.votes === 'object') {
      for (const catVotes of Object.values(room.votes)) {
        if (!catVotes) continue;
        for (const [vid, v] of Object.entries(catVotes)) {
          if (vid !== ORIGINAL_PUK_ID && (dupIds.has(vid) || (v && typeof v.name === 'string' && v.name.trim().toLowerCase() === 'puk'))) {
            dupIds.add(vid);
            delete catVotes[vid];
          }
        }
      }
    }
    if (Array.isArray(room.voteHistory) && dupIds.size > 0) {
      room.voteHistory = room.voteHistory.filter((h) => !h || !dupIds.has(h.voterId));
    }
    room.dedupPuk = DEDUP_PUK_VERSION;
    cleanedDup = true;
  }
  if (cleanedDup) {
    persistRoomsNow();
    console.log('Duplicado de Puk eliminado');
  }
} catch (err) {
  console.error('Error limpiando duplicado de Puk:', err.message);
}

try {
  const legacyMap = parseLegacyMap(process.env.LEGACY_VOTER_MAP);
  if (migrateLegacyVoters(rooms, legacyMap, (u) => auth.ensureUser(u))) {
    persistRoomsNow();
    console.log(`Perfiles antiguos vinculados a cuentas de Discord (${legacyMap.size} mapeos)`);
  }
} catch (err) {
  console.error('Error vinculando perfiles antiguos:', err.message);
}

let saveTimer = null;
let isSaving = false;
let savePending = false;

async function flushSaveAsync() {
  if (isSaving) {
    savePending = true;
    return;
  }
  isSaving = true;
  savePending = false;
  try {
    persistRoomsNow();
  } catch (err) {
    console.error('Error guardando estado:', err.message);
  } finally {
    isSaving = false;
    if (savePending) flushSaveAsync();
  }
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushSaveAsync();
  }, SAVE_DEBOUNCE_MS);
}

function flushSaveSync() {
  try {
    persistRoomsNow();
  } catch (err) {
    console.error('Error guardando al cerrar:', err.message);
  }
}

process.on('SIGINT', () => {
  flushSaveSync();
  process.exit(0);
});
process.on('SIGTERM', () => {
  flushSaveSync();
  process.exit(0);
});

// --- Presence & Batched Cursors (Scales to Thousands of Users) ---
const roomPresence = new Map(); // roomId -> Map<socketId, { id, voterId, name, color, avatarUrl, isAdmin, anonNumber }>
const presenceTimers = new Map(); // roomId -> timer
const pendingCursors = new Map(); // roomId -> Map<socketId, { id, name, color, x, y, t }>

function getRoomUsersMap(roomId) {
  if (!roomPresence.has(roomId)) roomPresence.set(roomId, new Map());
  return roomPresence.get(roomId);
}

function nextAnonNumber(roomId) {
  const used = new Set();
  for (const u of getRoomUsersMap(roomId).values()) {
    if (u.anonNumber) used.add(u.anonNumber);
  }
  let n = 1;
  while (used.has(n)) n++;
  return n;
}

function getPresenceSummary(roomId) {
  const usersMap = roomPresence.get(roomId);
  if (!usersMap) return { users: 0, participants: [] };
  const byVoter = new Map();
  for (const u of usersMap.values()) {
    byVoter.set(u.voterId || u.id, { id: u.id, name: u.name, color: u.color, avatarUrl: u.avatarUrl || null });
  }
  const all = [...byVoter.values()];
  return {
    users: all.length,
    participants: all.slice(0, MAX_PRESENCE_AVATARS)
  };
}

function schedulePresenceBroadcast(roomId) {
  if (presenceTimers.has(roomId)) return;
  presenceTimers.set(
    roomId,
    setTimeout(() => {
      presenceTimers.delete(roomId);
      io.to(roomId).emit('room:presence', getPresenceSummary(roomId));
    }, 250)
  );
}

// Flush batched cursors every 80ms (bounded to MAX_VISIBLE_CURSORS per room)
setInterval(() => {
  for (const [roomId, cursorMap] of pendingCursors.entries()) {
    if (cursorMap.size === 0) {
      pendingCursors.delete(roomId);
      continue;
    }
    const batch = [...cursorMap.values()]
      .sort((a, b) => b.t - a.t)
      .slice(0, MAX_VISIBLE_CURSORS)
      .map(({ id, name, color, x, y }) => ({ id, name, color, x, y }));
    cursorMap.clear();
    io.to(roomId).emit('cursors:batch', { cursors: batch });
  }
}, 80);

function sanitizeRoomId(raw) {
  if (typeof raw !== 'string') return 'principal';
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '').slice(0, 32);
  return cleaned || 'principal';
}

function sanitizeName(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\s+/g, ' ').slice(0, 24);
}

function sanitizeChatImage(raw) {
  if (typeof raw !== 'string' || raw.length > 600) return null;
  if (/^\/uploads\/custom-\d+-[a-f0-9]{8}\.(?:webp|jpg|png)$/.test(raw)) return raw;
  try {
    const u = new URL(raw);
    if (u.protocol === 'https:' && /^(?:media\d?|i)\.giphy\.com$/.test(u.hostname)) return u.toString();
  } catch {
    return null;
  }
  return null;
}

function sanitizeImageUrl(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^https:\/\/www\.metacritic\.com\/a\/img\//i.test(trimmed)) {
    return trimmed.slice(0, 300);
  }
  if (/^\/uploads\/(?:(?:defaults|migrated)\/)?[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return trimmed.slice(0, 160);
  }
  return null;
}

function stripMarked(card) {
  return {
    id: card.id,
    text: card.text,
    image: card.image || null,
    releaseDate: card.releaseDate || null,
    metacriticSlug: card.metacriticSlug || null,
    createdAt: card.createdAt || Date.now()
  };
}

function seedDefaultCardsIntoRoom(room) {
  if (room.defaultsSeeded) return false;
  const existingImages = new Set();
  for (const c of room.pool) if (c && c.image) existingImages.add(c.image);
  for (const c of room.board) if (c && c.image) existingImages.add(c.image);

  let added = false;
  for (const def of DEFAULT_BINGO_CARDS) {
    if (!existingImages.has(def.image)) {
      room.pool.push({
        id: def.id,
        text: def.text,
        image: def.image,
        releaseDate: null,
        metacriticSlug: null,
        createdAt: Date.now()
      });
      added = true;
    }
  }
  room.defaultsSeeded = true;
  return added;
}

function createDefaultRadio() {
  return {
    version: 2,
    currentId: 'flash-fm',
    tunedBy: null,
    stations: GTA6_RADIO_STATIONS.map((s) => ({ ...s }))
  };
}

function sanitizeStreamUrl(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^https:\/\/[^\s"'<>]{6,300}$/i.test(trimmed)) return null;
  return trimmed;
}

const DEFAULT_LIVE_VIDEO_ID = 'rFZHOHl-L8A';
const LIVE_VIDEO_MIGRATION = '2026-12-10-prestream-rFZHOHl-L8A';
const MAX_CHAT_STORED = 150;
const MAX_CHAT_SENT = 100;
const MAX_CHAT_LENGTH = 300;

function createDefaultLive() {
  return {
    controllerId: null,
    controllerName: null,
    videoId: DEFAULT_LIVE_VIDEO_ID,
    playing: false,
    currentTime: 0,
    updatedAt: Date.now()
  };
}

function extractYouTubeId(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m) return m[1];
  }
  return null;
}

function getEffectiveLiveTime(live) {
  if (!live) return 0;
  if (!live.playing) return Math.max(0, Number(live.currentTime) || 0);
  const elapsed = Math.max(0, (Date.now() - (live.updatedAt || Date.now())) / 1000);
  return Math.max(0, (Number(live.currentTime) || 0) + elapsed);
}

function serializeLive(live) {
  const l = live || createDefaultLive();
  return {
    controllerId: l.controllerId || null,
    controllerName: l.controllerName || null,
    videoId: l.videoId || DEFAULT_LIVE_VIDEO_ID,
    playing: Boolean(l.playing),
    currentTime: getEffectiveLiveTime(l),
    serverNow: Date.now()
  };
}

const THEME_PRESETS = {
  tga: {
    preset: 'tga',
    eyebrow: 'THE GAME AWARDS · 2026',
    bg: '#050507',
    accent: '#d4af37',
    accent2: '#f7e199'
  },
  gta6: {
    preset: 'gta6',
    eyebrow: 'THE GTA AWARDS',
    bg: '#2b2538',
    accent: '#fe74a7',
    accent2: '#2df1dd'
  },
  neon: {
    preset: 'neon',
    eyebrow: 'THE GTA AWARDS',
    bg: '#0d0e12',
    accent: '#ff2a85',
    accent2: '#ff7a3d'
  }
};

function sanitizeHexColor(raw, fallback) {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toLowerCase() : fallback;
}

function sanitizeTheme(raw) {
  const presetKey = raw && THEME_PRESETS[raw.preset] ? raw.preset : 'tga';
  const base = THEME_PRESETS[presetKey];
  const eyebrow =
    raw && typeof raw.eyebrow === 'string' && raw.eyebrow.trim()
      ? raw.eyebrow.trim().slice(0, 48)
      : base.eyebrow;
  return {
    preset: presetKey,
    eyebrow,
    bg: sanitizeHexColor(raw && raw.bg, base.bg),
    accent: sanitizeHexColor(raw && raw.accent, base.accent),
    accent2: sanitizeHexColor(raw && raw.accent2, base.accent2)
  };
}

function getOrCreateRoom(roomId) {
  const id = sanitizeRoomId(roomId);
  if (!rooms[id]) {
    rooms[id] = {
      id,
      title: 'BINGO',
      size: 5,
      pool: [],
      board: Array(25).fill(null),
      votes: {},
      voteHistory: [],
      winners: {},
      votingLocked: false,
      theme: { ...THEME_PRESETS.tga },
      radio: createDefaultRadio(),
      live: createDefaultLive(),
      defaultsSeeded: false
    };
    seedDefaultCardsIntoRoom(rooms[id]);
    scheduleSave();
  }
  if (!rooms[id].votes || typeof rooms[id].votes !== 'object') rooms[id].votes = {};
  if (!Array.isArray(rooms[id].voteHistory)) rooms[id].voteHistory = [];
  if (!rooms[id].winners || typeof rooms[id].winners !== 'object') rooms[id].winners = {};
  if (!rooms[id].announcements || typeof rooms[id].announcements !== 'object') rooms[id].announcements = {};
  if (typeof rooms[id].votingLocked !== 'boolean') rooms[id].votingLocked = false;
  if (isVotingFinal()) rooms[id].votingLocked = true;
  if (!rooms[id].theme || typeof rooms[id].theme !== 'object') rooms[id].theme = { ...THEME_PRESETS.tga };
  const t = rooms[id].theme;
  if (t.preset === 'gta6' && t.bg === '#0d0e12' && t.accent === '#ff2a85' && t.accent2 === '#ff7a3d') {
    rooms[id].theme = { ...t, bg: THEME_PRESETS.gta6.bg, accent: THEME_PRESETS.gta6.accent, accent2: THEME_PRESETS.gta6.accent2 };
    scheduleSave();
  }
  if (!rooms[id].live || typeof rooms[id].live !== 'object') rooms[id].live = createDefaultLive();
  if (!rooms[id].live.videoId) rooms[id].live.videoId = DEFAULT_LIVE_VIDEO_ID;
  if ('ownerVoterId' in rooms[id].live || 'ownerName' in rooms[id].live) {
    delete rooms[id].live.ownerVoterId;
    delete rooms[id].live.ownerName;
    scheduleSave();
  }
  if (rooms[id].liveVideoMigration !== LIVE_VIDEO_MIGRATION) {
    rooms[id].live.videoId = DEFAULT_LIVE_VIDEO_ID;
    rooms[id].live.currentTime = 0;
    rooms[id].live.playing = true;
    rooms[id].live.updatedAt = Date.now();
    rooms[id].liveVideoMigration = LIVE_VIDEO_MIGRATION;
    scheduleSave();
  }
  if (!Array.isArray(rooms[id].chat)) rooms[id].chat = [];
  if (!rooms[id].radio || !Array.isArray(rooms[id].radio.stations) || rooms[id].radio.version !== 2) {
    const customStations =
      rooms[id].radio && Array.isArray(rooms[id].radio.stations)
        ? rooms[id].radio.stations.filter((s) => s && String(s.id || '').startsWith('rad-'))
        : [];
    const fresh = createDefaultRadio();
    fresh.stations.push(...customStations);
    rooms[id].radio = fresh;
    scheduleSave();
  }
  if (!rooms[id].defaultsSeeded) {
    if (seedDefaultCardsIntoRoom(rooms[id])) scheduleSave();
  }
  return rooms[id];
}

function serializeRoomForClient(room, presence) {
  return {
    id: room.id,
    title: room.title,
    size: room.size,
    pool: room.pool,
    board: room.board,
    votes: room.votes,
    voteHistory: room.voteHistory.slice(0, 60),
    winners: room.winners,
    announcements: room.announcements || {},
    votingLocked: room.votingLocked || isVotingFinal(),
    votingFinal: isVotingFinal(),
    votingDeadline: LOCK_AT_MS,
    ...serializeResults(room),
    boardLocked: isBoardLocked(),
    boardDeadline: BOARD_LOCK_AT_MS,
    showStart: SHOW_START_MS,
    theme: room.theme || { ...THEME_PRESETS.tga },
    radio: room.radio || createDefaultRadio(),
    live: serializeLive(room.live),
    chat: room.chat.slice(-MAX_CHAT_SENT),
    gifsEnabled: Boolean(GIPHY_API_KEY),
    users: presence.users,
    participants: presence.participants
  };
}

function makeId() {
  return crypto.randomBytes(6).toString('hex');
}

function broadcastRoom(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  io.to(roomId).emit('room:state', serializeRoomForClient(room, getPresenceSummary(roomId)));
  scheduleSave();
}

function countWinners(room) {
  return AWARDS_2026.filter((c) => room.winners && room.winners[c.id]).length;
}

function computeStandings(room) {
  const scores = new Map();
  const entryFor = (userId, snapshot) => {
    if (!scores.has(userId)) {
      scores.set(userId, {
        userId,
        name: (snapshot && snapshot.name) || 'Jugador',
        color: (snapshot && snapshot.color) || ANON_COLOR,
        avatarUrl: (snapshot && snapshot.avatarUrl) || null,
        awards: 0,
        cards: 0,
        likes: 0
      });
    }
    return scores.get(userId);
  };

  for (const category of AWARDS_2026) {
    const winner = room.winners[category.id];
    for (const [userId, vote] of Object.entries(room.votes[category.id] || {})) {
      if (!/^\d{5,25}$/.test(userId)) continue;
      const entry = entryFor(userId, vote);
      if (winner && vote && vote.nomineeId === winner) entry.awards++;
    }
  }
  for (const cell of room.board) {
    const placer = cell && cell.placedBy;
    if (!placer || !/^\d{5,25}$/.test(String(placer.id))) continue;
    const placerId = String(placer.id);
    const entry = entryFor(placerId, placer);
    if (cell.marked) entry.cards++;
    for (const [raterId, value] of Object.entries(cell.ratings || {})) {
      if (value === 1 && raterId !== placerId) entry.likes++;
    }
  }

  const standings = [...scores.values()].map((entry) => {
    const account = auth.toPublicUser(auth.getUser(entry.userId));
    return {
      ...entry,
      name: account ? account.name : entry.name,
      color: account ? account.color : entry.color,
      avatarUrl: account ? account.avatarUrl : entry.avatarUrl,
      total: entry.awards + entry.cards + entry.likes
    };
  });
  standings.sort((a, b) => b.total - a.total || b.awards - a.awards || a.name.localeCompare(b.name));
  let rank = 0;
  standings.forEach((entry, idx) => {
    if (idx === 0 || entry.total !== standings[idx - 1].total) rank = idx + 1;
    entry.rank = rank;
  });
  return standings;
}

function serializeResults(room) {
  return {
    resultsPublished: Boolean(room.resultsPublished),
    winnersCount: countWinners(room),
    categoriesCount: AWARDS_2026.length,
    correctCards: room.board.filter((c) => c && c.marked).length,
    standings: room.resultsPublished ? computeStandings(room) : null,
    liveStandings: room.resultsPublished ? null : computeStandings(room)
  };
}

function broadcastVotes(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  io.to(roomId).emit('room:votes', {
    votes: room.votes,
    voteHistory: room.voteHistory.slice(0, 60),
    winners: room.winners,
    announcements: room.announcements || {},
    votingLocked: room.votingLocked || isVotingFinal(),
    votingFinal: isVotingFinal(),
    votingDeadline: LOCK_AT_MS,
    ...serializeResults(room)
  });
  scheduleSave();
}

function findCard(room, cardId) {
  const poolIndex = room.pool.findIndex((c) => c.id === cardId);
  if (poolIndex !== -1) return { location: 'pool', index: poolIndex, card: room.pool[poolIndex] };
  const boardIndex = room.board.findIndex((c) => c && c.id === cardId);
  if (boardIndex !== -1) return { location: 'board', index: boardIndex, card: room.board[boardIndex] };
  return null;
}

io.use((socket, next) => {
  const row = auth.getUserFromCookieHeader(socket.handshake.headers.cookie);
  socket.data.user = row ? { id: row.id } : null;
  next();
});

let boardLockAnnounced = isBoardLocked();

setInterval(() => {
  if (isVotingFinal()) {
    for (const [roomId, room] of Object.entries(rooms)) {
      if (room && !room.votingLocked) {
        room.votingLocked = true;
        broadcastVotes(roomId);
        console.log(`Votaciones cerradas automáticamente en la sala ${roomId}`);
      }
    }
  }
  if (isBoardLocked() && !boardLockAnnounced) {
    boardLockAnnounced = true;
    for (const roomId of Object.keys(rooms)) broadcastRoom(roomId);
    console.log('Tablero cerrado automáticamente');
  }
  if (isShowStarted()) {
    for (const [roomId, room] of Object.entries(rooms)) {
      if (!room || !room.live || room.officialStreamApplied) continue;
      room.officialStreamApplied = true;
      room.live.videoId = OFFICIAL_LIVE_VIDEO_ID;
      room.live.currentTime = 0;
      room.live.playing = true;
      room.live.updatedAt = Date.now();
      roomStreamTargets.delete(roomId);
      io.to(roomId).emit('room:live', { live: serializeLive(room.live) });
      scheduleSave();
      console.log(`Live cambiado al stream oficial en la sala ${roomId}`);
    }
  }
}, 2000).unref();

// --- Live stream sync: align every viewer to the most-advanced healthy viewer ---
const STREAM_REPORT_TTL_MS = 12000;
const STREAM_OUTLIER_SECONDS = 15;
const roomStreamReports = new Map(); // roomId -> Map<socketId, { offset, videoId, t }>
const roomStreamTargets = new Map(); // roomId -> { offset, videoId, sentAt }
const roomGoLiveUntil = new Map(); // roomId -> timestamp until which reports are ignored
const GO_LIVE_SETTLE_MS = 4000;

function computeStreamTarget(roomId, videoId) {
  const reports = roomStreamReports.get(roomId);
  if (!reports) return null;
  const now = Date.now();
  const offsets = [];
  for (const [sid, r] of reports) {
    if (now - r.t > STREAM_REPORT_TTL_MS) {
      reports.delete(sid);
      continue;
    }
    if (r.videoId === videoId) offsets.push(r.offset);
  }
  if (offsets.length === 0) return null;
  offsets.sort((a, b) => a - b);
  const median = offsets[Math.floor(offsets.length / 2)];
  const healthy = offsets.filter((o) => o <= median + STREAM_OUTLIER_SECONDS);
  return healthy[healthy.length - 1];
}

setInterval(() => {
  const now = Date.now();
  for (const roomId of roomStreamReports.keys()) {
    const room = rooms[roomId];
    if (!room || !room.live) continue;
    const videoId = room.live.videoId;
    const target = computeStreamTarget(roomId, videoId);
    if (target === null) continue;
    const prev = roomStreamTargets.get(roomId);
    if (prev && prev.videoId === videoId && Math.abs(prev.offset - target) < 0.25 && now - prev.sentAt < 10000) continue;
    roomStreamTargets.set(roomId, { offset: target, videoId, sentAt: now });
    io.to(roomId).emit('live:target', { offset: target, videoId, serverNow: now });
  }
}, 2000).unref();

function handleUserLogin(user) {
  for (const roomId of syncUserSnapshots(rooms, user)) broadcastRoom(roomId);
}

io.on('connection', (socket) => {
  let currentRoomId = null;
  let lastCursorTs = 0;
  let actionCount = 0;
  let actionWindowReset = Date.now() + 1000;

  function allowAction() {
    const now = Date.now();
    if (now > actionWindowReset) {
      actionCount = 0;
      actionWindowReset = now + 1000;
    }
    actionCount++;
    return actionCount <= 25;
  }

  function currentUser() {
    const usersMap = currentRoomId && roomPresence.get(currentRoomId);
    return (usersMap && usersMap.get(socket.id)) || null;
  }

  function onMember(event, handler) {
    socket.on(event, (payload) => {
      const user = currentUser();
      if (!user) return;
      if (!user.voterId) {
        socket.emit('toast', { title: 'Inicia sesión', tone: 'warn', message: 'Inicia sesión con Discord para participar' });
        return;
      }
      handler(payload || {}, user);
    });
  }

  function onAdmin(event, handler) {
    onMember(event, (payload, user) => {
      if (!user.isAdmin) {
        socket.emit('toast', { title: 'Solo admins', tone: 'warn', message: 'Solo los admins pueden hacer eso' });
        return;
      }
      handler(payload, user);
    });
  }

  socket.on('room:join', ({ roomId } = {}) => {
    const targetId = sanitizeRoomId(roomId);
    if (currentRoomId && currentRoomId !== targetId) {
      const prevMap = roomPresence.get(currentRoomId);
      if (prevMap) prevMap.delete(socket.id);
      socket.to(currentRoomId).emit('cursor:remove', { id: socket.id });
      socket.leave(currentRoomId);
      schedulePresenceBroadcast(currentRoomId);
    }

    currentRoomId = targetId;
    socket.join(currentRoomId);

    const room = getOrCreateRoom(currentRoomId);
    const usersMap = getRoomUsersMap(currentRoomId);
    const account = socket.data.user ? auth.toPublicUser(auth.getUser(socket.data.user.id)) : null;

    let userInfo;
    if (account) {
      userInfo = {
        id: socket.id,
        voterId: account.id,
        name: account.name,
        color: account.color,
        avatarUrl: account.avatarUrl,
        isAdmin: account.isAdmin,
        canControlLive: canControlLive(account.id),
        theme: account.theme ? sanitizeTheme(account.theme) : null,
        anonNumber: null
      };
    } else {
      const existing = usersMap.get(socket.id);
      const anonNumber = (existing && existing.anonNumber) || nextAnonNumber(currentRoomId);
      userInfo = {
        id: socket.id,
        voterId: null,
        name: `Anónimo-${anonNumber}`,
        color: ANON_COLOR,
        avatarUrl: null,
        isAdmin: false,
        canControlLive: false,
        anonNumber
      };
    }
    usersMap.set(socket.id, userInfo);

    const presence = getPresenceSummary(currentRoomId);
    socket.emit('user:self', userInfo);
    socket.emit('room:state', serializeRoomForClient(room, presence));
    schedulePresenceBroadcast(currentRoomId);
  });

  socket.on('cursor:move', ({ x, y } = {}) => {
    if (!currentRoomId) return;
    const now = Date.now();
    if (now - lastCursorTs < 65) return; // per-socket throttle (~15Hz)
    lastCursorTs = now;

    if (typeof x !== 'number' || typeof y !== 'number') return;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;

    const usersMap = roomPresence.get(currentRoomId);
    const user = usersMap && usersMap.get(socket.id);
    if (!user) return;

    let cursorMap = pendingCursors.get(currentRoomId);
    if (!cursorMap) {
      cursorMap = new Map();
      pendingCursors.set(currentRoomId, cursorMap);
    }
    cursorMap.set(socket.id, {
      id: socket.id,
      name: user.name,
      color: user.color,
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
      t: now
    });
  });

  socket.on('cursor:leave', () => {
    if (!currentRoomId) return;
    const cursorMap = pendingCursors.get(currentRoomId);
    if (cursorMap) cursorMap.delete(socket.id);
    socket.to(currentRoomId).emit('cursor:remove', { id: socket.id });
  });

  onMember('vote:cast', ({ categoryId, nomineeId } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    if (typeof categoryId !== 'string' || typeof nomineeId !== 'string') return;
    const room = getOrCreateRoom(currentRoomId);
    if (room.votingLocked || isVotingFinal()) {
      socket.emit('toast', { title: 'Votaciones cerradas', tone: 'warn', message: 'Las votaciones están cerradas' });
      return;
    }

    const category = AWARDS_2026.find((c) => c.id === categoryId);
    if (!category) return;
    const nominee = category.nominees.find((n) => n.id === nomineeId);
    if (!nominee) return;

    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    if (!user) return;

    if (!room.votes[categoryId]) room.votes[categoryId] = {};

    const currentVote = room.votes[categoryId][user.voterId];
    let action = 'vote';
    if (currentVote && currentVote.nomineeId === nomineeId) {
      delete room.votes[categoryId][user.voterId];
      action = 'remove';
    } else {
      room.votes[categoryId][user.voterId] = {
        nomineeId,
        name: user.name,
        color: user.color,
        updatedAt: Date.now()
      };
    }

    room.voteHistory.unshift({
      id: makeId(),
      voterId: user.voterId,
      name: user.name,
      color: user.color,
      categoryId: category.id,
      categoryName: category.name,
      nomineeId: nominee.id,
      nomineeName: nominee.name,
      action,
      timestamp: Date.now()
    });
    if (room.voteHistory.length > 100) {
      room.voteHistory = room.voteHistory.slice(0, 100);
    }

    broadcastVotes(currentRoomId);
  });

  onAdmin('awards:toggleLock', () => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    if (isVotingFinal()) {
      room.votingLocked = true;
      socket.emit('toast', { title: 'Votaciones cerradas', tone: 'warn', message: 'Las votaciones se cerraron 30 minutos antes del show y ya no se pueden abrir' });
      broadcastVotes(currentRoomId);
      return;
    }
    room.votingLocked = !room.votingLocked;
    broadcastVotes(currentRoomId);
  });

  onAdmin('awards:setWinner', ({ categoryId, nomineeId } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    if (typeof categoryId !== 'string' || typeof nomineeId !== 'string') return;
    const category = AWARDS_2026.find((c) => c.id === categoryId);
    if (!category) return;
    const nominee = category.nominees.find((n) => n.id === nomineeId);
    if (!nominee) return;

    const room = getOrCreateRoom(currentRoomId);
    if (room.winners[categoryId] === nomineeId) {
      delete room.winners[categoryId];
    } else {
      room.winners[categoryId] = nomineeId;
    }
    delete room.announcements[categoryId];
    if (room.resultsPublished && countWinners(room) < AWARDS_2026.length) room.resultsPublished = false;
    broadcastVotes(currentRoomId);
  });

  onAdmin('awards:assignWinner', ({ categoryId, nomineeId } = {}) => {
    if (!currentRoomId || !allowAction() || typeof categoryId !== 'string') return;
    const category = AWARDS_2026.find((c) => c.id === categoryId);
    if (!category) return;
    const room = getOrCreateRoom(currentRoomId);
    if (nomineeId === null || nomineeId === '') {
      delete room.winners[categoryId];
    } else {
      if (typeof nomineeId !== 'string' || !category.nominees.some((n) => n.id === nomineeId)) return;
      room.winners[categoryId] = nomineeId;
    }
    if (room.announcements[categoryId] && room.announcements[categoryId].nomineeId !== room.winners[categoryId]) {
      delete room.announcements[categoryId];
    }
    if (room.resultsPublished && countWinners(room) < AWARDS_2026.length) room.resultsPublished = false;
    broadcastVotes(currentRoomId);
  });

  let lastAnnounceTs = 0;

  onAdmin('awards:announceWinner', ({ categoryId, nomineeId } = {}, user) => {
    if (!currentRoomId || !allowAction()) return;
    if (typeof categoryId !== 'string' || typeof nomineeId !== 'string') return;
    const category = AWARDS_2026.find((c) => c.id === categoryId);
    if (!category) return;
    const nominee = category.nominees.find((n) => n.id === nomineeId);
    if (!nominee) return;
    const now = Date.now();
    if (now - lastAnnounceTs < 1500) return;
    lastAnnounceTs = now;

    const room = getOrCreateRoom(currentRoomId);
    room.winners[categoryId] = nomineeId;
    room.announcements[categoryId] = { nomineeId, ts: now, by: user.name };
    if (room.resultsPublished && countWinners(room) < AWARDS_2026.length) room.resultsPublished = false;
    broadcastVotes(currentRoomId);
    io.to(currentRoomId).emit('award:announced', {
      categoryId,
      categoryName: category.name,
      nomineeId,
      nomineeName: nominee.name,
      nomineeSubtitle: nominee.subtitle || '',
      by: user.name,
      ts: now
    });
  });

  onAdmin('results:publish', ({ published } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    if (published) {
      const missing = AWARDS_2026.length - countWinners(room);
      if (missing > 0) {
        socket.emit('toast', { title: 'Resultados', tone: 'warn', message: `Faltan ${missing} categorías por marcar ganador` });
        return;
      }
      room.resultsPublished = true;
      room.resultsPublishedAt = Date.now();
    } else {
      room.resultsPublished = false;
    }
    broadcastRoom(currentRoomId);
  });

  onMember('card:add', ({ text, image, releaseDate, metacriticSlug, targetIndex } = {}, user) => {
    if (!currentRoomId || !allowAction() || typeof text !== 'string') return;
    const room = getOrCreateRoom(currentRoomId);
    const safeImage = sanitizeImageUrl(image);

    if (safeImage || metacriticSlug) {
      const cleaned = text.trim().slice(0, 120);
      if (!cleaned) return;

      const card = {
        id: makeId(),
        text: cleaned,
        image: safeImage,
        releaseDate: typeof releaseDate === 'string' ? releaseDate.slice(0, 32) : null,
        metacriticSlug: typeof metacriticSlug === 'string' ? metacriticSlug.slice(0, 120) : null,
        createdAt: Date.now()
      };

      const idx = Number(targetIndex);
      if (Number.isInteger(idx) && idx >= 0 && idx < room.size * room.size) {
        if (boardLockedFor(user)) return;
        const existing = room.board[idx];
        if (existing) room.pool.unshift(stripMarked(existing));
        room.board[idx] = { ...card, marked: false, ...placement(user) };
      } else {
        room.pool.unshift(card);
      }

      broadcastRoom(currentRoomId);
      return;
    }

    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim().slice(0, 120))
      .filter(Boolean);

    if (lines.length === 0) return;

    for (const line of lines.slice(0, 50)) {
      room.pool.unshift({
        id: makeId(),
        text: line,
        image: null,
        releaseDate: null,
        metacriticSlug: null,
        createdAt: Date.now()
      });
    }
    broadcastRoom(currentRoomId);
  });

  onMember('card:update', ({ cardId, text, image } = {}, user) => {
    if (!currentRoomId || !allowAction()) return;
    if (typeof cardId !== 'string') return;

    const room = getOrCreateRoom(currentRoomId);
    const found = findCard(room, cardId);
    if (!found) return;
    if (found.location === 'board' && boardLockedFor(user)) return;

    let changed = false;
    if (typeof text === 'string') {
      const cleaned = text.trim().slice(0, 120);
      if (cleaned && cleaned !== found.card.text) {
        found.card.text = cleaned;
        changed = true;
      }
    }
    if (image !== undefined) {
      const safeImage = image === null ? null : sanitizeImageUrl(image);
      if (image === null || safeImage) {
        found.card.image = safeImage;
        changed = true;
      }
    }

    if (changed) broadcastRoom(currentRoomId);
  });

  onAdmin('card:delete', ({ cardId } = {}, user) => {
    if (!currentRoomId || !allowAction() || typeof cardId !== 'string') return;
    const room = getOrCreateRoom(currentRoomId);
    const found = findCard(room, cardId);
    if (!found) return;
    if (found.location === 'board' && boardLockedFor(user)) return;

    if (found.location === 'pool') room.pool.splice(found.index, 1);
    else room.board[found.index] = null;
    broadcastRoom(currentRoomId);
  });

  onMember('card:move', ({ cardId, targetType, targetIndex } = {}, user) => {
    if (!currentRoomId || !allowAction() || typeof cardId !== 'string') return;
    const room = getOrCreateRoom(currentRoomId);
    const found = findCard(room, cardId);
    if (!found) return;
    if ((targetType === 'board' || found.location === 'board') && boardLockedFor(user)) return;

    const totalCells = room.size * room.size;

    if (targetType === 'board') {
      const idx = Number(targetIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx >= totalCells) return;

      if (found.location === 'pool') {
        const [card] = room.pool.splice(found.index, 1);
        const existing = room.board[idx];
        if (existing) room.pool.unshift(stripMarked(existing));
        room.board[idx] = { ...stripMarked(card), marked: false, ...placement(user) };
      } else if (found.location === 'board') {
        if (found.index === idx) return;
        const temp = room.board[idx];
        room.board[idx] = room.board[found.index];
        room.board[found.index] = temp;
      }
      broadcastRoom(currentRoomId);
    } else if (targetType === 'pool') {
      if (found.location === 'board') {
        const card = room.board[found.index];
        room.board[found.index] = null;
        room.pool.unshift(stripMarked(card));
        broadcastRoom(currentRoomId);
      }
    }
  });

  onAdmin('cell:toggle', ({ index } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= room.board.length) return;
    if (!room.board[idx]) return;

    room.board[idx].marked = !room.board[idx].marked;
    broadcastRoom(currentRoomId);
  });

  onMember('board:title', ({ title } = {}) => {
    if (!currentRoomId || !allowAction() || typeof title !== 'string') return;
    const cleaned = title.trim().slice(0, 60);
    if (!cleaned) return;
    const room = getOrCreateRoom(currentRoomId);
    room.title = cleaned;
    broadcastRoom(currentRoomId);
  });

  onMember('user:theme', ({ theme } = {}, user) => {
    if (!allowAction() || !theme || typeof theme !== 'object') return;
    const clean = sanitizeTheme(theme);
    auth.setUserTheme(user.voterId, clean);
    for (const usersMap of roomPresence.values()) {
      for (const u of usersMap.values()) {
        if (u.voterId !== user.voterId) continue;
        u.theme = clean;
        io.to(u.id).emit('user:theme', { theme: clean });
      }
    }
  });

  onAdmin('board:theme', ({ theme } = {}) => {
    if (!currentRoomId || !allowAction() || !theme || typeof theme !== 'object') return;
    const room = getOrCreateRoom(currentRoomId);
    room.theme = sanitizeTheme(theme);
    io.to(currentRoomId).emit('room:theme', { theme: room.theme });
    scheduleSave();
  });

  // --- Shared GTA VI Radio Events ---
  onMember('radio:tune', ({ stationId } = {}) => {
    if (!currentRoomId || !allowAction() || typeof stationId !== 'string') return;
    const room = getOrCreateRoom(currentRoomId);
    const exists = room.radio.stations.some((s) => s.id === stationId);
    if (!exists) return;

    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    room.radio.currentId = stationId;
    room.radio.tunedBy = user ? user.name : null;
    io.to(currentRoomId).emit('room:radio', { radio: room.radio });
    scheduleSave();
  });

  // --- Admin-Controlled Synchronized Live ---
  onMember('live:control', ({ action, time, videoUrl } = {}, user) => {
    if (!canControlLive(user.voterId)) {
      if (action !== 'sync') {
        socket.emit('toast', { title: 'Live', tone: 'warn', message: 'Solo el anfitrión del Live puede controlarlo' });
      }
      return;
    }
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    if (
      action === 'sync' &&
      room.live.controllerId &&
      room.live.controllerId !== user.voterId &&
      canControlLive(room.live.controllerId)
    ) {
      return;
    }
    if (action !== 'sync') {
      room.live.controllerId = user.voterId;
      room.live.controllerName = user.name;
    }

    const safeTime = Number.isFinite(Number(time)) && Number(time) >= 0 ? Number(time) : getEffectiveLiveTime(room.live);

    if (action === 'play') {
      room.live.currentTime = safeTime;
      room.live.playing = true;
      room.live.updatedAt = Date.now();
    } else if (action === 'pause') {
      room.live.currentTime = safeTime;
      room.live.playing = false;
      room.live.updatedAt = Date.now();
    } else if (action === 'seek') {
      room.live.currentTime = safeTime;
      room.live.updatedAt = Date.now();
    } else if (action === 'sync') {
      room.live.currentTime = safeTime;
      room.live.updatedAt = Date.now();
      // Broadcast quiet sync to others only
      socket.to(currentRoomId).emit('room:live', { live: serializeLive(room.live), quiet: true });
      return;
    } else if (action === 'goLive') {
      const now = Date.now();
      room.live.playing = true;
      room.live.updatedAt = now;
      roomStreamReports.delete(currentRoomId);
      roomStreamTargets.delete(currentRoomId);
      roomGoLiveUntil.set(currentRoomId, now + GO_LIVE_SETTLE_MS);
      io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live), quiet: true });
      io.to(currentRoomId).emit('live:goLive', { videoId: room.live.videoId, by: user.name, serverNow: now });
      scheduleSave();
      return;
    } else if (action === 'setVideo') {
      const nextId = extractYouTubeId(videoUrl);
      if (!nextId) {
        socket.emit('toast', { title: 'Live', tone: 'error', message: 'Link de YouTube inválido' });
        return;
      }
      room.live.videoId = nextId;
      room.live.currentTime = 0;
      room.live.playing = false;
      room.live.updatedAt = Date.now();
      roomStreamTargets.delete(currentRoomId);
    } else {
      return;
    }

    io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live) });
    scheduleSave();
  });

  onMember('radio:add', ({ name, genre, url } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    const cleanName = typeof name === 'string' ? name.trim().slice(0, 32) : '';
    const cleanGenre = typeof genre === 'string' ? genre.trim().slice(0, 32) : 'Custom';
    const safeUrl = sanitizeStreamUrl(url);
    if (!cleanName || !safeUrl) {
      socket.emit('toast', { title: 'Radio', tone: 'error', message: 'Usa un nombre y una URL HTTPS válida de stream' });
      return;
    }

    const room = getOrCreateRoom(currentRoomId);
    if (room.radio.stations.length >= 40) {
      socket.emit('toast', { title: 'Radio', tone: 'warn', message: 'Máximo 40 estaciones en la radio' });
      return;
    }

    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    const newStation = {
      id: 'rad-' + makeId(),
      name: cleanName.toUpperCase(),
      genre: cleanGenre || 'Custom',
      url: safeUrl
    };
    room.radio.stations.push(newStation);
    room.radio.currentId = newStation.id;
    room.radio.tunedBy = user ? user.name : null;

    io.to(currentRoomId).emit('room:radio', { radio: room.radio });
    scheduleSave();
  });

  onMember('radio:delete', ({ stationId } = {}) => {
    if (!currentRoomId || !allowAction() || typeof stationId !== 'string') return;
    const room = getOrCreateRoom(currentRoomId);
    if (room.radio.stations.length <= 1) return;

    const idx = room.radio.stations.findIndex((s) => s.id === stationId);
    if (idx === -1) return;
    room.radio.stations.splice(idx, 1);

    if (room.radio.currentId === stationId) {
      room.radio.currentId = room.radio.stations[0].id;
    }
    io.to(currentRoomId).emit('room:radio', { radio: room.radio });
    scheduleSave();
  });

  onMember('board:size', ({ size } = {}, user) => {
    if (!currentRoomId || !allowAction() || boardLockedFor(user)) return;
    const nextSize = Number(size);
    if (![3, 4, 5].includes(nextSize)) return;

    const room = getOrCreateRoom(currentRoomId);
    if (room.size === nextSize) return;

    const nextTotal = nextSize * nextSize;
    const nextBoard = Array(nextTotal).fill(null);

    room.board.forEach((cell, idx) => {
      if (!cell) return;
      if (idx < nextTotal) nextBoard[idx] = cell;
      else room.pool.unshift(stripMarked(cell));
    });

    room.size = nextSize;
    room.board = nextBoard;
    broadcastRoom(currentRoomId);
  });

  onMember('board:shuffle', (_payload, user) => {
    if (!currentRoomId || !allowAction() || boardLockedFor(user)) return;
    const room = getOrCreateRoom(currentRoomId);
    const filled = room.board.filter(Boolean);
    if (filled.length < 2) return;

    for (let i = filled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [filled[i], filled[j]] = [filled[j], filled[i]];
    }

    let cursor = 0;
    room.board = room.board.map((cell) => (cell ? filled[cursor++] : null));
    broadcastRoom(currentRoomId);
  });

  onMember('board:autofill', (_payload, user) => {
    if (!currentRoomId || !allowAction() || boardLockedFor(user)) return;
    const room = getOrCreateRoom(currentRoomId);
    if (room.pool.length === 0) return;

    const shuffledPool = [...room.pool];
    for (let i = shuffledPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledPool[i], shuffledPool[j]] = [shuffledPool[j], shuffledPool[i]];
    }

    const usedIds = new Set();
    for (let i = 0; i < room.board.length && shuffledPool.length > 0; i++) {
      if (!room.board[i]) {
        const card = shuffledPool.shift();
        usedIds.add(card.id);
        room.board[i] = { ...stripMarked(card), marked: false, ...placement(user) };
      }
    }

    if (usedIds.size === 0) return;
    room.pool = room.pool.filter((c) => !usedIds.has(c.id));
    broadcastRoom(currentRoomId);
  });

  onAdmin('board:clearMarks', () => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    room.board.forEach((cell) => {
      if (cell) cell.marked = false;
    });
    broadcastRoom(currentRoomId);
  });

  onMember('board:returnAll', (_payload, user) => {
    if (!currentRoomId || !allowAction() || boardLockedFor(user)) return;
    const room = getOrCreateRoom(currentRoomId);
    let moved = false;
    for (let i = room.board.length - 1; i >= 0; i--) {
      const cell = room.board[i];
      if (cell) {
        room.pool.unshift(stripMarked(cell));
        room.board[i] = null;
        moved = true;
      }
    }
    if (moved) broadcastRoom(currentRoomId);
  });

  const ALLOWED_REACTIONS = new Set([
    'img:boar-boom',
    'img:hype-face',
    'img:cry-face',
    'img:me-vengo',
    '🔥',
    '💀',
    '😂',
    '🤯',
    '👏',
    '🏆',
    '❤️',
    '🤡'
  ]);
  let lastReactionTs = 0;

  function boardLockedFor(user, { adminAllowed = false } = {}) {
    if (!isBoardLocked() || (adminAllowed && user && user.isAdmin)) return false;
    socket.emit('toast', { title: 'Tablero cerrado', tone: 'warn', message: 'El tablero ya está cerrado' });
    return true;
  }

  function placement(user) {
    return {
      placedBy: { id: user.voterId, name: user.name, avatarUrl: user.avatarUrl || null, color: user.color },
      placedAt: Date.now()
    };
  }

  onMember('card:rate', ({ cardId, value } = {}, user) => {
    if (!currentRoomId || !allowAction() || typeof cardId !== 'string') return;
    if (value !== 1 && value !== -1) return;
    const room = getOrCreateRoom(currentRoomId);
    const cell = room.board.find((c) => c && c.id === cardId);
    if (!cell) return;
    if (!cell.ratings || typeof cell.ratings !== 'object') cell.ratings = {};
    if (cell.ratings[user.voterId] === value) delete cell.ratings[user.voterId];
    else cell.ratings[user.voterId] = value;
    broadcastRoom(currentRoomId);
  });

  let lastStreamReportTs = 0;

  socket.on('live:report', ({ offset, videoId } = {}) => {
    if (!currentRoomId || typeof videoId !== 'string' || !Number.isFinite(offset)) return;
    const now = Date.now();
    if (now - lastStreamReportTs < 1500) return;
    lastStreamReportTs = now;
    const room = rooms[currentRoomId];
    if (!room || !room.live || room.live.videoId !== videoId) return;
    if (now < (roomGoLiveUntil.get(currentRoomId) || 0)) return;
    if (!roomStreamReports.has(currentRoomId)) roomStreamReports.set(currentRoomId, new Map());
    roomStreamReports.get(currentRoomId).set(socket.id, { offset, videoId, t: now });
  });

  let lastChatTs = 0;

  onMember('chat:send', ({ text, image } = {}, user) => {
    if (!currentRoomId) return;
    const now = Date.now();
    if (now - lastChatTs < 600) return;
    const cleaned = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, MAX_CHAT_LENGTH) : '';
    const chatImage = image == null ? null : sanitizeChatImage(image);
    if (image != null && !chatImage) return;
    if (!cleaned && !chatImage) return;
    lastChatTs = now;

    const room = getOrCreateRoom(currentRoomId);
    const message = {
      id: makeId(),
      userId: user.voterId,
      name: user.name,
      color: user.color,
      avatarUrl: user.avatarUrl || null,
      text: cleaned,
      ts: now
    };
    if (chatImage) message.image = chatImage;
    room.chat.push(message);
    if (room.chat.length > MAX_CHAT_STORED) room.chat.splice(0, room.chat.length - MAX_CHAT_STORED);
    io.to(currentRoomId).emit('chat:message', message);
    scheduleSave();
  });

  onAdmin('chat:delete', ({ messageId } = {}) => {
    if (!currentRoomId || !allowAction() || typeof messageId !== 'string') return;
    const room = getOrCreateRoom(currentRoomId);
    const idx = room.chat.findIndex((m) => m.id === messageId);
    if (idx === -1) return;
    room.chat.splice(idx, 1);
    io.to(currentRoomId).emit('chat:deleted', { id: messageId });
    scheduleSave();
  });

  onMember('reaction:send', ({ emoji } = {}) => {
    if (!currentRoomId || typeof emoji !== 'string') return;
    if (!ALLOWED_REACTIONS.has(emoji)) return;
    const now = Date.now();
    if (now - lastReactionTs < 160) return; // max ~6/sec per user
    lastReactionTs = now;

    const usersMap = roomPresence.get(currentRoomId);
    const user = usersMap && usersMap.get(socket.id);
    io.to(currentRoomId).emit('reaction:burst', {
      emoji,
      name: user ? user.name : '',
      color: user ? user.color : '#f3d98b',
      x: 0.12 + Math.random() * 0.76
    });
  });

  socket.on('disconnect', () => {
    if (currentRoomId) {
      const reports = roomStreamReports.get(currentRoomId);
      if (reports) {
        reports.delete(socket.id);
        if (reports.size === 0) roomStreamReports.delete(currentRoomId);
      }
      const usersMap = roomPresence.get(currentRoomId);
      if (usersMap) {
        usersMap.delete(socket.id);
        if (usersMap.size === 0) roomPresence.delete(currentRoomId);
      }
      const cursorMap = pendingCursors.get(currentRoomId);
      if (cursorMap) cursorMap.delete(socket.id);
      socket.to(currentRoomId).emit('cursor:remove', { id: socket.id });
      schedulePresenceBroadcast(currentRoomId);
    }
  });
});

server.listen(PORT, () => {
  console.log(`BINGO — The Game Awards 2026 listo en http://localhost:${PORT}`);
  getOrCreateRoom('principal');
  fetchMetacriticRumored().catch(() => {});
  enrichAwardsImages().catch(() => {});
});
