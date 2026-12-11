(() => {
  const socket = io({ transports: ['websocket', 'polling'] });

  const params = new URLSearchParams(window.location.search);
  const roomId = (params.get('sala') || 'principal').trim().toLowerCase();
  const LOGIN_REQUIRED_MSG = 'Inicia sesión con Discord para participar';
  const MAX_CHAT_DOM = 150;

  // DOM
  const appRoot = document.getElementById('appRoot');
  const cursorLayer = document.getElementById('cursorLayer');
  const boardTitleInput = document.getElementById('boardTitle');
  const siteEyebrow = document.getElementById('siteEyebrow');
  const openThemeBtn = document.getElementById('openThemeBtn');
  const themeModal = document.getElementById('themeModal');
  const themeModalForm = document.getElementById('themeModalForm');
  const cancelThemeBtn = document.getElementById('cancelThemeBtn');
  const presetCards = document.querySelectorAll('.preset-card');
  const themeEyebrowInput = document.getElementById('themeEyebrowInput');
  const themeBgInput = document.getElementById('themeBgInput');
  const themeAccentInput = document.getElementById('themeAccentInput');
  const themeAccent2Input = document.getElementById('themeAccent2Input');

  // Reactions DOM
  const reactionLayer = document.getElementById('reactionLayer');
  const reactBtns = document.querySelectorAll('.react-btn');

  // Personal GTA VI Radio DOM (YouTube loop: ryTcdiKr-Zk)
  const radioHud = document.getElementById('radioHud');
  const radioEq = document.getElementById('radioEq');
  const radioStatusText = document.getElementById('radioStatusText');
  const radioPlayBtn = document.getElementById('radioPlayBtn');
  const radioVolume = document.getElementById('radioVolume');
  const statusDot = document.getElementById('statusDot');
  const userCountEl = document.getElementById('userCount');
  const avatarDotsEl = document.getElementById('avatarDots');
  const statusPill = document.getElementById('statusPill');
  const selfNameDisplay = document.getElementById('selfNameDisplay');
  const selfAvatar = document.getElementById('selfAvatar');
  const adminTag = document.getElementById('adminTag');
  const loginBtn = document.getElementById('loginBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const readonlyBanner = document.getElementById('readonlyBanner');
  const readonlyLoginLink = document.getElementById('readonlyLoginLink');
  const selfColorDot = document.getElementById('selfColorDot');
  const toggleLockBtn = document.getElementById('toggleLockBtn');
  const sizeSelect = document.getElementById('sizeSelect');
  const boardLockBadge = document.getElementById('boardLockBadge');
  const tgaCountdown = document.getElementById('tgaCountdown');
  const tgaCountdownLabel = document.getElementById('tgaCountdownLabel');
  const tgaCountdownTime = document.getElementById('tgaCountdownTime');
  const copyLinkBtn = document.getElementById('copyLinkBtn');

  // Navigation
  const navBtns = document.querySelectorAll('.nav-btn');
  const navVotesBadge = document.getElementById('navVotesBadge');
  const liveNavDot = document.getElementById('liveNavDot');
  const bingoView = document.getElementById('bingoView');
  const awardsView = document.getElementById('awardsView');
  const liveView = document.getElementById('liveView');
  const resultsView = document.getElementById('resultsView');
  const vcView = document.getElementById('vcView');
  const vcShell = document.getElementById('vcShell');
  const vcLaunch = document.getElementById('vcLaunch');
  const vcStartBtn = document.getElementById('vcStartBtn');
  const vcCloseBtn = document.getElementById('vcCloseBtn');
  const vcFullscreenBtn = document.getElementById('vcFullscreenBtn');
  const vcStatusPill = document.getElementById('vcStatusPill');
  const vcStatusLabel = document.getElementById('vcStatusLabel');
  const resultsLocked = document.getElementById('resultsLocked');
  const resultsProgress = document.getElementById('resultsProgress');
  const resultsPublishedEl = document.getElementById('resultsPublished');
  const podiumEl = document.getElementById('podium');
  const liveStandingsEl = document.getElementById('liveStandings');
  const liveStandingsList = document.getElementById('liveStandingsList');
  const liveStandingsMe = document.getElementById('liveStandingsMe');
  const standingsListEl = document.getElementById('standingsList');
  const resultsAdmin = document.getElementById('resultsAdmin');
  const resultsAdminProgress = document.getElementById('resultsAdminProgress');
  const resultsAdminHint = document.getElementById('resultsAdminHint');
  const resultsAdminGrid = document.getElementById('resultsAdminGrid');
  const publishResultsBtn = document.getElementById('publishResultsBtn');
  const navResultsLock = document.getElementById('navResultsLock');

  // Live DOM
  const liveStatusPill = document.getElementById('liveStatusPill');
  const liveStatusLabel = document.getElementById('liveStatusLabel');
  const liveOwnerText = document.getElementById('liveOwnerText');
  const livePlayerShell = document.getElementById('livePlayerShell');
  const livePipBar = document.getElementById('livePipBar');
  const livePipLabel = document.getElementById('livePipLabel');
  const livePipOpenBtn = document.getElementById('livePipOpenBtn');
  const livePipCloseBtn = document.getElementById('livePipCloseBtn');
  const liveOwnerControls = document.getElementById('liveOwnerControls');
  const liveViewerControls = document.getElementById('liveViewerControls');
  const livePlayBtn = document.getElementById('livePlayBtn');
  const liveBack10Btn = document.getElementById('liveBack10Btn');
  const liveFwd10Btn = document.getElementById('liveFwd10Btn');
  const liveGoLiveBtn = document.getElementById('liveGoLiveBtn');
  const liveSyncBtn = document.getElementById('liveSyncBtn');
  const liveTimeReadout = document.getElementById('liveTimeReadout');
  const liveTimeline = document.getElementById('liveTimeline');
  const liveMuteBtn = document.getElementById('liveMuteBtn');
  const liveUnmuteBtn = document.getElementById('liveUnmuteBtn');
  const liveVolume = document.getElementById('liveVolume');
  const liveFullscreenBtn = document.getElementById('liveFullscreenBtn');
  const liveChatList = document.getElementById('liveChatList');
  const liveChatForm = document.getElementById('liveChatForm');
  const liveChatInput = document.getElementById('liveChatInput');
  const liveChatLogin = document.getElementById('liveChatLogin');
  const liveChatCount = document.getElementById('liveChatCount');
  const liveChat = document.getElementById('liveChat');
  const chatSoundBtn = document.getElementById('chatSoundBtn');
  const chatEmojiBtn = document.getElementById('chatEmojiBtn');
  const chatEmojiPicker = document.getElementById('chatEmojiPicker');
  const chatEmojiGrid = document.getElementById('chatEmojiGrid');
  const chatGifBtn = document.getElementById('chatGifBtn');
  const chatGifPicker = document.getElementById('chatGifPicker');
  const chatGifSearch = document.getElementById('chatGifSearch');
  const chatGifGrid = document.getElementById('chatGifGrid');
  const chatImageBtn = document.getElementById('chatImageBtn');
  const chatImageInput = document.getElementById('chatImageInput');
  const chatAttachment = document.getElementById('chatAttachment');
  const chatEmojiSuggest = document.getElementById('chatEmojiSuggest');
  const chatAttachmentImg = document.getElementById('chatAttachmentImg');
  const chatAttachmentRemove = document.getElementById('chatAttachmentRemove');
  const liveUrlForm = document.getElementById('liveUrlForm');
  const liveUrlInput = document.getElementById('liveUrlInput');

  // Bingo DOM
  const poolDropZone = document.getElementById('poolDropZone');
  const poolTabCountEl = document.getElementById('poolTabCount');
  const rumoredTabCountEl = document.getElementById('rumoredTabCount');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const poolListEl = document.getElementById('poolList');
  const rumoredListEl = document.getElementById('rumoredList');
  const addCardForm = document.getElementById('addCardForm');
  const cardInput = document.getElementById('cardInput');
  const customImageInput = document.getElementById('customImageInput');
  const uploadImageBtn = document.getElementById('uploadImageBtn');
  const uploadPreview = document.getElementById('uploadPreview');
  const uploadPreviewImg = document.getElementById('uploadPreviewImg');
  const clearUploadBtn = document.getElementById('clearUploadBtn');
  const searchDropdown = document.getElementById('searchDropdown');

  const boardGridEl = document.getElementById('boardGrid');
  const boardProgressEl = document.getElementById('boardProgress');
  const bingoBadgeEl = document.getElementById('bingoBadge');
  const autofillBtn = document.getElementById('autofillBtn');
  const shuffleBtn = document.getElementById('shuffleBtn');
  const clearMarksBtn = document.getElementById('clearMarksBtn');
  const returnAllBtn = document.getElementById('returnAllBtn');

  // Awards DOM
  const awardsListEl = document.getElementById('awardsList');
  const awardsCategoriesWrap = document.getElementById('awardsCategoriesWrap');
  const awardsRegistryWrap = document.getElementById('awardsRegistryWrap');
  const subnavBtns = document.querySelectorAll('.subnav-btn');
  const registryCountBadge = document.getElementById('registryCountBadge');
  const votersTotalCount = document.getElementById('votersTotalCount');
  const historyTotalCount = document.getElementById('historyTotalCount');
  const ballotsListEl = document.getElementById('ballotsList');
  const voteHistoryListEl = document.getElementById('voteHistoryList');
  const groupFilterBtns = document.querySelectorAll('.filter-pill');
  const awardsFilterInput = document.getElementById('awardsFilterInput');
  const myVotesStat = document.getElementById('myVotesStat');
  const myVotesBar = document.getElementById('myVotesBar');

  const toastEl = document.getElementById('toast');
  const awardAnnounce = document.getElementById('awardAnnounce');
  const awardAnnounceClose = document.getElementById('awardAnnounceClose');
  const awardAnnounceMedia = document.getElementById('awardAnnounceMedia');
  const awardAnnounceImg = document.getElementById('awardAnnounceImg');
  const awardAnnounceCategory = document.getElementById('awardAnnounceCategory');
  const awardAnnounceName = document.getElementById('awardAnnounceName');
  const awardAnnounceSub = document.getElementById('awardAnnounceSub');
  const awardAnnounceResult = document.getElementById('awardAnnounceResult');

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

  let state = {
    id: roomId,
    title: 'BINGO',
    size: 5,
    pool: [],
    board: Array(25).fill(null),
    votes: {},
    voteHistory: [],
    winners: {},
    announcements: {},
    votingLocked: false,
    votingFinal: false,
    votingDeadline: null,
    chat: [],
    gifsEnabled: false,
    resultsPublished: false,
    winnersCount: 0,
    categoriesCount: 30,
    correctCards: 0,
    standings: null,
    boardLocked: false,
    showStart: null,
    theme: { ...THEME_PRESETS.tga },
    live: {
      controllerId: null,
      controllerName: null,
      videoId: '_e0oJSfmIFU',
      playing: false,
      currentTime: 0,
      receivedAt: Date.now()
    },
    users: 1,
    participants: []
  };

  let radioPlaying = false;
  let ytPlayer = null;
  let ytReady = false;
  let ytWantPlay = false;

  let livePlayer = null;
  let livePipActive = false;
  let liveReady = false;
  let liveLoadedVideoId = '';
  let liveMuted = false;
  let liveAutoMuted = false;
  let liveResumeAttempts = 0;
  let lastLiveResumeAt = 0;
  let liveSeeking = false;

  function hexToRgba(hex, alpha) {
    const clean = String(hex || '#d4af37').replace('#', '');
    if (clean.length !== 6) return `rgba(212, 175, 55, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  let sessionTheme = null;

  function effectiveTheme() {
    return selfUser.theme || sessionTheme || state.theme || THEME_PRESETS.tga;
  }

  function applyTheme(theme) {
    const presetKey = theme && THEME_PRESETS[theme.preset] ? theme.preset : 'tga';
    const t = { ...THEME_PRESETS[presetKey], ...(theme || {}), preset: presetKey };
    const root = document.documentElement;
    root.dataset.theme = t.preset;
    root.style.setProperty('--bg', t.bg);
    root.style.setProperty('--gold', t.accent);
    root.style.setProperty('--gold-bright', t.accent2);
    root.style.setProperty('--hairline-gold', hexToRgba(t.accent, 0.42));
    root.style.setProperty(
      '--gold-gradient',
      `linear-gradient(135deg, ${t.accent2} 0%, ${t.accent} 100%)`
    );
    if (siteEyebrow) siteEyebrow.textContent = t.eyebrow;
    document.title = `${state.title || 'BINGO'} · ${t.eyebrow}`;
    if (radioHud) {
      const isGta = t.preset === 'gta6' || t.preset === 'neon';
      radioHud.classList.toggle('hidden', !isGta);
      if (!isGta && radioPlaying) {
        pausePersonalRadio();
      }
    }
    window.dispatchEvent(new CustomEvent('theme:changed', { detail: t }));
  }

  let activeView =
    window.location.hash === '#premios'
      ? 'awards'
      : window.location.hash === '#live'
        ? 'live'
        : window.location.hash === '#resultados'
          ? 'results'
          : window.location.hash === '#vicecity'
            ? 'vc'
            : 'bingo';
  let activeAwardsMode = 'categories';
  let activeAwardGroup = 'all';
  let awardsSearchTerm = '';
  let awardsCategories = [];
  let awardsLoading = true;
  const flippedCards = new Set();
  const expandedBallots = new Set(); // voterIds expanded in registry

  let rumoredGames = [];
  let rumoredLoading = true;
  let activeTab = 'pool';
  let selfUser = { id: null, voterId: null, name: '', color: '#8b8f9c', avatarUrl: null, isAdmin: false, canControlLive: false };

  let draggingPayload = null;
  let selectedPayload = null;
  let pendingUploadedImageUrl = null;
  let toastTimer = null;

  const remoteCursors = new Map();

  function isMember() {
    return Boolean(selfUser.voterId);
  }

  function isAdmin() {
    return Boolean(selfUser.voterId && selfUser.isAdmin);
  }

  function emitAction(event, payload) {
    if (!isMember()) {
      showToast(LOGIN_REQUIRED_MSG, { title: 'Inicia sesión', tone: 'warn' });
      return false;
    }
    socket.emit(event, payload);
    return true;
  }

  function loginUrl() {
    const next = window.location.pathname + window.location.search + window.location.hash;
    return `/auth/discord/login?next=${encodeURIComponent(next)}`;
  }

  function renderAuthUI() {
    const member = isMember();
    document.body.classList.toggle('is-readonly', !member);
    document.body.classList.toggle('is-admin', isAdmin());
    selfNameDisplay.textContent = selfUser.name || 'Anónimo';
    selfColorDot.style.background = selfUser.color || '#8b8f9c';
    if (selfUser.avatarUrl) {
      selfAvatar.src = selfUser.avatarUrl;
      selfAvatar.classList.remove('hidden');
      selfColorDot.classList.add('hidden');
    } else {
      selfAvatar.removeAttribute('src');
      selfAvatar.classList.add('hidden');
      selfColorDot.classList.remove('hidden');
    }
    adminTag.classList.toggle('hidden', !isAdmin());
    loginBtn.href = loginUrl();
    readonlyLoginLink.href = loginUrl();
    liveChatLogin.href = loginUrl();
    liveChatForm.classList.toggle('hidden', !member);
    liveChatLogin.classList.toggle('hidden', member);
    renderChat();
    loginBtn.classList.toggle('hidden', member);
    logoutBtn.classList.toggle('hidden', !member);
    readonlyBanner.classList.toggle('hidden', member);
    boardTitleInput.readOnly = !member;
    toggleLockBtn.classList.toggle('hidden', !isAdmin());
    renderResults();
  }

  logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } finally {
      window.location.reload();
    }
  });

  window.addEventListener('hashchange', () => {
    loginBtn.href = loginUrl();
    readonlyLoginLink.href = loginUrl();
  });

  if (params.get('login') === 'error') {
    setTimeout(() => showToast('No se pudo iniciar sesión con Discord. Intenta de nuevo.', { title: 'Error de inicio de sesión', tone: 'error' }), 300);
    params.delete('login');
    const qs = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
  }

  renderAuthUI();

  const toastIcon = document.getElementById('toastIcon');
  const toastTitle = document.getElementById('toastTitle');
  const toastSub = document.getElementById('toastSub');
  const toastText = document.getElementById('toastText');
  const TOAST_GLYPHS = { info: 'i', success: '✓', warn: '!', error: '✕' };

  function showToast(message, { title = 'Aviso', tone = 'info', sub = '' } = {}) {
    const safeTone = TOAST_GLYPHS[tone] ? tone : 'info';
    toastEl.dataset.tone = safeTone;
    toastIcon.replaceChildren();
    if (selfUser.avatarUrl) {
      const img = document.createElement('img');
      img.src = selfUser.avatarUrl;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      toastIcon.appendChild(img);
    } else {
      toastIcon.textContent = TOAST_GLYPHS[safeTone];
    }
    toastTitle.textContent = title;
    toastSub.textContent = sub;
    toastSub.classList.toggle('hidden', !sub);
    toastText.textContent = message || '';
    toastEl.classList.remove('show');
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), sub ? 4200 : 3400);
  }

  // Clean 3D Card Tilt + Lift/Zoom toward user (no glare/foil)
  function attach3DTilt(el, maxDeg = 12) {
    el.classList.add('card3d');
    el.addEventListener('pointermove', (e) => {
      if (el.classList.contains('flipped')) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const rx = ((0.5 - y) * maxDeg * 2).toFixed(2);
      const ry = ((x - 0.5) * maxDeg * 2).toFixed(2);

      el.classList.add('tilting');
      el.style.setProperty('--rx', `${rx}deg`);
      el.style.setProperty('--ry', `${ry}deg`);
      el.style.setProperty('--tz', '26px');
      el.style.setProperty('--sc', '1.06');
    });

    el.addEventListener('pointerleave', () => {
      el.classList.remove('tilting');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--tz', '0px');
      el.style.setProperty('--sc', '1');
    });
  }

  // Client-side image resize + WebP/JPEG compression with strict 350 KB cap
  function compressImageToDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (file.size > 12 * 1024 * 1024) {
        return reject(new Error('Archivo demasiado grande (máx 12 MB antes de comprimir)'));
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Imagen inválida'));
        img.onload = () => {
          const MAX = 640;
          let w = img.width;
          let h = img.height;
          if (w > MAX || h > MAX) {
            if (w >= h) {
              h = Math.round((h * MAX) / w);
              w = MAX;
            } else {
              w = Math.round((w * MAX) / h);
              h = MAX;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);

          // Try WebP first (smaller), fallback to JPEG, and enforce <= 340 KB
          const testWebp = canvas.toDataURL('image/webp', 0.78);
          const mime = testWebp.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
          let quality = 0.78;
          let dataUrl = mime === 'image/webp' ? testWebp : canvas.toDataURL('image/jpeg', quality);

          while (dataUrl.length * 0.75 > 340 * 1024 && quality > 0.35) {
            quality -= 0.12;
            dataUrl = canvas.toDataURL(mime, quality);
          }

          if (dataUrl.length * 0.75 > 350 * 1024) {
            return reject(new Error('No se pudo comprimir por debajo de 350 KB'));
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function clearPendingUpload() {
    pendingUploadedImageUrl = null;
    customImageInput.value = '';
    uploadPreview.classList.add('hidden');
    uploadImageBtn.classList.remove('has-file');
  }

  function isImageFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith('image/')) return true;
    return /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(file.name || '');
  }

  function looksLikeImageUrl(raw, allowAnyHttpUrl = false) {
    if (typeof raw !== 'string') return false;
    const trimmed = raw.trim();
    if (/^data:image\/(png|jpe?g|webp|gif|avif|bmp);base64,/i.test(trimmed)) return true;
    if (!/^https?:\/\/\S+$/i.test(trimmed)) return false;
    if (allowAnyHttpUrl) return true;
    try {
      const u = new URL(trimmed);
      const path = u.pathname.toLowerCase();
      if (/\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(path)) return true;
      const fmt = (u.searchParams.get('format') || u.searchParams.get('fm') || '').toLowerCase();
      if (/^(jpe?g|png|webp|gif|avif)$/.test(fmt)) return true;
      const host = u.hostname.toLowerCase();
      if (
        host === 'pbs.twimg.com' ||
        host === 'i.imgur.com' ||
        host === 'i.redd.it' ||
        host === 'images.igdb.com' ||
        host === 'cdn.discordapp.com' ||
        host === 'media.discordapp.net' ||
        host.endsWith('.steamstatic.com') ||
        host.endsWith('.googleusercontent.com') ||
        host.startsWith('encrypted-tbn')
      ) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  function extractImageSrcFromHtml(html) {
    if (!html || typeof html !== 'string') return null;
    const match = html.match(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i);
    if (!match || !match[1]) return null;
    const raw = match[1].replace(/&amp;/g, '&').trim();
    if (/^(https?:\/\/|data:image\/)/i.test(raw)) return raw;
    return null;
  }

  function extractImageFromTransfer(dt, { allowAnyHttpUrl = false } = {}) {
    if (!dt) return null;
    if (dt.items && dt.items.length) {
      for (const item of dt.items) {
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (isImageFile(file)) return { kind: 'file', file };
        }
      }
    }
    if (dt.files && dt.files.length) {
      for (const file of dt.files) {
        if (isImageFile(file)) {
          return { kind: 'file', file };
        }
      }
    }
    const htmlSrc = extractImageSrcFromHtml(dt.getData('text/html') || '');
    const plain = (dt.getData('text/plain') || '').trim();
    if (plain && looksLikeImageUrl(plain, allowAnyHttpUrl)) {
      return { kind: 'url', url: plain };
    }
    const uriList = (dt.getData('text/uri-list') || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l && !l.startsWith('#'));
    if (uriList && looksLikeImageUrl(uriList, allowAnyHttpUrl)) {
      return { kind: 'url', url: uriList };
    }
    if (htmlSrc) {
      return { kind: 'url', url: htmlSrc };
    }
    return null;
  }

  async function uploadImageBlob(blob) {
    if (!isMember()) {
      showToast(LOGIN_REQUIRED_MSG, { title: 'Inicia sesión', tone: 'warn' });
      return null;
    }
    showToast('Subiendo imagen...', { title: 'Imagen' });
    const dataUrl = await compressImageToDataUrl(blob);
    const resp = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl })
    });
    const data = await resp.json();
    if (!resp.ok || !data.url) throw new Error(data.error || 'Error subiendo');
    return data.url;
  }

  async function uploadImageFromUrl(url) {
    if (!isMember()) {
      showToast(LOGIN_REQUIRED_MSG, { title: 'Inicia sesión', tone: 'warn' });
      return null;
    }
    if (url.startsWith('data:image/')) {
      const resp = await fetch(url);
      const blob = await resp.blob();
      return uploadImageBlob(blob);
    }
    showToast('Obteniendo imagen...', { title: 'Imagen' });
    const resp = await fetch('/api/fetch-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    if (!resp.ok) {
      let msg = 'No se pudo obtener la imagen';
      try {
        const errData = await resp.json();
        if (errData && errData.error) msg = errData.error;
      } catch {}
      throw new Error(msg);
    }
    const blob = await resp.blob();
    return uploadImageBlob(blob);
  }

  async function uploadExtractedImage(extracted) {
    if (!extracted) return null;
    if (extracted.kind === 'file') return uploadImageBlob(extracted.file);
    if (extracted.kind === 'url') return uploadImageFromUrl(extracted.url);
    return null;
  }

  function setPendingUploadedImage(url) {
    pendingUploadedImageUrl = url;
    uploadPreviewImg.src = url;
    uploadPreview.classList.remove('hidden');
    uploadImageBtn.classList.add('has-file');
    showToast('Escribe un título y pulsa + para agregarla.', { title: 'Imagen lista', tone: 'success' });
    cardInput.focus();
  }

  async function handlePendingImageUpload(extracted) {
    if (!extracted) return;
    try {
      const url = await uploadExtractedImage(extracted);
      if (url) setPendingUploadedImage(url);
    } catch (err) {
      clearPendingUpload();
      showToast(err.message || 'No se pudo subir la imagen', { title: 'Imagen', tone: 'error' });
    }
  }

  uploadImageBtn.addEventListener('click', () => customImageInput.click());
  clearUploadBtn.addEventListener('click', clearPendingUpload);

  customImageInput.addEventListener('change', async () => {
    const file = customImageInput.files && customImageInput.files[0];
    if (!file) return;
    await handlePendingImageUpload({ kind: 'file', file });
  });

  // Navigation
  function setActiveView(view) {
    const pip = view !== 'live' && (livePipActive || (activeView === 'live' && isLivePlayerPlaying()));
    activeView = view;
    setLivePip(pip);
    navBtns.forEach((btn) => btn.classList.toggle('active', btn.dataset.view === view));
    bingoView.classList.toggle('hidden', view !== 'bingo');
    awardsView.classList.toggle('hidden', view !== 'awards');
    liveView.classList.toggle('hidden', view !== 'live' && !pip);
    resultsView.classList.toggle('hidden', view !== 'results');
    vcView.classList.toggle('hidden', view !== 'vc');
    document.body.classList.toggle('view-live', view === 'live');
    if (view !== 'live' && document.body.classList.contains('live-expanded')) setLiveExpanded(false);

    if (view === 'awards') {
      if (window.location.hash !== '#premios') {
        history.replaceState(null, '', `${window.location.pathname}${window.location.search}#premios`);
      }
      renderAwards();
    } else if (view === 'results') {
      if (window.location.hash !== '#resultados') {
        history.replaceState(null, '', `${window.location.pathname}${window.location.search}#resultados`);
      }
      renderResults();
    } else if (view === 'live') {
      if (window.location.hash !== '#live') {
        history.replaceState(null, '', `${window.location.pathname}${window.location.search}#live`);
      }
      if (radioPlaying) pausePersonalRadio();
      initLivePlayer();
      renderLiveUI();
      applyLivePlaybackState(true);
    } else if (view === 'vc') {
      if (window.location.hash !== '#vicecity') {
        history.replaceState(null, '', `${window.location.pathname}${window.location.search}#vicecity`);
      }
    } else if (window.location.hash) {
      history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  }

  navBtns.forEach((btn) => btn.addEventListener('click', () => setActiveView(btn.dataset.view)));

  const VC_ORIGIN = 'https://vc.andresdev.xyz';
  let vcFrame = null;

  function setVcRunning(running) {
    vcLaunch.classList.toggle('hidden', running);
    vcCloseBtn.classList.toggle('hidden', !running);
    vcFullscreenBtn.classList.toggle('hidden', !running);
    vcStatusPill.classList.toggle('on-air', running);
    vcStatusLabel.textContent = running ? 'EN JUEGO' : 'APAGADO';
  }

  function startVc() {
    if (vcFrame) return;
    if (radioPlaying) pausePersonalRadio();
    vcFrame = document.createElement('iframe');
    vcFrame.src = `${VC_ORIGIN}/`;
    vcFrame.title = 'GTA Vice City';
    vcFrame.allow = 'fullscreen; autoplay; gamepad';
    vcFrame.allowFullscreen = true;
    vcShell.appendChild(vcFrame);
    setVcRunning(true);
    vcFrame.focus();
  }

  function stopVc() {
    if (!vcFrame) return;
    if (document.fullscreenElement === vcShell) document.exitFullscreen().catch(() => {});
    vcFrame.remove();
    vcFrame = null;
    setVcRunning(false);
  }

  function enterVcFullscreen() {
    if (!vcFrame || document.fullscreenElement) return;
    vcShell.requestFullscreen().catch(() => {});
    vcFrame.focus();
  }

  vcStartBtn.addEventListener('click', startVc);
  vcCloseBtn.addEventListener('click', stopVc);
  vcFullscreenBtn.addEventListener('click', enterVcFullscreen);

  window.addEventListener('message', (e) => {
    if (e.origin !== VC_ORIGIN || !vcFrame || e.source !== vcFrame.contentWindow) return;
    if (e.data && e.data.event === 'request-fullscreen') enterVcFullscreen();
  });

  const DEFAULT_TGA_START_MS = Date.UTC(2026, 11, 11, 0, 30, 0);
  const TGA_LIVE_WINDOW_MS = 4 * 60 * 60 * 1000;

  function formatCountdown(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(total / 86400);
    const h = String(Math.floor((total % 86400) / 3600)).padStart(2, '0');
    const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return days > 0 ? `${days}d ${h}:${m}:${s}` : `${h}:${m}:${s}`;
  }

  function tickTgaCountdown() {
    const diff = (state.showStart || DEFAULT_TGA_START_MS) - Date.now();
    if (diff > 0) {
      tgaCountdown.classList.remove('is-live');
      tgaCountdownLabel.textContent = 'The Game Awards empieza en';
      tgaCountdownTime.textContent = formatCountdown(diff);
    } else if (-diff < TGA_LIVE_WINDOW_MS) {
      tgaCountdown.classList.add('is-live');
      tgaCountdownLabel.textContent = 'The Game Awards';
      tgaCountdownTime.textContent = 'EN VIVO';
    } else {
      tgaCountdown.classList.add('hidden');
      clearInterval(tgaCountdownTimer);
    }
  }

  const tgaCountdownTimer = setInterval(tickTgaCountdown, 1000);
  tickTgaCountdown();
  tgaCountdown.addEventListener('click', () => setActiveView('live'));

  function getInitials(name) {
    return String(name || '?')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }

  function getExistingSlugsAndTitles() {
    const slugs = new Set();
    const titles = new Set();
    for (const c of state.pool) {
      if (c.metacriticSlug) slugs.add(c.metacriticSlug);
      if (c.text) titles.add(c.text.toLowerCase());
    }
    for (const c of state.board) {
      if (!c) continue;
      if (c.metacriticSlug) slugs.add(c.metacriticSlug);
      if (c.text) titles.add(c.text.toLowerCase());
    }
    return { slugs, titles };
  }

  function addGameToRoom(game, targetIndex) {
    const payload = {
      text: game.title,
      image: game.image || null,
      releaseDate: game.releaseDate || null,
      metacriticSlug: game.slug || null
    };
    if (Number.isInteger(targetIndex)) payload.targetIndex = targetIndex;
    emitAction('card:add', payload);
  }

  // Load Metacritic Rumored & Awards
  async function loadRumoredGames() {
    rumoredLoading = true;
    renderRumoredList();
    try {
      const resp = await fetch('/api/metacritic/rumored');
      const data = await resp.json();
      rumoredGames = Array.isArray(data.items) ? data.items : [];
    } catch {
      rumoredGames = [];
    } finally {
      rumoredLoading = false;
      rumoredTabCountEl.textContent = String(rumoredGames.length);
      renderRumoredList();
    }
  }

  async function loadAwards(silent = false) {
    if (!silent) {
      awardsLoading = true;
      renderAwards();
    }
    try {
      const resp = await fetch('/api/awards');
      const data = await resp.json();
      awardsCategories = Array.isArray(data.categories) ? data.categories : [];
    } catch {
      if (!silent) awardsCategories = [];
    } finally {
      awardsLoading = false;
      renderAwards();
      renderResults();
    }
  }

  // Metacritic Live Search
  let searchTimer = null;
  let searchAbort = null;

  function closeSearchDropdown() {
    searchDropdown.classList.add('hidden');
    searchDropdown.innerHTML = '';
  }

  async function runMetacriticSearch(query) {
    if (searchAbort) searchAbort.abort();
    searchAbort = new AbortController();

    searchDropdown.classList.remove('hidden');
    searchDropdown.innerHTML = '<div class="search-status">Buscando en Metacritic...</div>';

    try {
      const resp = await fetch(`/api/metacritic/search?q=${encodeURIComponent(query)}`, {
        signal: searchAbort.signal
      });
      const data = await resp.json();
      const items = Array.isArray(data.items) ? data.items : [];

      searchDropdown.innerHTML = '';

      if (items.length === 0) {
        searchDropdown.innerHTML = '<div class="search-status">Sin resultados. Enter para agregar texto.</div>';
        return;
      }

      items.forEach((game) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'search-item';

        if (game.image) {
          const img = document.createElement('img');
          img.className = 'search-thumb';
          img.src = game.image;
          img.alt = '';
          btn.appendChild(img);
        }

        const label = document.createElement('div');
        label.style.display = 'flex';
        label.style.flexDirection = 'column';
        label.style.gap = '2px';
        label.style.minWidth = '0';

        const title = document.createElement('span');
        title.style.fontSize = '0.8rem';
        title.style.fontWeight = '500';
        title.textContent = game.title;

        const meta = document.createElement('span');
        meta.style.fontSize = '0.68rem';
        meta.style.color = 'rgba(246,243,235,0.48)';
        meta.textContent = game.releaseDate || 'TBA';

        label.append(title, meta);
        btn.appendChild(label);

        btn.addEventListener('mousedown', (e) => {
          e.preventDefault();
          addGameToRoom(game);
          cardInput.value = '';
          closeSearchDropdown();
          setActiveTab('pool');
          showToast('Ya está en la lista para todos.', { title: 'Tarjeta agregada', tone: 'success', sub: game.title });
        });

        searchDropdown.appendChild(btn);
      });
    } catch (err) {
      if (err.name === 'AbortError') return;
      searchDropdown.innerHTML = '<div class="search-status">Error consultando Metacritic.</div>';
    }
  }

  cardInput.addEventListener('input', () => {
    const q = cardInput.value.trim();
    if (searchTimer) clearTimeout(searchTimer);
    if (q.length < 2) {
      closeSearchDropdown();
      return;
    }
    searchTimer = setTimeout(() => runMetacriticSearch(q), 260);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrap')) closeSearchDropdown();
  });

  // Sidebar Tabs
  function setActiveTab(tab) {
    activeTab = tab;
    tabBtns.forEach((btn) => {
      const isMatch = btn.dataset.tab === tab;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });
    rumoredListEl.classList.toggle('hidden', tab !== 'rumored');
    poolListEl.classList.toggle('hidden', tab !== 'pool');
  }

  tabBtns.forEach((btn) => btn.addEventListener('click', () => setActiveTab(btn.dataset.tab)));

  // Socket sync
  socket.on('connect', () => {
    statusDot.classList.remove('offline');
    socket.emit('room:join', { roomId });
  });

  socket.on('disconnect', () => {
    statusDot.classList.add('offline');
    clearAllRemoteCursors();
  });

  socket.on('user:self', (user) => {
    selfUser = { ...selfUser, ...user };
    renderAuthUI();
    applyTheme(effectiveTheme());
  });

  const ANNOUNCE_VISIBLE_MS = 9000;
  const announceQueue = [];
  let announceTimer = null;
  let announceShowing = false;

  function playAnnounceSound() {
    if (!chatSoundOn) return;
    const ctx = getChatAudioCtx();
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    [[523.25, 0, 0.2], [659.25, 0.11, 0.2], [783.99, 0.22, 0.2], [1046.5, 0.33, 0.6]].forEach(([freq, delay, length]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.exponentialRampToValueAtTime(0.14, t + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + delay);
      osc.stop(t + delay + length + 0.05);
    });
  }

  function describeMyPick(categoryId, winnerId, category) {
    if (!isMember()) return null;
    const myVote = state.votes && state.votes[categoryId] ? state.votes[categoryId][selfUser.voterId] : null;
    if (!myVote) return { tone: 'none', text: 'No votaste en esta categoría' };
    if (myVote.nomineeId === winnerId) return { tone: 'good', text: '✅ ¡Acertaste! +1 punto' };
    const mine = category && (category.nominees || []).find((n) => n.id === myVote.nomineeId);
    return { tone: 'bad', text: `❌ Votaste por ${mine ? mine.name : 'otro nominado'}` };
  }

  function showNextAnnouncement() {
    const a = announceQueue.shift();
    if (!a) {
      announceShowing = false;
      return;
    }
    announceShowing = true;
    const category = awardsCategories.find((c) => c.id === a.categoryId) || null;
    const nominee = category ? (category.nominees || []).find((n) => n.id === a.nomineeId) : null;
    awardAnnounceCategory.textContent = (category && category.name) || a.categoryName || '';
    awardAnnounceName.textContent = (nominee && nominee.name) || a.nomineeName || '';
    awardAnnounceSub.textContent = (nominee && nominee.subtitle) || a.nomineeSubtitle || '';
    const image = nominee && nominee.image;
    awardAnnounceMedia.classList.toggle('no-image', !image);
    if (image) awardAnnounceImg.src = image;
    else awardAnnounceImg.removeAttribute('src');

    const pick = describeMyPick(a.categoryId, a.nomineeId, category);
    awardAnnounceResult.classList.toggle('hidden', !pick);
    awardAnnounceResult.textContent = pick ? pick.text : '';
    awardAnnounceResult.dataset.tone = pick ? pick.tone : '';

    awardAnnounce.classList.remove('show');
    void awardAnnounce.offsetWidth;
    awardAnnounce.classList.add('show');
    awardAnnounce.setAttribute('aria-hidden', 'false');
    playAnnounceSound();
    clearTimeout(announceTimer);
    announceTimer = setTimeout(hideAnnouncement, ANNOUNCE_VISIBLE_MS);
  }

  function hideAnnouncement() {
    clearTimeout(announceTimer);
    awardAnnounce.classList.remove('show');
    awardAnnounce.setAttribute('aria-hidden', 'true');
    announceTimer = setTimeout(showNextAnnouncement, 450);
  }

  socket.on('award:announced', (announcement) => {
    if (!announcement || typeof announcement.categoryId !== 'string') return;
    announceQueue.push(announcement);
    if (!announceShowing) showNextAnnouncement();
  });

  awardAnnounceClose.addEventListener('click', (e) => {
    e.stopPropagation();
    hideAnnouncement();
  });

  awardAnnounce.addEventListener('click', () => {
    hideAnnouncement();
    setActiveView('awards');
  });

  socket.on('toast', ({ message, title, tone } = {}) => {
    if (message) showToast(message, { title: title || 'Aviso', tone: tone || 'info' });
  });

  socket.on('room:state', (nextState) => {
    if (nextState.live) noteServerTime(nextState.live.serverNow);
    state = {
      ...nextState,
      votes: nextState.votes || {},
      voteHistory: Array.isArray(nextState.voteHistory) ? nextState.voteHistory : [],
      winners: nextState.winners || {},
      announcements: nextState.announcements || {},
      votingLocked: Boolean(nextState.votingLocked),
      votingFinal: Boolean(nextState.votingFinal),
      chat: Array.isArray(nextState.chat) ? nextState.chat : [],
      gifsEnabled: Boolean(nextState.gifsEnabled),
      boardLocked: Boolean(nextState.boardLocked),
      showStart: Number(nextState.showStart) || null,
      theme: nextState.theme || { ...THEME_PRESETS.tga },
      live: nextState.live ? { ...nextState.live, receivedAt: Date.now() } : state.live
    };
    applyTheme(effectiveTheme());
    renderLiveUI();
    renderChat();
    applyLivePlaybackState(true);
    if (selectedPayload && selectedPayload.kind === 'card') {
      const stillInPool = state.pool.some((c) => c.id === selectedPayload.cardId);
      if (!stillInPool) selectedPayload = null;
    }
    render();
  });

  socket.on('room:theme', ({ theme } = {}) => {
    if (!theme) return;
    state.theme = theme;
    applyTheme(effectiveTheme());
  });

  socket.on('user:theme', ({ theme } = {}) => {
    if (!theme) return;
    selfUser.theme = theme;
    applyTheme(effectiveTheme());
  });

  socket.on('room:live', ({ live, quiet } = {}) => {
    if (!live) return;
    noteServerTime(live.serverNow);
    if (live.videoId !== state.live.videoId) {
      streamTarget = null;
      streamCooldown = STREAM_BASE_COOLDOWN;
    }
    state.live = { ...live, receivedAt: Date.now() };
    renderLiveUI();
    applyLivePlaybackState(!quiet);
  });

  // Discord-style floating emoji reactions
  const MAX_FLOATING_REACTIONS = 40;
  function spawnFloatingReaction({ emoji, name, color, x }) {
    if (!reactionLayer || !emoji) return;
    while (reactionLayer.childElementCount >= MAX_FLOATING_REACTIONS) {
      reactionLayer.firstElementChild.remove();
    }

    const el = document.createElement('div');
    el.className = 'floating-reaction';
    const leftPct = typeof x === 'number' ? Math.max(6, Math.min(92, x * 100)) : 20 + Math.random() * 60;
    el.style.left = `${leftPct.toFixed(1)}%`;
    el.style.setProperty('--drift-mid', `${Math.round((Math.random() - 0.5) * 44)}px`);
    el.style.setProperty('--drift-end', `${Math.round((Math.random() - 0.5) * 80)}px`);
    el.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 26)}deg`);

    if (emoji.startsWith('img:')) {
      const key = emoji.slice(4).replace(/[^a-z0-9-]/gi, '');
      const img = document.createElement('img');
      img.className = 'floating-reaction-img';
      img.src = `/assets/emojis/${key}.png`;
      img.alt = '';
      el.appendChild(img);
    } else {
      const emojiEl = document.createElement('span');
      emojiEl.className = 'floating-reaction-emoji';
      emojiEl.textContent = emoji;
      el.appendChild(emojiEl);
    }

    if (name) {
      const authorEl = document.createElement('span');
      authorEl.className = 'floating-reaction-author';
      authorEl.style.background = color || '#f3d98b';
      authorEl.textContent = name;
      el.appendChild(authorEl);
    }

    el.addEventListener('animationend', () => el.remove(), { once: true });
    reactionLayer.appendChild(el);
  }

  socket.on('reaction:burst', spawnFloatingReaction);

  reactBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const emoji = btn.dataset.emoji;
      if (!emoji) return;
      emitAction('reaction:send', { emoji });
    });
  });

  let awardsRenderTimer = null;
  function scheduleRenderAwards() {
    if (awardsRenderTimer) return;
    awardsRenderTimer = setTimeout(() => {
      awardsRenderTimer = null;
      renderAwards();
    }, 100);
  }

  socket.on('room:votes', ({ votes, voteHistory, winners, votingLocked, votingFinal, votingDeadline, ...results }) => {
    if (typeof results.resultsPublished === 'boolean') {
      state.resultsPublished = results.resultsPublished;
      state.winnersCount = results.winnersCount;
      state.categoriesCount = results.categoriesCount;
      state.correctCards = results.correctCards;
      state.standings = results.standings;
      state.liveStandings = results.liveStandings;
    }
    state.votes = votes || {};
    if (Array.isArray(voteHistory)) state.voteHistory = voteHistory;
    if (winners && typeof winners === 'object') state.winners = winners;
    if (results.announcements && typeof results.announcements === 'object') state.announcements = results.announcements;
    if (typeof votingLocked === 'boolean') state.votingLocked = votingLocked;
    if (typeof votingFinal === 'boolean') state.votingFinal = votingFinal;
    renderResults();
    if (votingDeadline) state.votingDeadline = votingDeadline;
    scheduleRenderAwards();
  });

  socket.on('room:presence', ({ users, participants }) => {
    state.users = users;
    state.participants = participants || [];
    renderPresence();
    state.participants.forEach((p) => {
      const entry = remoteCursors.get(p.id);
      if (entry) entry.labelEl.textContent = p.name;
    });
  });

  // Live Remote Cursors (batched + capped to 30 DOM nodes for 1000+ users)
  const MAX_CLIENT_CURSORS = 30;
  function upsertRemoteCursor({ id, name, color, x, y }) {
    if (!id || id === selfUser.id) return;

    let entry = remoteCursors.get(id);
    if (!entry) {
      if (remoteCursors.size >= MAX_CLIENT_CURSORS) {
        const oldestId = remoteCursors.keys().next().value;
        removeRemoteCursor(oldestId);
      }
      const el = document.createElement('div');
      el.className = 'remote-cursor';
      el.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M4 3L19 10.5L11.8 12.6L9.2 19.8L4 3Z" fill="${color}" stroke="#050507" stroke-width="1.6" stroke-linejoin="round"/>
        </svg>
        <span class="remote-cursor-label"></span>
      `;
      const labelEl = el.querySelector('.remote-cursor-label');
      labelEl.textContent = name;
      labelEl.style.background = color;
      cursorLayer.appendChild(el);
      entry = { el, labelEl, hideTimer: null };
      remoteCursors.set(id, entry);
    }

    entry.labelEl.textContent = name;
    entry.el.style.opacity = '1';
    entry.el.style.transform = `translate3d(${x * appRoot.clientWidth}px, ${y * appRoot.clientHeight}px, 0)`;

    if (entry.hideTimer) clearTimeout(entry.hideTimer);
    entry.hideTimer = setTimeout(() => {
      entry.el.style.opacity = '0.3';
    }, 8000);
  }

  function removeRemoteCursor(id) {
    const entry = remoteCursors.get(id);
    if (!entry) return;
    if (entry.hideTimer) clearTimeout(entry.hideTimer);
    entry.el.remove();
    remoteCursors.delete(id);
  }

  function clearAllRemoteCursors() {
    for (const id of [...remoteCursors.keys()]) removeRemoteCursor(id);
  }

  socket.on('cursor:update', upsertRemoteCursor);
  socket.on('cursors:batch', ({ cursors } = {}) => {
    if (!Array.isArray(cursors)) return;
    for (const c of cursors) upsertRemoteCursor(c);
  });
  socket.on('cursor:remove', ({ id }) => removeRemoteCursor(id));

  let lastCursorEmit = 0;
  function sendCursorCoords(clientX, clientY) {
    const now = performance.now();
    if (now - lastCursorEmit < 65) return;
    lastCursorEmit = now;

    const rect = appRoot.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;

    socket.emit('cursor:move', { x, y });
  }

  window.addEventListener('pointermove', (e) => sendCursorCoords(e.clientX, e.clientY), { passive: true });
  window.addEventListener('dragover', (e) => {
    if (e.clientX || e.clientY) sendCursorCoords(e.clientX, e.clientY);
  }, { passive: true });
  document.addEventListener('mouseleave', () => socket.emit('cursor:leave'));

  toggleLockBtn.addEventListener('click', () => {
    emitAction('awards:toggleLock');
  });

  // Editable Design / Theme Modal
  let editingPreset = 'tga';

  function syncThemeModalFields(t) {
    editingPreset = THEME_PRESETS[t.preset] ? t.preset : 'tga';
    presetCards.forEach((btn) => btn.classList.toggle('active', btn.dataset.preset === editingPreset));
    themeEyebrowInput.value = t.eyebrow || THEME_PRESETS[editingPreset].eyebrow;
    themeBgInput.value = t.bg || THEME_PRESETS[editingPreset].bg;
    themeAccentInput.value = t.accent || THEME_PRESETS[editingPreset].accent;
    themeAccent2Input.value = t.accent2 || THEME_PRESETS[editingPreset].accent2;
  }

  function readThemeModalFields() {
    return {
      preset: editingPreset,
      eyebrow: themeEyebrowInput.value.trim() || THEME_PRESETS[editingPreset].eyebrow,
      bg: themeBgInput.value,
      accent: themeAccentInput.value,
      accent2: themeAccent2Input.value
    };
  }

  openThemeBtn.addEventListener('click', () => {
    syncThemeModalFields(effectiveTheme());
    themeModal.classList.remove('hidden');
  });

  function closeThemeModal(revert = true) {
    themeModal.classList.add('hidden');
    if (revert) applyTheme(effectiveTheme());
  }

  cancelThemeBtn.addEventListener('click', () => closeThemeModal(true));
  themeModal.addEventListener('click', (e) => {
    if (e.target === themeModal) closeThemeModal(true);
  });

  presetCards.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = THEME_PRESETS[btn.dataset.preset] || THEME_PRESETS.tga;
      syncThemeModalFields(preset);
      applyTheme(preset); // instant live preview
    });
  });

  [themeEyebrowInput, themeBgInput, themeAccentInput, themeAccent2Input].forEach((input) => {
    input.addEventListener('input', () => applyTheme(readThemeModalFields()));
  });

  themeModalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const nextTheme = readThemeModalFields();
    if (isMember()) {
      selfUser.theme = nextTheme;
      socket.emit('user:theme', { theme: nextTheme });
    } else {
      sessionTheme = nextTheme;
    }
    applyTheme(nextTheme);
    closeThemeModal(false);
    showToast(isMember() ? 'Solo tú lo ves y queda guardado en tu cuenta.' : 'Entra con Discord para guardarlo en tu cuenta.', { title: 'Diseño aplicado', tone: 'success' });
  });

  // --- Personal GTA VI Radio (YouTube ryTcdiKr-Zk in loop) ---
  const GTA_YT_VIDEO_ID = 'ryTcdiKr-Zk';

  function updateRadioVisuals() {
    radioPlayBtn.textContent = radioPlaying ? '⏸' : '▶';
    radioEq.classList.toggle('playing', radioPlaying);
    if (radioStatusText) {
      radioStatusText.textContent = radioPlaying ? 'Sonando en bucle' : 'En bucle · Personal';
    }
  }

  function initYouTubePlayer() {
    if (ytPlayer || typeof window.YT === 'undefined' || !window.YT.Player) return;
    ytPlayer = new window.YT.Player('ytRadioPlayer', {
      height: '1',
      width: '1',
      videoId: GTA_YT_VIDEO_ID,
      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        loop: 1,
        playlist: GTA_YT_VIDEO_ID,
        modestbranding: 1,
        playsinline: 1
      },
      events: {
        onReady: (e) => {
          ytReady = true;
          e.target.setVolume(Number(radioVolume.value || 45));
          if (ytWantPlay) {
            e.target.playVideo();
          }
        },
        onStateChange: (e) => {
          if (e.data === window.YT.PlayerState.PLAYING) {
            radioPlaying = true;
            updateRadioVisuals();
          } else if (e.data === window.YT.PlayerState.PAUSED) {
            radioPlaying = false;
            updateRadioVisuals();
          } else if (e.data === window.YT.PlayerState.ENDED) {
            e.target.playVideo();
          }
        }
      }
    });
  }

  window.onYouTubeIframeAPIReady = () => {
    initYouTubePlayer();
    if (activeView === 'live') initLivePlayer();
  };
  if (typeof window.YT !== 'undefined' && window.YT.Player) {
    initYouTubePlayer();
    if (activeView === 'live') initLivePlayer();
  }

  // --- Owner-Controlled Synchronized Live Watch Party ---
  const LIVE_VOL_KEY = 'tga2026_live_vol';
  try {
    const savedVol = localStorage.getItem(LIVE_VOL_KEY);
    if (savedVol !== null) liveVolume.value = savedVol;
  } catch {
    // ignore
  }

  function isLiveOwner() {
    return Boolean(selfUser.voterId && selfUser.canControlLive);
  }

  function isLiveController() {
    return isLiveOwner() && Boolean(state.live && state.live.controllerId === selfUser.voterId);
  }

  let serverSkewMs = 0;
  function noteServerTime(serverNow) {
    if (Number.isFinite(serverNow)) serverSkewMs = serverNow - Date.now();
  }
  function serverNowMs() {
    return Date.now() + serverSkewMs;
  }

  function getExpectedLiveTime() {
    const l = state.live;
    if (!l) return 0;
    const base = Math.max(0, Number(l.currentTime) || 0);
    if (!l.playing) return base;
    const elapsed = Math.max(0, (Date.now() - (l.receivedAt || Date.now())) / 1000);
    return base + elapsed;
  }

  function formatSeconds(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    const mm = String(m).padStart(2, '0');
    const ss = String(r).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function initLivePlayer() {
    if (livePlayer || typeof window.YT === 'undefined' || !window.YT.Player) return;
    const videoId = (state.live && state.live.videoId) || '_e0oJSfmIFU';
    liveLoadedVideoId = videoId;

    livePlayer = new window.YT.Player('ytLivePlayer', {
      videoId,
      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        modestbranding: 1,
        rel: 0,
        playsinline: 1
      },
      events: {
        onReady: (e) => {
          liveReady = true;
          e.target.setVolume(Number(liveVolume.value || 65));
          if (liveMuted) e.target.mute();
          applyLivePlaybackState(true);
        }
      }
    });
  }

  function isLivePlayerPlaying() {
    if (!liveReady || !livePlayer || typeof livePlayer.getPlayerState !== 'function') return false;
    const s = livePlayer.getPlayerState();
    return s === window.YT.PlayerState.PLAYING || s === window.YT.PlayerState.BUFFERING;
  }

  function isLivePlayerStalled() {
    if (!state.live || !state.live.playing || !liveReady || !livePlayer || typeof livePlayer.getPlayerState !== 'function') return false;
    const s = livePlayer.getPlayerState();
    return s !== window.YT.PlayerState.PLAYING && s !== window.YT.PlayerState.BUFFERING && s !== window.YT.PlayerState.ENDED;
  }

  function setLiveAutoMuted(on) {
    liveAutoMuted = on;
    liveUnmuteBtn.classList.toggle('hidden', !on);
    liveMuteBtn.textContent = on || liveMuted ? '🔇' : '🔊';
  }

  function restoreLiveSound() {
    if (!liveAutoMuted || !liveReady || !livePlayer) return;
    setLiveAutoMuted(false);
    if (liveMuted) return;
    livePlayer.unMute();
    livePlayer.setVolume(Number(liveVolume.value || 65));
  }

  function resumeLiveLocally() {
    if (!liveReady || !livePlayer) return;
    restoreLiveSound();
    applyLivePlaybackState(true);
    livePlayer.playVideo();
    liveResumeAttempts = 0;
    lastLiveResumeAt = Date.now();
  }

  function recoverLivePlayback() {
    if (!isLivePlayerStalled()) {
      liveResumeAttempts = 0;
      return;
    }
    const now = Date.now();
    if (now - lastLiveResumeAt < 2500) return;
    lastLiveResumeAt = now;
    liveResumeAttempts++;
    if (liveResumeAttempts >= 2 && !liveAutoMuted && !livePlayer.isMuted()) {
      livePlayer.mute();
      setLiveAutoMuted(true);
    }
    livePlayer.playVideo();
  }

  function onLiveUserGesture(e) {
    if (e && e.target instanceof Node && liveMuteBtn.contains(e.target)) return;
    if (!liveReady || !livePlayer || (activeView !== 'live' && !livePipActive)) return;
    restoreLiveSound();
    if (isLivePlayerStalled()) livePlayer.playVideo();
  }

  window.addEventListener('pointerdown', onLiveUserGesture, { capture: true, passive: true });
  window.addEventListener('keydown', onLiveUserGesture, { capture: true });

  liveUnmuteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    liveMuted = false;
    resumeLiveLocally();
  });

  function setLivePip(on) {
    livePipActive = on;
    liveView.classList.toggle('is-pip', on);
  }

  function closeLivePip() {
    if (!livePipActive) return;
    if (liveReady && livePlayer && typeof livePlayer.pauseVideo === 'function') livePlayer.pauseVideo();
    setLivePip(false);
    liveView.classList.add('hidden');
  }

  livePipOpenBtn.addEventListener('click', () => setActiveView('live'));
  livePipCloseBtn.addEventListener('click', closeLivePip);
  livePlayerShell.addEventListener('click', () => {
    if (livePipActive) setActiveView('live');
  });

  function isLiveStreamLoaded() {
    if (!livePlayer) return false;
    try {
      const data = typeof livePlayer.getVideoData === 'function' ? livePlayer.getVideoData() : null;
      if (data && data.isLive) return true;
      const dur = typeof livePlayer.getDuration === 'function' ? livePlayer.getDuration() || 0 : 0;
      const cur = typeof livePlayer.getCurrentTime === 'function' ? livePlayer.getCurrentTime() || 0 : 0;
      return dur === 0 && cur > 0;
    } catch {
      return false;
    }
  }

  function applyLivePlaybackState(forceSeek = false) {
    if (!liveReady || !livePlayer || (activeView !== 'live' && !livePipActive)) return;
    const l = state.live;
    if (!l) return;

    if (l.videoId && l.videoId !== liveLoadedVideoId) {
      liveLoadedVideoId = l.videoId;
      livePlayer.loadVideoById({ videoId: l.videoId, startSeconds: getExpectedLiveTime() });
      if (!l.playing) {
        setTimeout(() => {
          if (livePlayer && !state.live.playing) livePlayer.pauseVideo();
        }, 350);
      }
      return;
    }

    if (!isLiveStreamLoaded()) {
      const expected = getExpectedLiveTime();
      const actual = typeof livePlayer.getCurrentTime === 'function' ? livePlayer.getCurrentTime() : 0;
      const drift = Math.abs(actual - expected);

      if (forceSeek || drift > 1.6) {
        livePlayer.seekTo(expected, true);
      }
    }

    const pState = typeof livePlayer.getPlayerState === 'function' ? livePlayer.getPlayerState() : -1;
    if (l.playing) {
      if (pState !== window.YT.PlayerState.PLAYING && pState !== window.YT.PlayerState.BUFFERING) {
        livePlayer.playVideo();
      }
    } else if (pState === window.YT.PlayerState.PLAYING || pState === window.YT.PlayerState.BUFFERING) {
      livePlayer.pauseVideo();
    }
  }

  function renderLiveUI() {
    const l = state.live || {};
    const owner = isLiveOwner();

    liveNavDot.classList.toggle('on-air', Boolean(l.playing));
    liveStatusPill.classList.toggle('on-air', Boolean(l.playing));
    liveStatusLabel.textContent = l.playing ? 'EN VIVO' : 'PAUSADO';
    livePipBar.classList.toggle('on-air', Boolean(l.playing));
    livePipLabel.textContent = l.playing ? 'EN VIVO' : 'PAUSADO';

    liveOwnerControls.classList.toggle('hidden', !owner);
    liveViewerControls.classList.toggle('hidden', owner);
    liveUrlForm.classList.toggle('hidden', !owner);
    liveTimeline.disabled = !owner;

    renderLivePlayBtn();

    const last = l.controllerName ? ` · último cambio: ${l.controllerName}` : '';
    liveOwnerText.textContent = owner ? `★ Controlas el Live${last}` : `Controlado por el anfitrión${last}`;
  }

  // Owner controls
  function renderLivePlayBtn() {
    const stalled = isLivePlayerStalled();
    livePlayBtn.textContent = state.live && state.live.playing && !stalled ? '⏸' : '▶';
    livePlayBtn.title = stalled ? 'Reanudar en tu pantalla (sigue en reproducción para todos)' : 'Reproducir / Pausar para todos';
  }

  livePlayBtn.addEventListener('click', () => {
    if (!isLiveOwner()) return;
    if (isLivePlayerStalled()) {
      resumeLiveLocally();
      return;
    }
    const cur = liveReady && livePlayer ? livePlayer.getCurrentTime() : getExpectedLiveTime();
    emitAction('live:control', {
      action: state.live.playing ? 'pause' : 'play',
      time: cur
    });
  });

  liveBack10Btn.addEventListener('click', () => {
    if (!isLiveOwner()) return;
    const cur = liveReady && livePlayer ? livePlayer.getCurrentTime() : getExpectedLiveTime();
    emitAction('live:control', { action: 'seek', time: Math.max(0, cur - 10) });
  });

  liveFwd10Btn.addEventListener('click', () => {
    if (!isLiveOwner()) return;
    const cur = liveReady && livePlayer ? livePlayer.getCurrentTime() : getExpectedLiveTime();
    emitAction('live:control', { action: 'seek', time: cur + 10 });
  });

  function requestGoLive() {
    if (!isLiveOwner() || !isLiveStreamLoaded()) return;
    emitAction('live:control', { action: 'goLive' });
  }

  liveGoLiveBtn.addEventListener('click', requestGoLive);
  liveTimeReadout.addEventListener('click', () => {
    if (liveTimeReadout.classList.contains('is-clickable')) requestGoLive();
  });

  liveTimeline.addEventListener('input', () => {
    if (!isLiveOwner()) return;
    liveSeeking = true;
    const dur = liveReady && livePlayer ? livePlayer.getDuration() || 0 : 0;
    liveTimeReadout.textContent = `${formatSeconds(liveTimeline.value)} / ${formatSeconds(dur)}`;
  });

  liveTimeline.addEventListener('change', () => {
    if (!isLiveOwner()) return;
    liveSeeking = false;
    emitAction('live:control', { action: 'seek', time: Number(liveTimeline.value) || 0 });
  });

  liveUrlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!isLiveOwner()) return;
    const url = liveUrlInput.value.trim();
    if (!url) return;
    emitAction('live:control', { action: 'setVideo', videoUrl: url });
    liveUrlInput.value = '';
    showToast('Todos ven el nuevo stream.', { title: 'Live actualizado', tone: 'success' });
  });

  // Live stream sync (everyone aligned to the most-delayed healthy viewer)
  let streamTarget = null;
  let lastStreamSeekAt = 0;
  let lastStreamReportAt = 0;
  const STREAM_TOLERANCE = 1.2;
  const STREAM_BASE_COOLDOWN = 6000;
  let streamCooldown = STREAM_BASE_COOLDOWN;
  let streamResidualCheckAt = 0;

  socket.on('live:target', ({ offset, videoId, serverNow } = {}) => {
    if (!Number.isFinite(offset) || typeof videoId !== 'string') return;
    noteServerTime(serverNow);
    streamTarget = { offset, videoId };
  });

  function seekToLiveEdge() {
    if (!liveReady || !livePlayer || typeof livePlayer.getDuration !== 'function') return;
    const edge = livePlayer.getDuration() || 0;
    if (edge > 0) livePlayer.seekTo(edge, true);
    livePlayer.playVideo();
    streamTarget = null;
    streamCooldown = STREAM_BASE_COOLDOWN;
    streamResidualCheckAt = 0;
    lastStreamSeekAt = Date.now();
  }

  socket.on('live:goLive', ({ videoId, by, serverNow } = {}) => {
    noteServerTime(serverNow);
    if (videoId !== state.live.videoId) return;
    if (activeView === 'live' || livePipActive) seekToLiveEdge();
    if (activeView === 'live') {
      showToast('Todos están viendo el momento actual del directo.', { title: 'En directo', tone: 'success', sub: by ? `Por ${by}` : '' });
    }
  });

  function seekStreamToTarget() {
    if (!streamTarget || !livePlayer || streamTarget.videoId !== state.live.videoId) return false;
    livePlayer.seekTo(streamTarget.offset + serverNowMs() / 1000, true);
    lastStreamSeekAt = Date.now();
    streamResidualCheckAt = Date.now() + 3500;
    return true;
  }

  function tickStreamSync(cur) {
    const playing = typeof livePlayer.getPlayerState === 'function' && livePlayer.getPlayerState() === window.YT.PlayerState.PLAYING;
    if (!playing) return;
    const now = Date.now();
    const offset = cur - serverNowMs() / 1000;

    if (now - lastStreamSeekAt > 4000 && now - lastStreamReportAt >= 2000) {
      socket.emit('live:report', { offset, videoId: state.live.videoId });
      lastStreamReportAt = now;
    }

    if (!streamTarget || streamTarget.videoId !== state.live.videoId) return;
    const drift = offset - streamTarget.offset;

    if (Math.abs(drift) <= STREAM_TOLERANCE) {
      streamCooldown = STREAM_BASE_COOLDOWN;
      streamResidualCheckAt = 0;
      return;
    }

    if (streamResidualCheckAt && now >= streamResidualCheckAt) {
      streamResidualCheckAt = 0;
      streamCooldown = Math.min(60000, streamCooldown * 2);
    }

    if (now - lastStreamSeekAt > streamCooldown) seekStreamToTarget();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    streamCooldown = STREAM_BASE_COOLDOWN;
    lastStreamSeekAt = 0;
  });

  // Viewer manual resync (also unlocks browser autoplay audio)
  liveSyncBtn.addEventListener('click', () => {
    if (!livePlayer) initLivePlayer();
    applyLivePlaybackState(true);
    if (isLiveStreamLoaded()) {
      streamCooldown = STREAM_BASE_COOLDOWN;
      seekStreamToTarget();
    }
    showToast('Estás viendo el mismo momento que los demás.', { title: 'Live sincronizado', tone: 'success' });
  });

  // Personal volume, mute & fullscreen (never synced)
  liveVolume.addEventListener('input', () => {
    const vol = Number(liveVolume.value || 65);
    try { localStorage.setItem(LIVE_VOL_KEY, String(vol)); } catch {}
    if (liveReady && livePlayer) {
      livePlayer.unMute();
      liveMuted = false;
      setLiveAutoMuted(false);
      liveMuteBtn.textContent = vol === 0 ? '🔇' : '🔊';
      livePlayer.setVolume(vol);
    }
  });

  liveMuteBtn.addEventListener('click', () => {
    if (liveAutoMuted) {
      liveMuted = false;
      restoreLiveSound();
      return;
    }
    liveMuted = !liveMuted;
    liveMuteBtn.textContent = liveMuted ? '🔇' : '🔊';
    if (liveReady && livePlayer) {
      if (liveMuted) livePlayer.mute();
      else livePlayer.unMute();
    }
  });

  function setLiveExpanded(expanded) {
    document.body.classList.toggle('live-expanded', expanded);
    liveFullscreenBtn.textContent = expanded ? '✕' : '⛶';
    liveFullscreenBtn.title = expanded ? 'Salir de pantalla completa (Esc)' : 'Expandir a toda la ventana (Esc para salir)';
    scrollChatToBottom();
  }

  liveFullscreenBtn.addEventListener('click', () => {
    setLiveExpanded(!document.body.classList.contains('live-expanded'));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('live-expanded')) setLiveExpanded(false);
  });

  // Live chat

  function formatChatTime(ts) {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function isChatNearBottom() {
    return liveChatList.scrollHeight - liveChatList.scrollTop - liveChatList.clientHeight < 80;
  }

  function scrollChatToBottom() {
    liveChatList.scrollTop = liveChatList.scrollHeight;
  }

  function buildChatMessage(msg) {
    const li = document.createElement('li');
    li.className = 'chat-msg';
    li.dataset.id = msg.id;
    if (msg.userId && msg.userId === selfUser.voterId) li.classList.add('mine');

    if (msg.avatarUrl) {
      const img = document.createElement('img');
      img.className = 'chat-avatar';
      img.src = msg.avatarUrl;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      li.appendChild(img);
    } else {
      const dot = document.createElement('span');
      dot.className = 'chat-avatar chat-avatar-dot';
      dot.style.background = msg.color || '#8b8f9c';
      li.appendChild(dot);
    }

    const body = document.createElement('div');
    body.className = 'chat-body';
    const meta = document.createElement('div');
    meta.className = 'chat-meta';
    const name = document.createElement('span');
    name.className = 'chat-name';
    name.style.color = msg.color || 'var(--gold-bright)';
    name.textContent = msg.name || 'Jugador';
    const time = document.createElement('span');
    time.className = 'chat-time';
    time.textContent = formatChatTime(msg.ts);
    meta.append(name, time);
    body.appendChild(meta);
    if (msg.text) {
      const text = document.createElement('p');
      text.className = 'chat-text';
      text.textContent = msg.text;
      body.appendChild(text);
    }
    if (msg.image) {
      const link = document.createElement('a');
      link.className = 'chat-image-link';
      link.href = msg.image;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const img = document.createElement('img');
      img.className = 'chat-image';
      img.src = msg.image;
      img.alt = msg.text || 'Imagen';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('load', () => {
        const distance = liveChatList.scrollHeight - liveChatList.scrollTop - liveChatList.clientHeight;
        if (distance - img.offsetHeight < 80) scrollChatToBottom();
      });
      link.appendChild(img);
      body.appendChild(link);
    }
    li.appendChild(body);

    if (isAdmin()) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'chat-delete';
      del.title = 'Borrar mensaje';
      del.textContent = '×';
      del.addEventListener('click', () => emitAction('chat:delete', { messageId: msg.id }));
      li.appendChild(del);
    }
    return li;
  }

  function updateChatCount() {
    const n = (state.chat || []).length;
    liveChatCount.textContent = n ? `${n} mensajes` : '';
  }

  function renderChat() {
    const messages = state.chat || [];
    const frag = document.createDocumentFragment();
    if (messages.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'chat-empty';
      empty.textContent = 'Todavía no hay mensajes. ¡Rompe el hielo!';
      frag.appendChild(empty);
    }
    for (const msg of messages.slice(-MAX_CHAT_DOM)) frag.appendChild(buildChatMessage(msg));
    liveChatList.replaceChildren(frag);
    updateChatCount();
    scrollChatToBottom();
    chatGifBtn.classList.toggle('hidden', !state.gifsEnabled);
    if (!state.gifsEnabled) chatGifPicker.classList.add('hidden');
  }

  socket.on('chat:message', (msg) => {
    if (!msg || !msg.id) return;
    const stick = isChatNearBottom() || msg.userId === selfUser.voterId;
    state.chat = [...(state.chat || []), msg].slice(-MAX_CHAT_DOM);
    const empty = liveChatList.querySelector('.chat-empty');
    if (empty) empty.remove();
    liveChatList.appendChild(buildChatMessage(msg));
    while (liveChatList.childElementCount > MAX_CHAT_DOM) liveChatList.firstElementChild.remove();
    updateChatCount();
    if (stick) scrollChatToBottom();
    if (msg.userId !== selfUser.voterId && (activeView !== 'live' || document.hidden)) playChatSound();
  });

  socket.on('chat:deleted', ({ id } = {}) => {
    state.chat = (state.chat || []).filter((m) => m.id !== id);
    const el = liveChatList.querySelector(`[data-id="${CSS.escape(String(id))}"]`);
    if (el) el.remove();
    updateChatCount();
  });

  const CHAT_SOUND_KEY = 'tga2026_chat_sound';
  let chatSoundOn = true;
  try {
    chatSoundOn = localStorage.getItem(CHAT_SOUND_KEY) !== '0';
  } catch {
    // ignore
  }
  let chatAudioCtx = null;
  let lastChatSoundAt = 0;

  function renderChatSoundBtn() {
    chatSoundBtn.textContent = chatSoundOn ? '🔔' : '🔕';
    chatSoundBtn.setAttribute('aria-pressed', String(chatSoundOn));
    chatSoundBtn.classList.toggle('off', !chatSoundOn);
  }

  function getChatAudioCtx() {
    if (chatAudioCtx) return chatAudioCtx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    chatAudioCtx = new AudioCtx();
    return chatAudioCtx;
  }

  function unlockChatAudio() {
    const ctx = getChatAudioCtx();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  window.addEventListener('pointerdown', unlockChatAudio, { passive: true });
  window.addEventListener('keydown', unlockChatAudio);

  function playChatSound() {
    if (!chatSoundOn) return;
    const now = Date.now();
    if (now - lastChatSoundAt < 1200) return;
    const ctx = getChatAudioCtx();
    if (!ctx || ctx.state !== 'running') return;
    lastChatSoundAt = now;
    const t = ctx.currentTime;
    [[880, 0], [1320, 0.09]].forEach(([freq, delay]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.exponentialRampToValueAtTime(0.16, t + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + delay);
      osc.stop(t + delay + 0.25);
    });
  }

  chatSoundBtn.addEventListener('click', () => {
    chatSoundOn = !chatSoundOn;
    try {
      localStorage.setItem(CHAT_SOUND_KEY, chatSoundOn ? '1' : '0');
    } catch {
      // ignore
    }
    renderChatSoundBtn();
    if (chatSoundOn) {
      lastChatSoundAt = 0;
      unlockChatAudio();
      setTimeout(playChatSound, 50);
    }
  });
  renderChatSoundBtn();

  const CHAT_EMOJIS = [
    '😂', '🤣', '😭', '😍', '🥵', '😎', '🤯', '😱',
    '🤔', '🙄', '😤', '😡', '🥶', '🤡', '💀', '👀',
    '🔥', '💯', '✨', '🎉', '🏆', '🥇', '🎮', '🕹️',
    '👏', '🙌', '👍', '👎', '🙏', '💪', '🤝', '🫡',
    '❤️', '💔', '💜', '🖤', '💸', '🌴', '🌅', '🚓',
    '🍿', '🍆', '🍑', '😈', '🐐', '🗿', '🤌', '😴'
  ];

  for (const emoji of CHAT_EMOJIS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chat-emoji';
    btn.textContent = emoji;
    btn.addEventListener('click', () => insertChatText(emoji));
    chatEmojiGrid.appendChild(btn);
  }

  function insertChatText(value) {
    const start = liveChatInput.selectionStart ?? liveChatInput.value.length;
    const end = liveChatInput.selectionEnd ?? liveChatInput.value.length;
    const next = liveChatInput.value.slice(0, start) + value + liveChatInput.value.slice(end);
    if (next.length > Number(liveChatInput.maxLength || 300)) return;
    liveChatInput.value = next;
    const caret = start + value.length;
    liveChatInput.focus();
    liveChatInput.setSelectionRange(caret, caret);
  }

  const EMOJI_SHORTCODES = Array.isArray(window.EMOJI_SHORTCODES) ? window.EMOJI_SHORTCODES : [];
  const EMOJI_BY_CODE = new Map(EMOJI_SHORTCODES);
  const MAX_EMOJI_SUGGESTIONS = 8;
  let emojiSuggestions = [];
  let emojiSuggestIndex = 0;
  let emojiSuggestRange = null;

  function findEmojiMatches(query) {
    const q = query.toLowerCase();
    const prefix = [];
    const partial = [];
    for (const entry of EMOJI_SHORTCODES) {
      if (entry[0].startsWith(q)) prefix.push(entry);
      else if (entry[0].includes(q)) partial.push(entry);
    }
    prefix.sort((a, b) => a[0].length - b[0].length);
    const seen = new Set();
    const out = [];
    for (const entry of [...prefix, ...partial]) {
      if (seen.has(entry[1])) continue;
      seen.add(entry[1]);
      out.push(entry);
      if (out.length >= MAX_EMOJI_SUGGESTIONS) break;
    }
    return out;
  }

  function hideEmojiSuggest() {
    emojiSuggestions = [];
    emojiSuggestRange = null;
    chatEmojiSuggest.classList.add('hidden');
    chatEmojiSuggest.replaceChildren();
  }

  function replaceChatRange(start, end, value) {
    const next = liveChatInput.value.slice(0, start) + value + liveChatInput.value.slice(end);
    if (next.length > Number(liveChatInput.maxLength || 300)) return false;
    liveChatInput.value = next;
    const caret = start + value.length;
    liveChatInput.setSelectionRange(caret, caret);
    return true;
  }

  function applyEmojiSuggestion(index) {
    const entry = emojiSuggestions[index];
    const range = emojiSuggestRange;
    hideEmojiSuggest();
    if (!entry || !range) return;
    const after = liveChatInput.value.charAt(range.end);
    replaceChatRange(range.start, range.end, after === ' ' ? entry[1] : `${entry[1]} `);
    liveChatInput.focus();
  }

  function renderEmojiSuggest() {
    const frag = document.createDocumentFragment();
    emojiSuggestions.forEach(([code, emoji], i) => {
      const li = document.createElement('li');
      li.className = 'chat-emoji-option';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === emojiSuggestIndex));
      li.classList.toggle('active', i === emojiSuggestIndex);
      const glyph = document.createElement('span');
      glyph.className = 'chat-emoji-option-glyph';
      glyph.textContent = emoji;
      const label = document.createElement('span');
      label.className = 'chat-emoji-option-code';
      label.textContent = `:${code}:`;
      li.append(glyph, label);
      li.addEventListener('mousedown', (e) => {
        e.preventDefault();
        applyEmojiSuggestion(i);
      });
      frag.appendChild(li);
    });
    chatEmojiSuggest.replaceChildren(frag);
    chatEmojiSuggest.classList.remove('hidden');
  }

  function updateEmojiSuggest() {
    const caret = liveChatInput.selectionStart;
    if (caret == null || caret !== liveChatInput.selectionEnd) return hideEmojiSuggest();
    const before = liveChatInput.value.slice(0, caret);

    const complete = before.match(/(?:^|[\s(])(:([a-z0-9_+-]{1,32}):)$/i);
    if (complete && EMOJI_BY_CODE.has(complete[2].toLowerCase())) {
      replaceChatRange(caret - complete[1].length, caret, EMOJI_BY_CODE.get(complete[2].toLowerCase()));
      return hideEmojiSuggest();
    }

    const partial = before.match(/(?:^|[\s(])(:([a-z0-9_+-]{2,32}))$/i);
    if (!partial) return hideEmojiSuggest();
    const matches = findEmojiMatches(partial[2]);
    if (!matches.length) return hideEmojiSuggest();
    chatEmojiPicker.classList.add('hidden');
    chatGifPicker.classList.add('hidden');
    chatEmojiBtn.classList.remove('active');
    chatGifBtn.classList.remove('active');
    emojiSuggestions = matches;
    emojiSuggestIndex = 0;
    emojiSuggestRange = { start: caret - partial[1].length, end: caret };
    renderEmojiSuggest();
  }

  liveChatInput.addEventListener('input', updateEmojiSuggest);
  liveChatInput.addEventListener('blur', hideEmojiSuggest);
  liveChatInput.addEventListener('keyup', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) updateEmojiSuggest();
  });

  liveChatInput.addEventListener('keydown', (e) => {
    if (!emojiSuggestions.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      emojiSuggestIndex = (emojiSuggestIndex + step + emojiSuggestions.length) % emojiSuggestions.length;
      renderEmojiSuggest();
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      applyEmojiSuggestion(emojiSuggestIndex);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      hideEmojiSuggest();
    }
  });

  function closeChatPickers() {
    hideEmojiSuggest();
    chatEmojiPicker.classList.add('hidden');
    chatGifPicker.classList.add('hidden');
    chatEmojiBtn.classList.remove('active');
    chatGifBtn.classList.remove('active');
  }

  function toggleChatPicker(picker, btn) {
    const open = picker.classList.contains('hidden');
    closeChatPickers();
    if (!open) return false;
    picker.classList.remove('hidden');
    btn.classList.add('active');
    return true;
  }

  chatEmojiBtn.addEventListener('click', () => toggleChatPicker(chatEmojiPicker, chatEmojiBtn));

  chatGifBtn.addEventListener('click', () => {
    if (!toggleChatPicker(chatGifPicker, chatGifBtn)) return;
    chatGifSearch.focus();
    if (!chatGifGrid.childElementCount) loadChatGifs('');
  });

  document.addEventListener('pointerdown', (e) => {
    if (!liveChatForm.contains(e.target)) closeChatPickers();
  });

  liveChatForm.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeChatPickers();
      liveChatInput.focus();
    }
  });

  let gifSearchTimer = null;
  let gifRequestSeq = 0;

  function setGifGridMessage(text) {
    const p = document.createElement('p');
    p.className = 'chat-gif-message';
    p.textContent = text;
    chatGifGrid.replaceChildren(p);
  }

  async function loadChatGifs(query) {
    const seq = ++gifRequestSeq;
    setGifGridMessage('Cargando...');
    try {
      const resp = await fetch(`/api/gifs?q=${encodeURIComponent(query)}`);
      const data = await resp.json().catch(() => ({}));
      if (seq !== gifRequestSeq) return;
      if (!resp.ok) throw new Error(data.error || 'No se pudieron cargar los GIFs');
      const gifs = Array.isArray(data.gifs) ? data.gifs : [];
      if (!gifs.length) {
        setGifGridMessage('Sin resultados.');
        return;
      }
      const frag = document.createDocumentFragment();
      for (const gif of gifs) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chat-gif';
        btn.title = gif.title || 'GIF';
        const img = document.createElement('img');
        img.src = gif.preview;
        img.alt = gif.title || 'GIF';
        img.loading = 'lazy';
        img.referrerPolicy = 'no-referrer';
        btn.appendChild(img);
        btn.addEventListener('click', () => sendChatMessage(gif.url));
        frag.appendChild(btn);
      }
      chatGifGrid.replaceChildren(frag);
      chatGifGrid.scrollTop = 0;
    } catch (err) {
      if (seq === gifRequestSeq) setGifGridMessage(err.message || 'No se pudieron cargar los GIFs');
    }
  }

  chatGifSearch.addEventListener('input', () => {
    clearTimeout(gifSearchTimer);
    gifSearchTimer = setTimeout(() => loadChatGifs(chatGifSearch.value.trim()), 350);
  });

  chatGifSearch.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    clearTimeout(gifSearchTimer);
    loadChatGifs(chatGifSearch.value.trim());
  });

  let pendingChatImage = null;
  let chatImageUploading = false;

  function setChatAttachment(url) {
    pendingChatImage = url;
    chatAttachmentImg.src = url || '';
    chatAttachment.classList.toggle('hidden', !url);
  }

  async function attachChatImage(extracted) {
    if (!extracted || chatImageUploading) return;
    chatImageUploading = true;
    try {
      const url = await uploadExtractedImage(extracted);
      if (url) {
        setChatAttachment(url);
        showToast('Pulsa Enviar para compartirla en el chat.', { title: 'Imagen lista', tone: 'success' });
        liveChatInput.focus();
      }
    } catch (err) {
      showToast(err.message || 'No se pudo subir la imagen', { title: 'Imagen', tone: 'error' });
    } finally {
      chatImageUploading = false;
    }
  }

  chatImageBtn.addEventListener('click', () => chatImageInput.click());
  chatAttachmentRemove.addEventListener('click', () => {
    setChatAttachment(null);
    liveChatInput.focus();
  });

  chatImageInput.addEventListener('change', async () => {
    const file = chatImageInput.files && chatImageInput.files[0];
    chatImageInput.value = '';
    if (file) await attachChatImage({ kind: 'file', file });
  });

  liveChatInput.addEventListener('paste', async (e) => {
    const extracted = extractImageFromTransfer(e.clipboardData || window.clipboardData);
    if (!extracted) return;
    e.preventDefault();
    await attachChatImage(extracted);
  });

  document.addEventListener('paste', async (e) => {
    if (activeView !== 'live' || !isMember() || e.target === liveChatInput) return;
    const target = e.target;
    const tag = target && target.tagName ? target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (target && target.isContentEditable)) return;
    const extracted = extractImageFromTransfer(e.clipboardData || window.clipboardData);
    if (!extracted) return;
    e.preventDefault();
    await attachChatImage(extracted);
  });

  liveChat.addEventListener('dragover', (e) => {
    if (!isMember() || draggingPayload) return;
    e.preventDefault();
  });

  liveChat.addEventListener('drop', async (e) => {
    if (!isMember() || draggingPayload) return;
    const extracted = extractImageFromTransfer(e.dataTransfer, { allowAnyHttpUrl: true });
    if (!extracted) return;
    e.preventDefault();
    await attachChatImage(extracted);
  });

  function sendChatMessage(image = null) {
    const text = liveChatInput.value.trim();
    const payloadImage = image || pendingChatImage;
    if (!text && !payloadImage) return;
    if (!emitAction('chat:send', payloadImage ? { text, image: payloadImage } : { text })) return;
    liveChatInput.value = '';
    if (!image || pendingChatImage === payloadImage) setChatAttachment(null);
    closeChatPickers();
    liveChatInput.focus();
  }

  liveChatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (chatImageUploading) return;
    sendChatMessage();
  });

  // Live UI clock + owner heartbeat + viewer drift correction
  let ownerHeartbeatTick = 0;
  setInterval(() => {
    if ((activeView !== 'live' && !livePipActive) || !liveReady || !livePlayer) return;
    recoverLivePlayback();
    if (isLiveOwner()) renderLivePlayBtn();
    const dur = typeof livePlayer.getDuration === 'function' ? livePlayer.getDuration() || 0 : 0;
    const cur = typeof livePlayer.getCurrentTime === 'function' ? livePlayer.getCurrentTime() || 0 : getExpectedLiveTime();

    const streaming = isLiveStreamLoaded();
    liveTimeline.classList.toggle('hidden', streaming);
    if (dur > 0 && !liveSeeking) {
      liveTimeline.max = String(Math.floor(dur));
      liveTimeline.value = String(Math.floor(cur));
    }
    liveTimeReadout.textContent = streaming ? '● En directo' : `${formatSeconds(cur)} / ${formatSeconds(dur)}`;
    const canGoLive = streaming && isLiveOwner();
    liveGoLiveBtn.classList.toggle('hidden', !canGoLive);
    liveTimeReadout.classList.toggle('is-clickable', canGoLive);
    liveTimeReadout.title = canGoLive ? 'Clic para llevar a todos al momento actual del directo' : '';

    if (streaming) {
      tickStreamSync(cur);
      return;
    }

    if (isLiveController() && state.live.playing && !isLivePlayerStalled()) {
      ownerHeartbeatTick++;
      if (ownerHeartbeatTick % 5 === 0) {
        emitAction('live:control', { action: 'sync', time: cur });
      }
    } else if (!isLiveController() && state.live.playing) {
      const expected = getExpectedLiveTime();
      if (Math.abs(cur - expected) > 2.2) {
        livePlayer.seekTo(expected, true);
      }
    }
  }, 1000);

  function playPersonalRadio() {
    ytWantPlay = true;
    if (!ytPlayer) initYouTubePlayer();
    if (ytReady && ytPlayer && typeof ytPlayer.playVideo === 'function') {
      ytPlayer.setVolume(Number(radioVolume.value || 45));
      ytPlayer.playVideo();
    } else {
      radioStatusText.textContent = 'Cargando...';
    }
  }

  function pausePersonalRadio() {
    ytWantPlay = false;
    radioPlaying = false;
    if (ytReady && ytPlayer && typeof ytPlayer.pauseVideo === 'function') {
      ytPlayer.pauseVideo();
    }
    updateRadioVisuals();
  }

  radioPlayBtn.addEventListener('click', () => {
    if (radioPlaying || ytWantPlay) pausePersonalRadio();
    else playPersonalRadio();
  });

  radioVolume.addEventListener('input', () => {
    const vol = Number(radioVolume.value || 45);
    if (ytReady && ytPlayer && typeof ytPlayer.setVolume === 'function') {
      ytPlayer.setVolume(vol);
    }
  });

  // Bingo logic
  function getBingoInfo() {
    const n = state.size;
    const lines = [];
    for (let r = 0; r < n; r++) {
      const row = [];
      for (let c = 0; c < n; c++) row.push(r * n + c);
      lines.push(row);
    }
    for (let c = 0; c < n; c++) {
      const col = [];
      for (let r = 0; r < n; r++) col.push(r * n + c);
      lines.push(col);
    }
    const d1 = [];
    const d2 = [];
    for (let i = 0; i < n; i++) {
      d1.push(i * n + i);
      d2.push(i * n + (n - 1 - i));
    }
    lines.push(d1, d2);

    const winningCells = new Set();
    let completedLines = 0;
    for (const line of lines) {
      if (line.every((idx) => state.board[idx] && state.board[idx].marked)) {
        completedLines++;
        line.forEach((idx) => winningCells.add(idx));
      }
    }
    return { completedLines, winningCells };
  }

  function renderPresence() {
    userCountEl.textContent = String(state.users || 1);
    const participants = state.participants || [];
    avatarDotsEl.innerHTML = '';
    participants.slice(0, 6).forEach((p) => {
      let dot;
      if (p.avatarUrl) {
        dot = document.createElement('img');
        dot.className = 'avatar-img';
        dot.src = p.avatarUrl;
        dot.alt = '';
        dot.referrerPolicy = 'no-referrer';
        dot.style.borderColor = p.color;
      } else {
        dot = document.createElement('span');
        dot.className = 'avatar-dot';
        dot.style.background = p.color;
      }
      dot.title = p.name;
      avatarDotsEl.appendChild(dot);
    });
    if (participants.length > 0) {
      statusPill.title = `En línea: ${participants.map((p) => p.name).join(', ')}`;
    }
  }

  function render() {
    if (document.activeElement !== boardTitleInput) {
      boardTitleInput.value = state.title || 'BINGO';
    }
    const eyebrowText = (state.theme && state.theme.eyebrow) || 'THE GAME AWARDS · 2026';
    document.title = `${state.title || 'BINGO'} · ${eyebrowText}`;
    renderPresence();

    if (document.activeElement !== sizeSelect) sizeSelect.value = String(state.size);

    renderRumoredList();
    renderPool();
    renderBoard();
    renderAwards();
    renderResults();
  }

  function startInlineEdit(containerEl, card) {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'inline-edit';
    input.value = card.text;
    input.maxLength = 120;

    let committed = false;
    const commit = () => {
      if (committed) return;
      committed = true;
      const val = input.value.trim();
      if (val && val !== card.text) emitAction('card:update', { cardId: card.id, text: val });
      else render();
    };

    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') commit();
      if (e.key === 'Escape') {
        committed = true;
        render();
      }
    });
    input.addEventListener('blur', commit);
    input.addEventListener('click', (e) => e.stopPropagation());
    input.addEventListener('paste', async (e) => {
      const extracted = extractImageFromTransfer(e.clipboardData, { allowAnyHttpUrl: true });
      if (!extracted) return;
      e.preventDefault();
      e.stopPropagation();
      try {
        const url = await uploadExtractedImage(extracted);
        if (!url) return;
        const val = input.value.trim();
        committed = true;
        emitAction('card:update', {
          cardId: card.id,
          ...(val && val !== card.text ? { text: val } : {}),
          image: url
        });
        showToast('Imagen de la carta actualizada.', { title: 'Imagen', tone: 'success' });
      } catch (err) {
        showToast(err.message || 'No se pudo pegar la imagen', { title: 'Imagen', tone: 'error' });
      }
    });

    containerEl.innerHTML = '';
    containerEl.appendChild(input);
    input.focus();
    input.select();
  }

  // Visual 2-col Poster Grid for Rumored Games
  function renderRumoredList() {
    rumoredListEl.innerHTML = '';

    if (rumoredLoading) {
      rumoredListEl.innerHTML = '<div class="pool-empty">Cargando rumoreados...</div>';
      return;
    }

    if (rumoredGames.length === 0) {
      rumoredListEl.innerHTML = '<div class="pool-empty">Usa el buscador arriba.</div>';
      return;
    }

    const { slugs, titles } = getExistingSlugsAndTitles();

    rumoredGames.forEach((game) => {
      const alreadyAdded = (game.slug && slugs.has(game.slug)) || titles.has(game.title.toLowerCase());
      const isSelected = selectedPayload && selectedPayload.kind === 'game' && selectedPayload.game.slug === game.slug;

      const tile = document.createElement('div');
      tile.className = 'poster-tile';
      if (isSelected) tile.classList.add('selected');
      tile.draggable = true;
      tile.title = `${game.title} (${game.releaseDate || 'TBA'})`;

      if (game.image) {
        const img = document.createElement('img');
        img.className = 'poster-img';
        img.src = game.image;
        img.alt = game.title;
        img.loading = 'lazy';
        tile.appendChild(img);
      } else {
        const fb = document.createElement('div');
        fb.className = 'poster-fallback';
        fb.textContent = game.title;
        tile.appendChild(fb);
      }

      const scrim = document.createElement('div');
      scrim.className = 'poster-scrim';
      const titleEl = document.createElement('span');
      titleEl.className = 'poster-title';
      titleEl.textContent = game.title;
      tile.append(scrim, titleEl);

      if (alreadyAdded) {
        const badge = document.createElement('span');
        badge.className = 'poster-badge';
        badge.textContent = '✓';
        tile.appendChild(badge);
      } else {
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'poster-action';
        addBtn.textContent = '+';
        addBtn.title = 'Agregar a la lista';
        addBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          addGameToRoom(game);
          showToast('Ya está en la lista para todos.', { title: 'Tarjeta agregada', tone: 'success', sub: game.title });
        });
        tile.appendChild(addBtn);
      }

      tile.addEventListener('click', () => {
        selectedPayload = isSelected ? null : { kind: 'game', game };
        renderRumoredList();
        renderBoard();
      });

      tile.addEventListener('dragstart', (e) => {
        draggingPayload = { kind: 'game', game };
        selectedPayload = null;
        tile.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'copyMove';
        e.dataTransfer.setData('application/json', JSON.stringify(draggingPayload));
      });

      tile.addEventListener('dragend', () => {
        draggingPayload = null;
        tile.classList.remove('dragging');
        clearDragHighlights();
      });

      rumoredListEl.appendChild(tile);
    });
  }

  // Visual 2-col Poster Grid for Pool
  function renderPool() {
    poolTabCountEl.textContent = String(state.pool.length);
    poolListEl.innerHTML = '';

    if (state.pool.length === 0) {
      poolListEl.innerHTML = '<div class="pool-empty">Lista vacía. Arrastra desde Rumoreados o busca arriba.</div>';
      return;
    }

    state.pool.forEach((card) => {
      const isSelected = selectedPayload && selectedPayload.kind === 'card' && selectedPayload.cardId === card.id;

      const tile = document.createElement('div');
      tile.className = 'poster-tile';
      if (isSelected) tile.classList.add('selected');
      tile.draggable = true;
      tile.title = card.text;

      if (card.image) {
        const img = document.createElement('img');
        img.className = 'poster-img';
        img.src = card.image;
        img.alt = card.text;
        img.loading = 'lazy';
        tile.appendChild(img);
      } else {
        const fb = document.createElement('div');
        fb.className = 'poster-fallback';
        fb.textContent = card.text;
        tile.appendChild(fb);
      }

      const scrim = document.createElement('div');
      scrim.className = 'poster-scrim';
      const titleEl = document.createElement('span');
      titleEl.className = 'poster-title';
      titleEl.textContent = card.text;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'poster-action danger';
      delBtn.textContent = '×';
      delBtn.title = 'Eliminar';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        emitAction('card:delete', { cardId: card.id });
      });

      tile.append(scrim, titleEl);
      if (isAdmin()) tile.appendChild(delBtn);

      tile.addEventListener('click', () => {
        selectedPayload = isSelected ? null : { kind: 'card', cardId: card.id };
        renderPool();
        renderBoard();
      });

      tile.addEventListener('dragstart', (e) => {
        draggingPayload = { kind: 'card', cardId: card.id };
        selectedPayload = null;
        tile.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('application/json', JSON.stringify(draggingPayload));
      });

      tile.addEventListener('dragend', () => {
        draggingPayload = null;
        tile.classList.remove('dragging');
        clearDragHighlights();
      });

      poolListEl.appendChild(tile);
    });
  }

  function boardEditBlocked() {
    if (!state.boardLocked) return false;
    showToast('El tablero ya está cerrado.', { title: 'Tablero cerrado', tone: 'warn' });
    return true;
  }

  function applyPayloadToBoardCell(payload, targetIndex) {
    if (!payload || boardEditBlocked()) return;
    if (payload.kind === 'card' && payload.cardId) {
      emitAction('card:move', { cardId: payload.cardId, targetType: 'board', targetIndex });
    } else if (payload.kind === 'game' && payload.game) {
      addGameToRoom(payload.game, targetIndex);
    }
  }

  // ==================== RESULTS: PODIUM, STANDINGS & ADMIN WINNERS ====================
  function buildStandingAvatar(entry, className) {
    if (entry.avatarUrl) {
      const img = document.createElement('img');
      img.className = className;
      img.src = entry.avatarUrl;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      return img;
    }
    const dot = document.createElement('span');
    dot.className = `${className} ${className}-dot`;
    dot.style.background = entry.color || '#8b8f9c';
    dot.textContent = (entry.name || '?').slice(0, 1).toUpperCase();
    return dot;
  }

  function buildStatRow(label, value, max) {
    const row = document.createElement('div');
    row.className = 'podium-stat';
    const head = document.createElement('div');
    head.className = 'podium-stat-head';
    const name = document.createElement('span');
    name.className = 'podium-stat-label';
    name.textContent = label;
    const num = document.createElement('span');
    num.className = 'podium-stat-value';
    num.textContent = String(value);
    head.append(name, num);
    const bar = document.createElement('div');
    bar.className = 'podium-stat-bar';
    const fill = document.createElement('span');
    fill.style.width = `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%`;
    bar.appendChild(fill);
    row.append(head, bar);
    return row;
  }

  function renderStandings(standings) {
    podiumEl.innerHTML = '';
    standingsListEl.innerHTML = '';
    if (standings.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'results-empty';
      empty.textContent = 'Nadie votó todavía.';
      podiumEl.appendChild(empty);
      return;
    }

    const totalCats = state.categoriesCount || 30;
    const maxCards = Math.max(1, ...standings.map((e) => e.cards));
    const maxLikes = Math.max(1, ...standings.map((e) => e.likes || 0));
    const top = standings.slice(0, 3);
    const displayOrder = [1, 0, 2].filter((i) => top[i]);
    for (const idx of displayOrder) {
      const entry = top[idx];
      const spot = document.createElement('div');
      spot.className = `podium-spot place-${idx + 1}`;
      if (entry.userId === selfUser.voterId) spot.classList.add('is-me');

      const card = document.createElement('div');
      card.className = 'podium-card';

      const head = document.createElement('div');
      head.className = 'podium-head';
      const pos = document.createElement('span');
      pos.className = 'podium-pos';
      pos.textContent = `${entry.rank}º`;
      const flag = document.createElement('span');
      flag.className = 'podium-flag';
      flag.setAttribute('aria-hidden', 'true');
      head.append(pos, flag);

      const who = document.createElement('div');
      who.className = 'podium-who';
      const name = document.createElement('span');
      name.className = 'podium-name';
      name.textContent = entry.name;
      who.append(buildStandingAvatar(entry, 'podium-avatar'), name);

      const points = document.createElement('div');
      points.className = 'podium-points';
      const strong = document.createElement('strong');
      strong.textContent = String(entry.total);
      const unit = document.createElement('span');
      unit.textContent = entry.total === 1 ? 'punto' : 'puntos';
      points.append(strong, unit);

      const stats = document.createElement('div');
      stats.className = 'podium-stats';
      stats.append(
        buildStatRow('Premios', entry.awards, totalCats),
        buildStatRow('Tarjetas', entry.cards, maxCards),
        buildStatRow('Likes', entry.likes || 0, maxLikes)
      );

      card.append(head, who, points, stats);
      const base = document.createElement('div');
      base.className = 'podium-base';
      base.textContent = String(idx + 1);
      spot.append(card, base);
      podiumEl.appendChild(spot);
    }

    for (const entry of standings.slice(3)) standingsListEl.appendChild(buildStandingRow(entry));
  }

  function buildStandingRow(entry) {
    const li = document.createElement('li');
    li.className = 'standing-row';
    if (entry.userId === selfUser.voterId) li.classList.add('is-me');
    if (entry.rank <= 3) li.classList.add(`top-${entry.rank}`);
    const rank = document.createElement('span');
    rank.className = 'standing-rank';
    rank.textContent = `${entry.rank}º`;
    const name = document.createElement('span');
    name.className = 'standing-name';
    name.textContent = entry.name;
    const breakdown = document.createElement('span');
    breakdown.className = 'standing-breakdown';
    breakdown.textContent = `${entry.awards} premios · ${entry.cards} tarjetas · ${entry.likes || 0} likes`;
    const pts = document.createElement('span');
    pts.className = 'standing-points';
    pts.textContent = `${entry.total} pts`;
    li.append(rank, buildStandingAvatar(entry, 'standing-avatar'), name, breakdown, pts);
    return li;
  }

  function renderLiveStandings() {
    const published = Boolean(state.resultsPublished);
    const list = Array.isArray(state.liveStandings) ? state.liveStandings : [];
    liveStandingsEl.classList.toggle('hidden', published);
    if (published) return;
    liveStandingsList.replaceChildren();
    if (list.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'results-empty';
      empty.textContent = 'Todavía nadie suma puntos. Aparecerán aquí con el primer ganador, tarjeta acertada o like.';
      liveStandingsList.appendChild(empty);
    } else {
      for (const entry of list) liveStandingsList.appendChild(buildStandingRow(entry));
    }
    const me = selfUser.voterId ? list.find((entry) => entry.userId === selfUser.voterId) : null;
    liveStandingsMe.textContent = me ? `Vas ${me.rank}º de ${list.length} · ${me.total} pts` : '';
  }

  function renderResultsAdmin() {
    const admin = isAdmin();
    resultsAdmin.classList.toggle('hidden', !admin);
    if (!admin) return;
    const total = state.categoriesCount || 30;
    const done = state.winnersCount || 0;
    const published = Boolean(state.resultsPublished);
    const announcedCount = Object.keys(state.announcements || {}).length;
    resultsAdminProgress.textContent = `${done} / ${total} ganadores · ${announcedCount} anunciados`;
    resultsAdminHint.textContent = `Marca con ★ en el Tablero las tarjetas que se cumplieron (${state.correctCards || 0} correctas). Cada una suma 1 punto a quien la colocó.`;
    publishResultsBtn.textContent = published ? 'Ocultar resultados' : 'Publicar resultados';
    publishResultsBtn.disabled = !published && done < total;
    publishResultsBtn.title = !published && done < total ? `Faltan ${total - done} categorías` : '';

    if (resultsAdminGrid.contains(document.activeElement)) return;
    resultsAdminGrid.innerHTML = '';
    if (awardsCategories.length === 0) {
      const loading = document.createElement('p');
      loading.className = 'results-admin-hint';
      loading.textContent = 'Cargando categorías...';
      resultsAdminGrid.appendChild(loading);
      return;
    }
    const winners = state.winners || {};
    const announcements = state.announcements || {};
    for (const cat of awardsCategories) {
      const row = document.createElement('div');
      row.className = 'admin-winner-row';
      if (winners[cat.id]) row.classList.add('done');
      if (announcements[cat.id]) row.classList.add('announced');
      const name = document.createElement('span');
      name.className = 'admin-winner-cat';
      name.textContent = cat.name;
      const select = document.createElement('select');
      select.className = 'admin-winner-select';
      const none = document.createElement('option');
      none.value = '';
      none.textContent = '— Sin ganador —';
      select.appendChild(none);
      for (const nom of cat.nominees || []) {
        const opt = document.createElement('option');
        opt.value = nom.id;
        opt.textContent = nom.name;
        select.appendChild(opt);
      }
      select.value = winners[cat.id] || '';
      select.setAttribute('aria-label', `Ganador de ${cat.name}`);

      const announceBtn = document.createElement('button');
      announceBtn.type = 'button';
      announceBtn.className = 'admin-announce-btn';
      announceBtn.textContent = announcements[cat.id] ? '📣 Re-anunciar' : '📣 Anunciar';
      const syncAnnounceBtn = () => {
        announceBtn.disabled = !select.value;
        announceBtn.title = select.value ? 'Mostrar este ganador a todos con una notificación' : 'Elige un ganador primero';
      };
      syncAnnounceBtn();
      announceBtn.addEventListener('click', () => {
        if (!select.value) return;
        emitAction('awards:announceWinner', { categoryId: cat.id, nomineeId: select.value });
        announceBtn.blur();
      });

      select.addEventListener('change', () => {
        syncAnnounceBtn();
        emitAction('awards:assignWinner', { categoryId: cat.id, nomineeId: select.value || null });
        select.blur();
      });

      const controls = document.createElement('div');
      controls.className = 'admin-winner-controls';
      controls.append(select, announceBtn);
      row.append(name, controls);
      resultsAdminGrid.appendChild(row);
    }
  }

  function renderResults() {
    const total = state.categoriesCount || 30;
    const done = state.winnersCount || 0;
    const published = Boolean(state.resultsPublished);
    navResultsLock.classList.toggle('hidden', published);
    resultsLocked.classList.toggle('hidden', published);
    resultsPublishedEl.classList.toggle('hidden', !published);
    resultsProgress.textContent = `${done} / ${total} categorías con ganador`;
    if (published) renderStandings(Array.isArray(state.standings) ? state.standings : []);
    renderLiveStandings();
    renderResultsAdmin();
  }

  publishResultsBtn.addEventListener('click', () => {
    emitAction('results:publish', { published: !state.resultsPublished });
  });

  function buildCellFooter(cellData) {
    const footer = document.createElement('div');
    footer.className = 'cell-footer';

    const placer = cellData.placedBy;
    if (placer && placer.name) {
      const who = document.createElement('span');
      who.className = 'cell-placer';
      who.title = `Colocada por ${placer.name}`;
      if (placer.avatarUrl) {
        const img = document.createElement('img');
        img.src = placer.avatarUrl;
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.draggable = false;
        who.appendChild(img);
      } else {
        const dot = document.createElement('span');
        dot.className = 'cell-placer-dot';
        dot.style.background = placer.color || '#8b8f9c';
        dot.textContent = placer.name.slice(0, 1).toUpperCase();
        who.appendChild(dot);
      }
      const name = document.createElement('span');
      name.className = 'cell-placer-name';
      name.textContent = placer.name;
      who.appendChild(name);
      footer.appendChild(who);
    }

    const ratings = cellData.ratings || {};
    let up = 0;
    let down = 0;
    for (const v of Object.values(ratings)) {
      if (v === 1) up++;
      else if (v === -1) down++;
    }
    const mine = selfUser.voterId ? ratings[selfUser.voterId] : undefined;

    const rate = document.createElement('span');
    rate.className = 'cell-rate';
    for (const [value, icon, count] of [[1, '👍', up], [-1, '👎', down]]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell-rate-btn';
      if (mine === value) btn.classList.add('active');
      btn.title = value === 1 ? 'Me gusta' : 'No me gusta';
      btn.textContent = `${icon} ${count}`;
      btn.draggable = false;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        emitAction('card:rate', { cardId: cellData.id, value });
      });
      btn.addEventListener('dblclick', (e) => e.stopPropagation());
      rate.appendChild(btn);
    }
    footer.appendChild(rate);
    return footer;
  }

  function renderBoard() {
    const total = state.size * state.size;
    const filledCount = state.board.filter(Boolean).length;
    boardProgressEl.textContent = `${filledCount} / ${total}`;

    const { completedLines, winningCells } = getBingoInfo();
    if (completedLines > 0) {
      bingoBadgeEl.classList.remove('hidden');
      bingoBadgeEl.textContent = completedLines === 1 ? '¡BINGO! · 1 LÍNEA' : `¡BINGO! · ${completedLines} LÍNEAS`;
    } else {
      bingoBadgeEl.classList.add('hidden');
    }

    boardGridEl.dataset.size = String(state.size);
    boardGridEl.innerHTML = '';
    const locked = Boolean(state.boardLocked);
    document.body.classList.toggle('board-locked', locked);
    boardLockBadge.classList.toggle('hidden', !locked);

    for (let i = 0; i < total; i++) {
      const cellData = state.board[i];
      const cell = document.createElement('div');
      cell.className = 'board-cell';
      cell.dataset.index = String(i);

      if (cellData) {
        cell.classList.add('filled');
        cell.draggable = !locked;
        if (cellData.image) cell.classList.add('has-image');
        if (cellData.marked) cell.classList.add('marked');
        if (winningCells.has(i)) cell.classList.add('bingo-line');

        if (cellData.image) {
          const cover = document.createElement('img');
          cover.className = 'cell-cover';
          cover.src = cellData.image;
          cover.alt = cellData.text;
          cover.draggable = false;
          const scrim = document.createElement('div');
          scrim.className = 'cell-scrim';
          cell.append(cover, scrim);
        }

        const check = document.createElement('span');
        check.className = 'cell-check';
        check.textContent = '★';

        const textEl = document.createElement('span');
        textEl.className = 'cell-text';
        textEl.textContent = cellData.text;
        cell.title = cellData.marked ? `${cellData.text} · ✓ Correcta` : cellData.text;

        const returnBtn = document.createElement('button');
        returnBtn.type = 'button';
        returnBtn.className = 'cell-return';
        returnBtn.title = 'Devolver';
        returnBtn.textContent = '↩';
        returnBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          emitAction('card:move', { cardId: cellData.id, targetType: 'pool' });
        });

        cell.append(check, textEl);
        if (!locked) cell.appendChild(returnBtn);
        cell.appendChild(buildCellFooter(cellData));
        attach3DTilt(cell, 11);

        cell.addEventListener('click', () => {
          if (selectedPayload) {
            applyPayloadToBoardCell(selectedPayload, i);
            selectedPayload = null;
            return;
          }
          if (!isAdmin()) return;
          emitAction('cell:toggle', { index: i });
        });

        cell.addEventListener('dblclick', (e) => {
          e.stopPropagation();
          if (boardEditBlocked()) return;
          startInlineEdit(textEl, cellData);
        });

        cell.addEventListener('dragstart', (e) => {
          draggingPayload = { kind: 'card', cardId: cellData.id };
          selectedPayload = null;
          cell.classList.add('dragging');
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('application/json', JSON.stringify(draggingPayload));
        });

        cell.addEventListener('dragend', () => {
          draggingPayload = null;
          cell.classList.remove('dragging');
          clearDragHighlights();
        });
      } else {
        cell.classList.add('empty');
        if (selectedPayload) cell.classList.add('can-place');
        const num = document.createElement('span');
        num.className = 'cell-index';
        num.textContent = String(i + 1);
        cell.appendChild(num);

        cell.addEventListener('click', () => {
          if (selectedPayload) {
            applyPayloadToBoardCell(selectedPayload, i);
            selectedPayload = null;
          }
        });
      }

      cell.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        cell.classList.add('drag-over');
      });
      cell.addEventListener('dragleave', () => cell.classList.remove('drag-over'));
      cell.addEventListener('drop', async (e) => {
        e.preventDefault();
        cell.classList.remove('drag-over');
        let payload = draggingPayload;
        if (!payload) {
          try {
            payload = JSON.parse(e.dataTransfer.getData('application/json'));
          } catch {
            payload = null;
          }
        }
        if (payload) {
          applyPayloadToBoardCell(payload, i);
          return;
        }
        if (cellData && !boardEditBlocked()) {
          const extracted = extractImageFromTransfer(e.dataTransfer, { allowAnyHttpUrl: true });
          if (extracted) {
            try {
              const url = await uploadExtractedImage(extracted);
              if (url) {
                emitAction('card:update', { cardId: cellData.id, image: url });
                showToast('Imagen de la carta actualizada.', { title: 'Imagen', tone: 'success' });
              }
            } catch (err) {
              showToast(err.message || 'No se pudo usar la imagen', { title: 'Imagen', tone: 'error' });
            }
          }
        }
      });

      boardGridEl.appendChild(cell);
    }
  }

  // ==================== AWARDS 3D FLIP CARDS & REGISTRY ====================
  function renderAwards() {
    const votes = state.votes || {};
    const winners = state.winners || {};
    const locked = Boolean(state.votingLocked);
    const totalCats = awardsCategories.length || 30;

    const final = Boolean(state.votingFinal);
    toggleLockBtn.textContent = final
      ? '🔒 Votaciones cerradas (definitivo)'
      : locked
        ? '🔒 Votaciones cerradas (Abrir)'
        : 'Cerrar votaciones';
    toggleLockBtn.disabled = final;
    toggleLockBtn.title = final
      ? 'Se cerraron automáticamente 30 minutos antes del show'
      : 'Se cierran automáticamente 30 minutos antes del show (7:00 PM ET)';
    toggleLockBtn.classList.toggle('locked', locked);

    let myVoteCount = 0;
    let totalGroupVotes = 0;
    for (const cat of awardsCategories) {
      const catVotes = votes[cat.id] || {};
      totalGroupVotes += Object.keys(catVotes).length;
      if (selfUser.voterId && catVotes[selfUser.voterId]) myVoteCount++;
    }

    navVotesBadge.textContent = `${myVoteCount}/${totalCats}`;
    myVotesStat.textContent = `${myVoteCount} / ${totalCats}`;
    myVotesBar.style.width = `${totalCats > 0 ? Math.round((myVoteCount / totalCats) * 100) : 0}%`;
    registryCountBadge.textContent = String(totalGroupVotes);

    if (activeView !== 'awards') return;

    if (activeAwardsMode === 'registry') {
      renderVoteRegistry();
      return;
    }

    awardsListEl.innerHTML = '';

    if (awardsLoading) {
      awardsListEl.innerHTML = '<div class="pool-empty">Cargando nominados...</div>';
      return;
    }

    const q = awardsSearchTerm.trim().toLowerCase();
    const filtered = awardsCategories.filter((cat) => {
      if (activeAwardGroup !== 'all' && cat.group !== activeAwardGroup) return false;
      if (!q) return true;
      if (cat.name.toLowerCase().includes(q)) return true;
      return cat.nominees.some(
        (n) => n.name.toLowerCase().includes(q) || (n.subtitle && n.subtitle.toLowerCase().includes(q))
      );
    });

    if (filtered.length === 0) {
      awardsListEl.innerHTML = '<div class="pool-empty">Sin coincidencias.</div>';
      return;
    }

    filtered.forEach((cat) => {
      const catVotes = votes[cat.id] || {};
      const myVote = selfUser.voterId ? catVotes[selfUser.voterId] : null;
      const allCatVotes = Object.values(catVotes);
      const totalCatVotes = allCatVotes.length;

      const votersByNominee = new Map();
      allCatVotes.forEach((v) => {
        if (!votersByNominee.has(v.nomineeId)) votersByNominee.set(v.nomineeId, []);
        votersByNominee.get(v.nomineeId).push(v);
      });

      const section = document.createElement('article');
      section.className = 'award-category';
      if (myVote) section.classList.add('voted');

      const head = document.createElement('div');
      head.className = 'award-cat-head';

      const title = document.createElement('h2');
      title.className = 'award-cat-title';
      title.textContent = cat.name;

      const meta = document.createElement('span');
      meta.className = 'award-cat-meta';
      meta.textContent = totalCatVotes > 0 ? `${totalCatVotes} ${totalCatVotes === 1 ? 'voto' : 'votos'}` : '';

      head.append(title, meta);

      const grid = document.createElement('div');
      grid.className = 'nominees-grid';

      cat.nominees.forEach((nom) => {
        const nomVoters = votersByNominee.get(nom.id) || [];
        const voteCount = nomVoters.length;
        const pct = totalCatVotes > 0 ? Math.round((voteCount / totalCatVotes) * 100) : 0;
        const isMyVote = Boolean(myVote && myVote.nomineeId === nom.id);
        const isWinner = winners[cat.id] === nom.id;

        const scene = document.createElement('div');
        scene.className = 'flip-scene';
        if (isMyVote) scene.classList.add('my-vote');
        if (isWinner) scene.classList.add('is-winner');
        if (flippedCards.has(nom.id)) scene.classList.add('flipped');

        const card = document.createElement('div');
        card.className = 'flip-card';

        // FRONT FACE — Pure Image-First Poster
        const front = document.createElement('div');
        front.className = 'flip-face flip-face-front';

        if (nom.image) {
          const img = document.createElement('img');
          img.className = 'nominee-poster';
          img.src = nom.image;
          img.alt = nom.name;
          img.loading = 'lazy';
          img.decoding = 'async';
          img.onerror = () => {
            const fb = document.createElement('div');
            fb.className = 'nominee-poster-fallback';
            fb.innerHTML = `<span class="nominee-monogram">${getInitials(nom.name)}</span>`;
            img.replaceWith(fb);
          };
          front.appendChild(img);
        } else {
          const fb = document.createElement('div');
          fb.className = 'nominee-poster-fallback';
          fb.innerHTML = `<span class="nominee-monogram">${getInitials(nom.name)}</span>`;
          front.appendChild(fb);
        }

        const scrim = document.createElement('div');
        scrim.className = 'nominee-front-scrim';
        front.appendChild(scrim);

        if (isWinner) {
          const ribbon = document.createElement('span');
          ribbon.className = 'front-winner-ribbon';
          ribbon.textContent = '🏆 GANADOR';
          front.appendChild(ribbon);
        } else {
          if (isMyVote) {
            const seal = document.createElement('span');
            seal.className = 'front-star-seal';
            seal.textContent = '★';
            front.appendChild(seal);
          }

          if (voteCount > 0) {
            const pctPill = document.createElement('span');
            pctPill.className = 'front-pct-pill';
            pctPill.textContent = `${pct}%`;
            front.appendChild(pctPill);
          }
        }

        const frontTitle = document.createElement('span');
        frontTitle.className = 'front-title';
        frontTitle.textContent = nom.name;
        front.appendChild(frontTitle);

        // BACK FACE — Details, Voters, Vote CTA & Winner Toggle
        const back = document.createElement('div');
        back.className = 'flip-face flip-face-back';

        if (nom.image) {
          const blurImg = document.createElement('img');
          blurImg.className = 'back-bg-blur';
          blurImg.src = nom.image;
          blurImg.alt = '';
          back.appendChild(blurImg);
        }

        const backContent = document.createElement('div');
        backContent.className = 'back-content';

        const backHeader = document.createElement('div');
        backHeader.className = 'back-header';
        const backTitle = document.createElement('span');
        backTitle.className = 'back-title';
        backTitle.textContent = nom.name;
        const backSub = document.createElement('span');
        backSub.className = 'back-sub';
        backSub.textContent = nom.subtitle || cat.name;
        backHeader.append(backTitle, backSub);

        const meter = document.createElement('div');
        meter.className = 'back-meter';
        meter.innerHTML = `
          <div class="back-meter-row">
            <span>${voteCount} ${voteCount === 1 ? 'voto' : 'votos'}</span>
            <strong>${pct}%</strong>
          </div>
          <div class="back-bar"><div class="back-bar-fill" style="width:${pct}%"></div></div>
        `;

        const votersWrap = document.createElement('div');
        votersWrap.className = 'back-voters';
        nomVoters.forEach((v) => {
          const chip = document.createElement('span');
          chip.className = 'voter-chip';
          const dot = document.createElement('span');
          dot.className = 'voter-chip-dot';
          dot.style.background = v.color || '#f3d98b';
          const label = document.createElement('span');
          label.textContent = v.name;
          chip.append(dot, label);
          votersWrap.appendChild(chip);
        });

        backContent.append(backHeader, meter, votersWrap);

        const backActions = document.createElement('div');
        backActions.className = 'back-actions';

        const voteBtn = document.createElement('button');
        voteBtn.type = 'button';
        voteBtn.className = 'vote-btn';
        if (isMyVote) voteBtn.classList.add('voted');
        if (locked) {
          voteBtn.disabled = true;
          voteBtn.textContent = isMyVote ? '★ Tu voto (Cerrado)' : 'Votaciones cerradas';
        } else if (!isMember()) {
          voteBtn.textContent = 'Entra con Discord para votar';
        } else {
          voteBtn.textContent = isMyVote ? '★ Tu voto · Quitar' : 'Votar';
        }
        voteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (locked) return;
          emitAction('vote:cast', { categoryId: cat.id, nomineeId: nom.id });
        });

        const winnerBtn = document.createElement('button');
        winnerBtn.type = 'button';
        winnerBtn.className = 'winner-btn';
        if (isWinner) winnerBtn.classList.add('active');
        winnerBtn.textContent = isWinner ? '🏆 Ganador (Quitar)' : '🏆 Marcar ganador';
        winnerBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          emitAction('awards:setWinner', { categoryId: cat.id, nomineeId: nom.id });
        });

        const announceBtn = document.createElement('button');
        announceBtn.type = 'button';
        announceBtn.className = 'winner-btn announce-btn';
        announceBtn.textContent = '📣 Anunciar ganador';
        announceBtn.title = 'Marcar como ganador y avisar a todos';
        announceBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          emitAction('awards:announceWinner', { categoryId: cat.id, nomineeId: nom.id });
        });

        backActions.append(voteBtn);
        if (isAdmin()) backActions.append(winnerBtn, announceBtn);
        back.append(backContent, backActions);

        card.append(front, back);
        scene.appendChild(card);

        // Clean 3D card tilt + forward zoom
        attach3DTilt(scene, 12);

        // Click to flip card 180deg
        scene.addEventListener('click', () => {
          scene.classList.remove('tilting');
          scene.style.setProperty('--rx', '0deg');
          scene.style.setProperty('--ry', '0deg');
          scene.style.setProperty('--tz', '0px');
          scene.style.setProperty('--sc', '1');
          if (flippedCards.has(nom.id)) {
            flippedCards.delete(nom.id);
            scene.classList.remove('flipped');
          } else {
            flippedCards.add(nom.id);
            scene.classList.add('flipped');
          }
        });

        grid.appendChild(scene);
      });

      section.append(head, grid);
      awardsListEl.appendChild(section);
    });
  }

  function formatVoteTime(ts) {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch {
      return '';
    }
  }

  function renderVoteRegistry() {
    const votes = state.votes || {};
    const winners = state.winners || {};
    const history = Array.isArray(state.voteHistory) ? state.voteHistory : [];
    const announcedCount = Object.keys(winners).length;

    const ballotsByVoter = new Map();
    for (const cat of awardsCategories) {
      const catVotes = votes[cat.id] || {};
      const winnerId = winners[cat.id] || null;
      const winnerNom = winnerId ? cat.nominees.find((n) => n.id === winnerId) : null;

      for (const [voterId, v] of Object.entries(catVotes)) {
        const nom = cat.nominees.find((n) => n.id === v.nomineeId);
        if (!nom) continue;
        if (!ballotsByVoter.has(voterId)) {
          ballotsByVoter.set(voterId, {
            voterId,
            name: v.name || 'Jugador',
            color: v.color || '#f3d98b',
            correct: 0,
            wrong: 0,
            picks: []
          });
        }
        const entry = ballotsByVoter.get(voterId);
        let status = 'pending';
        if (winnerId) {
          if (v.nomineeId === winnerId) {
            status = 'correct';
            entry.correct++;
          } else {
            status = 'wrong';
            entry.wrong++;
          }
        }
        entry.picks.push({
          categoryName: cat.name,
          nomineeName: nom.name,
          status,
          winnerName: winnerNom ? winnerNom.name : null
        });
      }
    }

    const ballots = [...ballotsByVoter.values()].sort((a, b) => {
      if (announcedCount > 0 && b.correct !== a.correct) return b.correct - a.correct;
      return b.picks.length - a.picks.length;
    });

    votersTotalCount.textContent = String(ballots.length);
    ballotsListEl.innerHTML = '';

    if (ballots.length === 0) {
      ballotsListEl.innerHTML = '<div class="pool-empty">Aún no hay votos.</div>';
    } else {
      ballots.forEach((b) => {
        const isOpen = expandedBallots.has(b.voterId);
        const card = document.createElement('div');
        card.className = 'ballot-card';

        const head = document.createElement('button');
        head.type = 'button';
        head.className = 'ballot-head';
        head.setAttribute('aria-expanded', String(isOpen));

        const user = document.createElement('div');
        user.className = 'ballot-user';
        const dot = document.createElement('span');
        dot.className = 'ballot-dot';
        dot.style.background = b.color;
        const nameSpan = document.createElement('span');
        nameSpan.textContent = b.voterId === selfUser.voterId ? `${b.name} (Tú)` : b.name;
        user.append(dot, nameSpan);

        const right = document.createElement('div');
        right.className = 'ballot-right';

        if (announcedCount > 0) {
          const okPill = document.createElement('span');
          okPill.className = 'score-pill score-ok';
          okPill.textContent = `✓ ${b.correct}`;
          const badPill = document.createElement('span');
          badPill.className = 'score-pill score-bad';
          badPill.textContent = `✗ ${b.wrong}`;
          right.append(okPill, badPill);
        }

        const count = document.createElement('span');
        count.className = 'meta-subtle';
        count.textContent = `${b.picks.length} / ${awardsCategories.length || 30}`;

        const chevron = document.createElement('span');
        chevron.className = 'ballot-chevron';
        chevron.textContent = isOpen ? '▴ Ocultar' : '▾ Ver votos';

        right.append(count, chevron);
        head.append(user, right);

        head.addEventListener('click', () => {
          if (expandedBallots.has(b.voterId)) expandedBallots.delete(b.voterId);
          else expandedBallots.add(b.voterId);
          renderVoteRegistry();
        });

        card.appendChild(head);

        if (isOpen) {
          const rows = document.createElement('div');
          rows.className = 'ballot-rows';
          b.picks.forEach((pick) => {
            const row = document.createElement('div');
            row.className = 'ballot-row';
            if (pick.status === 'correct') row.classList.add('pick-correct');
            if (pick.status === 'wrong') row.classList.add('pick-wrong');

            const catEl = document.createElement('span');
            catEl.className = 'ballot-cat';
            catEl.textContent = pick.categoryName;

            const pickEl = document.createElement('span');
            pickEl.className = 'ballot-pick';
            const prefix = pick.status === 'correct' ? '✓ ' : pick.status === 'wrong' ? '✗ ' : '';
            pickEl.textContent = prefix + pick.nomineeName;
            row.append(catEl, pickEl);

            if (pick.status === 'wrong' && pick.winnerName) {
              const winNote = document.createElement('span');
              winNote.className = 'ballot-winner-note';
              winNote.textContent = `🏆 ${pick.winnerName}`;
              row.appendChild(winNote);
            }

            rows.appendChild(row);
          });
          card.appendChild(rows);
        }

        ballotsListEl.appendChild(card);
      });
    }

    historyTotalCount.textContent = String(history.length);
    voteHistoryListEl.innerHTML = '';

    if (history.length === 0) {
      voteHistoryListEl.innerHTML = '<div class="pool-empty">Sin actividad reciente.</div>';
    } else {
      history.forEach((entry) => {
        const item = document.createElement('div');
        item.className = 'history-item';

        const dot = document.createElement('span');
        dot.className = 'history-dot';
        dot.style.background = entry.color || '#f3d98b';

        const body = document.createElement('div');
        body.className = 'history-body';

        const text = document.createElement('div');
        text.className = 'history-text';
        const verb = entry.action === 'remove' ? 'quitó su voto de' : 'votó por';
        const nameEl = document.createElement('strong');
        nameEl.textContent = entry.name || 'Jugador';
        const nomEl = document.createElement('strong');
        nomEl.textContent = entry.nomineeName;
        text.append(nameEl, ` ${verb} `, nomEl, ` · ${entry.categoryName}`);

        const time = document.createElement('span');
        time.className = 'history-time';
        time.textContent = formatVoteTime(entry.timestamp);

        body.append(text, time);
        item.append(dot, body);
        voteHistoryListEl.appendChild(item);
      });
    }
  }

  subnavBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeAwardsMode = btn.dataset.awardsMode;
      subnavBtns.forEach((b) => {
        const isMatch = b === btn;
        b.classList.toggle('active', isMatch);
        b.setAttribute('aria-selected', String(isMatch));
      });
      awardsCategoriesWrap.classList.toggle('hidden', activeAwardsMode !== 'categories');
      awardsRegistryWrap.classList.toggle('hidden', activeAwardsMode !== 'registry');
      renderAwards();
    });
  });

  groupFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeAwardGroup = btn.dataset.group;
      groupFilterBtns.forEach((b) => b.classList.toggle('active', b === btn));
      renderAwards();
    });
  });

  awardsFilterInput.addEventListener('input', () => {
    awardsSearchTerm = awardsFilterInput.value;
    renderAwards();
  });

  function clearDragHighlights() {
    document.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
  }

  poolDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    poolDropZone.classList.add('drag-over');
  });
  poolDropZone.addEventListener('dragleave', (e) => {
    if (!poolDropZone.contains(e.relatedTarget)) poolDropZone.classList.remove('drag-over');
  });
  poolDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    poolDropZone.classList.remove('drag-over');
    let payload = draggingPayload;
    if (!payload) {
      try {
        payload = JSON.parse(e.dataTransfer.getData('application/json'));
      } catch {
        payload = null;
      }
    }
    if (payload && payload.kind === 'card' && payload.cardId) {
      emitAction('card:move', { cardId: payload.cardId, targetType: 'pool' });
    }
  });

  addCardForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = cardInput.value.trim();
    if (!text && !pendingUploadedImageUrl) return;
    emitAction('card:add', {
      text: text || 'Personalizado',
      image: pendingUploadedImageUrl || null
    });
    cardInput.value = '';
    clearPendingUpload();
    closeSearchDropdown();
    setActiveTab('pool');
    cardInput.focus();
  });

  cardInput.addEventListener('paste', async (e) => {
    const dt = e.clipboardData || window.clipboardData;
    const extracted = extractImageFromTransfer(dt, { allowAnyHttpUrl: true });
    if (extracted) {
      e.preventDefault();
      await handlePendingImageUpload(extracted);
      return;
    }
    const pasted = dt ? dt.getData('text') : '';
    if (pasted && pasted.includes('\n')) {
      e.preventDefault();
      emitAction('card:add', { text: pasted });
      cardInput.value = '';
      closeSearchDropdown();
      setActiveTab('pool');
      showToast('Ya están en la lista para todos.', { title: 'Tarjetas agregadas', tone: 'success' });
    }
  });

  // Global Ctrl+V paste on the Bingo view (without needing to focus cardInput first)
  document.addEventListener('paste', async (e) => {
    if (activeView !== 'bingo') return;
    if (e.target === cardInput) return;

    const dt = e.clipboardData || window.clipboardData;
    const target = e.target;
    const tag = target && target.tagName ? target.tagName.toUpperCase() : '';
    const inputType = tag === 'INPUT' && target.type ? target.type.toLowerCase() : '';
    const isTextInput =
      (tag === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'color'].includes(inputType)) ||
      tag === 'TEXTAREA' ||
      Boolean(target && target.isContentEditable);

    // If clipboard has an actual binary image file, always accept it on Bingo view
    // (text inputs cannot receive binary image files anyway)
    const extracted = extractImageFromTransfer(dt, { allowAnyHttpUrl: !isTextInput });
    if (!extracted) return;
    if (isTextInput && extracted.kind !== 'file') return;

    e.preventDefault();
    await handlePendingImageUpload(extracted);
  });

  // Drag & drop an image (from browser tab or desktop) onto the add-card form
  addCardForm.addEventListener('dragover', (e) => {
    if (draggingPayload) return;
    e.preventDefault();
    e.stopPropagation();
    addCardForm.classList.add('image-drag-over');
  });
  addCardForm.addEventListener('dragleave', (e) => {
    if (!addCardForm.contains(e.relatedTarget)) addCardForm.classList.remove('image-drag-over');
  });
  addCardForm.addEventListener('drop', async (e) => {
    if (draggingPayload) return;
    addCardForm.classList.remove('image-drag-over');
    const extracted = extractImageFromTransfer(e.dataTransfer, { allowAnyHttpUrl: true });
    if (!extracted) return;
    e.preventDefault();
    e.stopPropagation();
    await handlePendingImageUpload(extracted);
  });

  let titleTimer = null;
  boardTitleInput.addEventListener('input', () => {
    if (titleTimer) clearTimeout(titleTimer);
    titleTimer = setTimeout(() => {
      const title = boardTitleInput.value.trim();
      if (title) emitAction('board:title', { title });
    }, 350);
  });

  sizeSelect.addEventListener('change', () => {
    const size = Number(sizeSelect.value);
    if (!emitAction('board:size', { size })) sizeSelect.value = String(state.size);
    sizeSelect.blur();
  });

  autofillBtn.addEventListener('click', () => emitAction('board:autofill'));
  shuffleBtn.addEventListener('click', () => emitAction('board:shuffle'));
  clearMarksBtn.addEventListener('click', () => emitAction('board:clearMarks'));
  returnAllBtn.addEventListener('click', () => emitAction('board:returnAll'));

  copyLinkBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Pégalo para invitar a tus amigos.', { title: 'Enlace copiado', tone: 'success' });
    } catch {
      showToast('Copia la URL desde la barra del navegador.', { title: 'Compartir' });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSearchDropdown();
      if (selectedPayload) {
        selectedPayload = null;
        renderRumoredList();
        renderPool();
        renderBoard();
      }
    }
  });

  setActiveView(activeView);
  loadRumoredGames();
  loadAwards().then(() => {
    setTimeout(() => loadAwards(true), 4500);
  });
})();
