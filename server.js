const express = require('express');
const compression = require('compression');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AWARDS_2026 = require('./data/awards2026');
const DEFAULT_BINGO_CARDS = require('./data/defaultCards');
const GTA6_RADIO_STATIONS = require('./data/gta6Radio');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const STORAGE_DIR = process.env.STORAGE_DIR || DATA_DIR;
const DATA_FILE = path.join(STORAGE_DIR, 'rooms.json');
const SEED_FILE = path.join(DATA_DIR, 'seed-rooms.json');
const MIGRATION_VERSION = '2026-12-10-backup-v1';
const DEDUP_PUK_VERSION = '2026-12-10-dedup-puk-v1';
const ORIGINAL_PUK_ID = 'v_q33b7e69mxh2rct0';
const AWARDS_IMG_CACHE_FILE = path.join(DATA_DIR, 'awards-images.json');
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');
const CUSTOM_UPLOADS_DIR = process.env.UPLOADS_DIR || UPLOADS_DIR;

const MAX_UPLOAD_BYTES = 350 * 1024; // 350 KB strict limit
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

app.post('/api/upload', (req, res) => {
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

// --- Room Persistence (Non-blocking Async Atomic Writes) ---
let rooms = {};
try {
  if (fs.existsSync(DATA_FILE)) {
    rooms = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    Object.values(rooms).forEach((room) => {
      if (room && room.title === 'Bingo Cooperativo') room.title = 'BINGO';
    });
  }
} catch (err) {
  console.error('No se pudo cargar rooms.json, iniciando limpio:', err.message);
  rooms = {};
}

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
      if (!fs.existsSync(STORAGE_DIR)) fs.mkdirSync(STORAGE_DIR, { recursive: true });
      const tmp = `${DATA_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(rooms), 'utf8');
      fs.renameSync(tmp, DATA_FILE);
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
    if (!fs.existsSync(STORAGE_DIR)) fs.mkdirSync(STORAGE_DIR, { recursive: true });
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(rooms), 'utf8');
    fs.renameSync(tmp, DATA_FILE);
    console.log('Duplicado de Puk eliminado');
  }
} catch (err) {
  console.error('Error limpiando duplicado de Puk:', err.message);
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
    await fs.promises.mkdir(STORAGE_DIR, { recursive: true });
    const tmpFile = `${DATA_FILE}.tmp`;
    const payload = JSON.stringify(rooms);
    await fs.promises.writeFile(tmpFile, payload, 'utf8');
    await fs.promises.rename(tmpFile, DATA_FILE);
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
    if (!fs.existsSync(STORAGE_DIR)) fs.mkdirSync(STORAGE_DIR, { recursive: true });
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(rooms), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE);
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
const roomPresence = new Map(); // roomId -> Map<socketId, { id, voterId, name, color }>
const roomGuestCounter = new Map();
const presenceTimers = new Map(); // roomId -> timer
const pendingCursors = new Map(); // roomId -> Map<socketId, { id, name, color, x, y, t }>

function getRoomUsersMap(roomId) {
  if (!roomPresence.has(roomId)) roomPresence.set(roomId, new Map());
  return roomPresence.get(roomId);
}

function nextDefaultName(roomId) {
  const next = (roomGuestCounter.get(roomId) || 0) + 1;
  roomGuestCounter.set(roomId, next);
  return `Jugador ${next}`;
}

function pickColor(roomId) {
  const usersMap = getRoomUsersMap(roomId);
  const used = new Set([...usersMap.values()].map((u) => u.color));
  const available = CURSOR_COLORS.find((c) => !used.has(c));
  return available || CURSOR_COLORS[usersMap.size % CURSOR_COLORS.length];
}

function getPresenceSummary(roomId) {
  const usersMap = roomPresence.get(roomId);
  if (!usersMap) return { users: 0, participants: [] };
  const byVoter = new Map();
  for (const u of usersMap.values()) {
    byVoter.set(u.voterId || u.id, { id: u.id, name: u.name, color: u.color });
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

const DEFAULT_LIVE_VIDEO_ID = '_e0oJSfmIFU';

function createDefaultLive() {
  return {
    ownerVoterId: null,
    ownerName: null,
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
    ownerVoterId: l.ownerVoterId,
    ownerName: l.ownerName,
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
  const presetKey = raw && raw.preset === 'gta6' ? 'gta6' : 'tga';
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
      voterProfiles: {},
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
  if (typeof rooms[id].votingLocked !== 'boolean') rooms[id].votingLocked = false;
  if (!rooms[id].voterProfiles || typeof rooms[id].voterProfiles !== 'object') rooms[id].voterProfiles = {};
  if (!rooms[id].theme || typeof rooms[id].theme !== 'object') rooms[id].theme = { ...THEME_PRESETS.tga };
  if (!rooms[id].live || typeof rooms[id].live !== 'object') rooms[id].live = createDefaultLive();
  if (!rooms[id].live.videoId) rooms[id].live.videoId = DEFAULT_LIVE_VIDEO_ID;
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

function getKnownProfiles(room) {
  const voteCounts = new Map();
  const votes = room.votes || {};
  for (const catVotes of Object.values(votes)) {
    if (!catVotes) continue;
    for (const voterId of Object.keys(catVotes)) {
      voteCounts.set(voterId, (voteCounts.get(voterId) || 0) + 1);
    }
  }

  const map = new Map();
  const profiles = room.voterProfiles || {};
  for (const [voterId, info] of Object.entries(profiles)) {
    if (info && info.name && !/^Jugador \d+$/i.test(info.name)) {
      map.set(voterId, {
        voterId,
        name: info.name,
        color: info.color || '#f3d98b',
        votesCount: voteCounts.get(voterId) || 0
      });
    }
  }
  for (const catVotes of Object.values(votes)) {
    if (!catVotes) continue;
    for (const [voterId, v] of Object.entries(catVotes)) {
      if (!map.has(voterId) && v && v.name) {
        map.set(voterId, {
          voterId,
          name: v.name,
          color: v.color || '#f3d98b',
          votesCount: voteCounts.get(voterId) || 0
        });
      }
    }
  }
  return [...map.values()]
    .sort((a, b) => b.votesCount - a.votesCount)
    .slice(0, 30);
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
    votingLocked: room.votingLocked,
    theme: room.theme || { ...THEME_PRESETS.tga },
    radio: room.radio || createDefaultRadio(),
    live: serializeLive(room.live),
    knownProfiles: getKnownProfiles(room),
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

function broadcastVotes(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  io.to(roomId).emit('room:votes', {
    votes: room.votes,
    voteHistory: room.voteHistory.slice(0, 60),
    winners: room.winners,
    votingLocked: room.votingLocked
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

  socket.on('room:join', ({ roomId, name, voterId } = {}) => {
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
    const safeVoterId = typeof voterId === 'string' && voterId.trim()
      ? voterId.trim().slice(0, 48)
      : socket.id;

    const savedProfile = room.voterProfiles[safeVoterId];
    const cleanedName = sanitizeName(name) || (savedProfile && savedProfile.name) || nextDefaultName(currentRoomId);
    const color = (savedProfile && savedProfile.color) || pickColor(currentRoomId);

    room.voterProfiles[safeVoterId] = { name: cleanedName, color };
    // Auto-assign first owner if none exists yet
    if (!room.live.ownerVoterId) {
      room.live.ownerVoterId = safeVoterId;
      room.live.ownerName = cleanedName;
    } else if (room.live.ownerVoterId === safeVoterId) {
      room.live.ownerName = cleanedName;
    }
    scheduleSave();

    const userInfo = {
      id: socket.id,
      voterId: safeVoterId,
      name: cleanedName,
      color
    };
    usersMap.set(socket.id, userInfo);

    const presence = getPresenceSummary(currentRoomId);
    socket.emit('user:self', userInfo);
    socket.emit('room:state', serializeRoomForClient(room, presence));
    schedulePresenceBroadcast(currentRoomId);
  });

  socket.on('user:name', ({ name } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    if (!user) return;

    const cleaned = sanitizeName(name);
    const nextName = cleaned || nextDefaultName(currentRoomId);

    for (const u of usersMap.values()) {
      if (u.voterId === user.voterId) {
        u.name = nextName;
        io.to(u.id).emit('user:self', u);
      }
    }

    const room = getOrCreateRoom(currentRoomId);
    room.voterProfiles[user.voterId] = { name: nextName, color: user.color };
    if (room.live && room.live.ownerVoterId === user.voterId) {
      room.live.ownerName = nextName;
      io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live) });
    }
    schedulePresenceBroadcast(currentRoomId);

    let votesChanged = false;
    Object.values(room.votes).forEach((catVotes) => {
      if (catVotes && catVotes[user.voterId]) {
        catVotes[user.voterId].name = nextName;
        votesChanged = true;
      }
    });
    room.voteHistory.forEach((entry) => {
      if (entry && entry.voterId === user.voterId) {
        entry.name = nextName;
        votesChanged = true;
      }
    });
    if (votesChanged) broadcastVotes(currentRoomId);
    else scheduleSave();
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

  socket.on('vote:cast', ({ categoryId, nomineeId } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    if (typeof categoryId !== 'string' || typeof nomineeId !== 'string') return;
    const room = getOrCreateRoom(currentRoomId);
    if (room.votingLocked) {
      socket.emit('toast', { message: 'Las votaciones están cerradas' });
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

  socket.on('awards:toggleLock', () => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    room.votingLocked = !room.votingLocked;
    broadcastVotes(currentRoomId);
  });

  socket.on('awards:setWinner', ({ categoryId, nomineeId } = {}) => {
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
    broadcastVotes(currentRoomId);
  });

  socket.on('card:add', ({ text, image, releaseDate, metacriticSlug, targetIndex } = {}) => {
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
        const existing = room.board[idx];
        if (existing) room.pool.unshift(stripMarked(existing));
        room.board[idx] = { ...card, marked: false };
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

  socket.on('card:update', ({ cardId, text } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    if (typeof cardId !== 'string' || typeof text !== 'string') return;
    const cleaned = text.trim().slice(0, 120);
    if (!cleaned) return;

    const room = getOrCreateRoom(currentRoomId);
    const found = findCard(room, cardId);
    if (!found) return;

    found.card.text = cleaned;
    broadcastRoom(currentRoomId);
  });

  socket.on('card:delete', ({ cardId } = {}) => {
    if (!currentRoomId || !allowAction() || typeof cardId !== 'string') return;
    const room = getOrCreateRoom(currentRoomId);
    const found = findCard(room, cardId);
    if (!found) return;

    if (found.location === 'pool') room.pool.splice(found.index, 1);
    else room.board[found.index] = null;
    broadcastRoom(currentRoomId);
  });

  socket.on('card:move', ({ cardId, targetType, targetIndex } = {}) => {
    if (!currentRoomId || !allowAction() || typeof cardId !== 'string') return;
    const room = getOrCreateRoom(currentRoomId);
    const found = findCard(room, cardId);
    if (!found) return;

    const totalCells = room.size * room.size;

    if (targetType === 'board') {
      const idx = Number(targetIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx >= totalCells) return;

      if (found.location === 'pool') {
        const [card] = room.pool.splice(found.index, 1);
        const existing = room.board[idx];
        if (existing) room.pool.unshift(stripMarked(existing));
        room.board[idx] = { ...stripMarked(card), marked: false };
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

  socket.on('cell:toggle', ({ index } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= room.board.length) return;
    if (!room.board[idx]) return;

    room.board[idx].marked = !room.board[idx].marked;
    broadcastRoom(currentRoomId);
  });

  socket.on('board:title', ({ title } = {}) => {
    if (!currentRoomId || !allowAction() || typeof title !== 'string') return;
    const cleaned = title.trim().slice(0, 60);
    if (!cleaned) return;
    const room = getOrCreateRoom(currentRoomId);
    room.title = cleaned;
    broadcastRoom(currentRoomId);
  });

  socket.on('board:theme', ({ theme } = {}) => {
    if (!currentRoomId || !allowAction() || !theme || typeof theme !== 'object') return;
    const room = getOrCreateRoom(currentRoomId);
    room.theme = sanitizeTheme(theme);
    io.to(currentRoomId).emit('room:theme', { theme: room.theme });
    scheduleSave();
  });

  // --- Shared GTA VI Radio Events ---
  socket.on('radio:tune', ({ stationId } = {}) => {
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

  // --- Owner-Controlled Synchronized Live Stream ---
  socket.on('live:claimOwner', () => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    if (room.live.ownerVoterId) return; // already owned
    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    if (!user) return;
    room.live.ownerVoterId = user.voterId;
    room.live.ownerName = user.name;
    io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live) });
    scheduleSave();
  });

  socket.on('live:releaseOwner', () => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    if (!user || room.live.ownerVoterId !== user.voterId) return;
    room.live.ownerVoterId = null;
    room.live.ownerName = null;
    io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live) });
    scheduleSave();
  });

  socket.on('live:control', ({ action, time, videoUrl } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    if (!user) return;

    // Strictly enforce: only the room owner can control playback/seek/video
    if (room.live.ownerVoterId !== user.voterId) {
      socket.emit('toast', { message: `Solo el dueño (${room.live.ownerName || 'Anfitrión'}) puede controlar el Live` });
      return;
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
    } else if (action === 'setVideo') {
      const nextId = extractYouTubeId(videoUrl);
      if (!nextId) {
        socket.emit('toast', { message: 'Link de YouTube inválido' });
        return;
      }
      room.live.videoId = nextId;
      room.live.currentTime = 0;
      room.live.playing = false;
      room.live.updatedAt = Date.now();
    } else {
      return;
    }

    io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live) });
    scheduleSave();
  });

  socket.on('radio:add', ({ name, genre, url } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    const cleanName = typeof name === 'string' ? name.trim().slice(0, 32) : '';
    const cleanGenre = typeof genre === 'string' ? genre.trim().slice(0, 32) : 'Custom';
    const safeUrl = sanitizeStreamUrl(url);
    if (!cleanName || !safeUrl) {
      socket.emit('toast', { message: 'Usa un nombre y una URL HTTPS válida de stream' });
      return;
    }

    const room = getOrCreateRoom(currentRoomId);
    if (room.radio.stations.length >= 40) {
      socket.emit('toast', { message: 'Máximo 40 estaciones en la radio' });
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

  // --- Owner-Controlled Synchronized Live Stream ---
  socket.on('live:claimOwner', () => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    if (room.live.ownerVoterId) return; // already owned
    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    if (!user) return;
    room.live.ownerVoterId = user.voterId;
    room.live.ownerName = user.name;
    io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live) });
    scheduleSave();
  });

  socket.on('live:releaseOwner', () => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    if (!user || room.live.ownerVoterId !== user.voterId) return;
    room.live.ownerVoterId = null;
    room.live.ownerName = null;
    io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live) });
    scheduleSave();
  });

  socket.on('live:control', ({ action, time, videoUrl } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    if (!user) return;

    // Strictly enforce: only the room owner can control playback/seek/video
    if (room.live.ownerVoterId !== user.voterId) {
      socket.emit('toast', { message: `Solo el dueño (${room.live.ownerName || 'Anfitrión'}) puede controlar el Live` });
      return;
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
    } else if (action === 'setVideo') {
      const nextId = extractYouTubeId(videoUrl);
      if (!nextId) {
        socket.emit('toast', { message: 'Link de YouTube inválido' });
        return;
      }
      room.live.videoId = nextId;
      room.live.currentTime = 0;
      room.live.playing = false;
      room.live.updatedAt = Date.now();
    } else {
      return;
    }

    io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live) });
    scheduleSave();
  });

  socket.on('radio:delete', ({ stationId } = {}) => {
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

  // --- Owner-Controlled Synchronized Live Stream ---
  socket.on('live:claimOwner', () => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    if (room.live.ownerVoterId) return; // already owned
    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    if (!user) return;
    room.live.ownerVoterId = user.voterId;
    room.live.ownerName = user.name;
    io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live) });
    scheduleSave();
  });

  socket.on('live:releaseOwner', () => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    if (!user || room.live.ownerVoterId !== user.voterId) return;
    room.live.ownerVoterId = null;
    room.live.ownerName = null;
    io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live) });
    scheduleSave();
  });

  socket.on('live:control', ({ action, time, videoUrl } = {}) => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    const usersMap = getRoomUsersMap(currentRoomId);
    const user = usersMap.get(socket.id);
    if (!user) return;

    // Strictly enforce: only the room owner can control playback/seek/video
    if (room.live.ownerVoterId !== user.voterId) {
      socket.emit('toast', { message: `Solo el dueño (${room.live.ownerName || 'Anfitrión'}) puede controlar el Live` });
      return;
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
    } else if (action === 'setVideo') {
      const nextId = extractYouTubeId(videoUrl);
      if (!nextId) {
        socket.emit('toast', { message: 'Link de YouTube inválido' });
        return;
      }
      room.live.videoId = nextId;
      room.live.currentTime = 0;
      room.live.playing = false;
      room.live.updatedAt = Date.now();
    } else {
      return;
    }

    io.to(currentRoomId).emit('room:live', { live: serializeLive(room.live) });
    scheduleSave();
  });

  socket.on('board:size', ({ size } = {}) => {
    if (!currentRoomId || !allowAction()) return;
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

  socket.on('board:shuffle', () => {
    if (!currentRoomId || !allowAction()) return;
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

  socket.on('board:autofill', () => {
    if (!currentRoomId || !allowAction()) return;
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
        room.board[i] = { ...stripMarked(card), marked: false };
      }
    }

    if (usedIds.size === 0) return;
    room.pool = room.pool.filter((c) => !usedIds.has(c.id));
    broadcastRoom(currentRoomId);
  });

  socket.on('board:clearMarks', () => {
    if (!currentRoomId || !allowAction()) return;
    const room = getOrCreateRoom(currentRoomId);
    room.board.forEach((cell) => {
      if (cell) cell.marked = false;
    });
    broadcastRoom(currentRoomId);
  });

  socket.on('board:returnAll', () => {
    if (!currentRoomId || !allowAction()) return;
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

  socket.on('reaction:send', ({ emoji } = {}) => {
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
