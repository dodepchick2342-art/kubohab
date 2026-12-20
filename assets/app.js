(() => {
  'use strict';

  const API = 'https://api.modrinth.com/v2';
  const CACHE_PREFIX = 'kubohab.cache.v1:';
  const SETTINGS_KEY = 'kubohab.settings.v1';
  const CACHE_TTL = {
    search: 30 * 60 * 1000,
    project: 6 * 60 * 60 * 1000,
    versions: 3 * 60 * 60 * 1000,
    tags: 24 * 60 * 60 * 1000,
    wheel: 30 * 60 * 1000,
    llm: 7 * 24 * 60 * 60 * 1000,
    mrpack: 7 * 24 * 60 * 60 * 1000
  };
  const PAGE_SIZE = 24;

  /* ------------------------------------------------------------------ */
  /* Pixel icons                                                        */
  /* ------------------------------------------------------------------ */

  const ICONS = {
    mods: ['........', '.######.', '########', '##.##.##', '########', '##.##.##', '########', '.######.'],
    textures: ['########', '#..#..#.', '#.#..#..', '.##..#.#', '#..#..#.', '#.#..#.#', '.##..#.#', '########'],
    shaders: ['...##...', '.#.##.#.', '..####..', '########', '########', '..####..', '.#.##.#.', '...##...'],
    plugins: ['..###...', '..#.#...', '..#.#...', '..###...', '...#....', '..###...', '...#.#..', '...#.#..'],
    modpacks: ['########', '#......#', '#.####.#', '#.#..#.#', '#.####.#', '#......#', '#.#..#.#', '########'],
    chest: ['########', '#......#', '#.####.#', '#.#..#.#', '#.####.#', '#......#', '#.####.#', '########'],
    wheel: ['...##...', '.#....#.', '#..##..#', '#.#..#.#', '#.#..#.#', '#..##..#', '.#....#.', '...##...'],
    sound: ['....#...', '...##...', '..###.#.', '..###..#', '..###..#', '..###.#.', '...##...', '....#...'],
    mute: ['....#...', '...##...', '..###.#.', '..###..#', '..###..#', '..###.#.', '...##...', '....#...'],
    music: ['.....##.', '....####', '....##.#', '....##..', '....##..', '..####..', '.######.', '..####..'],
    settings: ['..#..#..', '.######.', '##.##.##', '.#.##.#.', '.#.##.#.', '##.##.##', '.######.', '..#..#..'],
    search: ['..####..', '.#....#.', '#......#', '#......#', '#......#', '.#....#.', '..####.#', '.......#'],
    download: ['...##...', '...##...', '...##...', '########', '.######.', '..####..', '...##...', '........'],
    calendar: ['.#....#.', '########', '#......#', '#.####.#', '#......#', '#.####.#', '#......#', '########'],
    clock: ['..####..', '.#....#.', '#...#..#', '#...#..#', '#...##.#', '#......#', '.#....#.', '..####..'],
    users: ['..#..#..', '..#..#..', '.######.', '.######.', '########', '.######.', '.#.##.#.', '.#....#.'],
    external: ['....####', '....#..#', '....#...', '....#...', '#...#...', '.#..#...', '..#.#...', '...##...'],
    retry: ['..####..', '.#....#.', '#....#..', '#..###..', '#......#', '#......#', '.#....#.', '..####..'],
    skull: ['.######.', '########', '#.##.##.', '#.##.##.', '########', '.######.', '..#..#..', '..####..'],
    sword: ['......##', '.....##.', '....##..', '...##...', '..##....', '.##.....', '##......', '#.......'],
    leaf: ['...##...', '..####..', '.######.', '.######.', '..#..#..', '..#..#..', '..####..', '...##...'],
    gear: ['.#.##.#.', '########', '.##..##.', '.##..##.', '.##..##.', '########', '.#.##.#.', '........'],
    spark: ['...#....', '.#.#.#..', '..###...', '#######.', '..###...', '.#.#.#..', '...#....', '........'],
    shield: ['########', '#......#', '#.####.#', '#.####.#', '#.####.#', '.#....#.', '..#..#..', '...##...'],
    bolt: ['....###.', '...###..', '..###...', '.######.', '...###..', '..###...', '.###....', '.##.....'],
    heart: ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...', '........']
  };

  function pixelSvg(name, extraClass) {
    const grid = ICONS[name] || ICONS.mods;
    let rects = '';
    for (let y = 0; y < grid.length; y++) {
      const row = grid[y];
      let x = 0;
      while (x < row.length) {
        if (row[x] === '#') {
          let run = 1;
          while (x + run < row.length && row[x + run] === '#') run++;
          rects += `<rect x="${x}" y="${y}" width="${run}" height="1"/>`;
          x += run;
        } else {
          x++;
        }
      }
    }
    return `<svg class="${extraClass || ''}" viewBox="0 0 8 8" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${rects}</svg>`;
  }

  function creeperLogo() {
    const rows = [
      'GGGGGGGG',
      'GGLGGGGD',
      'GKKGGKKG',
      'GKKGGKKG',
      'GGGKKGGG',
      'GGKKKKGG',
      'GGKGGKGG',
      'DGGGGGDG'
    ];
    const fills = { G: '#1BD96A', K: '#07130B', L: '#7BF2A6', D: '#0E7B3D' };
    let rects = '';
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${fills[ch]}"/>`;
      });
    });
    return `<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${rects}</svg>`;
  }

  const PLACEHOLDER_ICON = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" shape-rendering="crispEdges"><rect width="64" height="64" fill="#0D0D0D"/><rect x="16" y="16" width="32" height="32" fill="#1BD96A"/><rect x="22" y="24" width="8" height="8" fill="#07130B"/><rect x="38" y="24" width="8" height="8" fill="#07130B"/><rect x="28" y="36" width="8" height="8" fill="#07130B"/></svg>`
  );

  /* ------------------------------------------------------------------ */
  /* Configuration                                                      */
  /* ------------------------------------------------------------------ */

  const TYPE_INFO = {
    mod: { label: 'Мод', plural: 'модов', badge: 'Мод' },
    resourcepack: { label: 'Ресурспак', plural: 'ресурспаков', badge: 'Ресурспак' },
    shader: { label: 'Шейдер', plural: 'шейдеров', badge: 'Шейдер' },
    plugin: { label: 'Плагин', plural: 'плагинов', badge: 'Плагин' },
    modpack: { label: 'Сборка', plural: 'сборок', badge: 'Сборка' }
  };

  const TABS = {
    mods: {
      type: 'mod', title: 'Моды', kicker: 'Каталог · моды', small: 'моды',
      note: 'Моды для Fabric, Forge, NeoForge и Quilt. Файлы скачиваются прямо с сайта.',
      empty: 'Попробуйте изменить запрос, версию или загрузчик.',
      loaders: [['fabric', 'Fabric'], ['forge', 'Forge'], ['neoforge', 'NeoForge'], ['quilt', 'Quilt']]
    },
    resourcepacks: {
      type: 'resourcepack', title: 'Ресурспаки и Текстуры', kicker: 'Каталог · текстуры', small: 'ресурспаки',
      note: 'Текстуры и ресурспаки для клиента Minecraft. Загрузчик им не нужен — фильтр скрыт.',
      empty: 'Попробуйте изменить запрос или версию Minecraft.',
      loaders: []
    },
    shaders: {
      type: 'shader', title: 'Шейдеры', kicker: 'Каталог · шейдеры', small: 'шейдеры',
      note: 'Шейдеры для Iris и OptiFine: свет, вода, тени и атмосфера.',
      empty: 'Попробуйте изменить запрос, версию или выбрать другой загрузчик.',
      loaders: [['iris', 'Iris'], ['optifine', 'OptiFine']]
    },
    plugins: {
      type: 'plugin', title: 'Плагины', kicker: 'Каталог · плагины', small: 'плагины',
      note: 'Плагины для Paper, Spigot, Purpur и Bukkit. Идеально для серверов.',
      empty: 'Попробуйте изменить запрос, версию или выбрать другой загрузчик.',
      loaders: [['paper', 'Paper'], ['spigot', 'Spigot'], ['purpur', 'Purpur'], ['bukkit', 'Bukkit']]
    },
    modpacks: {
      type: 'modpack', title: 'Сборки (Modpacks)', kicker: 'Каталог · сборки', small: 'сборки',
      note: 'Готовые сборки с модами. Загляните в Колесо Фортуны — оно подберёт сборку по жанрам.',
      empty: 'Попробуйте изменить запрос, версию или загрузчик. А ещё можно крутнуть Колесо Фортуны.',
      loaders: [['fabric', 'Fabric'], ['forge', 'Forge'], ['neoforge', 'NeoForge'], ['quilt', 'Quilt']]
    }
  };

  const LOADER_KEYS = new Set(['fabric', 'forge', 'neoforge', 'quilt', 'paper', 'spigot', 'purpur', 'bukkit', 'folia', 'velocity', 'bungeecord', 'waterfall', 'iris', 'optifine', 'canvas', 'vanilla', 'liteloader', 'modloader', 'rift', 'sponge']);

  const CATEGORY_LABELS = {
    adventure: 'Приключения', challenging: 'Сложные', combat: 'Бои', cursed: 'Странности', decoration: 'Декор',
    economy: 'Экономика', equipment: 'Снаряжение', food: 'Еда', 'game-mechanics': 'Механики', library: 'Библиотека',
    magic: 'Магия', management: 'Управление', minigame: 'Мини-игры', mobs: 'Мобы', multiplayer: 'Мультиплеер',
    optimization: 'Оптимизация', quests: 'Квесты', social: 'Социальные', storage: 'Хранилища', technology: 'Технологии',
    transportation: 'Транспорт', utility: 'Утилиты', worldgen: 'Генерация мира', 'kitchen-sink': 'Все в одном',
    lightweight: 'Лёгкие', realistic: 'Реализм', simplistic: 'Минимализм', 'vanilla-like': 'Ванильный стиль',
    tweaks: 'Доработки', locale: 'Локализация', modded: 'С модами', '16x': '16x', '32x': '32x', '64x': '64x',
    atmosphere: 'Атмосфера', bloom: 'Свечение', 'colored-lighting': 'Цветной свет', foliage: 'Листва', fantasy: 'Фэнтези',
    high: 'Высокое качество', medium: 'Среднее', low: 'Низкое', potato: 'Слабое железо', pbr: 'PBR', reflections: 'Отражения',
    shadows: 'Тени', 'semi-realistic': 'Полуреализм', cartoon: 'Мультяшность', audio: 'Звук', blocks: 'Блоки',
    entities: 'Сущности', models: 'Модели', environment: 'Окружение', gui: 'Интерфейс', items: 'Предметы', font: 'Шрифты'
  };

  const CATEGORY_COLORS = {
    adventure: 'amber', challenging: 'red', combat: 'red', cursed: 'violet', decoration: 'pink',
    economy: 'amber', equipment: 'orange', food: 'orange', 'game-mechanics': 'cyan', library: 'blue',
    magic: 'violet', management: 'blue', minigame: 'pink', mobs: 'red', multiplayer: 'green',
    optimization: 'blue', quests: 'amber', social: 'pink', storage: 'orange', technology: 'cyan',
    transportation: 'blue', utility: 'green', worldgen: 'green', 'kitchen-sink': 'amber',
    lightweight: 'green', realistic: 'cyan', simplistic: 'green', 'vanilla-like': 'green',
    tweaks: 'cyan', locale: 'orange', modded: 'violet', atmosphere: 'violet', bloom: 'amber',
    foliage: 'green', fantasy: 'violet', shadows: 'blue', reflections: 'cyan', pbr: 'cyan',
    'colored-lighting': 'pink', models: 'orange', entities: 'green', audio: 'pink', gui: 'blue'
  };
  const COLOR_KEYS = ['green', 'cyan', 'violet', 'amber', 'pink', 'orange', 'blue', 'red'];

  function categoryColorClass(cat) {
    if (CATEGORY_COLORS[cat]) return CATEGORY_COLORS[cat];
    let hash = 0;
    for (const ch of String(cat || '')) hash = ((hash * 31) + ch.charCodeAt(0)) | 0;
    return COLOR_KEYS[Math.abs(hash) % COLOR_KEYS.length];
  }

  const WHEEL_GENRES = [
    { id: 'horror', label: 'Хоррор', icon: 'skull', q: 'horror' },
    { id: 'adventure', label: 'Приключения', icon: 'sword', cat: 'adventure' },
    { id: 'survival', label: 'Выживание', icon: 'leaf', q: 'survival' },
    { id: 'technology', label: 'Техно (Индустриальные)', icon: 'gear', cat: 'technology' },
    { id: 'magic', label: 'Магия', icon: 'spark', cat: 'magic' },
    { id: 'rpg', label: 'RPG', icon: 'shield', q: 'rpg' },
    { id: 'optimization', label: 'Оптимизация', icon: 'bolt', cat: 'optimization' },
    { id: 'challenging', label: 'Хардкор', icon: 'heart', cat: 'challenging' }
  ];

  const DEFAULT_SETTINGS = {
    rewriteMode: 'local',
    apiKey: '',
    apiEndpoint: 'https://openrouter.ai/api/v1/chat/completions',
    apiModel: 'openai/gpt-4o-mini',
    sound: true,
    music: false
  };

  /* ------------------------------------------------------------------ */
  /* DOM references                                                     */
  /* ------------------------------------------------------------------ */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const els = {
    html: document.documentElement,
    body: document.body,
    hero: $('#hero'),
    catalog: $('#catalog'),
    sectionKicker: $('#sectionKicker'),
    sectionTitle: $('#sectionTitle'),
    sectionNote: $('#sectionNote'),
    modpackSwitch: $('#modpackSwitch'),
    modpackListBtn: $('#modpackListBtn'),
    wheelOpenBtn: $('#wheelOpenBtn'),
    listView: $('#listView'),
    filterForm: $('#filterForm'),
    searchInput: $('#searchInput'),
    versionSelect: $('#versionSelect'),
    loaderField: $('#loaderField'),
    loaderSelect: $('#loaderSelect'),
    sortSelect: $('#sortSelect'),
    resetFilters: $('#resetFilters'),
    resultInfo: $('#resultInfo'),
    activeFilters: $('#activeFilters'),
    cardsGrid: $('#cardsGrid'),
    emptyState: $('#emptyState'),
    emptyText: $('#emptyText'),
    emptyReset: $('#emptyReset'),
    loadMoreBtn: $('#loadMoreBtn'),
    wheelSection: $('#wheelSection'),
    wheelHeadTitle: $('.wheel-head h2'),
    backToListBtn: $('#backToListBtn'),
    genreGrid: $('#genreGrid'),
    selectAllGenres: $('#selectAllGenres'),
    clearGenres: $('#clearGenres'),
    wheelPool: $('#wheelPool'),
    wheelHint: $('#wheelHint'),
    wheelFrame: $('#wheelFrame'),
    wheelCanvas: $('#fortuneWheel'),
    wheelConfetti: $('#wheelConfetti'),
    spinBtn: $('#spinBtn'),
    spinSub: $('#spinSub'),
    wheelResult: $('#wheelResult'),
    modalRoot: $('#modalRoot'),
    projectModal: $('#projectModal'),
    modalContent: $('#modalContent'),
    modalCloseBtn: $('#modalCloseBtn'),
    settingsRoot: $('#settingsRoot'),
    settingsModal: $('#settingsModal'),
    settingsForm: $('#settingsForm'),
    settingsBtn: $('#settingsBtn'),
    musicToggle: $('#musicToggle'),
    musicPromoBtn: $('#musicPromoBtn'),
    promoWheelBtn: $('#promoWheelBtn'),
    ctaWheelBtn: $('#ctaWheelBtn'),
    creeperBoard: $('#creeperBoard'),
    creeperStart: $('#creeperStart'),
    creeperStatus: $('#creeperStatus'),
    creeperBest: $('#creeperBest'),
    memoryBoard: $('#memoryBoard'),
    memoryStart: $('#memoryStart'),
    memoryStatus: $('#memoryStatus'),
    memoryBest: $('#memoryBest'),
    soundToggle: $('#soundToggle'),
    soundSlot: $('#soundToggle .icon-slot'),
    modeLocal: $('#modeLocal'),
    modeLlm: $('#modeLlm'),
    llmFields: $('#llmFields'),
    apiKeyInput: $('#apiKeyInput'),
    apiEndpointInput: $('#apiEndpointInput'),
    apiModelInput: $('#apiModelInput'),
    cacheInfo: $('#cacheInfo'),
    clearCacheBtn: $('#clearCacheBtn'),
    toastStack: $('#toastStack'),
    apiStatus: $('#apiStatus'),
    apiStatusText: $('#apiStatusText'),
    brandMark: $('#brandMark'),
    brandLink: $('.brand'),
    footerEgg: $('#footerEgg'),
    verityTrigger: $('#verityTrigger'),
    discoLayer: $('#discoLayer'),
    discoBall: $('#discoBall'),
    mainTabs: $('#mainTabs')
  };

  /* ------------------------------------------------------------------ */
  /* Settings, cache, utilities                                         */
  /* ------------------------------------------------------------------ */

  const memoryStore = new Map();

  function storageGet(key) {
    if (memoryStore.has(key)) return memoryStore.get(key);
    try { return window.localStorage.getItem(key); } catch (_) { return null; }
  }
  function storageSet(key, value) {
    try { window.localStorage.setItem(key, value); memoryStore.delete(key); return true; }
    catch (_) { memoryStore.set(key, value); return false; }
  }
  function storageRemove(key) {
    try { window.localStorage.removeItem(key); } catch (_) { /* ignore */ }
    memoryStore.delete(key);
  }

  function loadSettings() {
    let saved = {};
    try { saved = JSON.parse(storageGet(SETTINGS_KEY) || '{}') || {}; } catch (_) { saved = {}; }
    const merged = Object.assign({}, DEFAULT_SETTINGS, saved);
    if (merged.rewriteMode !== 'llm' && merged.rewriteMode !== 'local') merged.rewriteMode = 'local';
    merged.sound = merged.sound !== false;
    merged.music = merged.music === true;
    return merged;
  }
  function persistSettings() {
    storageSet(SETTINGS_KEY, JSON.stringify(settings));
  }
  let settings = loadSettings();

  function cacheEntryKey(key) { return CACHE_PREFIX + key; }

  function localStorageAvailable() {
    try {
      const probe = CACHE_PREFIX + '__probe';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return true;
    } catch (_) { return false; }
  }

  function readCache(key, allowStale = false) {
    const fullKey = cacheEntryKey(key);
    const raw = memoryStore.has(fullKey) ? memoryStore.get(fullKey) : storageGet(fullKey);
    if (!raw) return null;
    try {
      const entry = JSON.parse(raw);
      if (!entry || typeof entry !== 'object' || !('data' in entry)) return null;
      const fresh = entry.exp > Date.now();
      if (fresh || allowStale) return { data: entry.data, fresh, exp: entry.exp };
    } catch (_) { /* ignore broken cache */ }
    return null;
  }

  function pruneCache(removeCount) {
    if (!localStorageAvailable()) return;
    try {
      const entries = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (!key || !key.startsWith(CACHE_PREFIX)) continue;
        let exp = 0;
        try { exp = JSON.parse(window.localStorage.getItem(key) || '{}').exp || 0; } catch (_) { exp = 0; }
        entries.push({ key, exp });
      }
      entries.sort((a, b) => a.exp - b.exp);
      entries.slice(0, Math.max(1, removeCount)).forEach((e) => window.localStorage.removeItem(e.key));
    } catch (_) { /* ignore */ }
  }

  function writeCache(key, data, ttl) {
    const fullKey = cacheEntryKey(key);
    const payload = JSON.stringify({ exp: Date.now() + ttl, data });
    if (localStorageAvailable()) {
      try {
        window.localStorage.setItem(fullKey, payload);
        memoryStore.delete(fullKey);
        return;
      } catch (_) {
        pruneCache(12);
        try { window.localStorage.setItem(fullKey, payload); memoryStore.delete(fullKey); return; } catch (_) { /* fall through */ }
      }
    }
    memoryStore.set(fullKey, payload);
  }

  function getCacheStats() {
    if (!localStorageAvailable()) return { count: memoryStore.size, bytes: 0, available: false };
    let count = 0;
    let bytes = 0;
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(CACHE_PREFIX)) {
          count++;
          bytes += (key.length + (window.localStorage.getItem(key) || '').length) * 2;
        }
      }
    } catch (_) { return { count: memoryStore.size, bytes: 0, available: false }; }
    return { count, bytes, available: true };
  }

  function clearAllCache() {
    try {
      const keys = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(CACHE_PREFIX)) keys.push(key);
      }
      keys.forEach((k) => window.localStorage.removeItem(k));
    } catch (_) { /* ignore */ }
    [...memoryStore.keys()].forEach((k) => { if (k.startsWith(CACHE_PREFIX)) memoryStore.delete(k); });
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function escapeRegExp(str) { return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function restorePlaceholders(value, regex, replacer) {
    let current = value;
    for (let i = 0; i < 24; i++) {
      const next = current.replace(regex, replacer);
      if (next === current) break;
      current = next;
    }
    return current;
  }

  const compactFmt = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 });
  const fullFmt = new Intl.NumberFormat('ru-RU');
  function fmtNum(n) {
    const num = Number(n);
    if (!Number.isFinite(num)) return '—';
    return num >= 1000 ? compactFmt.format(num) : String(num);
  }
  function fmtFull(n) { return Number.isFinite(Number(n)) ? fullFmt.format(Number(n)) : '—'; }
  function fmtBytes(bytes) {
    const b = Number(bytes);
    if (!Number.isFinite(b) || b < 0) return '—';
    if (b < 1024) return `${b} Б`;
    const units = ['КБ', 'МБ', 'ГБ'];
    let v = b / 1024;
    let i = 0;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: v < 10 ? 1 : 0 }).format(v)} ${units[i]}`;
  }
  function fmtDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function timeAgo(iso) {
    const d = new Date(iso).getTime();
    if (!Number.isFinite(d)) return '—';
    const diff = d - Date.now();
    const rtf = new Intl.RelativeTimeFormat('ru', { numeric: 'auto' });
    const abs = Math.abs(diff);
    const day = 86400000;
    if (abs < 3600000) return rtf.format(Math.round(diff / 60000), 'minute');
    if (abs < day) return rtf.format(Math.round(diff / 3600000), 'hour');
    if (abs < day * 30) return rtf.format(Math.round(diff / day), 'day');
    if (abs < day * 365) return rtf.format(Math.round(diff / (day * 30)), 'month');
    return rtf.format(Math.round(diff / (day * 365)), 'year');
  }
  function plural(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  }
  function debounce(fn, delay) {
    let timer = null;
    return function debounced(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }
  function categoryLabel(cat) {
    if (CATEGORY_LABELS[cat]) return CATEGORY_LABELS[cat];
    const text = String(cat || '').replace(/-/g, ' ');
    return text ? text[0].toUpperCase() + text.slice(1) : '';
  }
  function typeInfo(type) { return TYPE_INFO[type] || { label: 'Проект', plural: 'проектов', badge: 'Проект' }; }
  function typeLabel(type) { return typeInfo(type).label; }
  function hashString(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  function setApiStatus(mode) {
    if (!els.apiStatus) return;
    els.apiStatus.classList.remove('ok', 'err');
    if (mode === 'ok') {
      els.apiStatus.classList.add('ok');
      els.apiStatusText.textContent = 'Каталог онлайн';
    } else if (mode === 'err') {
      els.apiStatus.classList.add('err');
      els.apiStatusText.textContent = 'Нет связи';
    } else {
      els.apiStatusText.textContent = 'Каталог онлайн';
    }
  }

  /* ------------------------------------------------------------------ */
  /* Local paraphrase engine                                            */
  /* ------------------------------------------------------------------ */

  const EN_PAIRS = [
    ['a large number of', 'plenty of'], ['a lot of', 'plenty of'], ['tons of', 'plenty of'], ['lots of', 'plenty of'],
    ['allows you to', 'lets you'], ['allow you to', 'let you'], ['in order to', 'to'], ['such as', 'like'],
    ['along with', 'together with'], ['as well as', 'alongside'], ['based on', 'built around'], ['thanks to', 'owing to'],
    ['currently', 'at present'], ['especially', 'particularly'], ['usually', 'typically'], ['mainly', 'primarily'],
    ['originally', 'initially'], ['completely', 'entirely'], ['beautifully', 'gorgeously'], ['a variety of', 'a range of'],
    ['out of the box', 'right away'], ['make sure', 'ensure'], ['for free', 'at no cost'], ['open-source', 'open source'],
    ['performance', 'speed'], ['speedy performance', 'snappy speed'], ['speedy speed', 'snappy speed'],
    ['lightweight', 'low-overhead'], ['powerful', 'robust'], ['beautiful', 'stunning'],
    ['improves', 'enhances'], ['improved', 'enhanced'], ['improving', 'enhancing'], ['improvement', 'enhancement'],
    ['improvements', 'enhancements'], ['improve', 'enhance'], ['introducing', 'adding'], ['introduces', 'adds'],
    ['introduced', 'added'], ['introduce', 'add'], ['adding', 'introducing'], ['adds', 'introduces'], ['added', 'introduced'],
    ['allowing', 'letting'], ['allows', 'lets'], ['allow', 'let'], ['add', 'introduce'],
    ['providing', 'offering'], ['provides', 'offers'], ['provide', 'offer'], ['includes', 'ships with'],
    ['include', 'ship with'], ['including', 'covering'], ['supports', 'backs'],
    ['features', 'offers'], ['feature', 'option'], ['creates', 'builds'], ['creating', 'building'], ['create', 'build'],
    ['contains', 'holds'], ['contain', 'hold'], ['helps', 'assists'], ['help', 'assist'], ['using', 'leveraging'],
    ['used', 'utilized'], ['simple', 'straightforward'], ['easily', 'effortlessly'],
    ['easy', 'effortless'], ['faster', 'quicker'], ['fastest', 'quickest'], ['fast', 'quick'], ['new', 'fresh'],
    ['small', 'compact'], ['large', 'expansive'], ['many', 'numerous'], ['various', 'diverse'], ['different', 'varied'],
    ['unique', 'distinctive'], ['custom', 'bespoke'], ['additional', 'extra'], ['whole', 'entire'], ['without', 'with no'],
    ['however', 'that said'], ['because', 'since'], ['also', 'additionally'], ['often', 'frequently'],
    ['you can', 'you may'], ['you will', 'you’ll'], ['you are', 'you’re'], ['it is', 'it’s'], ['it’s', 'it is'],
    ["doesn't", 'does not'], ["don't", 'do not'], ["isn't", 'is not'], ["aren't", 'are not'], ["won't", 'will not'],
    ["can't", 'cannot'], ["you're", 'you are'], ["you'll", 'you will'], ["it's", 'it is'], ["that's", 'that is'],
    ['this modpack', 'the modpack'], ['this resource pack', 'the resource pack'], ['this shader pack', 'the shader pack'],
    ['this plugin', 'the plugin'], ['this shader', 'the shader'], ['this mod', 'the mod'], ['this project', 'the project'],
    ['modpacks', 'mod packs'], ['modpack', 'mod pack'], ['resource packs', 'texture packs'], ['resource pack', 'texture pack'],
    ['mods', 'add-ons'], ['mod', 'add-on'], ['very', 'remarkably'], ['really', 'truly']
  ];

  const RU_PAIRS = [
    ['в настоящее время', 'сейчас'], ['большое количество', 'множество'], ['позволяет вам', 'даёт возможность'],
    ['позволяют вам', 'дают возможность'], ['позволяет', 'даёт возможность'], ['позволяют', 'дают возможность'],
    ['добавляют', 'привносят'], ['добавляет', 'привносит'], ['добавить', 'привнести'], ['добавлены', 'включены'],
    ['добавлена', 'включена'], ['добавлен', 'включён'], ['улучшают', 'совершенствуют'], ['улучшает', 'совершенствует'],
    ['улучшить', 'усовершенствовать'], ['улучшения', 'усовершенствования'], ['улучшение', 'усовершенствование'],
    ['используют', 'применяют'], ['использует', 'применяет'], ['использовать', 'применять'], ['используются', 'применяются'],
    ['используется', 'применяется'], ['создают', 'формируют'], ['создаёт', 'формирует'], ['создать', 'сформировать'],
    ['создана', 'разработана'], ['создан', 'разработан'], ['содержат', 'включают в себя'], ['содержит', 'включает в себя'],
    ['поддерживают', 'работают с'], ['поддерживает', 'работает с'], ['мощные', 'функциональные'], ['мощный', 'функциональный'],
    ['мощная', 'функциональная'], ['мощное', 'функциональное'], ['удобные', 'комфортные'], ['удобный', 'комфортный'],
    ['удобная', 'комфортная'], ['удобное', 'комфортное'], ['простые', 'несложные'], ['простой', 'несложный'],
    ['простая', 'несложная'], ['простое', 'несложное'], ['красивые', 'живописные'], ['красивый', 'живописный'],
    ['красивая', 'живописная'], ['красивое', 'живописное'], ['красиво', 'живописно'], ['быстрые', 'шустрые'],
    ['быстрый', 'шустрый'], ['быстрая', 'шустрая'], ['быстрое', 'шустрое'], ['быстро', 'шустро'], ['новые', 'свежие'],
    ['новый', 'свежий'], ['новая', 'свежая'], ['новое', 'свежее'], ['большие', 'крупные'], ['большой', 'крупный'],
    ['большая', 'крупная'], ['большое', 'крупное'], ['маленький', 'компактный'], ['маленькая', 'компактная'],
    ['небольшой', 'компактный'], ['небольшая', 'компактная'], ['различные', 'разнообразные'], ['различных', 'разнообразных'],
    ['разных', 'разнообразных'], ['также', 'помимо этого'], ['например', 'к примеру'], ['полностью', 'целиком'],
    ['отлично', 'превосходно'], ['отличный', 'превосходный'], ['отличная', 'превосходная'], ['помогают', 'содействуют'],
    ['помогает', 'содействует'], ['помочь', 'посодействовать'], ['включая', 'в том числе'], ['благодаря', 'за счёт'],
    ['очень', 'весьма'], ['множество', 'масса'], ['этот модпак', 'данная сборка'], ['этот ресурспак', 'данный ресурспак'],
    ['этот плагин', 'данный плагин'], ['этот шейдер', 'данный шейдер'], ['этот мод', 'данный мод']
  ];

  function buildPairMatcher(pairs) {
    const map = new Map();
    pairs.forEach(([from, to]) => { if (!map.has(from.toLowerCase())) map.set(from.toLowerCase(), to); });
    const keys = [...map.keys()].sort((a, b) => b.length - a.length)
      .map((k) => escapeRegExp(k).replace(/ +/g, '[ \\t]+'));
    const regex = new RegExp(`(?<![\\p{L}\\p{N}_-])(${keys.join('|')})(?![\\p{L}\\p{N}_-])`, 'giu');
    return { regex, map };
  }
  const EN_MATCHER = buildPairMatcher(EN_PAIRS);
  const RU_MATCHER = buildPairMatcher(RU_PAIRS);

  function matchCase(original, replacement) {
    if (!original) return replacement;
    if (original.length > 1 && original === original.toUpperCase() && original !== original.toLowerCase()) {
      return replacement.toUpperCase();
    }
    if (original[0] === original[0].toUpperCase() && original[0] !== original[0].toLowerCase()) {
      return replacement[0].toUpperCase() + replacement.slice(1);
    }
    return replacement;
  }

  function applyPairs(text, matcher) {
    return text.replace(matcher.regex, (matched) => {
      const replacement = matcher.map.get(matched.toLowerCase());
      return replacement ? matchCase(matched, replacement) : matched;
    });
  }

  const PROTECT_PATTERNS = [
    /```[\s\S]*?```/g,
    /`[^`\n]+`/g,
    /!\[[^\]]*\]\([^)]+\)/g,
    /\[[^\]]+\]\([^)]+\)/g,
    /https?:\/\/[^\s)]+/g,
    /<[^>]+>/g,
    /\b\d+(?:[.,]\d+)*(?:[-+][A-Za-z0-9.]+)?%?\b/g
  ];

  function protectText(text, extraTerms) {
    const store = [];
    const encodeIndex = (n) => String(n).split('').map((d) => String.fromCharCode(0xE010 + Number(d))).join('');
    const stash = (value) => {
      const token = `\uE000${encodeIndex(store.length)}\uE001`;
      store.push(value);
      return token;
    };
    let out = text;
    PROTECT_PATTERNS.forEach((re) => { out = out.replace(re, (m) => stash(m)); });
    const terms = (extraTerms || []).filter((t) => typeof t === 'string' && t.trim().length >= 3).sort((a, b) => b.length - a.length);
    terms.forEach((term) => {
      const re = new RegExp(escapeRegExp(term), 'gi');
      out = out.replace(re, (m) => stash(m));
    });
    return {
      text: out,
      restore: (value) => restorePlaceholders(value, /\uE000([\uE010-\uE019]+)\uE001/g, (m, encoded) => {
        const digits = [...encoded].map((ch) => ch.charCodeAt(0) - 0xE010).join('');
        const index = Number(digits);
        return Number.isInteger(index) && index >= 0 && index < store.length ? store[index] : '';
      })
    };
  }

  function localRewrite(text, type, options) {
    const opts = options || {};
    if (!text || typeof text !== 'string') return '';
    const protectedText = protectText(text, opts.protect);
    let out = applyPairs(protectedText.text, EN_MATCHER);
    out = applyPairs(out, RU_MATCHER);
    out = out.replace(/\b([Aa]) add-on\b/g, (m, article) => `${article}n add-on`);
    out = protectedText.restore(out).trim();
    const firstLetter = out.search(/[A-Za-zА-Яа-яЁё]/);
    if (firstLetter >= 0 && out[firstLetter] === out[firstLetter].toLowerCase() && out[firstLetter] !== out[firstLetter].toUpperCase()) {
      out = out.slice(0, firstLetter) + out[firstLetter].toUpperCase() + out.slice(firstLetter + 1);
    }
    if (opts.summary && out.toLowerCase() === text.trim().toLowerCase()) {
      out = `${typeLabel(type)} — ${out}`;
    }
    return out;
  }

  function localSummary(project) {
    const text = project.description || project.summary || '';
    const out = localRewrite(text, project.project_type || project.type || 'mod', { summary: true, protect: project.title ? [project.title] : [] });
    return out || 'Описание не указано.';
  }

  function llmPrompt(kind, type) {
    const common = 'Ты — редактор каталога контента Minecraft. Перефразируй текст так, чтобы он заметно отличался от оригинала, но сохранял все факты, смысл, названия, версии, числа и характеристики. Не добавляй новых фактов, оценок и не сокращай важное. Пиши на языке оригинала. Верни только сам текст без вступления, комментариев и кавычек.';
    if (kind === 'body') return `${common} Сохрани Markdown-разметку, ссылки и структуру списков.`;
    return `${common} Это краткое описание проекта типа «${typeLabel(type)}».`;
  }

  let llmWarned = false;

  async function llmRewrite(rawText, { projectId, kind, type }) {
    if (!rawText || !settings.apiKey) throw new Error('Не указан API-ключ');
    const limited = kind === 'body' ? rawText.slice(0, 8000) : rawText.slice(0, 2000);
    const key = `llm:${settings.apiModel}:${kind}:${projectId}:${hashString(limited)}`;
    const cached = readCache(key);
    if (cached && cached.fresh) return cached.data;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const endpoint = (settings.apiEndpoint || DEFAULT_SETTINGS.apiEndpoint).trim();
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${settings.apiKey}` },
        body: JSON.stringify({
          model: settings.apiModel || DEFAULT_SETTINGS.apiModel,
          temperature: 0.65,
          messages: [
            { role: 'system', content: llmPrompt(kind, type) },
            { role: 'user', content: limited }
          ]
        }),
        signal: controller.signal
      });
      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`LLM API ${response.status}${text ? ': ' + text.slice(0, 160) : ''}`);
      }
      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content ?? data?.message?.content ?? data?.response;
      if (typeof content !== 'string' || !content.trim()) throw new Error('LLM вернул пустой ответ');
      const result = content.trim();
      writeCache(key, result, CACHE_TTL.llm);
      return result;
    } finally {
      clearTimeout(timer);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Markdown renderer (safe, limited)                                  */
  /* ------------------------------------------------------------------ */

  function sanitizeUrl(url) {
    try {
      const parsed = new URL(url, window.location.href);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
    } catch (_) { /* invalid */ }
    return null;
  }

  function inlineFormat(text) {
    return text
      .replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_]+)__/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
      .replace(/(^|[^_\w])_([^_\n]+)_(?=[^_\w]|$)/g, '$1<em>$2</em>')
      .replace(/~~([^~]+)~~/g, '<del>$1</del>');
  }

  function renderMarkdown(markdown) {
    if (!markdown || !String(markdown).trim()) return '<p>Подробное описание отсутствует.</p>';
    let text = String(markdown).replace(/\r\n/g, '\n');
    text = text.replace(/<(script|style|iframe)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
    text = text.replace(/<br\s*\/?>/gi, '\n');
    text = text.replace(/<\/p\s*>/gi, '\n\n');
    text = text.replace(/<li\b[^>]*>/gi, '\n- ');
    text = text.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a\s*>/gi, (m, href, label) => {
      const cleanLabel = label.replace(/<[^>]+>/g, '').trim();
      return cleanLabel ? `[${cleanLabel}](${href})` : '';
    });
    text = text.replace(/<[^>]+>/g, '');
    text = text.replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, '');
    text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, '');
    text = text.replace(/\[\s*\]\([^)]*\)/g, '');
    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]*modrinth\.com[^)\s]*)\)/gi, '$1');
    text = text.replace(/https?:\/\/(?:www\.)?modrinth\.com\/[^\s<>"')]+/gi, '');
    text = text.replace(/\b(?:на\s+)?Modrinth\b[^.\n]*/gi, '');
    text = text.replace(/[ \t]+([.,;:!?])/g, '$1').replace(/\n{3,}/g, '\n\n');

    const store = [];
    const encodeIndex = (n) => String(n).split('').map((d) => String.fromCharCode(0xE110 + Number(d))).join('');
    const stash = (html) => {
      if (store.length >= 1000) return html;
      const token = `\uE100${encodeIndex(store.length)}\uE101`;
      store.push(html);
      return token;
    };

    text = text.replace(/```(?:([A-Za-z0-9_+-]+)[ \t]*\n)?([\s\S]*?)```/g, (m, lang, code) => {
      return stash(`<pre><code>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
    });
    text = text.replace(/`([^`\n]+)`/g, (m, code) => stash(`<code>${escapeHtml(code)}</code>`));
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (m, label, url) => {
      const cleanLabel = escapeHtml(label.replace(/[*_~`]/g, ''));
      if (/modrinth\.com/i.test(url)) return cleanLabel;
      const safe = sanitizeUrl(url);
      if (!safe) return cleanLabel;
      return stash(`<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${cleanLabel}</a>`);
    });
    text = text.replace(/&lt;?(https?:\/\/[^\s<]+?)&gt;?/g, (m, url) => {
      if (!/^https?:\/\//i.test(url)) return m;
      if (/modrinth\.com/i.test(url)) return '';
      return stash(`<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a>`);
    });

    text = escapeHtml(text);

    const lines = text.split('\n');
    let html = '';
    let para = [];
    let listType = null;
    let listItems = [];
    let quote = [];

    const flushPara = () => {
      if (!para.length) return;
      const block = para.join('\n').trim();
      para = [];
      if (block) html += `<p>${inlineFormat(block).replace(/\n/g, '<br>')}</p>`;
    };
    const flushList = () => {
      if (!listType) return;
      html += `<${listType}>${listItems.map((item) => `<li>${inlineFormat(item)}</li>`).join('')}</${listType}>`;
      listType = null;
      listItems = [];
    };
    const flushQuote = () => {
      if (!quote.length) return;
      const block = quote.join('\n').trim();
      quote = [];
      if (block) html += `<blockquote>${inlineFormat(block).replace(/\n/g, '<br>')}</blockquote>`;
    };
    const flushAll = () => { flushPara(); flushList(); flushQuote(); };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) { flushAll(); continue; }

      const tokenMatch = line.match(/^\uE100([\uE110-\uE119]+)\uE101$/);
      if (tokenMatch) {
        const tokenIndex = Number([...tokenMatch[1]].map((ch) => ch.charCodeAt(0) - 0xE110).join(''));
        const stored = store[tokenIndex] || '';
        if (/^<pre>/.test(stored)) {
          flushAll();
          html += stored;
        } else {
          flushList(); flushQuote();
          para.push(line);
        }
        continue;
      }

      const heading = line.match(/^(#{1,6})\s+(.+)$/);
      if (heading) {
        flushAll();
        const headingText = heading[2].replace(/[\uE100\uE101][\uE110-\uE119]*/g, '').trim();
        if (!headingText) continue;
        const level = heading[1].length <= 2 ? 3 : 4;
        html += `<h${level}>${inlineFormat(headingText)}</h${level}>`;
        continue;
      }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
        flushAll();
        html += '<hr>';
        continue;
      }
      const quoteMatch = line.match(/^&gt;\s?(.*)$/);
      if (quoteMatch) {
        flushPara(); flushList();
        quote.push(quoteMatch[1]);
        continue;
      }
      const listMatch = line.match(/^([-*+]|\d+[.)])\s+(.*)$/);
      if (listMatch) {
        flushPara(); flushQuote();
        const kind = /\d/.test(listMatch[1][0]) ? 'ol' : 'ul';
        if (listType && listType !== kind) flushList();
        listType = kind;
        listItems.push(listMatch[2]);
        continue;
      }
      if (listType) flushList();
      if (quote.length) flushQuote();
      para.push(line);
    }
    flushAll();
    return restorePlaceholders(html, /\uE100([\uE110-\uE119]+)\uE101/g, (_, encoded) => {
      const index = Number([...encoded].map((ch) => ch.charCodeAt(0) - 0xE110).join(''));
      return store[index] || '';
    });
  }

  /* ------------------------------------------------------------------ */
  /* Network + cached API helpers                                       */
  /* ------------------------------------------------------------------ */

  async function fetchJson(url, timeoutMs = 22000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal });
      if (!response.ok) {
        let detail = '';
        try { detail = (await response.text()).slice(0, 180); } catch (_) { /* ignore */ }
        throw new Error(`Сервис каталога ${response.status}${detail ? ': ' + detail : ''}`);
      }
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function cachedJson(url, ttl, cacheKey, transform) {
    const key = cacheKey || ('api:' + url);
    const cached = readCache(key);
    if (cached && cached.fresh) return cached.data;
    try {
      let data = await fetchJson(url);
      if (typeof transform === 'function') data = transform(data);
      writeCache(key, data, ttl);
      setApiStatus('ok');
      return data;
    } catch (error) {
      const stale = readCache(key, true);
      setApiStatus('err');
      if (stale) return stale.data;
      throw error;
    }
  }

  function buildSearchUrl({ type, query, version, loader, sort, offset, limit }) {
    const params = new URLSearchParams();
    params.set('query', query || '');
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    params.set('index', sort || 'downloads');
    const facets = [[`project_type:${type}`]];
    if (version) facets.push([`versions:${version}`]);
    if (loader) facets.push([`categories:${loader}`]);
    params.set('facets', JSON.stringify(facets));
    return `${API}/search?${params.toString()}`;
  }

  function searchProjects(offset) {
    const tab = TABS[state.tab];
    const url = buildSearchUrl({
      type: tab.type,
      query: state.query.trim(),
      version: state.version,
      loader: state.loader,
      sort: state.sort,
      offset,
      limit: PAGE_SIZE
    });
    return cachedJson(url, CACHE_TTL.search);
  }

  function getProject(id) {
    const url = `${API}/project/${encodeURIComponent(id)}`;
    return cachedJson(url, CACHE_TTL.project);
  }
  function getProjectVersions(id) {
    const url = `${API}/project/${encodeURIComponent(id)}/version`;
    return cachedJson(url, CACHE_TTL.versions, `api:versions:${id}`, (list) => {
      if (!Array.isArray(list)) return list;
      return list.slice(0, 120).map((v) => ({
        id: v.id,
        name: v.name,
        version_number: v.version_number,
        version_type: v.version_type,
        game_versions: v.game_versions,
        loaders: v.loaders,
        date_published: v.date_published,
        downloads: v.downloads,
        files: (v.files || []).map((f) => ({
          url: f.url,
          filename: f.filename,
          size: f.size,
          primary: f.primary
        }))
      }));
    });
  }
  function getGameVersions() {
    return cachedJson(`${API}/tag/game_version`, CACHE_TTL.tags);
  }

  /* ------------------------------------------------------------------ */
  /* Toasts + shared UI helpers                                         */
  /* ------------------------------------------------------------------ */

  function toast(message, type = 'info') {
    if (!els.toastStack) return;
    const node = document.createElement('div');
    const cls = type === 'error' ? ' error' : (type === 'egg' ? ' egg' : '');
    node.className = `toast${cls}`;
    node.textContent = message;
    els.toastStack.appendChild(node);
    setTimeout(() => {
      node.classList.add('out');
      setTimeout(() => node.remove(), 240);
    }, 4200);
  }

  /* ------------------------------------------------------------------ */
  /* Easter eggs + pixel effects                                        */
  /* ------------------------------------------------------------------ */

  const EGGS_KEY = 'kubohab.eggs.v2';

  function loadFoundEggs() {
    try {
      const value = JSON.parse(storageGet(EGGS_KEY) || '[]');
      return new Set(Array.isArray(value) ? value : []);
    } catch (_) { return new Set(); }
  }
  const foundEggs = loadFoundEggs();
  function saveFoundEggs() { storageSet(EGGS_KEY, JSON.stringify([...foundEggs])); }

  function reducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function spawnPixelBurst(options = {}) {
    if (reducedMotion()) return;
    const count = options.count || 34;
    let x = window.innerWidth / 2;
    let y = window.innerHeight * 0.4;
    const origin = options.origin;
    if (origin && typeof origin.getBoundingClientRect === 'function') {
      const rect = origin.getBoundingClientRect();
      if (rect.width || rect.height) {
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      }
    }
    const colors = ['#1BD96A', '#22C55E', '#7BF2A6', '#F4F6F4', '#FFD166'];
    for (let i = 0; i < count; i++) {
      const node = document.createElement('span');
      node.className = 'particle';
      const size = 4 + Math.floor(Math.random() * 5);
      const angle = Math.random() * Math.PI * 2;
      const distance = 55 + Math.random() * (options.spread || 150);
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      node.style.width = `${size}px`;
      node.style.height = `${size}px`;
      node.style.background = colors[i % colors.length];
      node.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
      node.style.setProperty('--dy', `${Math.sin(angle) * distance - 35}px`);
      node.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 540)}deg`);
      node.style.animation = `particleBurst ${620 + Math.round(Math.random() * 520)}ms cubic-bezier(.15, .7, .3, 1) forwards`;
      document.body.appendChild(node);
      setTimeout(() => node.remove(), 1300);
    }
  }

  function spawnCreeperWalk() {
    if (reducedMotion()) return;
    const walker = document.createElement('div');
    walker.className = 'creeper-walker';
    walker.setAttribute('aria-hidden', 'true');
    walker.innerHTML = creeperLogo();
    document.body.appendChild(walker);
    setTimeout(() => walker.remove(), 5600);
  }

  function showCreeperFlash() {
    if (reducedMotion()) return;
    const overlay = document.createElement('div');
    overlay.className = 'creeper-flash';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Пасхалка');
    overlay.innerHTML = `${creeperLogo()}<p>Пасхалка: крипер уже здесь. Кликните, чтобы прогнать</p>`;
    const close = () => {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      clearTimeout(timer);
    };
    const onKey = (event) => { if (event.key === 'Escape') close(); };
    const timer = setTimeout(close, 2400);
    overlay.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
  }

  function triggerEgg(id, message, options = {}) {
    const isNew = !foundEggs.has(id);
    foundEggs.add(id);
    saveFoundEggs();
    toast(`Пасхалка: ${message}`, 'egg');
    if (options.burst !== false) spawnPixelBurst({ origin: options.origin, count: options.count || 34 });
    if (options.creeper) spawnCreeperWalk();
    if (options.flash) showCreeperFlash();
    if (isNew && options.onNew) options.onNew();
  }

  const FOOTER_EGG_MESSAGES = [
    'в сундуке нашёлся алмаз и немного удачи.',
    'ссс... кажется, кто-то только что прошёл мимо.',
    'сегодня хороший день, чтобы начать новый мир.',
    'внутри записка: «Не копай вниз».',
    'редкий лут: +1 к вдохновению на постройку.',
    'крипер передаёт привет и обещает не взрывать базу.'
  ];
  let footerEggIndex = 0;
  let lastSearchEgg = '';

  function checkSearchEgg(value) {
    const query = String(value || '').trim().toLowerCase();
    if (!query) { lastSearchEgg = ''; return; }
    if (query === lastSearchEgg) return;
    if (query === 'creeper' || query === 'крипер') {
      lastSearchEgg = query;
      triggerEgg('search-creeper', 'сссс... кажется, за спиной кто-то есть.', { origin: els.searchInput, creeper: true, count: 20 });
    } else if (query === 'herobrine' || query === 'херобрин') {
      lastSearchEgg = query;
      triggerEgg('search-herobrine', 'он уже здесь. Не оборачивайся.', { origin: els.searchInput, count: 24 });
    }
  }

  function fallbackIconHtml() {
    return pixelSvg('mods', 'fallback-glyph');
  }

  function projectInitial(type) {
    if (type === 'shader') return 'shaders';
    if (type === 'resourcepack') return 'textures';
    if (type === 'plugin') return 'plugins';
    if (type === 'modpack') return 'modpacks';
    return 'mods';
  }

  /* ------------------------------------------------------------------ */
  /* Catalog state + rendering                                          */
  /* ------------------------------------------------------------------ */

  const state = {
    tab: 'mods',
    view: 'list',
    query: '',
    version: '',
    loader: '',
    sort: 'downloads',
    hits: [],
    total: 0,
    loading: false,
    seq: 0,
    lastLoadedTab: null,
    lastError: false,
    gameVersions: []
  };

  const FALLBACK_VERSIONS = ['1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.17.1', '1.16.5', '1.12.2'];

  function populateVersions(data) {
    let all = [];
    if (Array.isArray(data)) {
      all = data.filter((v) => v && v.version_type === 'release' && v.version).map((v) => v.version);
    }
    if (!all.length) all = FALLBACK_VERSIONS.slice();
    const newest = all.filter((v) => /^(26\.|1\.21\.)/.test(v)).slice(0, 24);
    const popularWanted = ['1.20.6', '1.20.4', '1.20.2', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.17.1', '1.16.5', '1.12.2'];
    const popular = popularWanted.filter((v) => all.includes(v));
    const groups = [];
    if (newest.length) groups.push(`<optgroup label="Новейшие и 1.21.x">${newest.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('')}</optgroup>`);
    if (popular.length) groups.push(`<optgroup label="Популярные">${popular.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('')}</optgroup>`);
    els.versionSelect.innerHTML = `<option value="">Любая версия</option>${groups.join('')}`;
    if (state.version) els.versionSelect.value = state.version;
    if (els.versionSelect.value !== state.version) state.version = '';
    els.versionSelect.value = state.version;
  }

  async function loadVersionOptions() {
    try {
      const data = await getGameVersions();
      state.gameVersions = data;
      populateVersions(data);
    } catch (error) {
      populateVersions(null);
    }
  }

  function renderLoaderOptions() {
    const tab = TABS[state.tab];
    const loaders = tab.loaders || [];
    if (!loaders.some(([value]) => value === state.loader)) state.loader = '';
    els.loaderField.hidden = loaders.length === 0;
    els.loaderSelect.disabled = loaders.length === 0;
    els.filterForm.classList.toggle('no-loader', loaders.length === 0);
    els.loaderSelect.innerHTML = `<option value="">Любой</option>${loaders.map(([value, label]) => `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`).join('')}`;
    els.loaderSelect.value = state.loader;
  }

  function updateTabChrome() {
    const tab = TABS[state.tab];
    els.sectionKicker.textContent = tab.kicker;
    els.sectionTitle.textContent = tab.title;
    els.sectionNote.textContent = tab.note;
    els.modpackSwitch.hidden = state.tab !== 'modpacks' || state.view === 'wheel';
    els.modpackListBtn.classList.toggle('is-active', state.view === 'list');
    els.wheelOpenBtn.classList.toggle('is-active', state.view === 'wheel');
    document.title = `${tab.title} — КУБОХАБ`;
    $$('.tab', els.mainTabs).forEach((btn) => {
      const active = btn.dataset.tab === state.tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) {
        btn.classList.remove('is-pop');
        void btn.offsetWidth;
        btn.classList.add('is-pop');
      }
    });
  }

  function renderActiveFilters() {
    const chips = [];
    if (state.query.trim()) chips.push({ key: 'query', label: `Поиск: «${state.query.trim()}»` });
    if (state.version) chips.push({ key: 'version', label: `Версия ${state.version}` });
    if (state.loader) chips.push({ key: 'loader', label: `Загрузчик ${categoryLabel(state.loader)}` });
    els.activeFilters.innerHTML = chips.map((chip) => (
      `<span class="filter-chip">${escapeHtml(chip.label)}<button type="button" data-clear-filter="${chip.key}" aria-label="Убрать фильтр ${escapeHtml(chip.label)}">×</button></span>`
    )).join('');
  }

  function cardTags(hit) {
    const source = Array.isArray(hit.display_categories) && hit.display_categories.length ? hit.display_categories : (hit.categories || []);
    const out = [];
    const seen = new Set();
    for (const cat of source) {
      if (seen.has(cat)) continue;
      if (LOADER_KEYS.has(cat)) continue;
      seen.add(cat);
      out.push({ text: categoryLabel(cat), cls: `cat cat-${categoryColorClass(cat)}` });
      if (out.length >= 3) break;
    }
    if (out.length < 3) {
      for (const cat of hit.categories || []) {
        if (out.length >= 3 || seen.has(cat) || !LOADER_KEYS.has(cat)) continue;
        seen.add(cat);
        out.push({ text: categoryLabel(cat), cls: 'loader' });
      }
    }
    if (!out.length && hit.categories) {
      for (const cat of hit.categories) {
        if (!seen.has(cat)) { seen.add(cat); out.push({ text: categoryLabel(cat), cls: LOADER_KEYS.has(cat) ? 'loader' : '' }); break; }
      }
    }
    if (!out.length && hit.versions && hit.versions.length) out.push({ text: hit.versions[0], cls: 'version' });
    return out;
  }

  function cardHTML(hit, index) {
    const type = hit.project_type || TABS[state.tab].type;
    const id = hit.project_id || hit.id || hit.slug;
    const title = hit.title || 'Без названия';
    const icon = hit.icon_url
      ? `<img src="${escapeHtml(hit.icon_url)}" alt="" loading="lazy" decoding="async">`
      : fallbackIconHtml();
    const desc = localSummary({ description: hit.description, project_type: type, title });
    const tags = cardTags(hit).map((tag) => `<span class="tag ${tag.cls}">${escapeHtml(tag.text)}</span>`).join('');
    const dateIso = hit.date_updated || hit.date_created || '';
    return `
      <article class="card" tabindex="0" role="button" data-id="${escapeHtml(id)}" data-slug="${escapeHtml(hit.slug || '')}" style="animation-delay:${Math.min(index * 24, 260)}ms" aria-label="Открыть проект ${escapeHtml(title)}">
        <div class="card-top">
          <div class="card-icon">${icon}</div>
          <div class="card-headings">
            <h3 class="card-title">${escapeHtml(title)}</h3>
            <p class="card-author">${escapeHtml(hit.author || 'Автор не указан')}</p>
          </div>
        </div>
        <div class="card-body">
          <p class="card-desc rewritten" title="Описание перефразировано локально">${escapeHtml(desc)}</p>
          <div class="card-tags">${tags}</div>
          <div class="card-stats">
            <span class="stat" title="${escapeHtml(fmtFull(hit.downloads))} загрузок"><span class="stat-icon">${pixelSvg('download')}</span>${escapeHtml(fmtNum(hit.downloads))}</span>
            <span class="stat" title="${escapeHtml(fmtFull(hit.follows))} подписчиков"><span class="stat-icon">${pixelSvg('heart')}</span>${escapeHtml(fmtNum(hit.follows))}</span>
            <span class="stat-date" title="${escapeHtml(fmtDate(dateIso))}">обновлён ${escapeHtml(timeAgo(dateIso))}</span>
          </div>
        </div>
      </article>`;
  }

  function renderSkeleton(count = 8) {
    els.cardsGrid.innerHTML = Array.from({ length: count }, () => '<div class="skeleton" aria-hidden="true"></div>').join('');
    els.cardsGrid.setAttribute('aria-busy', 'true');
  }

  function renderResults() {
    const hits = state.hits;
    els.cardsGrid.innerHTML = hits.map(cardHTML).join('');
    els.cardsGrid.setAttribute('aria-busy', 'false');
    els.emptyState.hidden = true;
    els.lastError = false;
    if (hits.length) {
      els.resultInfo.textContent = `Показано ${fmtFull(hits.length)} из ${fmtFull(state.total)} проектов в разделе «${TABS[state.tab].title}»`;
    } else {
      els.resultInfo.textContent = 'Ничего не найдено';
    }
    const hasMore = hits.length > 0 && hits.length < state.total;
    els.loadMoreBtn.hidden = !hasMore;
    els.loadMoreBtn.disabled = false;
    els.loadMoreBtn.textContent = 'Загрузить ещё';
    renderActiveFilters();
  }

  function showEmptyError(message) {
    state.lastError = true;
    els.cardsGrid.innerHTML = '';
    els.cardsGrid.setAttribute('aria-busy', 'false');
    els.resultInfo.textContent = 'Ошибка загрузки';
    const heading = els.emptyState.querySelector('h3');
    if (heading) heading.textContent = 'Не удалось загрузить каталог';
    els.emptyText.textContent = message || 'Проверьте подключение к интернету и попробуйте ещё раз.';
    els.emptyReset.textContent = 'Повторить';
    els.emptyState.hidden = false;
    els.loadMoreBtn.hidden = true;
    renderActiveFilters();
  }

  function showEmptyResult() {
    state.lastError = false;
    els.cardsGrid.innerHTML = '';
    els.cardsGrid.setAttribute('aria-busy', 'false');
    els.resultInfo.textContent = 'Ничего не найдено';
    const heading = els.emptyState.querySelector('h3');
    if (heading) heading.textContent = 'Ничего не нашлось';
    els.emptyText.textContent = TABS[state.tab].empty;
    els.emptyReset.textContent = 'Сбросить фильтры';
    els.emptyState.hidden = false;
    els.loadMoreBtn.hidden = true;
    renderActiveFilters();
  }

  async function loadProjects(reset = false) {
    const seq = ++state.seq;
    state.loading = true;
    const offset = reset ? 0 : state.hits.length;
    if (reset) {
      state.hits = [];
      state.total = 0;
      els.emptyState.hidden = true;
      els.loadMoreBtn.hidden = true;
      els.resultInfo.textContent = 'Загружаю проекты…';
      renderSkeleton(8);
      renderActiveFilters();
    } else {
      els.loadMoreBtn.disabled = true;
      els.loadMoreBtn.textContent = 'Загружаю…';
      els.cardsGrid.classList.add('is-loading');
    }
    try {
      const data = await searchProjects(offset);
      if (seq !== state.seq) return;
      const freshHits = Array.isArray(data.hits) ? data.hits : [];
      state.total = Number(data.total_hits) || freshHits.length;
      state.hits = reset ? freshHits : state.hits.concat(freshHits);
      if (!state.hits.length) {
        showEmptyResult();
      } else {
        renderResults();
      }
      setApiStatus('ok');
    } catch (error) {
      if (seq !== state.seq) return;
      if (reset || !state.hits.length) {
        showEmptyError('Проверьте подключение к интернету или попробуйте позже. Кэшированные данные тоже недоступны.');
      } else {
        toast('Не удалось догрузить проекты. Попробуйте ещё раз.', 'error');
        els.loadMoreBtn.disabled = false;
        els.loadMoreBtn.textContent = 'Загрузить ещё';
      }
    } finally {
      if (seq === state.seq) {
        state.loading = false;
        els.cardsGrid.classList.remove('is-loading');
        els.cardsGrid.setAttribute('aria-busy', 'false');
        if (els.loadMoreBtn.textContent === 'Загружаю…') {
          els.loadMoreBtn.disabled = false;
          els.loadMoreBtn.textContent = 'Загрузить ещё';
        }
      }
    }
  }

  function resetFilters() {
    state.query = '';
    state.version = '';
    state.loader = '';
    state.sort = 'downloads';
    els.searchInput.value = '';
    els.versionSelect.value = '';
    els.loaderSelect.value = '';
    els.sortSelect.value = 'downloads';
    loadProjects(true);
  }

  function findHit(id, slug) {
    return state.hits.find((h) => String(h.project_id || h.id || '') === String(id) || (slug && h.slug === slug)) || null;
  }

  /* ------------------------------------------------------------------ */
  /* Routing (hash)                                                     */
  /* ------------------------------------------------------------------ */

  function parseHash() {
    const raw = (window.location.hash || '').replace(/^#\/?/, '');
    const [tabPart, subPart] = raw.split('/');
    if (TABS[tabPart]) {
      return { tab: tabPart, view: tabPart === 'modpacks' && subPart === 'wheel' ? 'wheel' : 'list' };
    }
    return { tab: 'mods', view: 'list' };
  }

  function routeHash(tab, view) {
    return `#${tab}${tab === 'modpacks' && view === 'wheel' ? '/wheel' : ''}`;
  }

  function navigate(tab, view = 'list') {
    if (!TABS[tab]) tab = 'mods';
    const target = routeHash(tab, view);
    if (window.location.hash === target) {
      applyRoute(false);
    } else {
      window.location.hash = target;
    }
  }

  function applyRoute(initial) {
    const parsed = parseHash();
    const previousTab = state.tab;
    const tabChanged = parsed.tab !== state.tab;
    state.tab = parsed.tab;
    state.view = parsed.view;

    if (tabChanged || initial) {
      state.query = '';
      state.loader = '';
      els.searchInput.value = '';
      els.loaderSelect.value = '';
    }
    if (tabChanged && state.loading) state.seq++;
    renderLoaderOptions();
    updateTabChrome();

    if (state.tab === 'modpacks' && state.view === 'wheel') {
      enterWheelView();
      return;
    }

    leaveWheelView();
    els.catalog.classList.remove('wheel-mode');
    els.hero.hidden = false;
    els.listView.hidden = false;
    els.wheelSection.hidden = true;
    els.modpackSwitch.hidden = state.tab !== 'modpacks';

    const shouldLoad = initial || tabChanged || state.lastLoadedTab !== state.tab;
    if (shouldLoad) {
      state.lastLoadedTab = state.tab;
      loadProjects(true);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Overlays, modal helpers, lightbox                                  */
  /* ------------------------------------------------------------------ */

  const modalState = {
    lastFocus: null,
    token: 0,
    data: null,
    lastId: null,
    lastContext: 'catalog',
    lightbox: null
  };

  function anyOverlayOpen() {
    return !els.modalRoot.hidden || !els.settingsRoot.hidden || Boolean(modalState.lightbox);
  }

  function refreshBodyLock() {
    document.body.classList.toggle('no-scroll', anyOverlayOpen());
  }

  function openOverlay(root) {
    if (els.modalRoot.hidden && els.settingsRoot.hidden && !modalState.lightbox) modalState.lastFocus = document.activeElement;
    root.hidden = false;
    refreshBodyLock();
    const dialog = root.querySelector('.modal');
    setTimeout(() => { if (dialog && dialog.isConnected) dialog.focus({ preventScroll: true }); }, 30);
  }

  function closeOverlay(root) {
    if (!root || root.hidden) return;
    root.hidden = true;
    if (root === els.modalRoot) {
      modalState.token++;
      modalState.data = null;
      els.modalContent.innerHTML = '';
    }
    refreshBodyLock();
    if (!anyOverlayOpen() && modalState.lastFocus && modalState.lastFocus.isConnected) {
      const el = modalState.lastFocus;
      modalState.lastFocus = null;
      el.focus({ preventScroll: true });
    }
  }

  function closeLightbox() {
    if (!modalState.lightbox) return;
    modalState.lightbox.remove();
    modalState.lightbox = null;
    refreshBodyLock();
  }

  function openLightbox(url, alt) {
    closeLightbox();
    let safe = null;
    try {
      const parsed = new URL(url, window.location.href);
      if (['http:', 'https:', 'file:', 'blob:'].includes(parsed.protocol)) safe = parsed.href;
    } catch (_) { safe = null; }
    if (!safe) return;
    const wrap = document.createElement('div');
    wrap.className = 'lightbox';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', alt || 'Скриншот проекта');
    wrap.innerHTML = `<button class="lightbox-close" type="button" aria-label="Закрыть просмотр">×</button><img src="${escapeHtml(safe)}" alt="${escapeHtml(alt || '')}">`;
    wrap.addEventListener('click', (event) => {
      if (event.target === wrap || event.target.closest('.lightbox-close')) closeLightbox();
    });
    document.body.appendChild(wrap);
    modalState.lightbox = wrap;
    refreshBodyLock();
  }

  function topOverlayRoot() {
    if (modalState.lightbox) return modalState.lightbox;
    if (!els.settingsRoot.hidden) return els.settingsRoot.querySelector('.modal');
    if (!els.modalRoot.hidden) return els.modalRoot.querySelector('.modal');
    return null;
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (modalState.lightbox) { closeLightbox(); return; }
      if (!els.settingsRoot.hidden) { closeOverlay(els.settingsRoot); return; }
      if (!els.modalRoot.hidden) { closeOverlay(els.modalRoot); return; }
      return;
    }
    if (event.key === 'Tab') {
      const root = topOverlayRoot();
      if (!root) return;
      const focusables = $$('a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', root)
        .filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !root.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !root.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  /* ------------------------------------------------------------------ */
  /* Project modal                                                      */
  /* ------------------------------------------------------------------ */

  const LOADER_LABELS = {
    fabric: 'Fabric', forge: 'Forge', neoforge: 'NeoForge', quilt: 'Quilt', liteloader: 'LiteLoader',
    modloader: 'ModLoader', paper: 'Paper', spigot: 'Spigot', purpur: 'Purpur', bukkit: 'Bukkit',
    folia: 'Folia', velocity: 'Velocity', bungeecord: 'BungeeCord', waterfall: 'Waterfall',
    iris: 'Iris', optifine: 'OptiFine', canvas: 'Canvas', vanilla: 'Vanilla', minecraft: 'Minecraft', sponge: 'Sponge'
  };

  function loaderLabel(loader) {
    if (!loader) return 'Minecraft';
    return LOADER_LABELS[String(loader).toLowerCase()] || categoryLabel(loader);
  }

  function isStableGameVersion(gv) {
    return /^\d+\.\d+(?:\.\d+)?$/.test(String(gv || '').trim());
  }

  function buildVersionGroups(versions) {
    const groups = [];
    const seen = new Set();
    (versions || []).forEach((v) => {
      const file = primaryFile(v);
      if (!file || !file.url) return;
      const stableVersions = (v.game_versions || []).map(String).filter(isStableGameVersion);
      if (!stableVersions.length) return;
      const loaders = (v.loaders || []).filter(Boolean);
      const loaderList = loaders.length ? loaders : [''];
      stableVersions.forEach((gv) => {
        loaderList.forEach((loader) => {
          const key = `${loader || 'any'}|${gv}`;
          if (seen.has(key)) return;
          seen.add(key);
          groups.push({ key, loader, gameVersion: gv, version: v, label: `${loaderLabel(loader)} ${gv}` });
        });
      });
    });
    if (!groups.length) {
      const fallback = (versions || []).find((v) => {
        const file = primaryFile(v);
        return file && file.url;
      });
      if (fallback) groups.push({ key: 'latest|any', loader: '', gameVersion: '', version: fallback, label: 'Последняя доступная версия', fallback: true });
    }
    return groups;
  }

  function pickVersionGroup(groups) {
    if (!Array.isArray(groups) || !groups.length) return null;
    let list = groups.slice();
    if (state.version) {
      const byVersion = list.filter((g) => g.gameVersion === state.version);
      if (byVersion.length) list = byVersion;
    }
    if (state.loader) {
      const byLoader = list.filter((g) => g.loader === state.loader);
      if (byLoader.length) list = byLoader;
    }
    return list[0] || groups[0];
  }

  function primaryFile(version) {
    if (!version || !Array.isArray(version.files) || !version.files.length) return null;
    return version.files.find((f) => f.primary) || version.files[0];
  }

  function resolveAuthorUrl(project) {
    if (!project) return '';
    const kind = project.project_type || 'mod';
    return `https://modrinth.com/${kind}/${encodeURIComponent(project.slug || project.id)}`;
  }

  function bumpText(el) {
    if (!el) return;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
    setTimeout(() => el.classList.remove('bump'), 420);
  }

  function updateModalDownload(key) {
    const data = modalState.data;
    if (!data) return;
    const version = data.versionMap.get(key);
    if (!version) return;
    data.selectedVersionId = key;
    const file = primaryFile(version);
    const btn = document.getElementById('pmDownloadBtn');
    const label = document.getElementById('pmDownloadLabel');
    const fileInfo = document.getElementById('pmFileInfo');
    const meta = document.getElementById('pmVersionMeta');
    if (fileInfo) fileInfo.textContent = file ? `${file.filename} · ${fmtBytes(file.size)}` : 'Для этой версии файл не указан';
    if (meta) {
      const parts = [];
      if (version.game_versions && version.game_versions.length) parts.push(`Minecraft ${version.game_versions.slice(0, 4).join(', ')}`);
      if (version.loaders && version.loaders.length) parts.push(version.loaders.join(', '));
      if (version.version_type) parts.push(version.version_type);
      meta.textContent = parts.join(' · ');
    }
    if (!btn || !label) return;
    if (btn.dataset.loading === '1') return;
    if (!file || !file.url) {
      btn.disabled = true;
      btn.setAttribute('aria-disabled', 'true');
      btn.classList.add('is-disabled');
      label.textContent = 'Файл недоступен';
      return;
    }
    btn.disabled = false;
    btn.classList.remove('is-disabled');
    btn.removeAttribute('aria-disabled');
    const ext = (file.filename || '').match(/\.[A-Za-z0-9]{2,6}$/);
    const extLabel = ext ? ext[0].toLowerCase() : '';
    btn.dataset.fileUrl = file.url;
    btn.dataset.fileName = file.filename || 'download';
    if (extLabel === '.mrpack') label.textContent = 'Скачать архив';
    else label.textContent = extLabel ? `Скачать ${extLabel}` : 'Скачать файл';
    btn.title = file.filename || 'Скачать файл';
    bumpText(label);
  }

  async function downloadCurrentFile() {
    const data = modalState.data;
    if (!data) return;
    const version = data.versionMap.get(data.selectedVersionId);
    const file = primaryFile(version);
    if (!file || !file.url) {
      toast('Файл для выбранной версии недоступен.', 'error');
      return;
    }
    const btn = document.getElementById('pmDownloadBtn');
    const label = document.getElementById('pmDownloadLabel');
    if (!btn || !label || btn.dataset.loading === '1') return;
    const originalLabel = label.textContent;
    btn.dataset.loading = '1';
    btn.disabled = true;
    btn.classList.add('is-loading');
    label.textContent = 'Скачивание… 0%';
    try {
      const response = await fetch(file.url);
      if (!response.ok) throw new Error(`Сервер вернул ${response.status}`);
      const total = Number(response.headers.get('content-length')) || Number(file.size) || 0;
      let blob;
      if (response.body && typeof response.body.getReader === 'function' && total > 0) {
        const reader = response.body.getReader();
        const chunks = [];
        let received = 0;
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          chunks.push(chunk.value);
          received += chunk.value.length;
          const percent = Math.min(99, Math.round((received / total) * 100));
          label.textContent = `Скачивание… ${percent}%`;
        }
        blob = new Blob(chunks);
      } else {
        blob = await response.blob();
      }
      const filename = file.filename || 'file';
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
      label.textContent = 'Файл скачан';
      bumpText(label);
      toast(`Файл ${filename} скачан`, 'info');
    } catch (error) {
      console.warn('Direct download failed:', error);
      const link = document.createElement('a');
      link.href = file.url;
      link.download = file.filename || 'file';
      link.rel = 'noopener';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      label.textContent = 'Повторить скачивание';
      toast('Не удалось скачать файл напрямую. Попробуйте ещё раз.', 'error');
    } finally {
      btn.dataset.loading = '0';
      btn.disabled = false;
      btn.classList.remove('is-loading');
      setTimeout(() => {
        if (btn.isConnected && btn.dataset.loading !== '1' && label.isConnected) label.textContent = originalLabel;
      }, 3200);
    }
  }

  function extractModsFromBody(body) {
    const text = String(body || '');
    const found = [];
    const seen = new Set();
    const add = (name, slug) => {
      if (!slug || seen.has(slug)) return;
      const clean = String(name || slug).replace(/[*_`~]/g, '').replace(/\[|\]|\(|\)/g, '').replace(/modrinth/gi, '').trim();
      if (!clean) return;
      seen.add(slug);
      found.push({ name: clean.slice(0, 80), slug });
    };
    const mdLink = /\[([^\]]{2,90})\]\((https?:\/\/(?:www\.)?modrinth\.com\/(?:mod|plugin|datapack|resourcepack)\/([a-z0-9-]+)[^)]*)\)/gi;
    let m;
    while ((m = mdLink.exec(text)) !== null) add(m[1], m[3]);
    const htmlLink = /<a[^>]+href=["']https?:\/\/(?:www\.)?modrinth\.com\/(?:mod|plugin|datapack|resourcepack)\/([a-z0-9-]+)[^"']*["'][^>]*>([^<]{2,90})<\/a>/gi;
    while ((m = htmlLink.exec(text)) !== null) add(m[2], m[1]);
    const bare = /(?:^|[\s(])(https?:\/\/(?:www\.)?modrinth\.com\/(?:mod|plugin)\/([a-z0-9-]+))/gi;
    while ((m = bare.exec(text)) !== null) add(m[2].replace(/-/g, ' '), m[2]);
    return found.slice(0, 60);
  }

  function modRowHtml(mod) {
    return `<div class="mod-row" title="${escapeHtml(mod.name)}"><span class="mod-glyph">${pixelSvg('mods')}</span><span>${escapeHtml(mod.name)}</span></div>`;
  }

  function renderModsList(mods, total, fromMrpack) {
    const listEl = document.getElementById('pmModsList');
    const noteEl = document.getElementById('pmModsNote');
    if (!listEl) return;
    if (!mods.length) {
      listEl.innerHTML = '<p class="muted-note">Список модов пуст.</p>';
    } else {
      const shown = mods.slice(0, 40);
      listEl.innerHTML = shown.map(modRowHtml).join('') + (mods.length > 40 ? `<p class="muted-note">…и ещё ${mods.length - 40}</p>` : '');
    }
    if (noteEl) {
      if (fromMrpack) {
        noteEl.textContent = `Моды из файла сборки: ${fmtFull(total)} ${plural(total, 'мод', 'мода', 'модов')}. Показаны первые ${Math.min(40, mods.length)}.`;
      } else {
        noteEl.textContent = 'Моды найдены в описании сборки. Полный список можно загрузить из файла сборки.';
      }
    }
  }

  async function extractZipEntry(buffer, wantedName) {
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    const decoder = new TextDecoder('utf-8');
    const eocdSignature = 0x06054b50;
    let eocd = -1;
    const minPos = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minPos; i--) {
      if (view.getUint32(i, true) === eocdSignature) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Не найден конец ZIP-архива');
    const entries = view.getUint16(eocd + 10, true);
    let ptr = view.getUint32(eocd + 16, true);
    for (let n = 0; n < entries; n++) {
      if (ptr + 46 > bytes.length) break;
      if (view.getUint32(ptr, true) !== 0x02014b50) throw new Error('Повреждённая центральная директория ZIP');
      const method = view.getUint16(ptr + 10, true);
      const compressedSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localOffset = view.getUint32(ptr + 42, true);
      const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      if (name === wantedName) {
        if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) throw new Error('Повреждённый локальный заголовок ZIP');
        const localNameLen = view.getUint16(localOffset + 26, true);
        const localExtraLen = view.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + localNameLen + localExtraLen;
        const data = bytes.slice(dataStart, dataStart + compressedSize);
        if (method === 0) return decoder.decode(data);
        if (method === 8) {
          if (typeof DecompressionStream === 'undefined') throw new Error('Браузер не поддерживает распаковку deflate');
          const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
          return await new Response(stream).text();
        }
        throw new Error(`Неподдерживаемый метод сжатия ZIP: ${method}`);
      }
      ptr += 46 + nameLen + extraLen + commentLen;
    }
    throw new Error(`В архиве нет файла ${wantedName}`);
  }

  async function fetchRangeBytes(url, start, end, signal) {
    const response = await fetch(url, { headers: { Range: `bytes=${start}-${end}` }, signal });
    if (response.status !== 206 && response.status !== 200) throw new Error(`Сервер вернул ${response.status} на запрос диапазона`);
    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (response.status === 200) return bytes.subarray(start, end + 1);
    return bytes;
  }

  function findEocdInBytes(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const minPos = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minPos; i--) {
      if (view.getUint32(i, true) === 0x06054b50) return i;
    }
    return -1;
  }

  async function extractZipEntryRange(url, fileSize, wantedName, signal) {
    const size = Number(fileSize);
    if (!Number.isFinite(size) || size < 22) throw new Error('Неизвестный размер ZIP-архива');
    const tailLen = Math.min(size, 131072);
    const tailStart = size - tailLen;
    const tail = await fetchRangeBytes(url, tailStart, size - 1, signal);
    const eocdPos = findEocdInBytes(tail);
    if (eocdPos < 0) throw new Error('Не найден конец ZIP-архива');
    const tailView = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    const entries = tailView.getUint16(eocdPos + 10, true);
    const centralSize = tailView.getUint32(eocdPos + 12, true);
    const centralOffset = tailView.getUint32(eocdPos + 16, true);
    let central;
    if (centralOffset >= tailStart && centralOffset + centralSize <= size) {
      const startInTail = centralOffset - tailStart;
      central = tail.subarray(startInTail, startInTail + centralSize);
    } else {
      central = await fetchRangeBytes(url, centralOffset, centralOffset + centralSize - 1, signal);
    }
    const decoder = new TextDecoder('utf-8');
    const centralView = new DataView(central.buffer, central.byteOffset, central.byteLength);
    let ptr = 0;
    let found = null;
    for (let n = 0; n < entries; n++) {
      if (ptr + 46 > central.length) break;
      if (centralView.getUint32(ptr, true) !== 0x02014b50) throw new Error('Повреждённая центральная директория ZIP');
      const method = centralView.getUint16(ptr + 10, true);
      const compressedSize = centralView.getUint32(ptr + 20, true);
      const nameLen = centralView.getUint16(ptr + 28, true);
      const extraLen = centralView.getUint16(ptr + 30, true);
      const commentLen = centralView.getUint16(ptr + 32, true);
      const localOffset = centralView.getUint32(ptr + 42, true);
      const name = decoder.decode(central.subarray(ptr + 46, ptr + 46 + nameLen));
      if (name === wantedName) { found = { method, compressedSize, localOffset }; break; }
      ptr += 46 + nameLen + extraLen + commentLen;
    }
    if (!found) throw new Error(`В архиве нет файла ${wantedName}`);
    let header = await fetchRangeBytes(url, found.localOffset, Math.min(size - 1, found.localOffset + 511), signal);
    let headerView = new DataView(header.buffer, header.byteOffset, header.byteLength);
    if (headerView.getUint32(0, true) !== 0x04034b50) throw new Error('Повреждённый локальный заголовок ZIP');
    const localNameLen = headerView.getUint16(26, true);
    const localExtraLen = headerView.getUint16(28, true);
    const headerTotal = 30 + localNameLen + localExtraLen;
    if (headerTotal > header.length) {
      header = await fetchRangeBytes(url, found.localOffset, found.localOffset + headerTotal - 1, signal);
    }
    const dataStart = found.localOffset + headerTotal;
    const data = await fetchRangeBytes(url, dataStart, dataStart + found.compressedSize - 1, signal);
    if (found.method === 0) return decoder.decode(data);
    if (found.method === 8) {
      if (typeof DecompressionStream === 'undefined') throw new Error('Браузер не поддерживает распаковку deflate');
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return await new Response(stream).text();
    }
    throw new Error(`Неподдерживаемый метод сжатия ZIP: ${found.method}`);
  }

  async function fetchMrpackMods(file) {
    const cacheKey = `mrpack:${file.url}:${file.size || 0}`;
    const cached = readCache(cacheKey);
    if (cached && cached.fresh) return cached.data;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 40000);
    try {
      const size = Number(file.size) || 0;
      let manifestText;
      if (size > 4 * 1024 * 1024) {
        manifestText = await extractZipEntryRange(file.url, size, 'modrinth.index.json', controller.signal);
      } else {
        const response = await fetch(file.url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Не удалось открыть файл сборки (${response.status})`);
        const buffer = await response.arrayBuffer();
        manifestText = await extractZipEntry(buffer, 'modrinth.index.json');
      }
      const manifest = JSON.parse(manifestText);
      const files = Array.isArray(manifest.files) ? manifest.files : [];
      const mods = files.map((entry) => {
        const path = String(entry.path || '');
        const base = path.split('/').pop() || path;
        return { name: base.replace(/\.jar$/i, '') || 'mod' };
      }).filter(Boolean);
      const result = { total: mods.length, mods: mods.slice(0, 120) };
      writeCache(cacheKey, result, CACHE_TTL.mrpack);
      return result;
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadMrpackIntoModal(token) {
    const data = modalState.data;
    if (!data || data.token !== token || data.mrpackLoading) return;
    const version = data.versionMap.get(data.selectedVersionId);
    const file = primaryFile(version);
    const btn = document.getElementById('pmLoadMrpack');
    if (!file) {
      if (btn) { btn.disabled = true; btn.textContent = 'Файл недоступен'; }
      return;
    }
    data.mrpackLoading = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Читаю список модов…'; }
    try {
      const result = await fetchMrpackMods(file);
      if (token !== modalState.token || !modalState.data || modalState.data.token !== token) return;
      if (!result.total) {
        if (btn) { btn.disabled = false; btn.textContent = 'Попробовать снова'; }
        const noteEl = document.getElementById('pmModsNote');
        if (noteEl) noteEl.textContent = 'В файле сборки не оказалось модов.';
        return;
      }
      modalState.data.mrpackLoaded = true;
      modalState.data.mrpackMods = result.mods;
      renderModsList(result.mods, result.total, true);
      if (btn) btn.style.display = 'none';
    } catch (error) {
      if (token !== modalState.token) return;
      if (btn) { btn.disabled = false; btn.textContent = 'Попробовать снова'; }
      toast(`Не удалось прочитать список модов: ${error.message}`, 'error');
    } finally {
      if (modalState.data && modalState.data.token === token) modalState.data.mrpackLoading = false;
    }
  }

  function maybeUpgradeModalWithLlm(token) {
    if (settings.rewriteMode !== 'llm' || !settings.apiKey || !modalState.data || modalState.data.token !== token) return;
    const data = modalState.data;
    const project = data.project;
    const rawSummary = project.description || '';
    const rawBody = project.body || '';
    const badgeS = document.getElementById('pmSummaryBadge');
    const badgeB = document.getElementById('pmBodyBadge');
    const setBadge = (el, text, cls) => { if (el) { el.textContent = text; el.className = `rewrite-badge ${cls}`; } };
    if (rawSummary) setBadge(badgeS, 'LLM перефразирует…', 'llm');
    if (rawBody) setBadge(badgeB, 'LLM перефразирует…', 'llm');

    const run = async (kind, raw, apply, badge) => {
      try {
        const out = await llmRewrite(raw, { projectId: project.id, kind, type: project.project_type });
        if (token !== modalState.token || !modalState.data || modalState.data.token !== token) return;
        apply(out);
        setBadge(badge, 'LLM-перефраз', 'llm');
      } catch (error) {
        if (token !== modalState.token) return;
        console.warn('LLM rewrite failed:', error);
        setBadge(badge, 'локальный перефраз (LLM недоступен)', 'fallback');
        if (!llmWarned) {
          llmWarned = true;
          toast('LLM недоступен — описания перефразированы локально', 'error');
        }
      }
    };

    if (rawSummary) {
      run('summary', rawSummary, (out) => {
        const el = document.getElementById('pmSummary');
        if (el) el.textContent = out;
      }, badgeS);
    }
    if (rawBody) {
      run('body', rawBody, (out) => {
        const el = document.getElementById('pmBody');
        if (el) el.innerHTML = renderMarkdown(out);
      }, badgeB);
    }
  }

  function projectHeroStats(project) {
    const license = project.license && (project.license.id || project.license.name) ? String(project.license.id || project.license.name) : '—';
    return `
      <div class="project-stats">
        <div class="stat-tile"><span class="stat-icon">${pixelSvg('download')}</span><div><strong title="${escapeHtml(fmtFull(project.downloads))}">${escapeHtml(fmtNum(project.downloads))}</strong><small>загрузок</small></div></div>
        <div class="stat-tile"><span class="stat-icon">${pixelSvg('heart')}</span><div><strong title="${escapeHtml(fmtFull(project.followers))}">${escapeHtml(fmtNum(project.followers))}</strong><small>подписчиков</small></div></div>
        <div class="stat-tile"><span class="stat-icon">${pixelSvg('clock')}</span><div><strong title="${escapeHtml(fmtDate(project.updated))}">${escapeHtml(timeAgo(project.updated))}</strong><small>обновлён</small></div></div>
        <div class="stat-tile"><span class="stat-icon">${pixelSvg('shield')}</span><div><strong title="${escapeHtml(license)}">${escapeHtml(license.toUpperCase())}</strong><small>лицензия</small></div></div>
      </div>`;
  }

  function renderProjectModal(hit, project, versions, opts, token) {
    const type = project.project_type || TABS[state.tab].type;
    const info = typeInfo(type);
    const versionsList = Array.isArray(versions) ? versions : [];
    const groups = buildVersionGroups(versionsList);
    const selectedGroup = pickVersionGroup(groups);
    const versionMap = new Map();
    groups.forEach((g) => versionMap.set(g.key, g.version));
    const selectedKey = selectedGroup ? selectedGroup.key : '';

    const summaryRaw = project.description || hit?.description || '';
    const summaryLocal = localRewrite(summaryRaw, type, { summary: true, protect: [project.title] });
    const bodyRaw = project.body || '';
    const bodyLocal = localRewrite(bodyRaw, type, { protect: [project.title] });
    const bodyHtml = renderMarkdown(bodyLocal);

    const gallery = Array.isArray(project.gallery) ? project.gallery.filter((g) => g && (g.raw_url || g.url)).slice(0, 8) : [];
    const galleryHtml = gallery.length
      ? `<div class="gallery" aria-label="Скриншоты проекта">${gallery.map((g, i) => {
          const full = g.raw_url || g.url;
          const thumb = g.url || full;
          const alt = g.title || `${project.title} — скриншот ${i + 1}`;
          return `<button type="button" data-lightbox="${escapeHtml(full)}" data-lightbox-alt="${escapeHtml(alt)}" aria-label="Открыть скриншот: ${escapeHtml(alt)}"><img src="${escapeHtml(thumb)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async"></button>`;
        }).join('')}</div>`
      : '<p class="no-gallery">Автор не добавил скриншоты — смотрите иконку и описание.</p>';

    const trashTags = [];
    const seenTags = new Set();
    (project.categories || []).forEach((cat) => {
      if (LOADER_KEYS.has(cat) || seenTags.has(cat)) return;
      seenTags.add(cat);
      trashTags.push(`<span class="tag cat cat-${categoryColorClass(cat)}">${escapeHtml(categoryLabel(cat))}</span>`);
    });
    (project.loaders || []).forEach((loader) => {
      if (seenTags.has(loader)) return;
      seenTags.add(loader);
      trashTags.push(`<span class="tag loader">${escapeHtml(categoryLabel(loader))}</span>`);
    });
    (project.game_versions || []).slice(0, 6).forEach((v) => trashTags.push(`<span class="tag version">${escapeHtml(v)}</span>`));

    const bodyMods = type === 'modpack' ? extractModsFromBody(project.body || '') : [];
    const modsBlock = type === 'modpack' ? `
      <div class="side-card" id="pmModsCard">
        <h3>Основные моды</h3>
        <div class="mods-list" id="pmModsList">
          ${bodyMods.length ? bodyMods.map(modRowHtml).join('') : '<p class="muted-note">В описании нет списка модов. Его можно загрузить из файла сборки.</p>'}
        </div>
        <p class="muted-note" id="pmModsNote">${bodyMods.length ? 'Моды найдены в описании сборки.' : 'Нажмите кнопку ниже, чтобы загрузить список модов из файла сборки.'}</p>
        <button class="btn btn-ghost" id="pmLoadMrpack" type="button">Загрузить список модов</button>
      </div>` : '';

    const links = [];
    if (project.source_url) links.push(`<a href="${escapeHtml(sanitizeUrl(project.source_url) || '#')}" target="_blank" rel="noopener noreferrer"><span class="action-icon">${pixelSvg('external')}</span> Исходный код</a>`);
    if (project.issues_url) links.push(`<a href="${escapeHtml(sanitizeUrl(project.issues_url) || '#')}" target="_blank" rel="noopener noreferrer"><span class="action-icon">${pixelSvg('external')}</span> Сообщить об ошибке</a>`);
    if (project.wiki_url) links.push(`<a href="${escapeHtml(sanitizeUrl(project.wiki_url) || '#')}" target="_blank" rel="noopener noreferrer"><span class="action-icon">${pixelSvg('external')}</span> Вики</a>`);
    if (project.discord_url) links.push(`<a href="${escapeHtml(sanitizeUrl(project.discord_url) || '#')}" target="_blank" rel="noopener noreferrer"><span class="action-icon">${pixelSvg('external')}</span> Discord</a>`);

    const optionGroups = groups.slice(0, 60);
    if (selectedGroup && !optionGroups.includes(selectedGroup)) optionGroups.unshift(selectedGroup);
    const versionOptions = optionGroups.map((g) => {
      return `<option value="${escapeHtml(g.key)}" ${g.key === selectedKey ? 'selected' : ''}>${escapeHtml(g.label)}</option>`;
    }).join('');

    const iconUrl = project.icon_url || hit?.icon_url || '';
    const iconHtml = iconUrl
      ? `<img class="project-icon" id="pmIcon" src="${escapeHtml(iconUrl)}" alt="" loading="eager" decoding="async">`
      : `<div class="project-icon project-icon-fallback">${pixelSvg(projectInitial(type))}</div>`;
    const authorUrl = resolveAuthorUrl(project);

    els.modalContent.innerHTML = `
      <div class="project-hero">
        <div class="project-hero-top">
          ${iconHtml}
          <div class="project-title-wrap">
            <div class="project-badges">
              <span class="proj-badge">${escapeHtml(info.badge)}</span>
              ${opts.context === 'wheel' ? '<span class="proj-badge neutral">Колесо Фортуны</span>' : ''}
              ${project.featured ? '<span class="proj-badge neutral">Рекомендуемое</span>' : ''}
            </div>
            <h2 class="project-title" id="modalTitle">${escapeHtml(project.title || 'Без названия')}</h2>
            <p class="project-sub" id="pmSummary">${escapeHtml(summaryLocal || 'Описание не указано.')}</p>
            <div class="rewrite-toolbar">
              <span class="rewrite-badge" id="pmSummaryBadge">локальный перефраз</span>
            </div>
          </div>
        </div>
        ${projectHeroStats(project)}
        <div class="project-download" id="pmDownloadBox">
          <label class="download-version">
            <span>Версия для скачивания</span>
            <select id="pmVersionSelect" ${groups.length ? '' : 'disabled'}>${versionOptions || '<option value="">Нет версий</option>'}</select>
          </label>
          <div class="download-file">
            <span id="pmFileInfo">Файл не выбран</span>
            <span id="pmVersionMeta" class="muted-note"></span>
          </div>
          <div class="download-actions">
            <button class="btn btn-primary pixel-btn" id="pmDownloadBtn" type="button"><span class="action-icon">${pixelSvg('download')}</span><span id="pmDownloadLabel" class="btn-label">Скачать</span></button>
            <a class="btn btn-ghost author-btn" id="pmAuthorBtn" href="${escapeHtml(authorUrl)}" target="_blank" rel="noopener noreferrer" title="Открыть официальную страницу установки в новой вкладке"><span class="action-icon">${pixelSvg('external')}</span>Скачать у автора</a>
          </div>
        </div>
      </div>
      <div class="project-body">
        <div class="project-main">
          ${galleryHtml}
          <div class="rewrite-block">
            <div class="pm-section-head">
              <h3 class="block-title">Подробное описание</h3>
              <span class="rewrite-badge" id="pmBodyBadge">локальный перефраз</span>
            </div>
            <div class="rewrite-text markdown" id="pmBody">${bodyHtml}</div>
            <p class="source-note">Текст автоматически переработан для КУБОХАБ: формулировки могут отличаться от исходного описания, факты и характеристики сохранены.</p>
          </div>
        </div>
        <aside class="project-side">
          <div class="side-card">
            <h3>Категории и версии</h3>
            <div class="project-tags">${trashTags.join('') || '<span class="tag">Без тегов</span>'}</div>
          </div>
          ${modsBlock}
          ${links.length ? `<div class="side-card">
            <h3>Полезные ссылки</h3>
            <div class="side-links">${links.join('')}</div>
          </div>` : ''}
          ${opts.context === 'wheel' ? '<button class="btn btn-primary pixel-btn" id="pmSpinAgain" type="button"><span class="action-icon">' + pixelSvg('wheel') + '</span>Крутить ещё</button>' : ''}
          <p class="muted-note">Скачивание запускается прямо на сайте. Файлы не хранятся на КУБОХАБе.</p>
        </aside>
      </div>`;

    modalState.data = {
      token,
      project,
      versions: versionsList,
      versionMap,
      selectedVersionId: selectedKey,
      hit: hit || {},
      context: opts.context || 'catalog',
      mrpackLoading: false,
      mrpackLoaded: false,
      mrpackMods: null
    };

    if (selectedKey) updateModalDownload(selectedKey);
    else {
      const btn = document.getElementById('pmDownloadBtn');
      const label = document.getElementById('pmDownloadLabel');
      if (btn) { btn.disabled = true; btn.setAttribute('aria-disabled', 'true'); btn.classList.add('is-disabled'); }
      if (label) label.textContent = 'Нет файлов';
    }

    els.projectModal.scrollTop = 0;
    maybeUpgradeModalWithLlm(token);

    if (type === 'modpack' && opts.context === 'wheel' && bodyMods.length < 3) {
      const version = versionMap.get(selectedKey);
      const file = primaryFile(version);
      if (file && file.url) setTimeout(() => loadMrpackIntoModal(token), 120);
    }
  }

  function showModalError(message) {
    els.modalContent.innerHTML = `
      <div class="modal-error">
        <h2 id="modalTitle">Не удалось открыть проект</h2>
        <p>${escapeHtml(message || 'Проверьте подключение к интернету и попробуйте ещё раз.')}</p>
        <button class="btn btn-primary pixel-btn" id="pmRetry" type="button"><span class="action-icon">${pixelSvg('retry')}</span>Повторить</button>
      </div>`;
  }

  async function openProjectModal(hitOrId, opts = {}) {
    const hit = typeof hitOrId === 'string' ? null : hitOrId;
    const id = typeof hitOrId === 'string' ? hitOrId : (hit && (hit.project_id || hit.id || hit.slug));
    if (!id) return;
    const token = ++modalState.token;
    modalState.lastId = id;
    modalState.lastContext = opts.context || 'catalog';
    modalState.data = null;

    els.modalContent.innerHTML = `
      <div class="modal-loading" aria-busy="true">
        <span id="modalTitle" class="visually-hidden">Загрузка проекта</span>
        <div class="skeleton-line w-30"></div>
        <div class="skeleton-line w-70 tall"></div>
        <div class="skeleton-line w-90"></div>
        <div class="skeleton-line w-80"></div>
        <div class="skeleton-line w-60"></div>
      </div>`;
    openOverlay(els.modalRoot);
    const modal = els.projectModal;
    if (modal) modal.scrollTop = 0;

    try {
      const [project, versions] = await Promise.all([getProject(id), getProjectVersions(id)]);
      if (token !== modalState.token) return;
      renderProjectModal(hit, project, versions, { context: modalState.lastContext }, token);
      setApiStatus('ok');
    } catch (error) {
      if (token !== modalState.token) return;
      showModalError(error && error.name === 'AbortError' ? 'Превышено время ожидания ответа сервиса.' : 'Не удалось получить данные проекта. Проверьте соединение и попробуйте ещё раз.');
    }
  }

  els.modalContent.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'pmVersionSelect') {
      updateModalDownload(event.target.value);
      if (modalState.data && modalState.data.context === 'wheel' && modalState.data.project && modalState.data.project.project_type === 'modpack') {
        modalState.data.mrpackLoaded = false;
        const btn = document.getElementById('pmLoadMrpack');
        if (btn) { btn.style.display = ''; btn.disabled = false; btn.textContent = 'Загрузить список модов'; }
        loadMrpackIntoModal(modalState.token);
      }
    }
  });

  els.modalContent.addEventListener('click', (event) => {
    const downloadBtn = event.target.closest('#pmDownloadBtn');
    if (downloadBtn) {
      downloadCurrentFile();
      return;
    }
    const lightboxBtn = event.target.closest('[data-lightbox]');
    if (lightboxBtn) {
      openLightbox(lightboxBtn.dataset.lightbox, lightboxBtn.dataset.lightboxAlt || '');
      return;
    }
    const retry = event.target.closest('#pmRetry');
    if (retry) {
      openProjectModal(modalState.lastId, { context: modalState.lastContext });
      return;
    }
    const mrpack = event.target.closest('#pmLoadMrpack');
    if (mrpack) {
      loadMrpackIntoModal(modalState.token);
      return;
    }
    const spinAgain = event.target.closest('#pmSpinAgain');
    if (spinAgain) {
      closeOverlay(els.modalRoot);
      setTimeout(() => { if (typeof startSpin === 'function') startSpin(); }, 280);
    }
  });

  /* ------------------------------------------------------------------ */
  /* Settings modal                                                     */
  /* ------------------------------------------------------------------ */

  function updateCacheInfo() {
    if (!els.cacheInfo) return;
    const stats = getCacheStats();
    if (!stats.available) {
      els.cacheInfo.textContent = 'localStorage недоступен — кэш живёт только в памяти вкладки.';
      return;
    }
    const word = plural(stats.count, 'запись', 'записи', 'записей');
    els.cacheInfo.textContent = `${fullFmt.format(stats.count)} ${word} · ${fmtBytes(stats.bytes)}. Здесь хранятся ответы каталога и результаты LLM-перефраза.`;
  }

  function openSettings() {
    const mode = settings.rewriteMode === 'llm' ? els.modeLlm : els.modeLocal;
    if (mode) mode.checked = true;
    els.apiKeyInput.value = settings.apiKey || '';
    els.apiEndpointInput.value = settings.apiEndpoint || DEFAULT_SETTINGS.apiEndpoint;
    els.apiModelInput.value = settings.apiModel || DEFAULT_SETTINGS.apiModel;
    updateCacheInfo();
    openOverlay(els.settingsRoot);
  }

  function saveSettingsFromForm() {
    const selected = els.settingsForm.querySelector('input[name="rewriteMode"]:checked');
    const mode = selected && selected.value === 'llm' ? 'llm' : 'local';
    const apiKey = els.apiKeyInput.value.trim();
    const endpoint = els.apiEndpointInput.value.trim() || DEFAULT_SETTINGS.apiEndpoint;
    const model = els.apiModelInput.value.trim() || DEFAULT_SETTINGS.apiModel;

    if (mode === 'llm') {
      if (!apiKey) {
        toast('Укажите API-ключ для LLM или выберите локальный режим.', 'error');
        els.apiKeyInput.focus();
        return;
      }
      const safeEndpoint = sanitizeUrl(endpoint);
      if (!safeEndpoint) {
        toast('Адрес API должен начинаться с http:// или https://', 'error');
        els.apiEndpointInput.focus();
        return;
      }
      if (!model) {
        toast('Укажите название модели.', 'error');
        els.apiModelInput.focus();
        return;
      }
    }

    settings = Object.assign({}, settings, {
      rewriteMode: mode,
      apiKey,
      apiEndpoint: endpoint,
      apiModel: model
    });
    persistSettings();
    closeOverlay(els.settingsRoot);
    toast('Настройки сохранены', 'info');
  }

  /* ------------------------------------------------------------------ */
  /* Sound synthesis (Web Audio API)                                    */
  /* ------------------------------------------------------------------ */

  ICONS.mute = ['....#...', '##.##...', '.##.#.#.', '..####.#', '..###..#', '.##.#.#.', '##.##...', '....#...'];
  let audioCtx = null;

  function ensureAudio() {
    if (!settings.sound) return null;
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      if (!audioCtx) audioCtx = new AudioCtor();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch (_) { return null; }
  }

  function updateSoundUI() {
    if (els.soundSlot) els.soundSlot.innerHTML = pixelSvg(settings.sound ? 'sound' : 'mute');
    if (!els.soundToggle) return;
    els.soundToggle.setAttribute('aria-pressed', settings.sound ? 'true' : 'false');
    els.soundToggle.title = settings.sound ? 'Звук колеса включён' : 'Звук колеса выключен';
    els.soundToggle.setAttribute('aria-label', settings.sound ? 'Выключить звук колеса фортуны' : 'Включить звук колеса фортуны');
  }

  function playTone(ctx, freq, delay, duration, volume, type) {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playTick(volume = 0.06) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const freq = 780 + Math.random() * 360;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(140, freq * 0.52), t + 0.055);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);
      const thunk = ctx.createOscillator();
      const thunkGain = ctx.createGain();
      thunk.type = 'triangle';
      thunk.frequency.setValueAtTime(170, t);
      thunk.frequency.exponentialRampToValueAtTime(90, t + 0.04);
      thunkGain.gain.setValueAtTime(volume * 0.8, t);
      thunkGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      thunk.connect(thunkGain).connect(ctx.destination);
      thunk.start(t);
      thunk.stop(t + 0.06);
    } catch (_) { /* ignore audio errors */ }
  }

  function playFanfare() {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        playTone(ctx, freq, i * 0.095, 0.28, 0.065, 'square');
        playTone(ctx, freq / 2, i * 0.095, 0.22, 0.03, 'triangle');
      });
    } catch (_) { /* ignore audio errors */ }
  }

  /* ------------------------------------------------------------------ */
  /* Optional ambient music (Web Audio API)                             */
  /* ------------------------------------------------------------------ */

  const musicState = {
    ctx: null,
    master: null,
    timer: null,
    playing: false,
    chordIndex: 0,
    autostartArmed: false
  };

  const MUSIC_CHORDS = [
    [130.81, 196.00, 329.63, 493.88],
    [110.00, 164.81, 261.63, 392.00],
    [87.31, 130.81, 220.00, 329.63],
    [98.00, 146.83, 246.94, 392.00]
  ];
  const MUSIC_BELLS = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];

  function createMusicReverb(ctx) {
    const seconds = 3.2;
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.4);
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  function ensureMusicContext() {
    if (musicState.ctx) return musicState.ctx;
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      const ctx = new AudioCtor();
      const master = ctx.createGain();
      master.gain.value = 0.0001;
      const dry = ctx.createGain();
      dry.gain.value = 0.72;
      const wet = ctx.createGain();
      wet.gain.value = 0.34;
      const reverb = createMusicReverb(ctx);
      master.connect(dry).connect(ctx.destination);
      master.connect(reverb).connect(wet).connect(ctx.destination);
      musicState.ctx = ctx;
      musicState.master = master;
      return ctx;
    } catch (_) { return null; }
  }

  function schedulePadNote(ctx, freq, start, duration, volume, type) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, start);
    filter.frequency.linearRampToValueAtTime(1500, start + duration * 0.5);
    filter.frequency.linearRampToValueAtTime(800, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 1.8);
    gain.gain.setValueAtTime(volume, Math.max(start + 1.9, start + duration - 2.1));
    gain.gain.linearRampToValueAtTime(0.0001, start + duration);
    osc.connect(filter).connect(gain).connect(musicState.master);
    osc.start(start);
    osc.stop(start + duration + 0.1);
  }

  function scheduleBellNote(ctx, freq, start, volume) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.6);
    osc.connect(gain).connect(musicState.master);
    osc.start(start);
    osc.stop(start + 2.7);
  }

  function scheduleMusicChord() {
    const ctx = musicState.ctx;
    if (!ctx || !musicState.master) return;
    const now = ctx.currentTime + 0.08;
    const chord = MUSIC_CHORDS[musicState.chordIndex % MUSIC_CHORDS.length];
    musicState.chordIndex++;
    const duration = 7.6;
    chord.forEach((freq, index) => {
      schedulePadNote(ctx, freq, now + index * 0.06, duration, 0.055 / (1 + index * 0.16), index % 2 ? 'triangle' : 'sine');
      schedulePadNote(ctx, freq * 2, now + 0.12 + index * 0.04, duration * 0.85, 0.012, 'sine');
    });
    for (let i = 0; i < 3; i++) {
      const delay = 1.1 + Math.random() * 4.8;
      const freq = MUSIC_BELLS[Math.floor(Math.random() * MUSIC_BELLS.length)];
      scheduleBellNote(ctx, freq, now + delay, 0.031);
    }
  }

  function startMusic() {
    const ctx = ensureMusicContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const master = musicState.master;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.linearRampToValueAtTime(0.14, now + 2.2);
    clearInterval(musicState.timer);
    scheduleMusicChord();
    musicState.timer = setInterval(scheduleMusicChord, 6800);
    musicState.playing = true;
    updateMusicUI();
    return true;
  }

  function stopMusic() {
    clearInterval(musicState.timer);
    musicState.timer = null;
    musicState.playing = false;
    const ctx = musicState.ctx;
    if (ctx && musicState.master) {
      const now = ctx.currentTime;
      musicState.master.gain.cancelScheduledValues(now);
      musicState.master.gain.setValueAtTime(Math.max(0.0001, musicState.master.gain.value), now);
      musicState.master.gain.linearRampToValueAtTime(0.0001, now + 1.1);
    }
    updateMusicUI();
  }

  function updateMusicUI() {
    const playing = Boolean(settings.music);
    if (els.musicToggle) {
      els.musicToggle.classList.toggle('is-playing', playing);
      els.musicToggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
      const label = playing ? 'Выключить фоновую музыку' : 'Включить фоновую музыку';
      els.musicToggle.setAttribute('aria-label', label);
      els.musicToggle.title = label;
    }
    if (els.musicPromoBtn) {
      els.musicPromoBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      els.musicPromoBtn.textContent = playing ? 'Выключить музыку' : 'Включить музыку';
    }
  }

  function toggleMusic(force) {
    const next = typeof force === 'boolean' ? force : !settings.music;
    if (next) {
      const ok = startMusic();
      if (!ok) {
        settings.music = false;
        persistSettings();
        updateMusicUI();
        toast('Не удалось включить музыку в этом браузере.', 'error');
        return;
      }
      settings.music = true;
      persistSettings();
      updateMusicUI();
      toast('Фоновая музыка включена', 'info');
    } else {
      stopMusic();
      settings.music = false;
      persistSettings();
      updateMusicUI();
      toast('Фоновая музыка выключена', 'info');
    }
  }

  function armMusicAutostart() {
    if (musicState.autostartArmed) return;
    musicState.autostartArmed = true;
    const resume = () => {
      window.removeEventListener('pointerdown', resume);
      window.removeEventListener('keydown', resume);
      musicState.autostartArmed = false;
      if (settings.music && !musicState.playing) startMusic();
    };
    window.addEventListener('pointerdown', resume, { passive: true });
    window.addEventListener('keydown', resume);
  }

  /* ------------------------------------------------------------------ */
  /* Verity disco: original Web Audio track and light show              */
  /* ------------------------------------------------------------------ */

  const DISCO_BPM = 122;
  const DISCO_STEP_SEC = 60 / DISCO_BPM / 4;
  const DISCO_CHORDS = [
    { root: 110.00, notes: [220.00, 261.63, 329.63] },
    { root: 87.31, notes: [174.61, 220.00, 261.63] },
    { root: 130.81, notes: [261.63, 329.63, 392.00] },
    { root: 98.00, notes: [196.00, 246.94, 293.66] }
  ];
  const DISCO_BASS = [0, null, 0, 12, null, 0, null, 7, 0, null, 12, 0, null, 7, 12, 7];
  const DISCO_STAB_STEPS = new Set([2, 6, 10, 14]);
  const DISCO_LEAD_STEPS = [0, 3, 6, 9, 12, 14];
  const DISCO_LEAD_SEQ = [0, 1, 2, 1, 2, 1];
  const discoState = {
    active: false,
    ambientWasPlaying: false,
    usingFallback: false,
    session: 0,
    ctx: null,
    master: null,
    noise: null,
    timer: null,
    nextTime: 0,
    step: 0,
    raf: 0,
    startedAt: 0
  };
  const discoTrack = { audio: null };

  function ensureDiscoContext() {
    if (discoState.ctx) return discoState.ctx;
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      const ctx = new AudioCtor();
      const master = ctx.createGain();
      master.gain.value = 0.0001;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.18;
      master.connect(comp).connect(ctx.destination);
      const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      discoState.ctx = ctx;
      discoState.master = master;
      discoState.noise = noise;
      return ctx;
    } catch (_) { return null; }
  }

  function discoNoiseHit(ctx, time, duration, volume, freq, type) {
    if (!discoState.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = discoState.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type || 'highpass';
    filter.frequency.setValueAtTime(freq || 6500, time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    src.connect(filter).connect(gain).connect(discoState.master);
    src.start(time);
    src.stop(time + duration + 0.03);
  }

  function discoKick(ctx, time, volume) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.16);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.26);
    osc.connect(gain).connect(discoState.master);
    osc.start(time);
    osc.stop(time + 0.28);
  }

  function discoBass(ctx, time, freq, duration, volume) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(5, time);
    filter.frequency.setValueAtTime(620, time);
    filter.frequency.exponentialRampToValueAtTime(180, time + duration);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(filter).connect(gain).connect(discoState.master);
    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  function discoChord(ctx, time, notes, duration, volume) {
    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = index % 2 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime((index - 1) * 5, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(volume, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      osc.connect(gain).connect(discoState.master);
      osc.start(time);
      osc.stop(time + duration + 0.03);
    });
  }

  function discoLead(ctx, time, freq, duration, volume) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain).connect(discoState.master);
    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  function scheduleDiscoStep(step, time) {
    const ctx = discoState.ctx;
    if (!ctx || !discoState.master) return;
    const s = step % 16;
    const bar = Math.floor(step / 16) % DISCO_CHORDS.length;
    const chord = DISCO_CHORDS[bar];
    if (s % 4 === 0) discoKick(ctx, time, 0.9);
    if (s === 4 || s === 12) {
      discoNoiseHit(ctx, time, 0.16, 0.26, 1200, 'bandpass');
      discoNoiseHit(ctx, time + 0.018, 0.12, 0.16, 1800, 'bandpass');
    }
    if (s % 4 === 2) discoNoiseHit(ctx, time, 0.12, 0.16, 7200, 'highpass');
    else if (s % 2 === 1) discoNoiseHit(ctx, time, 0.035, 0.05, 9000, 'highpass');
    const semis = DISCO_BASS[s];
    if (semis !== null) {
      const freq = chord.root * Math.pow(2, semis / 12);
      discoBass(ctx, time, freq, DISCO_STEP_SEC * 1.7, 0.32);
    }
    if (DISCO_STAB_STEPS.has(s)) {
      discoChord(ctx, time, chord.notes.map((n) => n * 2), DISCO_STEP_SEC * 1.2, 0.028);
    }
    const leadIdx = DISCO_LEAD_STEPS.indexOf(s);
    if (leadIdx !== -1) {
      const freq = chord.notes[DISCO_LEAD_SEQ[leadIdx] % chord.notes.length] * 4;
      discoLead(ctx, time, freq, DISCO_STEP_SEC * 2.2, 0.032);
    }
  }

  function scheduleDisco() {
    const ctx = discoState.ctx;
    if (!ctx || !discoState.active) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    while (discoState.nextTime < ctx.currentTime + 0.12) {
      scheduleDiscoStep(discoState.step, discoState.nextTime);
      discoState.step++;
      discoState.nextTime += DISCO_STEP_SEC;
    }
  }

  function startDiscoMusic() {
    const ctx = ensureDiscoContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const master = discoState.master;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.linearRampToValueAtTime(0.22, now + 0.2);
    clearInterval(discoState.timer);
    discoState.step = 0;
    discoState.nextTime = now + 0.06;
    discoState.timer = setInterval(scheduleDisco, 40);
    scheduleDisco();
    return true;
  }

  function stopDiscoMusic() {
    clearInterval(discoState.timer);
    discoState.timer = null;
    const ctx = discoState.ctx;
    const master = discoState.master;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.linearRampToValueAtTime(0.0001, now + 0.25);
    const closing = ctx;
    setTimeout(() => {
      if (!discoState.active && discoState.ctx === closing) {
        closing.close().catch(() => {});
        discoState.ctx = null;
        discoState.master = null;
        discoState.noise = null;
      }
    }, 380);
  }

  function discoVisualTick(now) {
    if (!discoState.active || !els.discoLayer) return;
    const beatMs = (60 / DISCO_BPM) * 1000;
    const elapsed = now - discoState.startedAt;
    const phase = (((elapsed % beatMs) + beatMs) % beatMs) / beatMs;
    const pulse = Math.pow(1 - phase, 2.4);
    const hue = (elapsed * 0.075) % 360;
    els.discoLayer.style.setProperty('--disco-pulse', pulse.toFixed(3));
    els.discoLayer.style.setProperty('--disco-hue', `${hue.toFixed(1)}deg`);
    discoState.raf = requestAnimationFrame(discoVisualTick);
  }

  function ensureDiscoAudio() {
    if (discoTrack.audio) return discoTrack.audio;
    const audio = new Audio('assets/audio/verity-chorus.mp3');
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.84;
    discoTrack.audio = audio;
    return audio;
  }

  function startDiscoSoundtrack() {
    const session = discoState.session;
    let audio = null;
    try { audio = ensureDiscoAudio(); } catch (_) { audio = null; }
    if (audio) {
      try {
        audio.currentTime = 0;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            if (!discoState.active || discoState.session !== session || discoState.usingFallback) return;
            discoState.usingFallback = true;
            startDiscoMusic();
          });
        }
        return true;
      } catch (_) { /* fall back to the synthesized track */ }
    }
    discoState.usingFallback = true;
    return startDiscoMusic();
  }

  function stopDiscoSoundtrack() {
    const audio = discoTrack.audio;
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch (_) { /* ignore audio errors */ }
    }
    stopDiscoMusic();
    discoState.usingFallback = false;
  }

  function startDisco() {
    if (discoState.active) return;
    discoState.active = true;
    discoState.session++;
    discoState.ambientWasPlaying = Boolean(musicState.playing);
    if (musicState.playing) stopMusic();
    document.body.classList.add('disco-mode');
    if (els.verityTrigger) {
      els.verityTrigger.setAttribute('aria-pressed', 'true');
      els.verityTrigger.title = 'Остановить дискотеку Verity';
    }
    discoState.startedAt = performance.now();
    cancelAnimationFrame(discoState.raf);
    discoState.raf = requestAnimationFrame(discoVisualTick);
    const started = startDiscoSoundtrack();
    if (started) toast('Дискотека Verity! Нажмите смайлик ещё раз или Esc, чтобы остановить.', 'info');
    else toast('Светомузыка включена, но звук недоступен в этом браузере.', 'info');
  }

  function stopDisco() {
    if (!discoState.active) return;
    discoState.active = false;
    discoState.session++;
    cancelAnimationFrame(discoState.raf);
    discoState.raf = 0;
    document.body.classList.remove('disco-mode');
    if (els.verityTrigger) {
      els.verityTrigger.setAttribute('aria-pressed', 'false');
      els.verityTrigger.title = 'Verity';
    }
    if (els.discoLayer) {
      els.discoLayer.style.removeProperty('--disco-pulse');
      els.discoLayer.style.removeProperty('--disco-hue');
    }
    stopDiscoSoundtrack();
    if (discoState.ambientWasPlaying && settings.music) startMusic();
    discoState.ambientWasPlaying = false;
  }

  function toggleDisco() {
    if (discoState.active) stopDisco();
    else startDisco();
  }

  /* ------------------------------------------------------------------ */
  /* Wheel of Fortune                                                   */
  /* ------------------------------------------------------------------ */

  const wheel = {
    initialized: false,
    genres: new Set(),
    projects: [],
    loading: false,
    spinning: false,
    rotation: 0,
    token: 0,
    fetchTimer: null,
    poolMode: '',
    lastResult: null,
    history: [],
    confettiFrame: 0,
    lastPointerKick: 0
  };

  const WHEEL_PALETTE = ['#1BD96A', '#0E3D22', '#2CE87B', '#123A23', '#15964A', '#0B2618', '#22C55E', '#0F3020'];

  function initWheel() {
    if (wheel.initialized) return;
    wheel.initialized = true;
    els.genreGrid.innerHTML = WHEEL_GENRES.map((genre) => (
      `<button class="genre-chip" type="button" data-genre="${genre.id}" aria-pressed="false"><span class="check-pixel" aria-hidden="true"></span><span class="genre-icon">${pixelSvg(genre.icon)}</span><span>${escapeHtml(genre.label)}</span></button>`
    )).join('');

    els.genreGrid.addEventListener('click', (event) => {
      const btn = event.target.closest('.genre-chip');
      if (!btn || wheel.spinning) return;
      const id = btn.dataset.genre;
      if (!id) return;
      if (wheel.genres.has(id)) wheel.genres.delete(id); else wheel.genres.add(id);
      updateGenreButtons();
      scheduleWheelFetch();
    });

    els.selectAllGenres.addEventListener('click', () => {
      if (wheel.spinning) return;
      WHEEL_GENRES.forEach((g) => wheel.genres.add(g.id));
      updateGenreButtons();
      scheduleWheelFetch();
    });
    els.clearGenres.addEventListener('click', () => {
      if (wheel.spinning) return;
      wheel.genres.clear();
      updateGenreButtons();
      scheduleWheelFetch();
    });
    els.spinBtn.addEventListener('click', () => startSpin());
    els.wheelResult.addEventListener('click', (event) => {
      if (event.target.closest('[data-spin-again]')) {
        startSpin();
        return;
      }
      const openBtn = event.target.closest('[data-open-project]');
      if (openBtn) {
        const project = wheel.projects.find((p) => String(p.project_id || p.id) === openBtn.dataset.openProject);
        if (project) openProjectModal(project, { context: 'wheel' });
      }
    });
    window.addEventListener('resize', debounce(() => {
      if (!els.wheelSection.hidden && !els.wheelSection.hasAttribute('hidden')) drawWheel(wheel.rotation);
    }, 120));
  }

  function updateGenreButtons() {
    $$('.genre-chip', els.genreGrid).forEach((btn) => {
      btn.setAttribute('aria-pressed', wheel.genres.has(btn.dataset.genre) ? 'true' : 'false');
    });
  }

  function wheelGenreById(id) { return WHEEL_GENRES.find((g) => g.id === id); }

  function searchGenre(genre) {
    const params = new URLSearchParams();
    params.set('query', genre.q || '');
    params.set('limit', '18');
    params.set('index', 'downloads');
    const facets = [['project_type:modpack']];
    if (genre.cat) facets.push([`categories:${genre.cat}`]);
    params.set('facets', JSON.stringify(facets));
    const url = `${API}/search?${params.toString()}`;
    return cachedJson(url, CACHE_TTL.wheel).then((data) => (Array.isArray(data.hits) ? data.hits : []));
  }

  function combineGenreResults(ids, resultSets) {
    if (ids.length === 1) {
      return { projects: resultSets[0].slice(0, 12), mode: 'single' };
    }
    const maps = resultSets.map((arr) => new Map(arr.map((h) => [h.slug, h])));
    let intersection = null;
    maps.forEach((map) => {
      if (intersection === null) intersection = new Set(map.keys());
      else intersection = new Set([...intersection].filter((slug) => map.has(slug)));
    });
    if (intersection && intersection.size >= 4) {
      const projects = [...intersection].map((slug) => {
        for (const map of maps) if (map.has(slug)) return map.get(slug);
        return null;
      }).filter(Boolean).sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
      return { projects: projects.slice(0, 12), mode: 'intersection' };
    }
    const all = new Map();
    maps.forEach((map) => {
      map.forEach((hit, slug) => {
        const existing = all.get(slug);
        if (existing) existing.count++;
        else all.set(slug, { hit, count: 1 });
      });
    });
    const projects = [...all.values()]
      .sort((a, b) => b.count - a.count || (b.hit.downloads || 0) - (a.hit.downloads || 0))
      .map((entry) => entry.hit);
    return { projects: projects.slice(0, 12), mode: 'union' };
  }

  function updateWheelHint() {
    if (!els.wheelHint) return;
    let text = '';
    if (!wheel.genres.size) {
      text = 'Выберите один или несколько жанров — колесо наполнится подходящими сборками.';
    } else if (wheel.loading) {
      text = 'Подбираю сборки по выбранным жанрам…';
    } else if (!wheel.projects.length) {
      text = 'Под выбранные жанры ничего не нашлось. Попробуйте другую комбинацию.';
    } else {
      const n = wheel.projects.length;
      const word = plural(n, 'сборка', 'сборки', 'сборок');
      if (wheel.poolMode === 'single') text = `Найдено ${n} ${word} по выбранному жанру.`;
      else if (wheel.poolMode === 'intersection') text = `На колесе ${n} ${word}, подходящих под все выбранные жанры.`;
      else text = `Точных пересечений мало — показаны ${n} ${word}, подходящих хотя бы под один из жанров.`;
    }
    els.wheelHint.textContent = text;
  }

  function updateWheelPoolUI() {
    if (!els.wheelPool) return;
    if (wheel.loading) {
      els.wheelPool.innerHTML = '<p class="pool-loading">Подбираю сборки…</p>';
      return;
    }
    if (!wheel.genres.size) {
      els.wheelPool.innerHTML = '<p class="pool-empty">Пока пусто. Выберите хотя бы один жанр — подходящие сборки появятся на колесе.</p>';
      return;
    }
    if (!wheel.projects.length) {
      els.wheelPool.innerHTML = '<p class="pool-empty">Ничего не нашлось. Попробуйте снять один из жанров.</p>';
      return;
    }
    els.wheelPool.innerHTML = wheel.projects.map((project) => {
      const id = project.project_id || project.id || project.slug;
      const icon = project.icon_url
        ? `<img src="${escapeHtml(project.icon_url)}" alt="" loading="lazy" decoding="async">`
        : `<span class="pool-glyph">${pixelSvg('modpacks')}</span>`;
      const title = project.title || 'Без названия';
      return `<button class="pool-item" type="button" data-open-project="${escapeHtml(id)}" title="Открыть ${escapeHtml(title)}">${icon}<span class="pool-name">${escapeHtml(title)}</span></button>`;
    }).join('');
  }

  function updateSpinButton() {
    if (!els.spinBtn) return;
    const disabled = wheel.spinning || wheel.loading || wheel.projects.length === 0;
    els.spinBtn.disabled = disabled;
    let sub = 'выбери жанр';
    if (wheel.spinning) sub = 'крутится…';
    else if (wheel.loading) sub = 'загрузка…';
    else if (wheel.projects.length) {
      const n = wheel.projects.length;
      sub = `${n} ${plural(n, 'сборка', 'сборки', 'сборок')}`;
    } else if (wheel.genres.size) sub = 'нет сборок';
    if (els.spinSub) els.spinSub.textContent = sub;
  }

  function scheduleWheelFetch() {
    clearTimeout(wheel.fetchTimer);
    const token = ++wheel.token;
    wheel.rotation = 0;
    wheel.projects = [];
    wheel.poolMode = '';
    if (!wheel.genres.size) {
      wheel.loading = false;
      updateWheelPoolUI();
      updateSpinButton();
      updateWheelHint();
      drawWheel(0);
      return;
    }
    wheel.loading = true;
    updateWheelPoolUI();
    updateSpinButton();
    updateWheelHint();
    drawWheel(0);
    wheel.fetchTimer = setTimeout(() => loadWheelPool(token), 280);
  }

  async function loadWheelPool(token) {
    try {
      const ids = [...wheel.genres];
      const genres = ids.map(wheelGenreById).filter(Boolean);
      if (!genres.length) return;
      const resultSets = await Promise.all(genres.map(searchGenre));
      if (token !== wheel.token) return;
      const combined = combineGenreResults(ids, resultSets);
      wheel.projects = combined.projects;
      wheel.poolMode = combined.mode;
      wheel.loading = false;
      wheel.rotation = 0;
      updateWheelPoolUI();
      updateSpinButton();
      updateWheelHint();
      drawWheel(0);
      setApiStatus('ok');
    } catch (error) {
      if (token !== wheel.token) return;
      wheel.loading = false;
      wheel.projects = [];
      wheel.poolMode = '';
      updateWheelPoolUI();
      updateSpinButton();
      updateWheelHint();
      drawWheel(0);
      toast(`Не удалось подобрать сборки: ${error.message || 'ошибка сети'}`, 'error');
    }
  }

  function wheelTextColor(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.6 ? '#05200F' : '#E9FFEF';
  }

  function truncateCanvasText(ctx, text, maxWidth) {
    let value = String(text || '');
    if (ctx.measureText(value).width <= maxWidth) return value;
    while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) {
      value = value.slice(0, -1);
    }
    return `${value.trim()}…`;
  }

  function drawWheel(rotation) {
    const canvas = els.wheelCanvas;
    if (!canvas) return;
    const cssSize = canvas.clientWidth;
    if (!cssSize) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(cssSize * dpr);
    if (canvas.width !== px || canvas.height !== px) { canvas.width = px; canvas.height = px; }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssSize, cssSize);

    const size = cssSize;
    const cx = size / 2;
    const cy = size / 2;
    const R = size / 2 - 4;
    const projects = wheel.projects;
    const n = projects.length;
    const seg = (Math.PI * 2) / Math.max(n, 1);

    ctx.beginPath();
    ctx.arc(cx, cy, R - 10, 0, Math.PI * 2);
    ctx.fillStyle = '#0C100D';
    ctx.fill();

    if (n === 0) {
      const emptySeg = (Math.PI * 2) / 8;
      for (let i = 0; i < 8; i++) {
        const a0 = -Math.PI / 2 + i * emptySeg;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R - 18, a0, a0 + emptySeg);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? '#0C130F' : '#090D0A';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#16281C';
        ctx.stroke();
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R - 22, 0, Math.PI * 2);
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#173222';
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#7F8B81';
      ctx.font = '600 13px Manrope, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = wheel.genres.size ? 'НЕТ ПОДХОДЯЩИХ СБОРОК' : 'ВЫБЕРИТЕ ЖАНР';
      ctx.fillText(label, cx, cy + R * 0.58);
      ctx.restore();
    } else {
      for (let i = 0; i < n; i++) {
        const a0 = -Math.PI / 2 + rotation + i * seg;
        const a1 = a0 + seg;
        const color = WHEEL_PALETTE[i % WHEEL_PALETTE.length];
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R - 18, a0, a1);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = Math.max(1.5, Math.min(3, 22 / Math.max(n, 4)));
        ctx.strokeStyle = '#0A0E0B';
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy);
        const mid = a0 + seg / 2;
        const norm = ((mid % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const flip = norm > Math.PI / 2 && norm < Math.PI * 1.5;
        ctx.rotate(mid + (flip ? Math.PI : 0));
        const fontSize = Math.max(10, Math.min(13, size / 40));
        ctx.font = `700 ${fontSize}px Manrope, Arial, sans-serif`;
        ctx.fillStyle = wheelTextColor(color);
        ctx.textBaseline = 'middle';
        ctx.textAlign = flip ? 'left' : 'right';
        const textRadius = R - 32;
        const maxWidth = Math.max(70, R * 0.5);
        const label = truncateCanvasText(ctx, projects[i].title || 'Сборка', maxWidth);
        ctx.fillText(label, flip ? -textRadius : textRadius, 0);
        ctx.restore();
      }
      const shade = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R - 18);
      shade.addColorStop(0, 'rgba(255, 255, 255, .09)');
      shade.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
      shade.addColorStop(1, 'rgba(0, 0, 0, .34)');
      ctx.beginPath();
      ctx.arc(cx, cy, R - 18, 0, Math.PI * 2);
      ctx.fillStyle = shade;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.43, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, .07)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.205, 0, Math.PI * 2);
    ctx.fillStyle = '#0D0D0D';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1BD96A';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.16, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(27, 217, 106, .35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let k = 0; k < 24; k++) {
      const angle = (k * Math.PI * 2) / 24;
      ctx.save();
      ctx.translate(cx + Math.cos(angle) * (R - 5), cy + Math.sin(angle) * (R - 5));
      ctx.rotate(angle);
      ctx.fillStyle = k % 2 ? '#1BD96A' : '#0E5B2E';
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, R - 13, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0D0D0D';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 16, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(27, 217, 106, .5)';
    ctx.stroke();
  }

  function renderWheelResult(project) {
    if (!els.wheelResult || !project) return;
    const id = project.project_id || project.id || project.slug;
    const icon = project.icon_url
      ? `<img class="result-icon" src="${escapeHtml(project.icon_url)}" alt="" loading="eager" decoding="async">`
      : `<div class="result-icon result-glyph">${pixelSvg('modpacks')}</div>`;
    const desc = localSummary({ description: project.description, project_type: 'modpack', title: project.title });
    const tags = cardTags(project).map((t) => `<span class="tag ${t.cls}">${escapeHtml(t.text)}</span>`).join('');
    const historyHtml = wheel.history.length > 1
      ? `<div class="wheel-history"><span>Выпадали:</span>${wheel.history.map((item) => `<span class="wheel-history-chip">${escapeHtml(item.title || 'Сборка')}</span>`).join('')}</div>`
      : '';
    els.wheelResult.innerHTML = `
      <div class="result-card">
        ${icon}
        <div class="result-body">
          <p class="result-label">ТЕБЕ ВЫПАЛО</p>
          <h3 class="result-title">${escapeHtml(project.title || 'Сборка')}</h3>
          <p class="result-desc">${escapeHtml(desc)}</p>
          <div class="result-meta">${tags}<span class="tag loader">${escapeHtml(fmtNum(project.downloads))} загрузок</span></div>
        </div>
        <div class="result-actions">
          <button class="btn btn-primary pixel-btn" type="button" data-open-project="${escapeHtml(id)}">Открыть</button>
          <button class="btn btn-ghost" type="button" data-spin-again="1">Ещё раз</button>
        </div>
      </div>${historyHtml}`;
  }

  function startSpin() {
    if (wheel.spinning || wheel.loading || !wheel.projects.length) return;
    const projects = wheel.projects.slice();
    const n = projects.length;
    const seg = (Math.PI * 2) / n;
    const targetIndex = Math.floor(Math.random() * n);
    const token = wheel.token;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const turns = reduced ? 2 : 6 + Math.random() * 2;
    const jitter = (Math.random() - 0.5) * seg * 0.58;
    const desired = -(targetIndex + 0.5) * seg + jitter;
    const current = wheel.rotation;
    const delta = ((desired - current) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const total = turns * Math.PI * 2 + delta;
    const start = current;
    const end = current + total;
    const duration = reduced ? 1200 : 5100 + Math.random() * 600;
    const startTime = performance.now();
    let lastBoundary = Math.floor(current / seg);
    let lastTickAt = 0;

    ensureAudio();
    wheel.spinning = true;
    updateSpinButton();
    els.wheelFrame.classList.add('is-spinning');

    const ease = (t) => 1 - Math.pow(1 - t, 3.2);
    const scheduleFrame = (cb) => (document.hidden ? window.setTimeout(() => cb(performance.now()), 40) : window.requestAnimationFrame(cb));

    const frame = (now) => {
      if (token !== wheel.token || !wheel.spinning) {
        wheel.spinning = false;
        els.wheelFrame.classList.remove('is-spinning');
        updateSpinButton();
        return;
      }
      const t = Math.min(1, (now - startTime) / duration);
      const eased = ease(t);
      const rot = start + total * eased;
      wheel.rotation = rot;
      drawWheel(rot);
      const boundary = Math.floor(rot / seg);
      if (boundary !== lastBoundary) {
        lastBoundary = boundary;
        const nowMs = performance.now();
        if (nowMs - lastTickAt > 24) {
          lastTickAt = nowMs;
          playTick(Math.min(0.085, 0.032 + (1 - t) * 0.055));
        }
        if (nowMs - wheel.lastPointerKick > 70) {
          wheel.lastPointerKick = nowMs;
          kickPointer();
        }
      }
      if (t < 1) {
        scheduleFrame(frame);
      } else {
        wheel.rotation = end;
        drawWheel(end);
        finishSpin(projects, targetIndex, token);
      }
    };
    scheduleFrame(frame);
  }

  function finishSpin(projects, index, token) {
    if (token !== wheel.token) {
      wheel.spinning = false;
      els.wheelFrame.classList.remove('is-spinning');
      updateSpinButton();
      return;
    }
    wheel.spinning = false;
    els.wheelFrame.classList.remove('is-spinning');
    updateSpinButton();
    playFanfare();
    const project = projects[index];
    if (!project) return;
    wheel.lastResult = project;
    wheel.history = [project, ...wheel.history.filter((p) => (p.project_id || p.id || p.slug) !== (project.project_id || project.id || project.slug))].slice(0, 3);
    renderWheelResult(project);
    burstConfetti();
    const horrorText = `${project.title || ''} ${(project.categories || []).join(' ')} ${project.description || ''}`;
    if (/horror|хоррор/i.test(horrorText)) {
      window.setTimeout(() => {
        triggerEgg('wheel-horror', 'хоррор-сборка. Фонарик лучше держать под рукой.', { origin: els.wheelFrame, count: 20, burst: true });
      }, 1050);
    }
    window.setTimeout(() => {
      openProjectModal(project, { context: 'wheel' });
    }, 420);
  }

  function kickPointer() {
    const pointer = els.wheelFrame ? els.wheelFrame.querySelector('.wheel-pointer') : null;
    if (!pointer) return;
    pointer.classList.remove('kick');
    void pointer.offsetWidth;
    pointer.classList.add('kick');
  }

  function drawConfettiFrame(state) {
    const canvas = els.wheelConfetti;
    if (!canvas) return;
    const cssSize = canvas.clientWidth;
    if (!cssSize) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(cssSize * dpr);
    if (canvas.width !== px || canvas.height !== px) { canvas.width = px; canvas.height = px; }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssSize, cssSize);
    state.particles.forEach((p) => {
      p.x += p.vx;
      p.vy += p.gravity;
      p.vx *= 0.992;
      p.y += p.vy;
      p.rotation += p.spin;
      p.life -= 1;
      if (p.life <= 0) return;
      const alpha = Math.min(1, p.life / 30);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    });
    state.particles = state.particles.filter((p) => p.life > 0);
    if (state.particles.length) {
      state.frame = requestAnimationFrame(() => drawConfettiFrame(state));
    } else {
      ctx.clearRect(0, 0, cssSize, cssSize);
      state.frame = 0;
    }
  }

  function burstConfetti() {
    const canvas = els.wheelConfetti;
    if (!canvas || reducedMotion()) return;
    const cssSize = canvas.clientWidth || 400;
    const colors = ['#1BD96A', '#22C55E', '#7BF2A6', '#F4F6F4', '#0E5B2E'];
    const state = wheel.confettiState || { particles: [], frame: 0 };
    wheel.confettiState = state;
    const cx = cssSize / 2;
    const cy = cssSize / 2;
    const count = 90;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 5.2;
      state.particles.push({
        x: cx + Math.cos(angle) * cssSize * 0.16,
        y: cy + Math.sin(angle) * cssSize * 0.16,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        gravity: 0.085,
        size: 3 + Math.random() * 6,
        color: colors[i % colors.length],
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.4,
        life: 70 + Math.random() * 50
      });
    }
    if (!state.frame) state.frame = requestAnimationFrame(() => drawConfettiFrame(state));
  }

  function enterWheelView() {
    els.catalog.classList.add('wheel-mode');
    document.body.classList.add('wheel-mode');
    els.hero.hidden = true;
    els.listView.hidden = true;
    els.wheelSection.hidden = false;
    els.modpackSwitch.hidden = true;
    document.title = 'Колесо Фортуны — Сборки — КУБОХАБ';
    initWheel();
    updateSpinButton();
    updateWheelHint();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => drawWheel(wheel.rotation));
    });
  }

  function leaveWheelView() {
    document.body.classList.remove('wheel-mode');
    if (wheel.spinning) {
      wheel.token++;
      wheel.spinning = false;
      els.wheelFrame.classList.remove('is-spinning');
      updateSpinButton();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Mini-games                                                         */
  /* ------------------------------------------------------------------ */

  const CREEPER_BEST_KEY = 'kubohab.game.creeper.best';
  const MEMORY_BEST_KEY = 'kubohab.game.memory.best';
  const MEMORY_ICONS = [
    { icon: 'mods', pair: 0 },
    { icon: 'textures', pair: 1 },
    { icon: 'shaders', pair: 2 },
    { icon: 'plugins', pair: 3 },
    { icon: 'modpacks', pair: 4 },
    { icon: 'wheel', pair: 5 }
  ];
  const creeperGame = { cells: [], active: false, score: 0, timeLeft: 15, spawnTimer: null, hideTimer: null, countdownTimer: null, lastIndex: -1 };
  const memoryGame = { first: null, second: null, lock: false, active: false, moves: 0, matched: 0, pairs: 6 };

  function readBest(key) {
    const value = Number(storageGet(key));
    return Number.isFinite(value) && value > 0 ? value : 0;
  }
  function updateCreeperBest() {
    if (!els.creeperBest) return;
    const best = readBest(CREEPER_BEST_KEY);
    els.creeperBest.textContent = best ? `Рекорд: ${best}` : 'Рекорд: —';
  }
  function updateMemoryBest() {
    if (!els.memoryBest) return;
    const best = readBest(MEMORY_BEST_KEY);
    els.memoryBest.textContent = best ? `Ходов: ${best}` : 'Ходов: —';
  }
  function updateCreeperStatus() {
    if (!els.creeperStatus) return;
    if (creeperGame.active) {
      els.creeperStatus.innerHTML = `Очки: <strong>${creeperGame.score}</strong> · Осталось: <strong>${Math.max(0, creeperGame.timeLeft)}</strong> с`;
    } else {
      els.creeperStatus.textContent = '15 секунд на реакцию';
    }
  }
  function hideCreeper() {
    creeperGame.cells.forEach((cell) => cell.classList.remove('is-up'));
    clearTimeout(creeperGame.hideTimer);
  }
  function spawnCreeper() {
    if (!creeperGame.active || !creeperGame.cells.length) return;
    hideCreeper();
    const total = creeperGame.cells.length;
    let index = Math.floor(Math.random() * total);
    if (total > 1 && index === creeperGame.lastIndex) index = (index + 1 + Math.floor(Math.random() * (total - 1))) % total;
    creeperGame.lastIndex = index;
    const cell = creeperGame.cells[index];
    cell.classList.remove('is-hit', 'is-miss');
    cell.classList.add('is-up');
    creeperGame.hideTimer = setTimeout(() => { if (cell.classList.contains('is-up')) cell.classList.remove('is-up'); }, 620);
  }
  function handleCreeperClick(cell) {
    if (!creeperGame.active) return;
    if (cell.classList.contains('is-up')) {
      creeperGame.score += 1;
      cell.classList.remove('is-up');
      cell.classList.add('is-hit');
      setTimeout(() => cell.classList.remove('is-hit'), 320);
      playTick(0.05);
      updateCreeperStatus();
      clearInterval(creeperGame.spawnTimer);
      const delay = Math.max(460, 760 - creeperGame.score * 14);
      creeperGame.spawnTimer = setInterval(spawnCreeper, delay);
      spawnCreeper();
    } else {
      cell.classList.add('is-miss');
      setTimeout(() => cell.classList.remove('is-miss'), 240);
    }
  }
  function startCreeperGame() {
    clearInterval(creeperGame.spawnTimer);
    clearInterval(creeperGame.countdownTimer);
    clearTimeout(creeperGame.hideTimer);
    creeperGame.cells.forEach((cell) => cell.classList.remove('is-up', 'is-hit', 'is-miss'));
    creeperGame.active = true;
    creeperGame.score = 0;
    creeperGame.timeLeft = 15;
    creeperGame.lastIndex = -1;
    if (els.creeperStart) els.creeperStart.textContent = 'Заново';
    updateCreeperStatus();
    spawnCreeper();
    creeperGame.spawnTimer = setInterval(spawnCreeper, 760);
    creeperGame.countdownTimer = setInterval(() => {
      creeperGame.timeLeft -= 1;
      if (creeperGame.timeLeft <= 0) finishCreeperGame();
      else updateCreeperStatus();
    }, 1000);
  }
  function finishCreeperGame() {
    clearInterval(creeperGame.spawnTimer);
    clearInterval(creeperGame.countdownTimer);
    clearTimeout(creeperGame.hideTimer);
    creeperGame.spawnTimer = null;
    creeperGame.countdownTimer = null;
    creeperGame.active = false;
    hideCreeper();
    const score = creeperGame.score;
    if (els.creeperStart) els.creeperStart.textContent = 'Играть';
    const best = readBest(CREEPER_BEST_KEY);
    let record = false;
    if (score > best) { storageSet(CREEPER_BEST_KEY, String(score)); updateCreeperBest(); record = true; }
    if (els.creeperStatus) els.creeperStatus.innerHTML = `Раунд окончен · Очки: <strong>${score}</strong>`;
    if (record) {
      toast(`Новый рекорд «Поймай крипера»: ${score}!`, 'egg');
      spawnPixelBurst({ origin: els.creeperBoard, count: 26, spread: 120 });
    } else {
      toast(`Раунд окончен: ${score} ${plural(score, 'крипер', 'крипера', 'криперов')}`, 'info');
    }
    if (settings.sound) playFanfare();
  }

  function shuffleArray(items) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function createMemoryDeck() {
    const deck = [];
    MEMORY_ICONS.forEach((item) => { deck.push({ ...item }); deck.push({ ...item }); });
    return shuffleArray(deck);
  }
  function renderMemoryBoard(deck) {
    if (!els.memoryBoard) return;
    els.memoryBoard.innerHTML = '';
    deck.forEach((card, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `memory-card mem-${card.pair}`;
      btn.dataset.pair = String(card.pair);
      btn.setAttribute('aria-label', `Карточка ${index + 1}`);
      btn.innerHTML = `<span class="memory-inner"><span class="memory-face memory-front" aria-hidden="true"></span><span class="memory-face memory-back" aria-hidden="true">${pixelSvg(card.icon)}</span></span>`;
      btn.addEventListener('click', () => flipMemoryCard(btn));
      els.memoryBoard.appendChild(btn);
    });
  }
  function updateMemoryStatus() {
    if (!els.memoryStatus) return;
    if (memoryGame.active) {
      els.memoryStatus.innerHTML = `Ходы: <strong>${memoryGame.moves}</strong> · Найдено: <strong>${memoryGame.matched}/${memoryGame.pairs}</strong>`;
    } else {
      els.memoryStatus.textContent = '6 пар · нажми «Играть»';
    }
  }
  function flipMemoryCard(btn) {
    if (!memoryGame.active || memoryGame.lock || btn.classList.contains('is-flipped') || btn.classList.contains('is-matched')) return;
    btn.classList.add('is-flipped');
    if (!memoryGame.first) { memoryGame.first = btn; return; }
    memoryGame.second = btn;
    memoryGame.moves += 1;
    memoryGame.lock = true;
    updateMemoryStatus();
    if (memoryGame.first.dataset.pair === btn.dataset.pair) {
      memoryGame.first.classList.add('is-matched');
      btn.classList.add('is-matched');
      memoryGame.first = null;
      memoryGame.second = null;
      memoryGame.lock = false;
      memoryGame.matched += 1;
      playTick(0.045);
      updateMemoryStatus();
      if (memoryGame.matched === memoryGame.pairs) finishMemoryGame();
    } else {
      window.setTimeout(() => {
        if (memoryGame.first) memoryGame.first.classList.remove('is-flipped');
        if (memoryGame.second) memoryGame.second.classList.remove('is-flipped');
        memoryGame.first = null;
        memoryGame.second = null;
        memoryGame.lock = false;
      }, 760);
    }
  }
  function startMemoryGame() {
    memoryGame.active = true;
    memoryGame.lock = false;
    memoryGame.first = null;
    memoryGame.second = null;
    memoryGame.moves = 0;
    memoryGame.matched = 0;
    renderMemoryBoard(createMemoryDeck());
    if (els.memoryStart) els.memoryStart.textContent = 'Перемешать';
    updateMemoryStatus();
  }
  function finishMemoryGame() {
    memoryGame.active = false;
    if (els.memoryStart) els.memoryStart.textContent = 'Играть';
    const moves = memoryGame.moves;
    const best = readBest(MEMORY_BEST_KEY);
    let record = false;
    if (!best || moves < best) {
      storageSet(MEMORY_BEST_KEY, String(moves));
      updateMemoryBest();
      record = true;
    }
    if (els.memoryStatus) els.memoryStatus.innerHTML = `Готово! Ходов: <strong>${moves}</strong>`;
    if (record) {
      toast(`Новый рекорд «Пиксельная память»: ${moves} ходов!`, 'egg');
      spawnPixelBurst({ origin: els.memoryBoard, count: 30, spread: 140 });
    } else {
      toast(`Память тренированная: ${moves} ходов`, 'info');
    }
    if (settings.sound) playFanfare();
  }
  function initGames() {
    if (els.creeperBoard) {
      els.creeperBoard.innerHTML = '';
      creeperGame.cells = [];
      for (let i = 0; i < 9; i++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'game-cell';
        cell.dataset.index = String(i);
        cell.setAttribute('aria-label', `Клетка ${i + 1}`);
        cell.innerHTML = `<span class="cell-creeper" aria-hidden="true">${creeperLogo()}</span>`;
        cell.addEventListener('click', () => handleCreeperClick(cell));
        els.creeperBoard.appendChild(cell);
        creeperGame.cells.push(cell);
      }
    }
    if (els.creeperStart) els.creeperStart.addEventListener('click', startCreeperGame);
    if (els.memoryStart) els.memoryStart.addEventListener('click', startMemoryGame);
    updateCreeperBest();
    updateMemoryBest();
    updateCreeperStatus();
    updateMemoryStatus();
    if (els.memoryBoard) renderMemoryBoard(createMemoryDeck());
  }

  function initReveal() {
    const items = $$('.reveal');
    if (!items.length) return;
    if (reducedMotion() || !('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    items.forEach((item) => observer.observe(item));

    let scheduled = false;
    const revealInView = () => {
      scheduled = false;
      const viewport = window.innerHeight || document.documentElement.clientHeight || 900;
      items.forEach((item) => {
        if (item.classList.contains('is-visible')) return;
        const rect = item.getBoundingClientRect();
        if (rect.top < viewport * 0.97 && rect.bottom > 0) {
          item.classList.add('is-visible');
          observer.unobserve(item);
        }
      });
    };
    const requestReveal = () => {
      if (scheduled) return;
      scheduled = true;
      if (document.hidden) { revealInView(); return; }
      requestAnimationFrame(revealInView);
    };
    window.addEventListener('scroll', requestReveal, { passive: true });
    window.addEventListener('resize', requestReveal);
    requestReveal();
    setTimeout(() => { revealInView(); }, 450);
  }

  function initFeatureTilt() {
    if (reducedMotion() || !window.matchMedia || window.matchMedia('(hover: none)').matches) return;
    $$('.feature-card[data-tilt]').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch') return;
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-3px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  function openWheelFromPromo() {
    navigate('modpacks', 'wheel');
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  /* ------------------------------------------------------------------ */
  /* Global events + init                                               */
  /* ------------------------------------------------------------------ */

  function bindEvents() {
    els.mainTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('.tab');
      if (!tab) return;
      tab.classList.remove('is-bump');
      void tab.offsetWidth;
      tab.classList.add('is-bump');
      setTimeout(() => tab.classList.remove('is-bump'), 450);
      navigate(tab.dataset.tab, 'list');
    });

    els.modpackListBtn.addEventListener('click', () => navigate('modpacks', 'list'));
    els.wheelOpenBtn.addEventListener('click', () => navigate('modpacks', 'wheel'));
    els.backToListBtn.addEventListener('click', () => navigate('modpacks', 'list'));
    if (els.promoWheelBtn) els.promoWheelBtn.addEventListener('click', openWheelFromPromo);
    if (els.ctaWheelBtn) els.ctaWheelBtn.addEventListener('click', openWheelFromPromo);
    if (els.musicToggle) els.musicToggle.addEventListener('click', () => toggleMusic());
    if (els.musicPromoBtn) els.musicPromoBtn.addEventListener('click', () => toggleMusic());
    if (els.verityTrigger) els.verityTrigger.addEventListener('click', toggleDisco);
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !discoState.active) return;
      if (document.querySelector('.modal-root:not([hidden])')) return;
      stopDisco();
    });

    els.filterForm.addEventListener('submit', (event) => {
      event.preventDefault();
      state.query = els.searchInput.value.trim();
      checkSearchEgg(state.query);
      loadProjects(true);
    });
    els.searchInput.addEventListener('input', debounce(() => {
      const next = els.searchInput.value.trim();
      if (next === state.query) return;
      state.query = next;
      checkSearchEgg(next);
      loadProjects(true);
    }, 380));
    els.versionSelect.addEventListener('change', () => {
      state.version = els.versionSelect.value;
      loadProjects(true);
    });
    els.loaderSelect.addEventListener('change', () => {
      state.loader = els.loaderSelect.value;
      loadProjects(true);
    });
    els.sortSelect.addEventListener('change', () => {
      state.sort = els.sortSelect.value;
      loadProjects(true);
    });
    els.resetFilters.addEventListener('click', resetFilters);
    els.emptyReset.addEventListener('click', () => {
      if (state.lastError) loadProjects(true);
      else resetFilters();
    });
    els.loadMoreBtn.addEventListener('click', () => {
      if (state.loading) return;
      if (state.hits.length < state.total) loadProjects(false);
    });
    els.activeFilters.addEventListener('click', (event) => {
      const clear = event.target.closest('[data-clear-filter]');
      if (!clear) return;
      const key = clear.dataset.clearFilter;
      if (key === 'query') {
        state.query = '';
        els.searchInput.value = '';
      } else if (key === 'version') {
        state.version = '';
        els.versionSelect.value = '';
      } else if (key === 'loader') {
        state.loader = '';
        els.loaderSelect.value = '';
      }
      loadProjects(true);
    });

    els.cardsGrid.addEventListener('click', (event) => {
      const card = event.target.closest('.card');
      if (!card) return;
      const hit = findHit(card.dataset.id, card.dataset.slug);
      openProjectModal(hit || card.dataset.id, { context: 'catalog' });
    });
    els.cardsGrid.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const card = event.target.closest('.card');
      if (!card) return;
      event.preventDefault();
      const hit = findHit(card.dataset.id, card.dataset.slug);
      openProjectModal(hit || card.dataset.id, { context: 'catalog' });
    });

    document.addEventListener('click', (event) => {
      const closeTrigger = event.target.closest('[data-close]');
      if (closeTrigger) {
        const target = closeTrigger.dataset.close;
        if (target === 'modal') closeOverlay(els.modalRoot);
        if (target === 'settings') closeOverlay(els.settingsRoot);
        return;
      }
      if (event.target.classList && event.target.classList.contains('modal-backdrop')) {
        const root = event.target.closest('.modal-root');
        if (root === els.modalRoot) closeOverlay(els.modalRoot);
        if (root === els.settingsRoot) closeOverlay(els.settingsRoot);
      }
      const scrollTrigger = event.target.closest('[data-scroll]');
      if (scrollTrigger) {
        const target = document.querySelector(scrollTrigger.dataset.scroll);
        if (target) target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
        return;
      }
      const mediaCard = event.target.closest('.media-card[data-lightbox]');
      if (mediaCard) {
        openLightbox(mediaCard.dataset.lightbox, mediaCard.dataset.lightboxAlt || '');
        return;
      }
      const openProject = event.target.closest('[data-open-project]');
      if (openProject) {
        const id = openProject.dataset.openProject;
        const hit = findHit(id, '');
        openProjectModal(hit || id, { context: 'wheel' });
      }
    });

    els.settingsBtn.addEventListener('click', openSettings);
    els.soundToggle.addEventListener('click', () => {
      settings.sound = !settings.sound;
      persistSettings();
      updateSoundUI();
      if (settings.sound) {
        ensureAudio();
        playTick(0.04);
        toast('Звук колеса включён', 'info');
      } else {
        toast('Звук колеса выключен', 'info');
      }
    });

    els.settingsForm.addEventListener('submit', (event) => {
      event.preventDefault();
      saveSettingsFromForm();
    });
    $$('input[name="rewriteMode"]', els.settingsForm).forEach((input) => {
      input.addEventListener('change', () => {
        const llm = els.modeLlm.checked;
        els.llmFields.classList.toggle('is-muted', !llm);
      });
    });
    els.clearCacheBtn.addEventListener('click', () => {
      clearAllCache();
      updateCacheInfo();
      toast('Кэш каталога и LLM очищен', 'info');
    });

    window.addEventListener('hashchange', () => applyRoute(false));

    if (els.brandLink) {
      let brandClicks = [];
      els.brandLink.addEventListener('click', (event) => {
        event.preventDefault();
        const now = Date.now();
        brandClicks = brandClicks.filter((time) => now - time < 3200);
        brandClicks.push(now);
        navigate('mods', 'list');
        if (brandClicks.length >= 5) {
          brandClicks = [];
          triggerEgg('logo', 'логотип ожил! Так держать.', { origin: els.brandMark, creeper: true, count: 40 });
        }
      });
    }

    if (els.footerEgg) {
      els.footerEgg.addEventListener('click', () => {
        const message = FOOTER_EGG_MESSAGES[footerEggIndex % FOOTER_EGG_MESSAGES.length];
        footerEggIndex++;
        triggerEgg(`chest-${footerEggIndex % FOOTER_EGG_MESSAGES.length}`, message, { origin: els.footerEgg, count: 18, spread: 110 });
      });
    }

    const konami = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
    let konamiPos = 0;
    document.addEventListener('keydown', (event) => {
      const active = document.activeElement;
      const targetTag = active && active.tagName ? active.tagName.toLowerCase() : '';
      if (targetTag === 'input' || targetTag === 'textarea' || targetTag === 'select' || (active && active.isContentEditable)) return;
      const key = String(event.key || '').toLowerCase();
      if (key === konami[konamiPos]) {
        konamiPos++;
        if (konamiPos === konami.length) {
          konamiPos = 0;
          triggerEgg('konami', 'код Konami активирован. Криперы в восторге!', { flash: true, count: 70, spread: 220 });
        }
      } else {
        konamiPos = key === konami[0] ? 1 : 0;
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const active = document.activeElement;
      const tag = active && active.tagName ? active.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || (active && active.isContentEditable)) return;
      if (anyOverlayOpen()) return;
      if (els.listView.hidden) return;
      event.preventDefault();
      els.searchInput.focus();
      els.searchInput.select();
    });
  }

  function initImagesErrorHandler() {
    document.addEventListener('error', (event) => {
      const img = event.target;
      if (!img || img.tagName !== 'IMG') return;
      const cardIcon = img.closest('.card-icon');
      if (cardIcon) { cardIcon.innerHTML = fallbackIconHtml(); return; }
      const poolItem = img.closest('.pool-item');
      if (poolItem) {
        const glyph = document.createElement('span');
        glyph.className = 'pool-glyph';
        glyph.innerHTML = pixelSvg('modpacks');
        poolItem.replaceChild(glyph, img);
        return;
      }
      const galleryBtn = img.closest('.gallery button');
      if (galleryBtn) { galleryBtn.style.display = 'none'; return; }
      if (img.classList.contains('project-icon')) {
        const fallback = document.createElement('div');
        fallback.className = 'project-icon project-icon-fallback';
        fallback.innerHTML = pixelSvg(projectInitial(modalState.data?.project?.project_type || 'mod'));
        if (img.parentNode) img.parentNode.replaceChild(fallback, img);
        return;
      }
      if (img.classList.contains('result-icon')) {
        const fallback = document.createElement('div');
        fallback.className = 'result-icon result-glyph';
        fallback.innerHTML = pixelSvg('modpacks');
        if (img.parentNode) img.parentNode.replaceChild(fallback, img);
        return;
      }
      img.style.display = 'none';
    }, true);
  }

  function setInitialIcons() {
    if (els.brandMark) els.brandMark.innerHTML = creeperLogo();
    $$('[data-icon]').forEach((slot) => {
      if (slot.id === 'brandMark') return;
      slot.innerHTML = pixelSvg(slot.dataset.icon);
    });
    updateSoundUI();
  }

  function init() {
    setInitialIcons();
    initImagesErrorHandler();
    bindEvents();
    initGames();
    updateMusicUI();
    if (settings.music) armMusicAutostart();
    initReveal();
    initFeatureTilt();
    updateTabChrome();
    renderLoaderOptions();
    applyRoute(true);
    loadVersionOptions();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
