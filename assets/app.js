(function () {
  'use strict';

  /* ================= 基础常量与工具 ================= */
  const HIGH_MODULES = window.MATH_MODULES || [];
  const JUNIOR_MODULES = window.JUNIOR_MATH_MODULES || [];
  let MODULES = HIGH_MODULES;
  let MODULE_MAP = {};
  function rebuildModuleCatalog(stage) {
    MODULES = stage === 'junior' ? JUNIOR_MODULES : HIGH_MODULES;
    MODULE_MAP = {};
    MODULES.forEach(function (m) { MODULE_MAP[m.id] = m; });
  }
  function moduleById(id) {
    if (MODULE_MAP[id]) return MODULE_MAP[id];
    return HIGH_MODULES.find(function (m) { return m.id === id; }) ||
      JUNIOR_MODULES.find(function (m) { return m.id === id; }) || null;
  }
  function wrongStage(w) { return w && w.stage === 'junior' ? 'junior' : 'high'; }
  function currentStageWrongs() {
    return state.wrongs.filter(function (w) { return wrongStage(w) === state.stage; });
  }
  function switchStage(stage) {
    if (stage !== 'high' && stage !== 'junior') return;
    if (state.stage === stage) return;
    if (state.diagnose.busy || state.diagnose.detailBusy || state.geometry.busy || state.graphPhoto.busy) {
      toast('当前有识别或分析任务正在进行，请等待完成后再切换阶段', 'error');
      return;
    }
    state.stage = stage;
    store.set('stage', stage);
    rebuildModuleCatalog(stage);
    state.libFilter = 'all';
    state.libQuery = '';
    state.practiceFilterType = 'all';
    state.practiceFilterModule = 'all';
    state.practiceQuery = '';
    state.wrongQuery = '';
    state.wrongFilterModule = 'all';
    state.wrongFilterStatus = 'all';
    state.upload = emptyUpload();
    state.diagnose = emptyDiagnose();
    const nextHash = state.route && state.route.name === 'module'
      ? '#/library'
      : (state.route && state.route.name === 'wrongDetail' ? '#/wrong' : '');
    if (nextHash) {
      toast(stage === 'junior' ? '已切换到初中模式 · 武汉中考知识库' : '已切换到高中模式', 'ok');
      location.hash = nextHash;
      return;
    }
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast(stage === 'junior' ? '已切换到初中模式 · 武汉中考知识库' : '已切换到高中模式', 'ok');
  }
  const PRIORITY_LABEL = { must: '必拿', core: '核心', adv: '进阶' };
  const STORE_PREFIX = 'mathpass:';
  const APP_VERSION = 'v16';
  const ERROR_TYPES = ['概念不清', '公式记错', '计算失误', '审题错误', '思路卡住', '其他'];
  const DETAIL_LEVELS = [
    { level: 1, name: '标准讲解', short: '标准', desc: '保留关键步骤，简洁讲清主线。' },
    { level: 2, name: '更详细', short: '更细', desc: '补上每一步的理由、公式和中间变形。' },
    { level: 3, name: '超细致逐步版', short: '超细致', desc: '不跳步、逐项推导，耐心解释每一步为什么。' }
  ];
  const ERROR_ADVICE = {
    '概念不清': '回到知识卡，逐字复述定义和适用条件；合上书后用自己的话讲一遍，再做题。',
    '公式记错': '把本题用到的公式单独抄成卡片，并亲手推导一次；隔天默写检查。',
    '计算失误': '重做时每一步只写一行，做完用另一种方法或代值估算检查；每天坚持 10 分钟限时计算。',
    '审题错误': '读题时圈出定义域、取值范围、正负、是否取等、是否有解等限制条件，再动笔。',
    '思路卡住': '先看题目问什么，倒推需要什么；把已知条件逐条翻译成式子，对照“同类例题”的识别信号。',
    '其他': '对照知识卡和同类例题，找出自己真正卡住的那一步，用一句话写进备注。'
  };
  const DEFAULT_SETTINGS = {
    apiUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
    vision: false
  };

  const ICONS = {
    home: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
    book: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19a2.5 2.5 0 0 1 2.5-2.5H20"/></svg>',
    notebook: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>',
    camera: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.2"/></svg>',
    chart: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v16h16"/><path d="M6.5 15.5c2-1 2.5-5 4.5-5s2.5 4.5 4.5 4.5 2.5-6 4-7"/><circle cx="11" cy="10.5" r="1.1" fill="currentColor" stroke="none"/></svg>',
    diagnose: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M8.8 14.4A6.2 6.2 0 1 1 15.2 14.4c-.8.6-1.3 1.4-1.5 2.3h-3.4c-.2-.9-.7-1.7-1.5-2.3Z"/><path d="m9.7 9.4 1.4 1.4 3-3.1"/></svg>',
    geometry: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 3.5 18.5h17z"/><circle cx="16.8" cy="7.2" r="3.2"/><path d="M4 17.5 11.2 10"/></svg>',
    practice: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.5h12.5A1.5 1.5 0 0 1 19 5v14.5H6.5A1.5 1.5 0 0 1 5 18z"/><path d="M8 8h7M8 12h5M8 16h3"/><path d="m14.5 17 3-3 1.5 1.5-3 3-2 .5z"/></svg>',
    settings: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h7M15 18h5"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="13" cy="18" r="2"/></svg>',
    search: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    arrow: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    sparkles: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
    upload: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/></svg>'
  };

  const NAV_ITEMS = [
    { key: 'home', href: '#/home', label: '首页', shortLabel: '首页', icon: 'home' },
    { key: 'library', href: '#/library', label: '知识库', shortLabel: '知识库', icon: 'book' },
    { key: 'practice', href: '#/practice', label: '分层练习', shortLabel: '练习', icon: 'practice' },
    { key: 'graph', href: '#/graph', label: '函数图像', shortLabel: '图像', icon: 'chart' },
    { key: 'diagnose', href: '#/diagnose', label: '思路诊断', shortLabel: '诊断', icon: 'diagnose' },
    { key: 'geometry', href: '#/geometry', label: '几何作图', shortLabel: '几何', icon: 'geometry' },
    { key: 'upload', href: '#/upload', label: '上传错题', shortLabel: '上传', icon: 'camera' },
    { key: 'wrong', href: '#/wrong', label: '错题本', shortLabel: '错题本', icon: 'notebook' },
    { key: 'settings', href: '#/settings', label: '设置', shortLabel: '设置', icon: 'settings' }
  ];

  const app = document.getElementById('app');
  const toastEl = document.getElementById('toast');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');

  let lastKey = '';
  let toastTimer = null;
  let graphInstance = null;
  let geometryInstance = null;
  let cloudBusy = false;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  const MathType = window.MathType || { format: function (v) { return esc(v); } };
  function fmt(value) { return MathType.format(value == null ? '' : value); }

  function uid(prefix) {
    return (prefix || 'id') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function fmtDate(ts) {
    const d = new Date(ts || Date.now());
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function dateStamp() {
    const d = new Date();
    return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
  }

  function toast(message, type) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.className = 'toast is-show' + (type === 'error' ? ' is-error' : type === 'ok' ? ' is-ok' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'toast'; }, 2800);
  }

  const store = {
    get: function (key, fallback) {
      try {
        const raw = localStorage.getItem(STORE_PREFIX + key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { localStorage.setItem(STORE_PREFIX + key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    },
    remove: function (key) {
      try { localStorage.removeItem(STORE_PREFIX + key); } catch (e) { /* ignore */ }
    }
  };

  /* ================= 错题存储（IndexedDB + 降级） ================= */
  const WrongDB = (function () {
    const NAME = 'mathpass-db';
    const STORE = 'wrong';
    let dbPromise = null;
    let useFallback = false;

    function open() {
      if (dbPromise) return dbPromise;
      dbPromise = new Promise(function (resolve) {
        let settled = false;
        function finish(db) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(db);
        }
        const timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          useFallback = true;
          resolve(null);
        }, 1200);
        if (!('indexedDB' in window)) { useFallback = true; finish(null); return; }
        let req;
        try { req = indexedDB.open(NAME, 1); } catch (e) { useFallback = true; finish(null); return; }
        req.onupgradeneeded = function () {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
        };
        req.onsuccess = function () {
          if (settled) { try { req.result.close(); } catch (e) { /* ignore */ } return; }
          finish(req.result);
        };
        req.onerror = function () { useFallback = true; finish(null); };
      });
      return dbPromise;
    }

    function fallbackAll() { return store.get('wrongs', []); }

    async function getAll() {
      const db = await open();
      if (!db) return fallbackAll();
      return new Promise(function (resolve) {
        try {
          const req = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
          req.onsuccess = function () { resolve(req.result || []); };
          req.onerror = function () { resolve(fallbackAll()); };
        } catch (e) { resolve(fallbackAll()); }
      });
    }

    async function put(obj) {
      const db = await open();
      if (!db) {
        const arr = fallbackAll();
        const i = arr.findIndex(function (x) { return x.id === obj.id; });
        if (i >= 0) arr[i] = obj; else arr.unshift(obj);
        store.set('wrongs', arr);
        return;
      }
      return new Promise(function (resolve, reject) {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(obj);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error || new Error('保存失败')); };
      });
    }

    async function remove(id) {
      const db = await open();
      if (!db) {
        store.set('wrongs', fallbackAll().filter(function (x) { return x.id !== id; }));
        return;
      }
      return new Promise(function (resolve, reject) {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(id);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error || new Error('删除失败')); };
      });
    }

    async function clear() {
      const db = await open();
      if (!db) { store.set('wrongs', []); return; }
      return new Promise(function (resolve, reject) {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).clear();
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error || new Error('清空失败')); };
      });
    }

    return { getAll: getAll, put: put, remove: remove, clear: clear };
  })();

  /* ================= 全局状态 ================= */
  const state = {
    route: { name: 'home' },
    stage: store.get('stage', 'high') === 'junior' ? 'junior' : 'high',
    progress: store.get('progress', { kp: {} }),
    settings: Object.assign({}, DEFAULT_SETTINGS, store.get('settings', {})),
    wrongs: [],
    libFilter: 'all',
    libQuery: '',
    practiceDone: store.get('practice-done', {}),
    practiceFilterType: 'all',
    practiceFilterModule: 'all',
    practiceQuery: '',
    wrongQuery: '',
    wrongFilterModule: 'all',
    wrongFilterStatus: 'all',
    upload: emptyUpload(),
    diagnose: emptyDiagnose(),
    geometry: emptyGeometry(),
    graphPhoto: emptyGraphPhoto(),
    busyExplain: {},
    busyDeepen: {},
    autoExplain: null
  };
  if (!state.progress || typeof state.progress !== 'object' || !state.progress.kp) state.progress = { kp: {} };
  if (!state.practiceDone || typeof state.practiceDone !== 'object') state.practiceDone = {};
  rebuildModuleCatalog(state.stage);

  function emptyUpload() {
    return { images: [], errorTypes: [], editingId: null, ocrBusy: false, ocrStatus: '', text: '', note: '', moduleId: '' };
  }

  function emptyDiagnose() {
    return {
      problemImages: [], draftImages: [], problemText: '', draftText: '',
      busy: false, detailBusy: 0, result: null, error: '', savedWrongId: '', saveError: '', fromPractice: null
    };
  }

  function emptyGraphPhoto() {
    return { image: '', busy: false, status: '', error: '', expressions: [], xRange: null, notes: '', applied: false };
  }

  function emptyGeometry() {
    const presets = (window.GeometryTool && window.GeometryTool.presets) || [];
    const first = presets[0] || null;
    return {
      text: first ? first.problem : '',
      images: [],
      dimension: 'auto',
      busy: false,
      error: '',
      result: first ? { source: 'preset', presetIndex: 0, spec: first.spec, createdAt: Date.now() } : null
    };
  }

  /* ================= 通用渲染片段 ================= */
  function badgesForPriority(p) {
    return '<span class="badge badge--' + esc(p) + '">' + esc(PRIORITY_LABEL[p] || p) + '</span>';
  }

  function moduleBadge(moduleId) {
    const m = moduleById(moduleId);
    if (!m) return '<span class="badge badge--muted">未分类</span>';
    return '<span class="badge badge--core">' + esc(m.short || m.title) + '</span>';
  }

  function moduleTitle(moduleId) {
    const m = moduleById(moduleId);
    return m ? m.title : '未分类';
  }

  function formulasHTML(list) {
    if (!list || !list.length) return '';
    return '<div class="formula-list">' + list.map(function (f) { return '<code class="formula">' + fmt(f) + '</code>'; }).join('') + '</div>';
  }
  function formulaDetailsHTML(list) {
    if (!list || !list.length) return '';
    return '<details class="kp-formula-details"><summary>理解后展开：公式与条件速查 <span>' + list.length + ' 条</span></summary>' +
      formulasHTML(list) + '</details>';
  }
  function connectionsHTML(list) {
    if (!list || !list.length) return '';
    const text = list.map(function (x) { return String(x || '').replace(/[。；;]+$/, ''); }).filter(Boolean).join('；');
    return '<div class="kp-connections"><div class="kp-connections-title">🔗 遇到综合题，可以这样把知识连起来</div>' +
      '<p>' + fmt('这些内容不是彼此孤立的。综合题里常见的连接方式是：' + text + '。解题时先判断题目把哪几条知识链放在了一起，再决定先用哪条性质或哪个公式。') + '</p></div>';
  }
  function normalizeMethodList(value) {
    if (!Array.isArray(value)) return [];
    return value.map(function (item) {
      if (typeof item === 'string') {
        return { name: '其他方法', idea: item.trim(), steps: [] };
      }
      if (!item || typeof item !== 'object') return null;
      return {
        name: String(item.name || item.title || '其他方法').trim(),
        idea: String(item.idea || item.analysis || item.summary || '').trim(),
        steps: normalizeDiagList(item.steps)
      };
    }).filter(function (x) { return x && (x.idea || x.steps.length); }).slice(0, 4);
  }
  function classificationHTML(list) {
    const items = normalizeDiagList(list);
    if (!items.length) return '';
    return '<div class="method-cases"><div class="method-cases-title">🧭 分类讨论与特殊情况</div><ul>' +
      items.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') +
    '</ul></div>';
  }
  function alternativeMethodsHTML(list) {
    const methods = Array.isArray(list) ? list : [];
    if (!methods.length) return '';
    return '<div class="method-alt-list"><div class="method-alt-list-title">🧩 其他可行方法</div>' +
      methods.map(function (m, i) {
        const steps = m.steps && m.steps.length ? stepsHTML(m.steps) : '';
        return '<details class="method-alt-card"><summary><b>方法 ' + (i + 2) + ' · ' + fmt(m.name || '其他方法') + '</b>' +
          (m.idea ? '<span>' + fmt(m.idea) + '</span>' : '') + '</summary>' + steps + '</details>';
      }).join('') + '</div>';
  }

  function stepsHTML(steps) {
    if (!steps || !steps.length) return '';
    return '<ol class="steps">' + steps.map(function (s, i) {
      return '<li><span class="step-dot">' + (i + 1) + '</span><span>' + fmt(s) + '</span></li>';
    }).join('') + '</ol>';
  }

  function pillHTML(kind, label, text) {
    if (!text) return '';
    const cls = kind === 'trap' ? 'pill-trap' : 'pill-memory';
    return '<div class="' + cls + '"><span class="pill-label">' + label + '</span><span>' + fmt(text) + '</span></div>';
  }

  function kpKey(mid, kid) { return mid + '::' + kid; }

  function getModuleProgress(m) {
    const total = m.knowledge.length;
    let done = 0;
    m.knowledge.forEach(function (k) { if (state.progress.kp[kpKey(m.id, k.id)]) done++; });
    return { done: done, total: total, pct: total ? Math.round(done * 100 / total) : 0 };
  }

  function totals() {
    let totalKp = 0, doneKp = 0;
    MODULES.forEach(function (m) {
      const p = getModuleProgress(m);
      totalKp += p.total;
      doneKp += p.done;
    });
    return { totalKp: totalKp, doneKp: doneKp };
  }

  function sortWrongs() {
    state.wrongs.sort(function (a, b) { return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0); });
  }

  function hasAI() {
    return !!(state.settings.apiKey && state.settings.apiUrl && state.settings.model);
  }

  /* ================= 图标/导航壳 ================= */
  function shellHTML(active, content) {
    const junior = state.stage === 'junior';
    const top = NAV_ITEMS.map(function (it) {
      return '<a class="nav-link' + (active === it.key ? ' is-active' : '') + '" href="' + it.href + '" title="' + it.label + '">' + ICONS[it.icon] + '<span>' + it.shortLabel + '</span></a>';
    }).join('');
    const bottom = NAV_ITEMS.map(function (it) {
      return '<a class="bnav-link' + (active === it.key ? ' is-active' : '') + (it.key === 'upload' ? ' is-accent' : '') + '" href="' + it.href + '">' + ICONS[it.icon] + '<span>' + it.shortLabel + '</span></a>';
    }).join('');
    return '' +
      '<header class="topbar"><div class="container topbar-inner">' +
        '<a class="brand" href="#/home"><span class="brand-mark">∑</span><span class="brand-text"><span class="brand-name">数学通关</span><span class="brand-sub">' + (junior ? '武汉中考 · 基础与错题本' : '新课标Ⅰ卷 · 基础与错题本') + ' · ' + APP_VERSION + '</span></span></a>' +
        '<div class="stage-switch" role="group" aria-label="学习阶段切换">' +
          '<button type="button" class="' + (junior ? '' : 'is-active') + '" data-action="switch-stage" data-stage="high" aria-pressed="' + (!junior ? 'true' : 'false') + '">高中</button>' +
          '<button type="button" class="' + (junior ? 'is-active' : '') + '" data-action="switch-stage" data-stage="junior" aria-pressed="' + (junior ? 'true' : 'false') + '">初中</button>' +
        '</div>' +
        '<nav class="topnav">' + top + '</nav>' +
      '</div></header>' +
      '<main class="main"><div class="view">' + content + '</div></main>' +
      '<nav class="bottomnav"><div class="bottomnav-inner">' + bottom + '</div></nav>';
  }

  function moduleCardHTML(m) {
    const p = getModuleProgress(m);
    return '<a class="module-card" href="#/module/' + esc(m.id) + '">' +
      '<div class="module-top"><div><div class="module-title">' + esc(m.title) + '</div><div class="module-book">' + esc(m.book) + '</div></div>' + badgesForPriority(m.priority) + '</div>' +
      '<p class="module-summary">' + esc(m.summary) + '</p>' +
      '<div class="module-exam">' + esc(m.exam) + '</div>' +
      '<div class="module-tags">' + (m.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="module-card-foot"><div class="progress"><div class="progress-bar" style="width:' + p.pct + '%"></div></div><span class="progress-text">' + p.done + '/' + p.total + '</span></div>' +
    '</a>';
  }

  function wrongCardHTML(w) {
    const thumb = w.images && w.images[0] ? '<img src="' + esc(w.images[0]) + '" alt="错题缩略图">' : '∑';
    const statusBadge = w.status === 'mastered' ? '<span class="badge badge--green">已掌握</span>' : '<span class="badge badge--gold">待复习</span>';
    const errs = (w.errorTypes || []).slice(0, 2).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');
    const expBadge = w.explanation ? '<span class="badge badge--' + (w.explanation.source === 'ai' ? 'core' : 'muted') + '">' + (w.explanation.source === 'ai' ? 'AI 已讲解' : '已生成讲解') + '</span>' : '<span class="badge badge--muted">未生成讲解</span>';
    return '<a class="wrong-card" href="#/wrong/' + esc(w.id) + '">' +
      '<div class="wrong-thumb">' + thumb + '</div>' +
      '<div class="wrong-body">' +
        '<div class="wrong-top">' + moduleBadge(w.moduleId) + statusBadge + errs + '</div>' +
        '<div class="wrong-snippet">' + (w.text ? fmt(w.text) : '（仅上传了图片，点击查看并生成讲解）') + '</div>' +
        '<div class="wrong-meta">' + expBadge + '<span class="wrong-date">' + esc(fmtDate(w.updatedAt || w.createdAt)) + '</span></div>' +
      '</div>' +
    '</a>';
  }

  /* ================= 首页 ================= */
  function viewHome() {
    const t = totals();
    const junior = state.stage === 'junior';
    const stageWrongs = currentStageWrongs();
    const pending = stageWrongs.filter(function (w) { return w.status !== 'mastered'; }).length;
    const quickIds = junior ? ['j-real', 'j-equation', 'j-function', 'j-triangle'] : ['sets', 'functions', 'trig', 'sequence'];
    const quick = quickIds.map(function (id) { return MODULE_MAP[id]; }).filter(Boolean);
    const recent = stageWrongs.slice(0, 3);
    const practiceCount = practiceBank().length;
    return '' +
      '<section class="hero">' +
        '<div class="hero-deco"><span class="d1">∑</span><span class="d2">∫</span><span class="d3">π</span><span class="d4">√</span></div>' +
        '<div class="container hero-inner"><div class="hero-copy">' +
          '<span class="eyebrow"><span class="eyebrow-dot"></span>' + (junior ? '武汉 · 中考数学 · 基础通关' : '湖北 · 新课标Ⅰ卷 · 基础速通') + '</span>' +
          '<h1>把' + (junior ? '初中' : '高中') + '数学，<br>从<em>基础</em>到<em>' + (junior ? '中考' : '真题') + '</em>一次打通。</h1>' +
          '<p>' + MODULES.length + ' 个核心模块的知识清单、例题精讲、' + (junior ? '武汉中考常见题型与变式' : '高考真题与变式') + '；支持思路诊断、几何条件作图和错题归纳讲解。电脑和手机都能用。</p>' +
          '<div class="hero-actions">' +
            '<a class="btn btn--light btn--lg" href="#/library">开始学习 ' + ICONS.arrow + '</a>' +
            '<a class="btn btn--accent btn--lg" href="#/diagnose">' + ICONS.diagnose + ' 思路诊断</a>' +
            '<a class="btn btn--light btn--lg" href="#/upload">' + ICONS.camera + ' 上传错题</a>' +
          '</div>' +
        '</div></div>' +
      '</section>' +
      '<div class="container">' +
        '<div class="stat-grid">' +
          '<div class="stat-card"><div class="stat-num">' + MODULES.length + '</div><div class="stat-label">知识模块</div></div>' +
          '<div class="stat-card"><div class="stat-num">' + t.doneKp + '<small>/ ' + t.totalKp + '</small></div><div class="stat-label">已掌握知识点</div></div>' +
          '<div class="stat-card"><div class="stat-num">' + stageWrongs.length + '</div><div class="stat-label">错题本收录</div></div>' +
          '<div class="stat-card"><div class="stat-num">' + pending + '</div><div class="stat-label">待复习错题</div></div>' +
        '</div>' +

        '<section class="section">' +
          '<div class="section-head"><div><div class="section-title">三步提分法</div><div class="section-desc">先拿稳基础分，再攻中档题，压轴题先放。</div></div></div>' +
          '<div class="steps-grid">' +
            '<div class="step-card"><div class="step-num">1</div><div class="step-title">看知识卡，标记掌握</div><div class="step-text">每个模块 4–5 张知识卡，概念、公式、口诀、易错点一次看全，看完点“标记掌握”。</div></div>' +
            '<div class="step-card"><div class="step-num">2</div><div class="step-title">做例题与' + (junior ? '题型变式' : '真题') + '</div><div class="step-text">先遮住解答自己做，再展开逐步对照；' + (junior ? '按武汉中考常见设问方式和难度梯度练习。' : '真题标注了年份题号，改编题按同样套路练。') + '</div></div>' +
            '<div class="step-card"><div class="step-num">3</div><div class="step-title">错题拍照，生成变式</div><div class="step-text">拍照上传错题，系统自动匹配知识卡和同类变式；配置 AI 接口后还能看图分析、生成新变式。</div></div>' +
          '</div>' +
        '</section>' +

        '<section class="section">' +
          '<div class="practice-banner">' +
            '<div><span class="practice-banner-badge">练习新板块</span><div class="practice-banner-title">分层刷题：' + practiceCount + ' 道' + (junior ? '武汉中考题型与原创挑战题' : '真题、真题变式与原创挑战题') + '</div><div class="practice-banner-desc">学有余力可以继续挑战。每题都有答案与完整解析，也可以拍照、上传或手写草稿进入思路诊断，沿用你的思路继续讲，诊断后自动收录错题本。</div></div>' +
            '<a class="btn btn--primary btn--lg" href="#/practice">' + ICONS.practice + ' 进入分层练习</a>' +
          '</div>' +
        '</section>' +

        '<section class="section">' +
          '<div class="two-col">' +
            '<div>' +
              '<div class="section-head"><div><div class="section-title">推荐从这里开始</div><div class="section-desc">按“性价比 + 基础依赖”排序的四个入口。</div></div><a class="link-more" href="#/library">全部模块 →</a></div>' +
              '<div class="quick-modules">' +
                quick.map(function (m) {
                  const p = getModuleProgress(m);
                  return '<a class="quick-module" href="#/module/' + esc(m.id) + '"><div><div class="qm-title">' + esc(m.title) + '</div><div class="qm-sub">' + esc((m.tags || []).join(' · ')) + ' · 已掌握 ' + p.done + '/' + p.total + '</div></div><span class="qm-arrow">→</span></a>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="notice">' +
              (junior
                ? '<div class="notice-title">📌 武汉中考得分提醒</div><div class="notice-body">先保证<b>实数运算、方程不等式、函数基础、几何证明、统计概率</b>等基础题不丢分。<br>解答题写清关键步骤，压轴题先拿第一问；具体题型、题量和分值以当年武汉市官方考试说明为准。</div>'
                : '<div class="notice-title">📌 新课标Ⅰ卷得分提醒</div><div class="notice-body">试卷结构：<b>8 单选 + 3 多选 + 3 填空 + 5 解答</b>，满分 150，时间 120 分钟。<br>多选没把握只选一个确定项；五道大题第一问普遍简单，务必每题都看第一问；选填控制在 50–55 分钟，给解答题留足时间。</div>') +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="section">' +
          '<div class="diagnose-banner">' +
            '<div><span class="diagnose-banner-badge">AI 新功能</span><div class="diagnose-banner-title">拍下题目和草稿，先批改思路再继续讲</div><div class="diagnose-banner-desc">AI 会逐步核对你的草稿：思路正确，就沿用你的方法继续解；思路有误，就指出第一个关键错误，再给出修正后的正确思路。</div></div>' +
            '<a class="btn btn--accent btn--lg" href="#/diagnose">' + ICONS.diagnose + ' 开始诊断</a>' +
          '</div>' +
        '</section>' +

        '<section class="section">' +
          '<div class="geometry-banner">' +
            '<div><span class="geometry-banner-badge">几何新工具</span><div class="geometry-banner-title">输入题目条件，自动画出平面图或立体图</div><div class="geometry-banner-desc">AI 先把文字或照片中的几何关系转成坐标与图形数据，再由本地绘图引擎生成清晰图形；立体几何支持拖动旋转、隐藏虚线、缩放和导出 PNG。</div></div>' +
            '<a class="btn btn--primary btn--lg" href="#/geometry">' + ICONS.geometry + ' 打开几何作图</a>' +
          '</div>' +
        '</section>' +

        '<section class="section">' +
          '<div class="graph-banner">' +
            '<div><span class="graph-banner-badge">学习工具</span><div class="graph-banner-title">函数图像实验室</div><div class="graph-banner-desc">输入解析式就能画图：自动标出零点、与 y 轴交点，显示取值表并判断奇偶性；支持多函数对比、分段函数，点击图像还能直接标注函数值。</div></div>' +
            '<a class="btn btn--primary btn--lg" href="#/graph">' + ICONS.chart + ' 打开图像工具</a>' +
          '</div>' +
        '</section>' +

        '<section class="section">' +
          '<div class="section-head"><div><div class="section-title">最近的错题</div><div class="section-desc">' + (recent.length ? '继续复习，别让同一道题错第二次。' : (junior ? '把武汉中考常见错题拍下来，系统帮你归纳讲解。' : '把做错的题拍下来，系统帮你归纳讲解。')) + '</div></div>' + (stageWrongs.length ? '<a class="link-more" href="#/wrong">全部错题 →</a>' : '') + '</div>' +
          (recent.length
            ? '<div class="wrong-list">' + recent.map(wrongCardHTML).join('') + '</div>'
            : '<div class="empty"><div class="empty-icon">📷</div><div class="empty-title">错题本还是空的</div><div class="empty-text">上传第一道错题，系统会匹配知识卡、给出讲解步骤，并推荐同类变式题。</div><div style="margin-top:16px"><a class="btn btn--primary" href="#/upload">' + ICONS.camera + ' 上传第一道错题</a></div></div>') +
        '</section>' +
      '</div>';
  }

  /* ================= 知识库 ================= */
  function moduleMatches(m, query, filter) {
    if (filter !== 'all' && m.priority !== filter) return false;
    if (!query) return true;
    const hay = [m.title, m.short, m.book, m.summary, m.exam, (m.tags || []).join(' '), (m.keywords || []).join(' '), m.knowledge.map(function (k) { return [k.title, k.body, (k.connections || []).join(' ')].join(' '); }).join(' ')].join(' ').toLowerCase();
    return hay.indexOf(query.toLowerCase()) >= 0;
  }

  function libraryGridHTML() {
    const list = MODULES.filter(function (m) { return moduleMatches(m, state.libQuery, state.libFilter); });
    if (!list.length) {
      return '<div class="empty"><div class="empty-icon">🔍</div><div class="empty-title">没有找到匹配的模块</div><div class="empty-text">换个关键词，或者把筛选切回“全部”。</div></div>';
    }
    return '<div class="module-grid">' + list.map(moduleCardHTML).join('') + '</div>';
  }

  function viewLibrary() {
    const filters = [['all', '全部'], ['must', '必拿'], ['core', '核心'], ['adv', '进阶']];
    const junior = state.stage === 'junior';
    return '<div class="container container-page">' +
      '<div class="page-head"><div><div class="page-title">' + (junior ? '武汉中考知识库' : '知识库') + '</div><div class="page-sub">' + (junior ? '按人教版初中数学知识顺序整理，覆盖武汉中考常见考点与题型。每个模块包含知识卡、例题精讲、中考常见题型与变式。' : '按人教 A 版（2019）教材顺序整理，覆盖新课标Ⅰ卷核心考点。每个模块包含知识卡、例题精讲、高考真题与变式。') + '</div></div></div>' +
      '<div class="toolbar">' +
        '<div class="search-box">' + ICONS.search + '<input class="search-input" id="lib-search" type="search" placeholder="' + (junior ? '搜索模块、知识点，如：二次函数、相似、切线、方差' : '搜索模块、知识点，如：单调性、离心率、裂项') + '" value="' + esc(state.libQuery) + '"></div>' +
        '<div class="chip-row">' + filters.map(function (f) {
          return '<button type="button" class="chip' + (state.libFilter === f[0] ? ' is-active' : '') + '" data-action="lib-filter" data-value="' + f[0] + '">' + f[1] + '</button>';
        }).join('') + '</div>' +
      '</div>' +
      '<div id="lib-wrap">' + libraryGridHTML() + '</div>' +
    '</div>';
  }

  function bindLibrary() {
    const input = document.getElementById('lib-search');
    if (!input) return;
    input.addEventListener('input', function () {
      state.libQuery = input.value.trim();
      const wrap = document.getElementById('lib-wrap');
      if (wrap) wrap.innerHTML = libraryGridHTML();
    });
  }

  /* ================= 分层练习场 ================= */
  function practiceTypeOf(q) {
    if (q.real) return { key: 'real', label: '真题', badge: 'badge--real' };
    if (q.original || /原创/.test(String(q.source || ''))) return { key: 'original', label: '原创题', badge: 'badge--adv' };
    return { key: 'variant', label: state.stage === 'junior' ? '中考题型变式' : '真题变式', badge: 'badge--core' };
  }

  function practiceBank() {
    const out = [];
    MODULES.forEach(function (m) {
      (m.questions || []).forEach(function (q) {
        const type = practiceTypeOf(q);
        out.push({
          id: q.id,
          key: state.stage + ':' + m.id + ':' + q.id,
          moduleId: m.id,
          moduleTitle: m.short || m.title,
          source: q.source || (q.real ? '真题' : '题型变式'),
          real: !!q.real,
          original: !!q.original,
          difficulty: q.difficulty || (q.real ? '中考/高考标准' : '常规'),
          type: type.key,
          typeLabel: type.label,
          typeBadge: type.badge,
          title: q.title,
          question: q.question,
          options: q.options || [],
          answer: q.answer,
          steps: q.steps || [],
          point: q.point || ''
        });
      });
    });
    const extras = (window.PRACTICE_EXTRAS && window.PRACTICE_EXTRAS[state.stage]) || [];
    extras.forEach(function (q) {
      const mod = moduleById(q.moduleId);
      out.push({
        id: q.id,
        key: state.stage + ':extra:' + q.id,
        moduleId: q.moduleId || 'other',
        moduleTitle: mod ? (mod.short || mod.title) : '综合',
        source: q.source || '原创题',
        real: !!q.real,
        original: true,
        difficulty: q.difficulty || '挑战',
        type: 'original',
        typeLabel: '原创题',
        typeBadge: 'badge--adv',
        title: q.title,
        question: q.question,
        options: q.options || [],
        answer: q.answer,
        steps: q.steps || [],
        point: q.point || ''
      });
    });
    return out;
  }

  function practiceMatches(item) {
    if (state.practiceFilterType !== 'all' && item.type !== state.practiceFilterType) return false;
    if (state.practiceFilterModule !== 'all' && item.moduleId !== state.practiceFilterModule) return false;
    const q = state.practiceQuery.toLowerCase();
    if (q) {
      const hay = [item.title, item.question, (item.options || []).join(' '), item.source, item.point, item.moduleTitle].join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  }

  function practiceCardHTML(item) {
    const done = !!state.practiceDone[item.key];
    const options = item.options.length
      ? '<div class="q-options practice-options">' + item.options.map(function (o) { return '<div class="option">' + fmt(o) + '</div>'; }).join('') + '</div>'
      : '';
    const key = esc(item.key);
    const steps = item.steps && item.steps.length
      ? stepsHTML(item.steps)
      : '<div class="explain-paragraph">本题暂无分步解析。</div>';
    return '<article class="practice-card' + (done ? ' is-done' : '') + '" data-practice-key="' + key + '">' +
      '<div class="practice-card-head">' +
        '<div class="practice-badges"><span class="badge ' + item.typeBadge + '">' + esc(item.typeLabel) + '</span>' +
          moduleBadge(item.moduleId) + '<span class="tag">' + esc(item.difficulty) + '</span>' +
          (done ? '<span class="badge badge--green">✓ 已练会</span>' : '') +
        '</div>' +
        '<span class="practice-source">' + esc(item.source) + '</span>' +
      '</div>' +
      '<div class="practice-title">' + fmt(item.title) + '</div>' +
      '<div class="practice-question q-text">' + fmt(item.question) + '</div>' + options +
      '<details class="reveal practice-analysis"><summary>先自己做，再看答案与解析</summary>' + steps +
        '<div class="answer-box"><b>答案：</b>' + fmt(item.answer) + '</div>' +
        '<span class="point-tag">考点：' + fmt(item.point) + '</span>' +
      '</details>' +
      '<div class="practice-actions">' +
        '<button type="button" class="btn btn--primary btn--sm" data-action="practice-diagnose" data-key="' + key + '">' + ICONS.diagnose + ' 开始草稿分析</button>' +
        '<label class="btn btn--ghost btn--sm">' + ICONS.camera + ' 拍草稿分析<input type="file" class="practice-camera" data-key="' + key + '" accept="image/*" capture="environment" hidden></label>' +
        '<label class="btn btn--ghost btn--sm">' + ICONS.upload + ' 相册选草稿<input type="file" class="practice-gallery" data-key="' + key + '" accept="image/*" hidden></label>' +
        '<button type="button" class="btn ' + (done ? 'btn--ghost' : 'btn--ghost') + ' btn--sm practice-done-btn" data-action="practice-toggle" data-key="' + key + '">' + (done ? '取消已练会' : '✓ 标记已练会') + '</button>' +
      '</div>' +
    '</article>';
  }

  function practiceListHTML() {
    const list = practiceBank().filter(practiceMatches);
    if (!list.length) {
      return '<div class="empty"><div class="empty-icon">📝</div><div class="empty-title">没有符合条件的练习题</div><div class="empty-text">换一个关键词、题型或模块筛选试试。</div></div>';
    }
    return '<div class="practice-list">' + list.map(practiceCardHTML).join('') + '</div>';
  }

  function viewPractice() {
    const bank = practiceBank();
    const junior = state.stage === 'junior';
    const counts = {
      total: bank.length,
      real: bank.filter(function (x) { return x.type === 'real'; }).length,
      variant: bank.filter(function (x) { return x.type === 'variant'; }).length,
      original: bank.filter(function (x) { return x.type === 'original'; }).length,
      done: bank.filter(function (x) { return !!state.practiceDone[x.key]; }).length
    };
    const typeFilters = [
      ['all', '全部'],
      ['real', '真题'],
      ['variant', junior ? '中考题型变式' : '真题变式'],
      ['original', '原创挑战']
    ];
    const moduleIds = [];
    bank.forEach(function (x) { if (moduleIds.indexOf(x.moduleId) < 0) moduleIds.push(x.moduleId); });
    const moduleOptions = '<option value="all">全部模块</option>' + moduleIds.map(function (id) {
      const m = moduleById(id);
      return '<option value="' + esc(id) + '"' + (state.practiceFilterModule === id ? ' selected' : '') + '>' + esc(m ? (m.short || m.title) : '综合') + '</option>';
    }).join('');
    return '<div class="container container-page">' +
      '<div class="page-head"><div><div class="page-title">' + (junior ? '武汉中考分层练习场' : '高中分层练习场') + '</div><div class="page-sub">' + (junior ? '武汉中考常见题型变式 + 原创挑战题。' : '高考真题、真题变式与原创挑战题。') + '每道题都能展开完整解析，也可以拍照、上传或手写草稿进入思路诊断，诊断后自动收录错题本。</div></div>' +
        '<a class="btn btn--ghost btn--sm" href="#/diagnose">' + ICONS.diagnose + ' 直接去思路诊断</a>' +
      '</div>' +
      '<div class="practice-stats">' +
        '<div class="mini-stat"><b>' + counts.total + '</b><span>练习题总量</span></div>' +
        '<div class="mini-stat"><b>' + counts.real + '</b><span>真题</span></div>' +
        '<div class="mini-stat"><b>' + counts.variant + '</b><span>' + (junior ? '中考题型变式' : '真题变式') + '</span></div>' +
        '<div class="mini-stat"><b>' + counts.original + '</b><span>原创挑战</span></div>' +
        '<div class="mini-stat"><b>' + counts.done + '</b><span>已练会</span></div>' +
      '</div>' +
      '<div class="practice-note">题库说明：真题保留原题库中的来源标注；没有核实具体年份的题目明确标为“变式/常见题型”；新增挑战题明确标为“原创题”，不冒充真题。题目答案和解析仅供练习核对，AI 草稿分析会严格沿用你写出的思路判断。</div>' +
      '<div class="toolbar practice-toolbar">' +
        '<div class="search-box">' + ICONS.search + '<input class="search-input" id="practice-search" type="search" placeholder="搜索题目、考点、模块，如：导数、相似、概率" value="' + esc(state.practiceQuery) + '"></div>' +
        '<select class="select" id="practice-module" style="max-width:190px">' + moduleOptions + '</select>' +
        '<div class="chip-row">' + typeFilters.map(function (f) {
          return '<button type="button" class="chip' + (state.practiceFilterType === f[0] ? ' is-active' : '') + '" data-action="practice-type" data-value="' + f[0] + '">' + f[1] + '</button>';
        }).join('') + '</div>' +
      '</div>' +
      '<div id="practice-list-wrap">' + practiceListHTML() + '</div>' +
    '</div>';
  }

  function bindPractice() {
    const search = document.getElementById('practice-search');
    if (search) {
      search.addEventListener('input', function () {
        state.practiceQuery = search.value.trim();
        const wrap = document.getElementById('practice-list-wrap');
        if (wrap) wrap.innerHTML = practiceListHTML();
        bindPracticeFileInputs();
      });
    }
    const sel = document.getElementById('practice-module');
    if (sel) {
      sel.addEventListener('change', function () {
        state.practiceFilterModule = sel.value || 'all';
        const wrap = document.getElementById('practice-list-wrap');
        if (wrap) wrap.innerHTML = practiceListHTML();
        bindPracticeFileInputs();
      });
    }
    bindPracticeFileInputs();
  }

  function bindPracticeFileInputs() {
    function bindAll(selector) {
      Array.prototype.forEach.call(document.querySelectorAll(selector), function (input) {
        input.addEventListener('change', function () {
          const file = input.files && input.files[0];
          input.value = '';
          if (!file) return;
          handlePracticeDraftFile(input.getAttribute('data-key'), file);
        });
      });
    }
    bindAll('.practice-camera');
    bindAll('.practice-gallery');
  }

  function openPracticeDiagnosis(key, draftImage) {
    const item = practiceBank().find(function (x) { return x.key === key; });
    if (!item) { toast('没有找到这道练习题', 'error'); return; }
    const text = item.title + '\n' + item.question +
      (item.options && item.options.length ? '\n' + item.options.join('\n') : '');
    state.diagnose = emptyDiagnose();
    state.diagnose.problemText = text;
    if (draftImage) state.diagnose.draftImages = [draftImage];
    state.diagnose.fromPractice = {
      key: item.key,
      title: item.title,
      source: item.source,
      moduleId: item.moduleId
    };
    location.hash = '#/diagnose';
  }

  async function handlePracticeDraftFile(key, file) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      toast('请选择图片文件', 'error');
      return;
    }
    try {
      const dataUrl = await compressImage(file, 1600, 0.84);
      openPracticeDiagnosis(key, dataUrl);
    } catch (e) {
      toast('草稿图片读取失败，请换一张 JPG / PNG 图片', 'error');
    }
  }

  /* ================= 模块详情 ================= */
  function viewModule(id) {
    const m = MODULE_MAP[id];
    if (!m) return notFoundHTML('没有找到这个知识模块', '#/library', '返回知识库');
    const junior = state.stage === 'junior';
    const p = getModuleProgress(m);
    const related = state.wrongs.filter(function (w) { return w.moduleId === m.id && wrongStage(w) === state.stage; });
    const idx = MODULES.findIndex(function (x) { return x.id === m.id; });
    const prev = idx > 0 ? MODULES[idx - 1] : null;
    const next = idx >= 0 && idx < MODULES.length - 1 ? MODULES[idx + 1] : null;

    const toc = '<aside class="toc"><div class="toc-inner"><div class="toc-title">本讲目录</div>' +
      '<a role="button" tabindex="0" data-action="scroll-to" data-target="sec-knowledge">知识清单</a>' +
      '<a role="button" tabindex="0" data-action="scroll-to" data-target="sec-examples">例题精讲</a>' +
      m.examples.map(function (e, i) { return '<a class="toc-sub" role="button" tabindex="0" data-action="scroll-to" data-target="ex-' + esc(e.id) + '">例 ' + (i + 1) + '：' + esc(e.title) + '</a>'; }).join('') +
      '<a role="button" tabindex="0" data-action="scroll-to" data-target="sec-questions">' + (junior ? '中考题型与变式' : '真题与变式') + '</a>' +
      m.questions.map(function (q, i) { return '<a class="toc-sub" role="button" tabindex="0" data-action="scroll-to" data-target="q-' + esc(q.id) + '">' + (q.real ? '真题' : '变式') + ' ' + (i + 1) + '：' + esc(q.title) + '</a>'; }).join('') +
      (related.length ? '<a role="button" tabindex="0" data-action="scroll-to" data-target="sec-related">相关错题（' + related.length + '）</a>' : '') +
    '</div></aside>';

    const knowledgeHTML = m.knowledge.map(function (k, i) {
      const done = !!state.progress.kp[kpKey(m.id, k.id)];
      return '<article class="kp-card' + (done ? ' is-done' : '') + '" id="kp-' + esc(k.id) + '">' +
        '<div class="kp-head"><div class="kp-title">' + (i + 1) + '. ' + fmt(k.title) + '</div>' +
          '<button type="button" class="btn btn--ghost btn--sm kp-toggle' + (done ? ' is-done' : '') + '" data-action="toggle-kp" data-module="' + esc(m.id) + '" data-kp="' + esc(k.id) + '">' + (done ? '✓ 已掌握' : '标记掌握') + '</button></div>' +
        '<p class="kp-body">' + fmt(k.body) + '</p>' + formulaDetailsHTML(k.formulas) + connectionsHTML(k.connections) +
        pillHTML('memory', '💡 记忆', k.memory) + pillHTML('trap', '⚠ 易错', k.trap) +
      '</article>';
    }).join('');
    const guideHTML = m.guide
      ? '<div class="kp-guide"><div class="kp-guide-label">先把这一讲真正想明白</div><p>' + fmt(m.guide) + '</p></div>'
      : '';

    const examplesHTML = m.examples.map(function (e, i) {
      return '<article class="example-card" id="ex-' + esc(e.id) + '">' +
        '<div class="example-head"><span class="example-index">' + (i + 1) + '</span><span class="example-title">' + fmt(e.title) + '</span></div>' +
        '<div class="q-text">' + fmt(e.question) + '</div>' +
        '<details class="reveal"><summary>查看思路与解答</summary>' + stepsHTML(e.steps) +
          '<div class="answer-box"><b>答案：</b>' + fmt(e.answer) + '</div>' +
          '<span class="point-tag">考点：' + fmt(e.point) + '</span>' +
        '</details>' +
      '</article>';
    }).join('');

    const questionsHTML = m.questions.map(function (q, i) {
      const srcCls = q.real ? 'source source--real' : 'source source--adapt';
      const options = q.options && q.options.length ? '<div class="q-options">' + q.options.map(function (o) { return '<div class="option">' + fmt(o) + '</div>'; }).join('') + '</div>' : '';
      return '<article class="question-card" id="q-' + esc(q.id) + '">' +
        '<div class="question-head"><span class="' + srcCls + '">' + esc(q.source) + '</span><span class="question-title">' + fmt(q.title) + '</span></div>' +
        '<div class="q-text">' + fmt(q.question) + '</div>' + options +
        '<details class="reveal"><summary>先自己做，再看答案与解析</summary>' + stepsHTML(q.steps) +
          '<div class="answer-box"><b>答案：</b>' + fmt(q.answer) + '</div>' +
          '<span class="point-tag">考点：' + fmt(q.point) + '</span>' +
        '</details>' +
      '</article>';
    }).join('');

    const pager = '<div class="pager">' +
      (prev ? '<a class="pager-link prev" href="#/module/' + esc(prev.id) + '"><span>← 上一讲</span><strong>' + esc(prev.title) + '</strong></a>' : '<span class="pager-link" style="opacity:.55"><span>已是最前</span><strong>' + esc(m.title) + '</strong></span>') +
      (next ? '<a class="pager-link next" href="#/module/' + esc(next.id) + '"><span>下一讲 →</span><strong>' + esc(next.title) + '</strong></a>' : '<a class="pager-link next" href="#/upload"><span>学完了 →</span><strong>去上传错题，生成变式</strong></a>') +
    '</div>';

    return '<div class="container">' +
      '<a class="crumb" href="#/library">← 知识库</a>' +
      '<section class="module-hero">' +
        '<div class="module-hero-top">' + badgesForPriority(m.priority) + (m.tags || []).map(function (t) { return '<span class="hero-pill">' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<h1>' + esc(m.title) + '</h1>' +
        '<div class="module-hero-book">' + esc(m.book) + '</div>' +
        '<p class="module-hero-summary">' + esc(m.summary) + '</p>' +
        '<div class="module-hero-meta"><span class="hero-pill">🎯 ' + esc(m.exam) + '</span>' +
          '<div class="hero-progress"><div class="progress"><div class="progress-bar" id="mod-progress-bar" style="width:' + p.pct + '%"></div></div><span class="progress-text" id="mod-progress-text">' + p.done + '/' + p.total + '</span></div>' +
        '</div>' +
      '</section>' +
      (['functions', 'explog', 'trig', 'derivative', 'j-function'].indexOf(m.id) >= 0 ? '<div class="graph-cta"><div><div class="graph-cta-title">📈 想把这一讲的函数画出来？</div><div class="graph-cta-desc">打开函数图像实验室：可手写解析式，也可拍照识别后自动画图，标零点、取点读数、判断奇偶性。</div></div><a class="btn btn--primary btn--sm" href="#/graph">打开图像工具 →</a></div>' : '') +
      '<div class="module-layout">' + toc + '<div class="module-content">' +
        '<section class="content-section" id="sec-knowledge"><div class="content-section-head"><h2>知识清单</h2><span class="count-pill">' + m.knowledge.length + ' 张知识卡</span></div>' + guideHTML + knowledgeHTML + '</section>' +
        '<section class="content-section" id="sec-examples"><div class="content-section-head"><h2>例题精讲</h2><span class="count-pill">' + m.examples.length + ' 道</span></div>' + examplesHTML + '</section>' +
        '<section class="content-section" id="sec-questions"><div class="content-section-head"><h2>' + (junior ? '武汉中考常见题型与变式' : '高考真题与变式') + '</h2><span class="count-pill">' + m.questions.length + ' 道</span></div>' + questionsHTML + '</section>' +
        (related.length ? '<section class="content-section related-box" id="sec-related"><div class="content-section-head"><h2>相关错题</h2><span class="count-pill">' + related.length + ' 道</span></div><div class="wrong-list">' + related.map(wrongCardHTML).join('') + '</div></section>' : '') +
        pager +
      '</div></div>' +
    '</div>';
  }

  function updateModuleProgressUI(mid) {
    const m = MODULE_MAP[mid];
    if (!m) return;
    const p = getModuleProgress(m);
    const bar = document.getElementById('mod-progress-bar');
    const txt = document.getElementById('mod-progress-text');
    if (bar) bar.style.width = p.pct + '%';
    if (txt) txt.textContent = p.done + '/' + p.total;
  }

  /* ================= 函数图像实验室 ================= */
  function viewGraph() {
    return '<div class="container container-page" id="graph-root">' +
      '<div class="page-head"><div><div class="page-title">函数图像实验室</div><div class="page-sub">输入解析式或拍下题目中的函数式，自动识别并画出图像；支持零点、函数值、奇偶性、标注、平移和缩放。</div></div><a class="btn btn--ghost" href="#/module/functions">← 回到函数章节</a></div>' +
      '<div class="graph-layout">' +
        '<section class="graph-main">' +
          '<div class="graph-card">' +
            '<div class="graph-toolbar"><div class="legend" id="g-legend"></div><div class="graph-tip">拖动平移 · 滚轮/双指缩放 · 点击图像标注</div></div>' +
            '<div class="graph-canvas-wrap" id="g-wrap"><canvas id="g-canvas"></canvas><div class="graph-tooltip" id="g-tooltip" hidden></div></div>' +
          '</div>' +
          '<div id="g-analysis" class="graph-analysis"></div>' +
          '<div id="g-table-box" class="box graph-table-box"></div>' +
        '</section>' +
        '<aside class="graph-panel">' +
          '<div class="box">' +
            '<div class="box-title">解析式</div>' +
            '<div class="graph-photo-recognizer" id="g-photo-area">' + graphPhotoAreaHTML() + '</div>' +
            '<div id="g-rows" class="graph-rows"></div>' +
            '<div class="graph-row-actions"><button type="button" class="btn btn--ghost btn--sm" id="g-add">＋ 添加对比函数</button><span class="hint" style="margin:0">最多 3 个</span></div>' +
            '<div class="hint">写法：<code>x^2-2x-3</code>、<code>1/x</code>、<code>|x|</code>、<code>sqrt(x)</code>、<code>2^x</code>、<code>log_2(x)</code>、<code>sin(x)</code>。分段函数：<code>x&lt;=0: x+2; x&gt;0: x^2</code>。也支持 − × ÷ √ π ² ³ 等写法；三角与对数建议加括号。</div>' +
          '</div>' +
          '<div class="box">' +
            '<div class="box-title">视图与标注</div>' +
            '<div class="graph-range-row"><label for="g-xmin">x 范围</label><input class="input" id="g-xmin" type="number" step="any"><span>~</span><input class="input" id="g-xmax" type="number" step="any"></div>' +
            '<div class="btn-row graph-view-btns"><button type="button" class="btn btn--ghost btn--sm" id="g-zoom-in">放大 ＋</button><button type="button" class="btn btn--ghost btn--sm" id="g-zoom-out">缩小 －</button><button type="button" class="btn btn--ghost btn--sm" id="g-fit">Y 自适应</button><button type="button" class="btn btn--ghost btn--sm" id="g-reset">重置视图</button></div>' +
            '<div class="graph-checks"><label class="check-line"><input type="checkbox" id="g-show-zeros"><span>自动标出零点</span></label><label class="check-line"><input type="checkbox" id="g-show-yint"><span>标出与 y 轴交点</span></label></div>' +
            '<div class="form-field" style="margin:12px 0 0"><div class="field-label">手动标注 x <small>逗号分隔，可写 pi/2</small></div><input class="input" id="g-markers" placeholder="例如：0, 1, 2, pi/2"><div class="graph-row-err" id="g-marker-err"></div><div class="hint">也可以直接在图像上点击或轻点，添加或取消该 x 处的标注；标注点会显示在下方取值表中。</div></div>' +
          '</div>' +
          '<div class="box">' +
            '<div class="box-title">课本常见函数</div>' +
            '<div id="g-presets" class="graph-presets"></div>' +
          '</div>' +
        '</aside>' +
      '</div>' +
    '</div>';
  }

  function graphPhotoAreaHTML() {
    const p = state.graphPhoto;
    const aiReady = hasAI();
    const visionReady = aiReady && !!state.settings.vision;
    const badge = p.busy
      ? '<span class="badge badge--gold">识别中</span>'
      : (visionReady ? '<span class="badge badge--green">视觉模型已就绪</span>' : '<span class="badge badge--muted">需要视觉模型</span>');
    let notice = '';
    if (!aiReady) {
      notice = '<div class="graph-photo-notice">拍照识别需要先配置 OpenAI 兼容接口和 API Key。<a href="#/settings">去设置 →</a></div>';
    } else if (!visionReady) {
      notice = '<div class="graph-photo-notice">当前模型未开启“让模型直接看图”，请先到 <a href="#/settings">设置</a> 勾选后再识别。</div>';
    }
    const preview = p.image
      ? '<div class="graph-photo-preview"><img id="g-photo-preview-img" src="' + esc(p.image) + '" alt="待识别的解析式图片"><button type="button" class="preview-remove" data-action="graph-photo-remove" aria-label="移除图片">×</button></div>'
      : '<div class="graph-photo-placeholder"><span>📷</span><small>拍下或选择题目中的解析式</small></div>';
    const status = p.error
      ? '<div class="graph-photo-error">' + esc(p.error) + '</div>'
      : (p.status ? '<div class="graph-photo-status">' + esc(p.status) + '</div>' : '');
    const note = p.notes ? '<div class="graph-photo-note">' + esc(p.notes) + '</div>' : '';
    const retry = p.image && !p.busy && visionReady
      ? '<button type="button" class="btn btn--ghost btn--sm" data-action="graph-photo-recognize">重新识别</button>'
      : '';
    return '<div class="graph-photo-head"><b>📷 拍照识别解析式</b>' + badge + '</div>' +
      '<div class="graph-photo-desc">支持一次识别 1–3 个函数，识别后会自动填入并绘图。选择图片后会发送到你在设置中配置的 AI 接口。</div>' +
      '<div class="graph-photo-box">' + preview +
        '<div class="graph-photo-actions">' +
          '<label class="btn btn--primary btn--sm">' + ICONS.camera + ' 拍照<input type="file" id="g-photo-camera" accept="image/*" capture="environment" hidden' + (p.busy ? ' disabled' : '') + '></label>' +
          '<label class="btn btn--ghost btn--sm">' + ICONS.upload + ' 相册<input type="file" id="g-photo-gallery" accept="image/*" hidden' + (p.busy ? ' disabled' : '') + '></label>' +
          retry +
        '</div>' +
      '</div>' +
      (p.busy ? '<div class="graph-photo-progress"><span class="spinner"></span><span>AI 正在读取图片中的解析式并检查可绘制性…</span></div>' : '') +
      status + note + notice;
  }

  async function callGraphRecognitionAI(image) {
    const systemPrompt = [
      '你是一位中学数学老师，擅长准确读取题目中的函数解析式并转换为绘图引擎可解析的表达式。',
      '请识别图片中所有显式的函数 y=f(x) 或 f(x)=...，转换为本系统的纯文本解析式。',
      '转换规则：',
      '1. 只输出等号右边的表达式，不要包含 y= 或 f(x)=；变量只能是 x。',
      '2. 指数写 x^2，根式写 sqrt(x+1)，绝对值写 |x|，指数函数写 2^x，对数写 log_2(x-1)，正弦余弦写 sin(x)、cos(x)。',
      '3. 分段函数写成“x<=0: x+2; x>0: x^2”，各段之间用分号分隔。',
      '4. 最多输出 3 个主要函数。图片里同时有多个函数时按 y1、y2、y3 的顺序输出。不要输出坐标轴、点、参数文字或无关式子。',
      '5. xRange 给出最适合观察该函数主要性质的显示范围，例如一般多项式 [-6,6]，指数函数 [-4,4]，对数 log_2(x-1) 给 [1,10]，三角函数 [-6.6,6.6]。',
      '6. 如果某个式子无法转成 y=f(x) 的形式，不要硬编；在 uncertain=true 和 notes 中说明。',
      '7. 看不清或没有函数解析式时，expressions 返回空数组。',
      '只输出一个 JSON 对象，不要代码块或额外文字：',
      '{',
      '  "expressions": ["x^2-2x-3"],',
      '  "xRange": [-6, 6],',
      '  "notes": "简短说明识别到的内容或无法识别的部分",',
      '  "uncertain": false',
      '}'
    ].join('\n');
    const content = [
      { type: 'text', text: '请识别图片中的函数解析式，转换成绘图引擎写法，并只输出要求的 JSON。' },
      { type: 'image_url', image_url: { url: image } }
    ];
    const raw = await requestAI(systemPrompt, content, 0.05);
    const parsed = extractJson(raw);
    if (!parsed || typeof parsed !== 'object') throw new Error('AI 没有返回合法的识别结果，请换一张更清晰的图片重试');
    let list = Array.isArray(parsed.expressions) ? parsed.expressions.slice(0, 3) : [];
    if (!list.length && typeof parsed.expression === 'string') list = [parsed.expression];
    list = list.map(function (x) {
      return String(x == null ? '' : x).trim()
        .replace(/^\s*(?:y\s*(?:_\s*\d+)?|f\s*\(\s*x\s*\))\s*=\s*/i, '')
        .trim();
    }).filter(Boolean);
    if (!list.length) throw new Error((parsed.notes ? String(parsed.notes) + '。' : '') + '没有识别到可绘制的函数解析式，请换一张能看清等号和变量的图片');
    const valid = [], invalid = [];
    list.forEach(function (expr) {
      try {
        if (!window.FunctionGraph) throw new Error('绘图解析器未加载');
        window.FunctionGraph.compile(expr);
        valid.push(expr);
      } catch (e) {
        invalid.push(expr);
      }
    });
    if (!valid.length) {
      throw new Error('识别到“' + list.join('；') + '”，但当前函数图像工具无法解析这些写法，请手动核对或换一张更清晰的图片');
    }
    let range = null;
    if (Array.isArray(parsed.xRange) && parsed.xRange.length === 2) {
      const a = Number(parsed.xRange[0]), b = Number(parsed.xRange[1]);
      if (isFinite(a) && isFinite(b) && b > a + 0.2 && Math.abs(a) <= 1000 && Math.abs(b) <= 1000) range = [a, b];
    }
    return {
      expressions: valid.slice(0, 3),
      invalid: invalid,
      xRange: range,
      notes: String(parsed.notes || '').trim(),
      uncertain: !!parsed.uncertain
    };
  }

  async function recognizeGraphPhoto(image) {
    const p = state.graphPhoto;
    if (!image || p.busy) return;
    p.image = image;
    p.error = '';
    p.notes = '';
    p.status = '';
    if (!hasAI()) {
      p.error = '请先在“设置”中配置 API 接口和 API Key，再点“重新识别”。';
      render();
      return;
    }
    if (!state.settings.vision) {
      p.error = '当前模型未开启看图：请到设置勾选“让模型直接看图”，再点“重新识别”。';
      render();
      return;
    }
    if (graphInstance && graphInstance.saveNow) graphInstance.saveNow();
    p.busy = true;
    p.expressions = [];
    p.xRange = null;
    p.applied = false;
    render();
    let ok = false;
    try {
      const result = await callGraphRecognitionAI(image);
      p.expressions = result.expressions.slice();
      p.xRange = result.xRange;
      p.notes = result.notes;
      let msg = '已识别并填入：' + result.expressions.join('、');
      if (result.invalid.length) msg += '（另有 ' + result.invalid.length + ' 个式子无法解析，已忽略）';
      p.status = msg;
      if (graphInstance && graphInstance.setExpressions) {
        graphInstance.setExpressions(result.expressions, result.xRange);
        p.applied = true;
      }
      ok = true;
      toast('解析式识别成功，图像已更新', 'ok');
    } catch (err) {
      console.error(err);
      p.error = friendlyAIError(err);
      toast('识别失败：' + p.error, 'error');
    } finally {
      p.busy = false;
      render();
      if (ok) {
        const wrap = document.getElementById('g-wrap');
        if (wrap && wrap.scrollIntoView) wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  async function handleGraphPhotoFile(file) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      toast('请选择图片文件', 'error');
      return;
    }
    if (state.graphPhoto.busy) return;
    try {
      const dataUrl = await compressImage(file, 1600, 0.86);
      await recognizeGraphPhoto(dataUrl);
    } catch (e) {
      state.graphPhoto.error = '图片读取失败，请换一张 JPG / PNG 图片';
      render();
      toast(state.graphPhoto.error, 'error');
    }
  }

  function bindGraph() {
    const root = document.getElementById('graph-root');
    if (root && window.GraphTool) {
      try {
        graphInstance = window.GraphTool.mount(root);
        if (state.graphPhoto.expressions.length && !state.graphPhoto.applied && graphInstance.setExpressions) {
          graphInstance.setExpressions(state.graphPhoto.expressions, state.graphPhoto.xRange);
          state.graphPhoto.applied = true;
        }
      }
      catch (e) { console.error(e); toast('图像工具初始化失败：' + (e && e.message ? e.message : '未知错误'), 'error'); }
    }
    const cam = document.getElementById('g-photo-camera');
    const gal = document.getElementById('g-photo-gallery');
    function onChange(e) {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) handleGraphPhotoFile(file);
    }
    if (cam) cam.addEventListener('change', onChange);
    if (gal) gal.addEventListener('change', onChange);
    const preview = document.getElementById('g-photo-preview-img');
    if (preview) preview.addEventListener('click', function () { openLightbox(preview.src); });
  }

  /* ================= 几何作图实验室 ================= */
  function geometryPreviewHTML(images) {
    return images.map(function (src, i) {
      return '<div class="preview-item geo-preview-item">' +
        '<img class="geo-preview-img" src="' + esc(src) + '" alt="题目图片 ' + (i + 1) + '">' +
        '<button type="button" class="preview-remove" data-action="geo-remove-image" data-index="' + i + '" aria-label="移除">×</button>' +
      '</div>';
    }).join('');
  }

  function renderGeometryInfo(result) {
    if (!result || !result.spec) return '';
    const spec = window.GeometryTool ? window.GeometryTool.normalize(result.spec) : result.spec;
    const sourceBadge = result.source === 'ai'
      ? '<span class="badge badge--brand">AI 条件转换</span>'
      : '<span class="badge badge--core">内置示例</span>';
    const dimBadge = spec.dimension === '3d'
      ? '<span class="badge badge--adv">立体几何 · 3D</span>'
      : '<span class="badge badge--core">平面几何 · 2D</span>';
    const given = (spec.given || []).length
      ? '<div class="geo-info-block"><div class="geo-info-title">题目条件</div><ul class="geo-info-list">' +
          spec.given.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul></div>'
      : '';
    const notes = (spec.notes || []).length
      ? '<div class="geo-info-block"><div class="geo-info-title">作图说明</div><ul class="geo-info-list">' +
          spec.notes.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul></div>'
      : '';
    const warnings = (spec.warnings || []).length
      ? '<div class="geo-info-block geo-info-warn"><div class="geo-info-title">需要注意</div><ul class="geo-info-list">' +
          spec.warnings.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul></div>'
      : '';
    const pointCount = spec.points.length;
    const objectCount = spec.objects.length;
    const derived = spec.points.filter(function (p) { return p.kind === 'derived'; }).length;
    return '<div class="box geo-summary">' +
      '<div class="geo-summary-head"><div><div class="geo-info-title">' + esc(spec.title || '几何图形') + '</div>' +
        '<div class="detail-meta-row" style="margin-top:7px">' + sourceBadge + dimBadge +
          '<span class="tag">' + pointCount + ' 个点</span><span class="tag">' + objectCount + ' 个图元</span>' +
          (derived ? '<span class="tag">' + derived + ' 个派生点</span>' : '') +
        '</div></div>' +
        '<span class="wrong-date">' + esc(fmtDate(result.createdAt || Date.now())) + '</span>' +
      '</div>' +
      '<div class="geo-info-grid">' + given + notes + warnings + '</div>' +
    '</div>';
  }

  function viewGeometry() {
    const g = state.geometry;
    const aiReady = hasAI();
    const visionReady = aiReady && !!state.settings.vision;
    const spec = g.result && g.result.spec ? window.GeometryTool.normalize(g.result.spec) : null;
    const previews = geometryPreviewHTML(g.images);
    const dims = [['auto', '自动判断'], ['2d', '平面几何 2D'], ['3d', '立体几何 3D']];
    const presets = (window.GeometryTool && window.GeometryTool.presets) || [];
    let statusHTML = '';
    if (!aiReady) {
      statusHTML = '<div class="geo-status geo-status--warn"><div><b>AI 条件作图尚未启用</b><span>配置 OpenAI 兼容接口后，可以把题目文字或照片自动转换为几何图形；下面的内置示例现在就能用。</span></div><a class="btn btn--primary btn--sm" href="#/settings">去配置 AI</a></div>';
    } else if (!visionReady) {
      statusHTML = '<div class="geo-status geo-status--warn"><div><b>当前未开启看图识别</b><span>可以用文字条件作图；如果要上传题目照片，请到设置勾选“让模型直接看图”。</span></div><a class="btn btn--ghost btn--sm" href="#/settings">开启看图</a></div>';
    } else {
      statusHTML = '<div class="geo-status geo-status--ready"><div><b>AI 作图已就绪</b><span>模型：' + esc(state.settings.model) + '。支持文字条件和题目照片，立体几何会自动生成 3D 图形。</span></div><span class="badge badge--green">文字 + 图片</span></div>';
    }
    return '<div class="container container-page" id="geometry-root">' +
      '<div class="page-head"><div><div class="page-title">几何作图实验室</div><div class="page-sub">输入题目条件或拍下题目照片，自动生成平面几何图或立体几何图。2D 图可平移、缩放；3D 图可拖动旋转、显示隐藏虚线并导出 PNG。</div></div>' +
        '<a class="btn btn--ghost btn--sm" href="#/diagnose">' + ICONS.diagnose + ' 去思路诊断</a>' +
      '</div>' +
      statusHTML +
      '<div class="graph-layout geo-layout">' +
        '<section class="graph-main">' +
          '<div class="graph-card geo-canvas-card">' +
            '<div class="graph-toolbar geo-top-toolbar">' +
              '<div class="geo-canvas-heading"><span class="badge badge--brand" id="geo-dimension-badge">' + (spec && spec.dimension === '3d' ? '立体几何 · 3D' : '平面几何 · 2D') + '</span>' +
                '<b id="geo-canvas-title">' + esc(spec ? spec.title : '几何图形') + '</b></div>' +
              '<div class="graph-tip" id="geo-interaction-tip">' + (spec && spec.dimension === '3d' ? '拖动旋转 · 滚轮/双指缩放 · 双击复位' : '拖动平移 · 滚轮/双指缩放 · 双击复位') + '</div>' +
            '</div>' +
            '<div class="geo-canvas-wrap" id="geo-wrap"><canvas id="geo-canvas" aria-label="几何图形"></canvas></div>' +
            '<div class="geo-controls">' +
              '<div class="geo-control-group">' +
                '<button type="button" class="btn btn--ghost btn--sm is-active" data-geo-control="grid">网格</button>' +
                '<button type="button" class="btn btn--ghost btn--sm is-active" data-geo-control="labels">点标签</button>' +
                '<button type="button" class="btn btn--ghost btn--sm" data-geo-control="reset">重置视图</button>' +
              '</div>' +
              '<div class="geo-control-group">' +
                '<button type="button" class="btn btn--ghost btn--sm" data-geo-control="rotate-left" data-geo-only="3d">↺ 左转</button>' +
                '<button type="button" class="btn btn--ghost btn--sm" data-geo-control="rotate-right" data-geo-only="3d">↻ 右转</button>' +
                '<button type="button" class="btn btn--primary btn--sm" data-geo-control="export">保存 PNG</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div id="geo-info">' + renderGeometryInfo(g.result) + '</div>' +
        '</section>' +
        '<aside class="graph-panel geo-panel">' +
          '<div class="box">' +
            '<div class="box-title">📐 AI 条件作图</div>' +
            '<div class="box-desc">写清点、线、面的位置关系，或上传题目照片。立体题会自动按 3D 坐标生成可旋转图形。</div>' +
            '<div class="form-field" style="margin-top:14px">' +
              '<div class="field-label">题目条件 <small>可输入文字或只上传图片</small></div>' +
              '<textarea class="textarea geo-textarea" id="geo-problem-text" placeholder="例：在正方体 ABCD-A₁B₁C₁D₁ 中，E 为棱 CC₁ 的中点，连接 AE、BE。">' + esc(g.text) + '</textarea>' +
            '</div>' +
            '<div class="geo-upload-zone">' +
              '<div class="geo-upload-copy"><b>题目照片（选填）</b><span>最多 2 张，自动压缩；仅本次作图使用</span></div>' +
              '<div class="upload-actions">' +
                '<label class="btn btn--ghost btn--sm">' + ICONS.camera + ' 拍照<input type="file" id="geo-camera" accept="image/*" capture="environment" hidden' + (g.busy ? ' disabled' : '') + '></label>' +
                '<label class="btn btn--ghost btn--sm">' + ICONS.upload + ' 相册<input type="file" id="geo-gallery" accept="image/*" multiple hidden' + (g.busy ? ' disabled' : '') + '></label>' +
              '</div>' +
              (previews ? '<div class="preview-row geo-preview-row">' + previews + '</div>' : '') +
            '</div>' +
            '<div class="form-field" style="margin-top:14px;margin-bottom:0">' +
              '<div class="field-label">几何类型</div>' +
              '<div class="chip-row">' + dims.map(function (d) {
                return '<button type="button" class="chip' + (g.dimension === d[0] ? ' is-active' : '') + '" data-action="geo-dimension" data-value="' + d[0] + '">' + d[1] + '</button>';
              }).join('') + '</div>' +
            '</div>' +
            (g.error ? '<div class="geo-inline-error">' + esc(g.error) + '</div>' : '') +
            '<div class="btn-row geo-submit-row">' +
              (aiReady
                ? '<button type="button" class="btn btn--primary geo-main-btn" data-action="run-geometry"' + (g.busy ? ' disabled' : '') + '>' + ICONS.sparkles + ' ' + (g.busy ? '正在根据条件作图…' : '根据条件生成图形') + '</button>'
                : '<a class="btn btn--primary geo-main-btn" href="#/settings">配置 AI 后自动作图</a>') +
              '<button type="button" class="btn btn--ghost" data-action="geo-reset"' + (g.busy ? ' disabled' : '') + '>清空重填</button>' +
            '</div>' +
            '<div class="hint">AI 会将条件转换为坐标和图形数据，再由本地引擎绘制。长度、角度等数值请结合原题核对；立体题的虚线表示被遮挡的棱或底面曲线。</div>' +
          '</div>' +
          '<div class="box">' +
            '<div class="box-title">✨ 内置示例 <span class="badge badge--muted">离线可用</span></div>' +
            '<div class="box-desc">点一下即可生成标准图形，也可以把题目文字改掉后再让 AI 重画。</div>' +
            '<div class="geo-presets">' + presets.map(function (p, i) {
              return '<button type="button" class="chip" data-action="geo-preset" data-index="' + i + '">' + esc(p.name) + '</button>';
            }).join('') + '</div>' +
          '</div>' +
          '<div class="box">' +
            '<div class="box-title">🖱 操作说明</div>' +
            '<div class="box-desc">平面图：拖动平移，滚轮或双指缩放。立体图：拖动旋转视角，点“左转 / 右转”快速转动；虚线表示被遮挡的部分。点击“保存 PNG”可把当前视角导出为图片。</div>' +
          '</div>' +
        '</aside>' +
      '</div>' +
    '</div>';
  }

  function bindGeometry() {
    const root = document.getElementById('geometry-root');
    if (!root || !window.GeometryTool) return;
    try {
      const presets = window.GeometryTool.presets || [];
      const initial = state.geometry.result && state.geometry.result.spec
        ? state.geometry.result.spec
        : (presets[0] ? presets[0].spec : null);
      if (!state.geometry.result && presets[0]) {
        state.geometry.result = { source: 'preset', presetIndex: 0, spec: presets[0].spec, createdAt: Date.now() };
        state.geometry.text = state.geometry.text || presets[0].problem;
      }
      geometryInstance = window.GeometryTool.mount(root, initial);
    } catch (e) {
      console.error(e);
      state.geometry.error = '几何绘图引擎初始化失败：' + (e && e.message ? e.message : '未知错误');
      toast(state.geometry.error, 'error');
    }
    const cam = document.getElementById('geo-camera');
    const gal = document.getElementById('geo-gallery');
    function onChange(e) {
      const files = Array.prototype.slice.call(e.target.files || []);
      e.target.value = '';
      addGeometryImages(files);
    }
    if (cam) cam.addEventListener('change', onChange);
    if (gal) gal.addEventListener('change', onChange);
    const ta = document.getElementById('geo-problem-text');
    if (ta) ta.addEventListener('input', function () { state.geometry.text = ta.value; });
    const imgs = document.querySelectorAll('.geo-preview-img');
    Array.prototype.forEach.call(imgs, function (img) {
      img.addEventListener('click', function () { openLightbox(img.src); });
    });
  }

  async function addGeometryImages(fileList) {
    if (state.geometry.busy) return;
    const files = Array.prototype.slice.call(fileList || []).filter(function (f) {
      return f && f.type && f.type.indexOf('image/') === 0;
    });
    if (!files.length) { toast('请选择图片文件', 'error'); return; }
    if (!state.geometry.images.length && state.geometry.result && state.geometry.result.source === 'preset') {
      const presets = (window.GeometryTool && window.GeometryTool.presets) || [];
      const preset = presets[state.geometry.result.presetIndex || 0];
      if (preset && state.geometry.text.trim() === preset.problem.trim()) state.geometry.text = '';
    }
    const remain = 2 - state.geometry.images.length;
    if (remain <= 0) { toast('题目照片最多上传 2 张', 'error'); return; }
    for (let i = 0; i < files.length && i < remain; i++) {
      try {
        const dataUrl = await compressImage(files[i], 1600, 0.84);
        state.geometry.images.push(dataUrl);
      } catch (e) {
        toast('有一张图片处理失败', 'error');
      }
    }
    if (files.length > remain) toast('题目照片最多 2 张，已保留前 ' + remain + ' 张', 'error');
    render();
  }

  function loadGeometryPreset(index) {
    if (state.geometry.busy) return;
    const presets = (window.GeometryTool && window.GeometryTool.presets) || [];
    const p = presets[index];
    if (!p) return;
    state.geometry.text = p.problem;
    state.geometry.images = [];
    state.geometry.dimension = 'auto';
    state.geometry.error = '';
    state.geometry.busy = false;
    state.geometry.result = { source: 'preset', presetIndex: index, spec: p.spec, createdAt: Date.now() };
    render();
    toast('已载入示例：' + p.name, 'ok');
  }

  function resetGeometry() {
    if (state.geometry.busy) return;
    state.geometry = emptyGeometry();
    render();
    toast('已恢复默认示例', 'ok');
  }

  async function callGeometryAI(snapshot) {
    const s = state.settings;
    const dimensionRule = snapshot.dimension === '3d'
      ? '用户已指定这是立体几何题，dimension 必须是 "3d"，所有点都必须给出 x、y、z，z 轴竖直向上。'
      : (snapshot.dimension === '2d'
        ? '用户已指定这是平面几何题，dimension 必须是 "2d"，只需 x、y 坐标，z 可省略。'
        : '请自行判断：涉及空间点线面、棱柱、棱锥、圆柱、圆锥、球、异面直线、二面角等必须输出 "3d"；其余平面图形输出 "2d"。');
    const systemPrompt = [
      '你是一位擅长把中学数学几何条件转成精确作图数据的高级数学老师。你的输出会直接交给本地 Canvas 几何引擎绘制，不是画 ASCII 图。',
      '任务：阅读题目文字和图片，提取几何对象与位置关系，计算一套自洽的坐标，然后只输出一个 JSON 对象。',
      '核心规则：',
      '1. ' + dimensionRule,
      '2. 图形首先要忠实反映拓扑关系和题目条件，其次尽量满足长度、角度和数据。给出的边长、角度、垂直、平行、中点、相切等条件必须在坐标中尽量准确；普通示意图可适当放大以免重叠。',
      '3. 每个几何点必须出现在 points 中，并具有唯一 id。所有 objects 只能通过 id 引用点。坐标使用普通十进制数字，不要输出表达式。',
      '4. 平面几何：x 轴向右、y 轴向上。立体几何：z 轴向上，x、y 为水平底面坐标；必须真正计算三维坐标，不能把所有点的 z 都写成 0。',
      '5. 立体图形必须输出足够的三维数据：棱柱/棱锥输出全部顶点、face 和 segment；圆柱/圆锥输出底面/顶面 circle3d 与母线 segment；球可用 circle3d 输出轮廓和表示大圆的圆。圆柱/圆锥底面用 style="auto" 让引擎自动分虚实，被遮挡的棱用 "dashed"，可见线用 "solid"，辅助线用 "auxiliary"。',
      '6. 2D 中可用的对象 type：segment、vector、line、ray、polygon、circle、angle、arc。',
      '7. 3D 中可用：segment、vector、face、polygon、circle3d、angle。face 只负责半透明填充，segment 负责棱或线；不要用 polygon 代替整套边。',
      '8. 不要输出任何不在图中的无关对象，不要重复画同一条棱。有多个小问时，画出题干最核心的公共图形；若条件不足或存在歧义，选择最合理画法，并在 warnings 中说明。',
      '9. 语言用简体中文，不要在 JSON 中使用 LaTeX；字符串中的数学式用普通文本。只输出 JSON，不要代码块和解释。',
      'JSON 结构：',
      '{',
      '  "dimension": "2d|3d",',
      '  "title": "图形标题",',
      '  "given": ["题目条件1", "题目条件2"],',
      '  "notes": ["辅助线或虚线含义说明"],',
      '  "warnings": ["条件不唯一或近似作图说明，可为空数组"],',
      '  "points": [',
      '    {"id":"A","name":"A","x":0,"y":0,"z":0,"kind":"given|derived|auxiliary","showLabel":true,"labelPos":"top-right|top-left|bottom-right|bottom-left|right|left"}',
      '  ],',
      '  "objects": [',
      '    {"type":"segment","from":"A","to":"B","style":"solid|dashed|auxiliary","color":"#174f5a","label":""},',
      '    {"type":"line","through":["A","B"],"style":"solid"},',
      '    {"type":"polygon","points":["A","B","C"],"fill":"#8fc8cf","opacity":0.12},',
      '    {"type":"circle","center":"O","radius":3,"fill":"#8fc8cf","opacity":0.12},',
      '    {"type":"circle3d","center":"O","plane":"xy","radius":2,"style":"solid|dashed|auto","fill":"#8fc8cf","opacity":0.12},',
      '    {"type":"face","points":["A","B","C","D"],"fill":"#5fb3bf","opacity":0.1},',
      '    {"type":"angle","points":["A","B","C"],"right":false,"value":"60°"}',
      '  ]',
      '}',
      '说明：circle 也可用 through 指定圆上一点而非 radius；circle3d 的 plane 可为 "xy"、"xz"、"yz"，其中 style="auto" 会自动把靠前的半圈画实线、靠后的半圈画虚线，适合圆柱或圆锥底面。3D 中 angle 一般只用于标注直角，格式为 points:[边的端点1, 顶点, 边的端点2]。'
    ].join('\n');

    const problemText = (snapshot.text || '').trim();
    const imgs = snapshot.images || [];
    const useVision = !!s.vision && imgs.length > 0;
    const imageNote = useVision
      ? '已附上 ' + imgs.length + ' 张题目图片，请先准确读题，再转换图形。'
      : '本次没有发送图片，请只依据文字条件作图。';
    const userText = [
      imageNote,
      '',
      '用户指定类型：' + (snapshot.dimension === '3d' ? '立体几何 3D' : (snapshot.dimension === '2d' ? '平面几何 2D' : '自动判断')),
      '',
      '题目：',
      problemText || '（题目在图片中，请识别所有几何条件）',
      '',
      '请严格按系统要求只输出 JSON。'
    ].join('\n');
    let content = userText;
    if (useVision) {
      content = [{ type: 'text', text: userText }];
      imgs.forEach(function (img) { content.push({ type: 'image_url', image_url: { url: img } }); });
    }
    const raw = await requestAI(systemPrompt, content, 0.1);
    const parsed = extractJson(raw);
    if (!parsed || typeof parsed !== 'object') throw new Error('AI 没有返回合法的图形数据，请重试或把条件写得更明确');
    if (snapshot.dimension === '2d' || snapshot.dimension === '3d') parsed.dimension = snapshot.dimension;
    const normalized = window.GeometryTool.normalize(parsed, snapshot.dimension === '3d' ? '3d' : '2d');
    if (!normalized.points.length || !normalized.objects.length) throw new Error('AI 返回的数据里没有可绘制的点或线，请补充题目条件后重试');
    return {
      source: 'ai',
      createdAt: Date.now(),
      model: s.model,
      spec: {
        dimension: normalized.dimension,
        title: normalized.title,
        given: normalized.given,
        notes: normalized.notes,
        warnings: normalized.warnings,
        points: normalized.points,
        objects: normalized.objects
      }
    };
  }

  async function runGeometry() {
    const g = state.geometry;
    if (g.busy) return;
    const text = (g.text || '').trim();
    if (!text && !g.images.length) { toast('请输入题目条件或上传题目照片', 'error'); return; }
    if (!hasAI()) {
      toast('请先配置 AI 接口和 API Key', 'error');
      location.hash = '#/settings';
      return;
    }
    if (!state.settings.vision && g.images.length && !text) {
      const msg = '当前模型未开启看图：请到设置勾选“让模型直接看图”，或把题目条件输入成文字后再作图。';
      g.error = msg;
      render();
      toast(msg, 'error');
      return;
    }
    const snapshot = { text: text, images: g.images.slice(), dimension: g.dimension };
    g.busy = true;
    g.error = '';
    render();
    let ok = false;
    try {
      g.result = await callGeometryAI(snapshot);
      ok = true;
      toast(g.result.spec.dimension === '3d' ? '立体图形已生成，可拖动旋转' : '平面几何图形已生成', 'ok');
    } catch (err) {
      console.error(err);
      g.error = friendlyAIError(err);
      toast('作图失败：' + g.error, 'error');
    } finally {
      g.busy = false;
      render();
      if (ok) {
        const el = document.getElementById('geo-wrap');
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  /* ================= 错题本列表 ================= */
  function wrongMatches(w) {
    if (wrongStage(w) !== state.stage) return false;
    const q = state.wrongQuery.toLowerCase();
    if (q) {
      const hay = [w.text, w.note, (w.errorTypes || []).join(' '), moduleTitle(w.moduleId)].join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    if (state.wrongFilterStatus === 'mastered' && w.status !== 'mastered') return false;
    if (state.wrongFilterStatus === 'pending' && w.status === 'mastered') return false;
    if (state.wrongFilterModule === 'other') {
      if (w.moduleId && w.moduleId !== 'other') return false;
    } else if (state.wrongFilterModule !== 'all' && w.moduleId !== state.wrongFilterModule) {
      return false;
    }
    return true;
  }

  function wrongListInnerHTML() {
    const stageList = currentStageWrongs();
    const list = stageList.filter(wrongMatches);
    if (!stageList.length) {
      return '<div class="empty"><div class="empty-icon">📷</div><div class="empty-title">' + (state.stage === 'junior' ? '初中错题本还是空的' : '错题本还是空的') + '</div><div class="empty-text">拍下做错的题上传，系统会归纳考点、分析错因，并推荐同类变式题。高中和初中错题分开显示，切换阶段后可继续查看。</div><div style="margin-top:16px"><a class="btn btn--primary" href="#/upload">' + ICONS.camera + ' 上传错题</a></div></div>';
    }
    if (!list.length) {
      return '<div class="empty"><div class="empty-icon">🔍</div><div class="empty-title">没有符合条件的错题</div><div class="empty-text">换一个关键词或筛选条件试试。</div></div>';
    }
    return '<div class="wrong-list">' + list.map(wrongCardHTML).join('') + '</div>';
  }

  function viewWrongList() {
    const stageWrongs = currentStageWrongs();
    const total = stageWrongs.length;
    const mastered = stageWrongs.filter(function (w) { return w.status === 'mastered'; }).length;
    const pending = total - mastered;
    const statuses = [['all', '全部'], ['pending', '待复习'], ['mastered', '已掌握']];
    const options = '<option value="all">全部模块</option>' +
      MODULES.map(function (m) { return '<option value="' + esc(m.id) + '"' + (state.wrongFilterModule === m.id ? ' selected' : '') + '>' + esc(m.short || m.title) + '</option>'; }).join('') +
      '<option value="other"' + (state.wrongFilterModule === 'other' ? ' selected' : '') + '>未分类</option>';
    return '<div class="container container-page">' +
      '<div class="page-head"><div><div class="page-title">' + (state.stage === 'junior' ? '武汉中考错题本' : '错题本') + '</div><div class="page-sub">拍照收录、归纳考点、生成讲解与变式；当前只显示' + (state.stage === 'junior' ? '初中' : '高中') + '阶段错题，切换阶段后对应错题会保留。数据保存在本机浏览器。</div></div><a class="btn btn--accent" href="#/upload">' + ICONS.camera + ' 上传错题</a></div>' +
      '<div class="wrong-stats">' +
        '<div class="mini-stat"><b>' + total + '</b><span>收录错题</span></div>' +
        '<div class="mini-stat"><b>' + pending + '</b><span>待复习</span></div>' +
        '<div class="mini-stat"><b>' + mastered + '</b><span>已掌握</span></div>' +
      '</div>' +
      '<div class="toolbar">' +
        '<div class="search-box">' + ICONS.search + '<input class="search-input" id="wrong-search" type="search" placeholder="搜索题干、备注、错因" value="' + esc(state.wrongQuery) + '"></div>' +
        '<select class="select" id="wrong-module-filter" style="max-width:190px">' + options + '</select>' +
        '<div class="chip-row">' + statuses.map(function (s) {
          return '<button type="button" class="chip' + (state.wrongFilterStatus === s[0] ? ' is-active' : '') + '" data-action="wrong-status" data-value="' + s[0] + '">' + s[1] + '</button>';
        }).join('') + '</div>' +
      '</div>' +
      '<div id="wrong-list-wrap">' + wrongListInnerHTML() + '</div>' +
    '</div>';
  }

  function bindWrongList() {
    const search = document.getElementById('wrong-search');
    if (search) {
      search.addEventListener('input', function () {
        state.wrongQuery = search.value.trim();
        const wrap = document.getElementById('wrong-list-wrap');
        if (wrap) wrap.innerHTML = wrongListInnerHTML();
      });
    }
    const sel = document.getElementById('wrong-module-filter');
    if (sel) {
      sel.addEventListener('change', function () {
        state.wrongFilterModule = sel.value;
        const wrap = document.getElementById('wrong-list-wrap');
        if (wrap) wrap.innerHTML = wrongListInnerHTML();
      });
    }
  }

  /* ================= 思路诊断 ================= */
  function diagnosePreviewHTML(images, kind, label) {
    return images.map(function (src, i) {
      return '<div class="preview-item diag-preview-item">' +
        '<img class="diag-preview-img" src="' + esc(src) + '" alt="' + esc(label + ' ' + (i + 1)) + '">' +
        '<button type="button" class="preview-remove" data-action="diag-remove-image" data-kind="' + esc(kind) + '" data-index="' + i + '" aria-label="移除">×</button>' +
      '</div>';
    }).join('');
  }

  function diagnoseInputPanelHTML(kind) {
    const isProblem = kind === 'problem';
    const images = isProblem ? state.diagnose.problemImages : state.diagnose.draftImages;
    const text = isProblem ? state.diagnose.problemText : state.diagnose.draftText;
    const locked = state.diagnose.busy || !!state.diagnose.detailBusy;
    const previews = diagnosePreviewHTML(images, kind, isProblem ? '题目图片' : '草稿图片');
    return '<section class="diag-panel">' +
      '<div class="diag-panel-head">' +
        '<span class="diag-step-num">' + (isProblem ? '1' : '2') + '</span>' +
        '<div><h2>' + (isProblem ? '题目' : '我的草稿与思路') + '</h2>' +
          '<p>' + (isProblem ? '拍清完整题干；有多个小问可拍多张。' : '尽量把关键步骤拍全；没思路可写“还没有思路”。') + '</p></div>' +
      '</div>' +
      '<div class="diag-upload-zone">' +
        '<div class="diag-upload-icon">' + (isProblem ? '📄' : '✍️') + '</div>' +
        '<div class="diag-upload-title">' + (isProblem ? '拍照或上传题目' : '拍照或上传草稿') + '</div>' +
        '<div class="diag-upload-sub">最多 3 张，自动压缩；图片不会长期保存</div>' +
        '<div class="upload-actions">' +
          '<label class="btn btn--primary btn--sm">' + ICONS.camera + ' 拍照' +
            '<input type="file" id="diag-' + kind + '-camera" accept="image/*" capture="environment" hidden' + (locked ? ' disabled' : '') + '>' +
          '</label>' +
          '<label class="btn btn--ghost btn--sm">' + ICONS.upload + ' 从相册选择' +
            '<input type="file" id="diag-' + kind + '-gallery" accept="image/*" multiple hidden' + (locked ? ' disabled' : '') + '>' +
          '</label>' +
        '</div>' +
        (previews ? '<div class="preview-row diag-preview-row">' + previews + '</div>' : '') +
      '</div>' +
      '<label class="field-label diag-text-label" for="diag-' + kind + '-text">' + (isProblem ? '题目文字补充（选填）' : '草稿文字补充（选填）') + '</label>' +
      '<textarea class="textarea diag-textarea" id="diag-' + kind + '-text" placeholder="' +
        (isProblem ? '可补充关键条件或公式，避免图片识别歧义。' : '可补充关键步骤。纯文本模型必须在这里填写草稿思路。') +
      '"' + (locked ? ' disabled' : '') + '>' + esc(text) + '</textarea>' +
    '</section>';
  }

  function viewDiagnose() {
    const d = state.diagnose;
    const locked = d.busy || !!d.detailBusy;
    const aiReady = hasAI();
    const visionReady = aiReady && !!state.settings.vision;
    const savedWrong = d.savedWrongId ? state.wrongs.find(function (w) { return w.id === d.savedWrongId; }) : null;
    const fromPracticeHTML = d.fromPractice
      ? '<div class="diag-from-practice"><div><span class="badge badge--adv">来自练习</span><b>' + esc(d.fromPractice.title) + '</b><p>题目已自动填入。你可以直接输入草稿思路，也可以拍照或从相册上传草稿；诊断完成后题目会自动收录到错题本。</p></div><a class="btn btn--ghost btn--sm" href="#/practice">← 返回练习</a></div>'
      : '';
    let statusHTML = '';
    if (!aiReady) {
      statusHTML = '<div class="diag-setup diag-setup--warn"><div><b>思路诊断需要先配置 AI 接口</b><span>分析手写草稿需要支持看图的模型（如 gpt-4o-mini）。API Key 只保存在当前浏览器。</span></div><a class="btn btn--primary btn--sm" href="#/settings">去配置 AI</a></div>';
    } else if (!visionReady) {
      statusHTML = '<div class="diag-setup diag-setup--warn"><div><b>当前未开启“让模型直接看图”</b><span>拍照后还需手动填写题目文字和草稿思路；建议到设置勾选看图，识别会更准确。</span></div><a class="btn btn--ghost btn--sm" href="#/settings">开启看图</a></div>';
    } else {
      statusHTML = '<div class="diag-setup diag-setup--ready"><div><b>视觉模型已就绪</b><span>当前模型：' + esc(state.settings.model) + '。拍照后可直接分析手写步骤。</span></div><span class="badge badge--green">可看图</span></div>';
    }
    const submitHint = !aiReady
      ? '请先在“设置”中填写 OpenAI 兼容接口和 API Key。'
      : (visionReady
        ? 'AI 会先逐点判断你的草稿；思路正确时沿用你的方法继续，不会擅自换解法。'
        : '当前为纯文本模式：题目和草稿都需要填写文字，图片不会发送。');
    return '<div class="container container-page">' +
      '<div class="page-head"><div><div class="page-title">思路诊断</div><div class="page-sub">上传题目和你的草稿。AI 会判断思路是否正确：正确就沿着你的方法继续解，错误就指出第一个关键问题并给出正确思路。</div></div>' +
        '<a class="btn btn--ghost btn--sm" href="#/upload">' + ICONS.camera + ' 上传到错题本</a>' +
      '</div>' +
      fromPracticeHTML +
      statusHTML +
      '<div class="diag-input-grid">' +
        diagnoseInputPanelHTML('problem') +
        diagnoseInputPanelHTML('draft') +
      '</div>' +
      '<div class="diag-submit-card">' +
        '<div class="diag-submit-copy"><b>开始批改我的思路</b><span>' + submitHint + '</span></div>' +
        '<div class="diag-submit-actions">' +
          (aiReady
            ? '<button type="button" class="btn btn--primary btn--lg" data-action="run-diagnose"' + (locked ? ' disabled' : '') + '>' + ICONS.sparkles + ' ' + (d.busy ? '正在诊断…' : (d.detailBusy ? '正在细化讲解…' : '开始诊断')) + '</button>'
            : '<a class="btn btn--primary btn--lg" href="#/settings">去配置 AI</a>') +
          '<button type="button" class="btn btn--ghost" data-action="diag-clear"' + (locked ? ' disabled' : '') + '>清空重填</button>' +
        '</div>' +
      '</div>' +
      '<div class="diag-privacy">🔒 只有点击“开始诊断”时，题目和草稿（已开启看图时含压缩图片）才会发送到你设置的 API 地址；本站没有服务器，也不会保存本次草稿。</div>' +
      '<div id="diagnose-result-wrap" class="diag-result-wrap">' +
        (d.busy ? '<div class="detail-card diag-loading"><span class="spinner"></span><div><b>AI 正在读题并逐步核对你的草稿…</b><span>通常需要 10–30 秒，请暂时不要关闭页面。</span></div></div>' : '') +
        (!d.busy && d.error ? '<div class="detail-card diag-error-card"><b>这次没有诊断成功</b><p>' + esc(d.error) + '</p>' + (d.saveError ? '<p>' + esc(d.saveError) + '</p>' : '') +
          (savedWrong ? '<div class="diag-auto-saved diag-auto-saved--compact"><span>✓ 题目仍已自动加入错题本</span><a href="#/wrong/' + esc(savedWrong.id) + '">查看错题 →</a></div>' : '') +
          '<button type="button" class="btn btn--ghost btn--sm" data-action="run-diagnose">再试一次</button></div>' : '') +
        (!d.busy && d.result ? renderDiagnosisResult(d.result) : '') +
      '</div>' +
    '</div>';
  }

  function bindDiagnose() {
    ['problem', 'draft'].forEach(function (kind) {
      const cam = document.getElementById('diag-' + kind + '-camera');
      const gal = document.getElementById('diag-' + kind + '-gallery');
      function onChange(e) {
        const files = Array.prototype.slice.call(e.target.files || []);
        e.target.value = '';
        addDiagnoseImages(kind, files);
      }
      if (cam) cam.addEventListener('change', onChange);
      if (gal) gal.addEventListener('change', onChange);
      const ta = document.getElementById('diag-' + kind + '-text');
      if (ta) {
        ta.addEventListener('input', function () {
          if (kind === 'problem') state.diagnose.problemText = ta.value;
          else state.diagnose.draftText = ta.value;
        });
      }
    });
    const imgs = document.querySelectorAll('.diag-preview-img');
    Array.prototype.forEach.call(imgs, function (img) {
      img.addEventListener('click', function () { openLightbox(img.src); });
    });
  }

  async function addDiagnoseImages(kind, fileList) {
    if (state.diagnose.busy) return;
    const files = Array.prototype.slice.call(fileList || []).filter(function (f) {
      return f && f.type && f.type.indexOf('image/') === 0;
    });
    if (!files.length) { toast('请选择图片文件', 'error'); return; }
    const key = kind === 'draft' ? 'draftImages' : 'problemImages';
    const target = state.diagnose[key];
    const remain = 3 - target.length;
    if (remain <= 0) { toast('这类图片最多上传 3 张', 'error'); return; }
    for (let i = 0; i < files.length && i < remain; i++) {
      try {
        const dataUrl = await compressImage(files[i], 1600, 0.84);
        target.push(dataUrl);
      } catch (e) {
        toast('有一张图片处理失败', 'error');
      }
    }
    if (files.length > remain) toast('每类最多 3 张，已保留前 ' + remain + ' 张', 'error');
    render();
  }

  function clearDiagnose() {
    if (state.diagnose.busy || state.diagnose.detailBusy) return;
    const hasContent = state.diagnose.problemImages.length || state.diagnose.draftImages.length ||
      state.diagnose.problemText.trim() || state.diagnose.draftText.trim() || state.diagnose.result;
    if (hasContent && !window.confirm('确定清空已上传的题目、草稿和诊断结果吗？')) return;
    state.diagnose = emptyDiagnose();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function detailMeta(level) {
    level = parseInt(level, 10);
    return DETAIL_LEVELS[Math.max(0, Math.min(2, level - 1))] || DETAIL_LEVELS[0];
  }

  function detailLevelInstruction(level) {
    if (level === 2) {
      return '目标细致等级 2（更详细）：保留原解法的每一步主线，并在关键步骤中补全“为什么这样做、用了什么定义/公式/条件、省略了哪些中间计算”。公式代入要写到学生能顺着算出来，但不能改变原思路或最终答案。';
    }
    return '目标细致等级 3（超细致逐步版）：请像面对面辅导一样极有耐心地完整展开，不默认学生已经懂。每一个关键变形都要拆成小步，建议 6-14 条步骤；每条尽量写清“要做什么—依据是什么—具体怎么算/怎么变形—得到什么”。补充必要的前置公式、条件为什么成立、移项/配方/代入/约分的中间过程、容易漏掉的限制，并在结尾核验答案。禁止用“显然、易得、同理”跳过关键过程。';
  }

  function detailLevelControlHTML(action, id, currentLevel, busyLevel, versions) {
    currentLevel = parseInt(currentLevel, 10) || 1;
    busyLevel = parseInt(busyLevel, 10) || 0;
    versions = versions || {};
    const current = detailMeta(currentLevel);
    return '<div class="detail-depth-panel">' +
      '<div class="detail-depth-head"><div><div class="detail-depth-title">还不明白？把过程继续讲细</div>' +
        '<p>始终沿着原来的方法和答案展开，只增加解释、依据和中间步骤，不换解法。</p></div>' +
        '<span class="badge badge--core">当前：' + esc(current.name) + '</span></div>' +
      '<div class="detail-depth-grid">' + DETAIL_LEVELS.map(function (item) {
        const active = item.level === currentLevel;
        const generated = !!versions[String(item.level)];
        const working = busyLevel === item.level;
        const cls = 'detail-level-card' + (active ? ' is-active' : '') + (generated ? ' is-generated' : '');
        return '<button type="button" class="' + cls + '" data-action="' + esc(action) + '" data-id="' + esc(id) + '" data-level="' + item.level + '"' +
          ' aria-pressed="' + (active ? 'true' : 'false') + '"' + (busyLevel ? ' disabled' : '') + '>' +
          '<span class="detail-level-num">L' + item.level + '</span>' +
          '<span class="detail-level-copy"><b>' + esc(item.name) + '</b><small>' + esc(item.desc) + '</small></span>' +
          '<span class="detail-level-state">' + (working ? '正在展开…' : (active ? '当前展示' : (generated ? '已生成 · 可切换' : '点击展开'))) + '</span>' +
        '</button>';
      }).join('') + '</div>' +
      '<div class="detail-depth-foot">' + (busyLevel
        ? '正在把第 ' + busyLevel + ' 档的推导逐项展开，请稍候…'
        : '建议先看“更详细”；如果仍卡在某一步，再切到“超细致逐步版”。已生成档位可自由切换。') + '</div>' +
    '</div>';
  }

  function ensureDiagnosisVersions(result) {
    if (!result) return null;
    if (!result.solutionVersions || typeof result.solutionVersions !== 'object') result.solutionVersions = {};
    if (!result.detailLevel) result.detailLevel = 1;
    if (!result.solutionVersions['1'] && (result.solutionSteps || []).length) {
      result.solutionVersions['1'] = {
        methodNote: result.methodNote || '',
        solutionSteps: (result.solutionSteps || []).slice(),
        classification: (result.classification || []).slice(),
        answer: result.answer || '',
        checkpoint: result.checkpoint || ''
      };
    }
    return result;
  }

  function applyDiagnosisVersion(result, level) {
    const version = result && result.solutionVersions && result.solutionVersions[String(level)];
    if (!version) return false;
    result.detailLevel = level;
    result.methodNote = version.methodNote || '';
    result.solutionSteps = (version.solutionSteps || []).slice();
    if (Array.isArray(version.classification)) result.classification = version.classification.slice();
    result.answer = version.answer || '';
    result.checkpoint = version.checkpoint || '';
    return true;
  }

  function wrongExplanationVersion(exp) {
    return {
      steps: (exp.steps || []).slice(),
      classification: (exp.classification || []).slice(),
      answer: exp.answer || '',
      tips: exp.tips || ''
    };
  }

  function ensureWrongExplanationVersions(exp) {
    if (!exp) return null;
    if (!exp.versions || typeof exp.versions !== 'object') exp.versions = {};
    if (!exp.detailLevel) exp.detailLevel = 1;
    if (!exp.versions['1']) exp.versions['1'] = wrongExplanationVersion(exp);
    return exp;
  }

  function applyWrongExplanationVersion(exp, level) {
    const version = exp && exp.versions && exp.versions[String(level)];
    if (!version) return false;
    exp.detailLevel = level;
    exp.steps = (version.steps || []).slice();
    if (Array.isArray(version.classification)) exp.classification = version.classification.slice();
    exp.answer = version.answer || '';
    exp.tips = version.tips || '';
    return true;
  }

  function normalizeDiagVerdict(value) {
    const s = String(value || '').toLowerCase();
    if (/partial|部分/.test(s)) return 'partial';
    if (/incorrect|wrong|错误|不正确/.test(s)) return 'incorrect';
    if (/correct|正确/.test(s)) return 'correct';
    return 'unclear';
  }

  function normalizeDiagStepStatus(value) {
    const s = String(value || '').toLowerCase();
    if (/incorrect|wrong|错误|不对/.test(s)) return 'incorrect';
    if (/uncertain|unclear|无法|不清/.test(s)) return 'uncertain';
    return 'correct';
  }

  function normalizeDiagList(value) {
    if (!Array.isArray(value)) return [];
    return value.map(function (x) { return String(x || '').trim(); }).filter(Boolean);
  }

  function normalizeDiagnosisResult(parsed) {
    if (!parsed || typeof parsed !== 'object') {
      return { source: 'ai', createdAt: Date.now(), verdict: 'unclear', raw: String(parsed || '') };
    }
    const verdict = normalizeDiagVerdict(parsed.verdict);
    const rawMode = String(parsed.methodMode || '').trim();
    let methodMode = rawMode;
    if (verdict === 'correct') methodMode = 'continue_student';
    else if (verdict === 'unclear') methodMode = 'unclear';
    else if (['fix_student', 'new_method'].indexOf(methodMode) < 0) {
      methodMode = verdict === 'partial' ? 'fix_student' : 'new_method';
    }
    const review = Array.isArray(parsed.stepReview) ? parsed.stepReview.map(function (item) {
      return {
        point: String((item && item.point) || '').trim(),
        status: normalizeDiagStepStatus(item && item.status),
        comment: String((item && item.comment) || '').trim()
      };
    }).filter(function (item) { return item.point || item.comment; }) : [];
    let steps = normalizeDiagList(parsed.solutionSteps);
    if (!steps.length) steps = normalizeDiagList(parsed.steps);
    const result = {
      source: 'ai',
      createdAt: Date.now(),
      verdict: verdict,
      verdictReason: String(parsed.verdictReason || parsed.analysis || '').trim(),
      problemSummary: String(parsed.problemSummary || '').trim(),
      draftTranscription: String(parsed.draftTranscription || '').trim(),
      stepReview: review,
      errorLocation: verdict === 'correct' ? '' : String(parsed.errorLocation || '').trim(),
      errorReason: verdict === 'correct' ? '' : String(parsed.errorReason || '').trim(),
      methodMode: methodMode,
      methodNote: String(parsed.methodNote || '').trim(),
      solutionSteps: steps,
      classification: normalizeDiagList(parsed.classification),
      alternativeMethods: normalizeMethodList(parsed.alternativeMethods),
      answer: String(parsed.answer || '').trim(),
      checkpoint: String(parsed.checkpoint || parsed.tips || '').trim(),
      raw: ''
    };
    if (!result.verdictReason && !result.solutionSteps.length && !result.stepReview.length) {
      result.raw = String(parsed.raw || '');
    }
    return result;
  }

  async function callDiagnosisAI(snapshot) {
    const s = state.settings;
    const junior = state.stage === 'junior';
    const systemPrompt = [
      junior
        ? '你是一位熟悉武汉中考数学的初中数学老师。你的任务不是直接替学生重做，而是先批改学生草稿中的思路，再决定怎样继续讲解。'
        : '你是一位熟悉中国高中数学和高考阅卷的数学老师。你的任务不是直接替学生重做，而是先批改学生草稿中的思路，再决定怎样继续讲解。',
      '严格遵守以下规则：',
      '1. 分别识别题目和草稿。草稿可能有涂改、跳步或计算草稿，可结合上下文理解，但绝不能把学生没有写出的内容当成他写过。看不清的字在转录中用“……”标出。',
      '2. 判断“思路与关键步骤是否正确”，不能只看最终答案。逐条评价草稿中有意义的步骤。',
      '3. verdict 只能取：correct（核心思路和关键步骤都正确）、partial（主体方向可行，但有局部关键错误或遗漏）、incorrect（核心思路错误或不成立）、unclear（题目或草稿缺失、模糊，无法可靠判断）。',
      '4. 如果 verdict=correct：methodMode 必须是 continue_student。solutionSteps 必须完全沿用学生使用的方法，从学生停下的地方继续，不要换另一种解法，也不要机械重做已经正确完成的步骤。若学生其实已经做完，则做最终核对并给出结论。但必须先检查学生是否漏掉参数情形、特殊位置或其他解；只要漏掉会影响答案的情况，就不能判为 correct，应判 partial 并补全。',
      '5. 如果 verdict=partial 或 incorrect：必须指出“第一个真正影响后续或结论的错误”，写清它出现在草稿哪里（errorLocation）以及为什么错（errorReason）。如果学生的主方法仍可挽救，methodMode=fix_student：先修正该处，再继续沿用学生的方法；如果主方法不适合，methodMode=new_method：给出完整正确思路。不能只报最终答案。',
      '6. 必须系统检查分类讨论和其他情况：包括但不限于参数为 0、判别式、定义域、空集、端点能否取到、直线斜率是否存在、动点在不同线段/象限、图形不同位置、等腰三角形顶角与底角的身份、函数开口方向等。把本题真正需要的分类写进 classification，不能只讨论一种情况。',
      '7. 对解答题、压轴题或方法不唯一的题，主解法之后还要尽可能列出其他可行方法。至少考虑：代数法与几何法、坐标法与综合法、函数法与方程法、向量法与三角法、直接法与间接法。不同方法必须思路真正不同，不能把同一种过程换名字重复写；alternativeMethods 最多 4 种，每种写清核心思想和关键步骤。若数学上只有一种合理方法，数组可以为空，不要硬凑。',
      '8. 如果 verdict=unclear：说明缺少或看不清什么，不要猜学生写了什么；methodMode=unclear。',
      '9. 语言用简体中文。数学表达式用纯文本线性写法（如 x^2、x_1、a/b、√(...)、log_2 x、f(x)），不要使用 LaTeX 代码块；系统会自动排成课本样式。',
      '10. 只输出一个 JSON 对象，不要输出 JSON 以外的任何文字。字段如下：',
      '{',
      '  "verdict": "correct|partial|incorrect|unclear",',
      '  "verdictReason": "总体判断及理由，1-3句",',
      '  "problemSummary": "识别出的题目内容",',
      '  "draftTranscription": "识别出的学生草稿/思路转录，看不清处用……",',
      '  "stepReview": [{"point": "学生的一步或一个观点", "status": "correct|incorrect|uncertain", "comment": "简短批注"}],',
      '  "errorLocation": "第一个关键错误在草稿中的位置；没有则留空",',
      '  "errorReason": "为什么这里错；没有则留空",',
      '  "methodMode": "continue_student|fix_student|new_method|unclear",',
      '  "methodNote": "一句话说明接下来是沿用、修正还是更换思路",',
      '  "solutionSteps": ["若正确：从学生停下的地方继续；若有错：修正后或正确思路的分步过程"],',
      '  "classification": ["本题必须讨论的情形、特殊值或其他解；没有则为空数组"],',
      '  "alternativeMethods": [{"name": "另一种方法名称", "idea": "核心思想", "steps": ["关键步骤1", "关键步骤2"]}],',
      '  "answer": "最终答案（无法确定可留空）",',
      '  "checkpoint": "检查答案或避免再错的1句话提醒"',
      '}'
    ].join('\n');

    const problemText = (snapshot.problemText || '').trim();
    const draftText = (snapshot.draftText || '').trim();
    const pImgs = snapshot.problemImages || [];
    const dImgs = snapshot.draftImages || [];
    const useVision = !!s.vision && (pImgs.length + dImgs.length > 0);
    const imageNote = useVision
      ? '图片顺序：前 ' + pImgs.length + ' 张是题目图片，后 ' + dImgs.length + ' 张是学生草稿图片。请按顺序查看。'
      : '本次没有发送图片，请只依据下面手填的文字判断。';
    const userText = [
      imageNote,
      '',
      '题目文字：' + (problemText || '（未填写，见题目图片）'),
      '',
      '学生草稿与思路文字：' + (draftText || '（未填写，见草稿图片）'),
      '',
      '请按系统要求批改，并只输出 JSON。'
    ].join('\n');

    let content = userText;
    if (useVision) {
      content = [{ type: 'text', text: userText }];
      pImgs.forEach(function (img) { content.push({ type: 'image_url', image_url: { url: img } }); });
      dImgs.forEach(function (img) { content.push({ type: 'image_url', image_url: { url: img } }); });
    }
    const raw = await requestAI(systemPrompt, content, 0.15);
    const parsed = extractJson(raw);
    if (!parsed) {
      return { source: 'ai', createdAt: Date.now(), verdict: 'unclear', raw: String(raw || '') };
    }
    const result = normalizeDiagnosisResult(parsed);
    ensureDiagnosisVersions(result);
    return result;
  }

  async function expandDiagnosisAI(snapshot, targetLevel, previous, result) {
    const s = state.settings;
    const junior = result && result.stage === 'junior';
    const systemPrompt = [
      '你是一位极其耐心、擅长把' + (junior ? '初中' : '高中') + '数学推导拆到每一步的' + (junior ? '初中' : '高中') + '数学老师。',
      '学生已经看过给出的“已有讲解”，但仍然不明白。请严格在已有讲解的同一方法、同一结论上继续细化，不能换解法、不能改答案。',
      detailLevelInstruction(targetLevel),
      '必须遵守：',
      '1. 已有讲解若是“沿用学生思路”，继续沿用，不得切换方法；若是“修正后沿用”，只修原来的关键错误，然后继续原方法。',
      '2. 不得删掉原解答中的重要步骤，不得给出与已有讲解矛盾的结论。',
      '3. 最终答案保持已有答案不变。新增内容主要用于解释依据、补全中间代数变形和说明为什么这样做。',
      '4. 细化时必须保留全部分类讨论、特殊值和可能情况，不能因为步骤变长就只讲其中一种；如果发现原讲解漏掉会影响答案的情况，在 classification 中补充，并说明它对应哪一步。',
      '5. 数学表达式用纯文本线性写法（如 x^2、a/b、√(...)、f(x)），不要 LaTeX。',
      '6. 只输出一个 JSON 对象，不要代码块和额外文字：',
      '{',
      '  "methodNote": "说明本次仍沿用什么方法、细化到什么程度",',
      '  "solutionSteps": ["第1步：做什么；依据；具体计算；结果", "第2步：……"],',
      '  "classification": ["本题需要保留或补充讨论的情况"],',
      '  "answer": "保持原答案",',
      '  "checkpoint": "适合当前细致度的检查提醒"',
      '}'
    ].join('\n');
    const problemText = (snapshot.problemText || '').trim();
    const draftText = (snapshot.draftText || '').trim();
    const pImgs = snapshot.problemImages || [];
    const dImgs = snapshot.draftImages || [];
    const useVision = !!s.vision && (pImgs.length + dImgs.length > 0);
    const previousForPrompt = {
      verdict: result.verdict,
      methodMode: result.methodMode,
      methodNote: previous.methodNote || '',
      solutionSteps: previous.solutionSteps || [],
      classification: result.classification || [],
      answer: previous.answer || '',
      checkpoint: previous.checkpoint || ''
    };
    const imageNote = useVision
      ? '图片顺序：前 ' + pImgs.length + ' 张是题目图片，后 ' + dImgs.length + ' 张是学生草稿图片。'
      : '本次没有发送图片。';
    const userText = [
      imageNote,
      '',
      '原题文字：' + (problemText || '（见题目图片）'),
      '',
      '学生草稿/思路文字：' + (draftText || '（见草稿图片）'),
      '',
      '已有讲解（必须在此基础上细化，不得换方法、不得改答案）：',
      JSON.stringify(previousForPrompt),
      '',
      '请按目标细致等级 ' + targetLevel + ' 展开，只输出 JSON。'
    ].join('\n');
    let content = userText;
    if (useVision) {
      content = [{ type: 'text', text: userText }];
      pImgs.forEach(function (img) { content.push({ type: 'image_url', image_url: { url: img } }); });
      dImgs.forEach(function (img) { content.push({ type: 'image_url', image_url: { url: img } }); });
    }
    const raw = await requestAI(systemPrompt, content, 0.12);
    const parsed = extractJson(raw);
    if (!parsed || typeof parsed !== 'object') throw new Error('AI 没有返回合法的细化讲解，请再点一次重试');
    let steps = normalizeDiagList(parsed.solutionSteps);
    if (!steps.length) steps = normalizeDiagList(parsed.steps);
    if (!steps.length && parsed.solution) {
      steps = String(parsed.solution).split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    }
    if (!steps.length) throw new Error('AI 返回的细化步骤为空，请再点一次重试');
    return {
      methodNote: String(parsed.methodNote || previous.methodNote || '').trim(),
      solutionSteps: steps,
      classification: normalizeDiagList(parsed.classification),
      answer: previous.answer || '',
      checkpoint: String(parsed.checkpoint || previous.checkpoint || '').trim()
    };
  }

  async function changeDiagnosisDetail(targetLevel) {
    const d = state.diagnose;
    const result = d.result;
    if (!result || d.busy || d.detailBusy) return;
    ensureDiagnosisVersions(result);
    targetLevel = parseInt(targetLevel, 10);
    if ([1, 2, 3].indexOf(targetLevel) < 0) return;
    if (result.solutionVersions[String(targetLevel)]) {
      applyDiagnosisVersion(result, targetLevel);
      render();
      toast('已切换到“' + detailMeta(targetLevel).name + '”', 'ok');
      return;
    }
    if (!hasAI()) {
      toast('继续展开讲解需要先配置 AI 接口', 'error');
      return;
    }
    const currentLevel = parseInt(result.detailLevel, 10) || 1;
    const previous = result.solutionVersions[String(currentLevel)] || {
      methodNote: result.methodNote || '',
      solutionSteps: (result.solutionSteps || []).slice(),
      answer: result.answer || '',
      checkpoint: result.checkpoint || ''
    };
    const snapshot = result.sourceSnapshot || {
      problemText: d.problemText || '',
      draftText: d.draftText || '',
      problemImages: d.problemImages.slice(),
      draftImages: d.draftImages.slice()
    };
    d.detailBusy = targetLevel;
    render();
    try {
      const expanded = await expandDiagnosisAI(snapshot, targetLevel, previous, result);
      result.solutionVersions[String(targetLevel)] = expanded;
      applyDiagnosisVersion(result, targetLevel);
      toast('已展开为“' + detailMeta(targetLevel).name + '”', 'ok');
    } catch (err) {
      console.error(err);
      toast('细化失败：' + friendlyAIError(err), 'error');
    } finally {
      d.detailBusy = 0;
      render();
      const panel = document.querySelector('.detail-depth-panel');
      if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  async function saveDiagnosisProblemToWrong(verdict, problemSummary) {
    const d = state.diagnose;
    const problemText = (d.problemText || '').trim();
    if (!problemText && !d.problemImages.length) return null;
    const practice = d.fromPractice || null;
    const sourceLabel = practice ? '练习「' + String(practice.title || '').slice(0, 36) + '」' : '思路诊断';
    const now = Date.now();
    let record = d.savedWrongId
      ? state.wrongs.find(function (w) { return w.id === d.savedWrongId; }) || null
      : null;
    if (!record) {
      record = {
        id: uid('w'),
        createdAt: now,
        updatedAt: now,
        text: problemText || '（来自思路诊断的题目图片）',
        note: '来源：' + sourceLabel,
        images: d.problemImages.slice(),
        moduleId: 'auto',
        errorTypes: [],
        status: 'new',
        explanation: null,
        source: practice ? 'practice' : 'diagnose',
        stage: state.stage
      };
    } else {
      record.updatedAt = now;
      record.text = problemText || record.text || '（来自思路诊断的题目图片）';
      record.images = d.problemImages.slice();
      record.source = practice ? 'practice' : 'diagnose';
    }
    if (verdict && verdict !== 'pending') {
      const label = ({
        correct: '思路正确',
        partial: '部分正确',
        incorrect: '思路有误',
        unclear: '信息不足'
      }[verdict] || '已完成诊断');
      record.status = verdict === 'correct' ? 'mastered' : 'new';
      record.errorTypes = (verdict === 'partial' || verdict === 'incorrect') ? ['思路卡住'] : [];
      record.note = '来源：' + sourceLabel + ' · ' + label + '（题目自动收录）';
    } else {
      record.status = record.status || 'new';
      record.note = '来源：' + sourceLabel + ' · 正在分析（题目自动收录）';
    }
    const detected = detectModule((problemText + ' ' + (problemSummary || '')).trim());
    if (detected) record.moduleId = detected;
    else if (!record.moduleId || record.moduleId === 'auto') record.moduleId = 'other';
    await WrongDB.put(record);
    d.savedWrongId = record.id;
    const idx = state.wrongs.findIndex(function (w) { return w.id === record.id; });
    if (idx >= 0) state.wrongs[idx] = record;
    else state.wrongs.unshift(record);
    sortWrongs();
    if (window.CloudSync) window.CloudSync.scheduleSync();
    return record;
  }

  async function runDiagnosis() {
    const d = state.diagnose;
    if (d.busy || d.detailBusy) return;
    const problemText = (d.problemText || '').trim();
    const draftText = (d.draftText || '').trim();
    const hasProblem = d.problemImages.length > 0 || !!problemText;
    const hasDraft = d.draftImages.length > 0 || !!draftText;
    if (!hasProblem) { toast('请上传题目照片或填写题目内容', 'error'); return; }
    if (!hasDraft) { toast('请上传草稿照片或填写你的思路', 'error'); return; }
    if (!hasAI()) {
      toast('请先配置 AI 接口和 API Key', 'error');
      location.hash = '#/settings';
      return;
    }
    const hasImages = d.problemImages.length + d.draftImages.length > 0;
    if (!state.settings.vision && hasImages && (!problemText || !draftText)) {
      const msg = '当前模型未开启看图：请到设置勾选“让模型直接看图”，或把题目和草稿都填写成文字后再诊断。';
      d.error = msg;
      render();
      toast(msg, 'error');
      return;
    }
    const snapshot = {
      problemImages: d.problemImages.slice(),
      draftImages: d.draftImages.slice(),
      problemText: problemText,
      draftText: draftText
    };
    d.busy = true;
    d.detailBusy = 0;
    d.error = '';
    d.saveError = '';
    d.result = null;
    render();
    let ok = false;
    let saved = false;
    try {
      try {
        await saveDiagnosisProblemToWrong('pending');
        saved = true;
      } catch (saveErr) {
        console.error(saveErr);
        d.saveError = '自动加入错题本失败：' + (saveErr && saveErr.message ? saveErr.message : '存储不可用');
      }
      const result = await callDiagnosisAI(snapshot);
      result.stage = state.stage;
      result.sourceSnapshot = snapshot;
      d.result = result;
      ok = true;
      try {
        await saveDiagnosisProblemToWrong(result.verdict, result.problemSummary);
        saved = true;
      } catch (saveErr) {
        console.error(saveErr);
        d.saveError = '自动加入错题本失败：' + (saveErr && saveErr.message ? saveErr.message : '存储不可用');
      }
      toast((result.verdict === 'unclear' ? 'AI 已返回结果，但部分内容不够清楚' : '思路诊断已完成') + (saved ? '，题目已自动加入错题本' : ''), result.verdict === 'unclear' ? 'error' : 'ok');
    } catch (err) {
      console.error(err);
      const msg = friendlyAIError(err);
      d.error = msg;
      toast('诊断失败：' + msg + (saved ? '；题目仍已加入错题本' : ''), 'error');
    } finally {
      d.busy = false;
      render();
      if (ok) {
        const el = document.getElementById('diagnose-result-wrap');
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function renderDiagnosisResult(result) {
    const meta = {
      correct: { cls: 'correct', icon: '✓', label: '思路正确', title: '你的思路是对的' },
      partial: { cls: 'partial', icon: '!', label: '部分正确', title: '大方向可用，但有关键一步要修正' },
      incorrect: { cls: 'incorrect', icon: '×', label: '思路有误', title: '这里需要调整思路' },
      unclear: { cls: 'unclear', icon: '?', label: '信息不足', title: '暂时无法可靠判断' }
    }[result.verdict] || { cls: 'unclear', icon: '?', label: '待确认', title: '暂时无法可靠判断' };
    ensureDiagnosisVersions(result);

    if (result.raw && !result.verdictReason) {
      return '<div class="detail-card diag-result-card" id="diagnose-result">' +
        '<div class="diag-result-head diag-result-head--unclear"><div class="diag-result-icon">?</div><div><div class="diag-result-kicker">AI 思路诊断 · 原始结果</div><h2>结果没有按结构化格式返回</h2><p>下面保留 AI 的原始回答，建议重新诊断一次。</p></div></div>' +
        '<div class="ai-raw">' + renderMarkdown(result.raw) + '</div>' +
        '<div class="diag-result-actions"><button type="button" class="btn btn--primary btn--sm" data-action="diag-retry">重新诊断</button></div>' +
      '</div>';
    }

    const reviewHTML = (result.stepReview || []).length
      ? '<section class="diag-result-section"><h3>逐点批改</h3><div class="diag-review-list">' + result.stepReview.map(function (item, i) {
          const st = item.status === 'incorrect'
            ? { cls: 'incorrect', icon: '×', label: '有问题' }
            : (item.status === 'uncertain' ? { cls: 'uncertain', icon: '?', label: '不确定' } : { cls: 'correct', icon: '✓', label: '正确' });
          return '<div class="diag-review-item diag-review-item--' + st.cls + '">' +
            '<span class="diag-review-icon">' + st.icon + '</span>' +
            '<div><div class="diag-review-top"><b>第 ' + (i + 1) + ' 处</b><span class="diag-review-state">' + st.label + '</span></div>' +
              (item.point ? '<div class="diag-review-point">' + fmt(item.point) + '</div>' : '') +
              (item.comment ? '<div class="diag-review-comment">' + fmt(item.comment) + '</div>' : '') +
            '</div></div>';
        }).join('') + '</div></section>'
      : '';

    const readbackHTML = (result.problemSummary || result.draftTranscription)
      ? '<details class="diag-readback"><summary>核对 AI 识别到的题目与草稿</summary><div class="diag-readback-body">' +
          (result.problemSummary ? '<div><b>识别到的题目</b><p>' + fmt(result.problemSummary) + '</p></div>' : '') +
          (result.draftTranscription ? '<div><b>识别到的你的草稿</b><p>' + fmt(result.draftTranscription) + '</p></div>' : '') +
        '</div></details>'
      : '';

    const errorHTML = (result.verdict === 'partial' || result.verdict === 'incorrect') && (result.errorLocation || result.errorReason)
      ? '<section class="diag-key-error"><div class="diag-key-error-title">📍 第一个关键错误</div>' +
          (result.errorLocation ? '<div class="diag-key-error-location"><b>位置：</b>' + fmt(result.errorLocation) + '</div>' : '') +
          (result.errorReason ? '<div class="diag-key-error-reason"><b>原因：</b>' + fmt(result.errorReason) + '</div>' : '') +
        '</section>'
      : '';

    const solutionTitle = result.methodMode === 'continue_student'
      ? '按你的思路继续解'
      : (result.methodMode === 'fix_student'
        ? '修正后，继续沿用你的思路'
        : (result.methodMode === 'new_method' ? '正确思路' : '下一步建议'));
    const solutionHTML = (result.solutionSteps || []).length
      ? '<section class="diag-result-section diag-solution-section">' +
          '<div class="diag-solution-head"><h3>' + solutionTitle + '</h3>' +
            (result.methodMode === 'continue_student' ? '<span class="badge badge--green">沿用你的方法</span>' : '') +
            (result.methodMode === 'fix_student' ? '<span class="badge badge--gold">保留正确部分</span>' : '') +
          '</div>' +
          (result.methodNote ? '<div class="diag-method-note">' + fmt(result.methodNote) + '</div>' : '') +
          stepsHTML(result.solutionSteps) +
          (result.answer ? '<div class="answer-box"><b>答案：</b>' + fmt(result.answer) + '</div>' : '') +
        '</section>'
      : (result.answer ? '<section class="diag-result-section"><div class="answer-box"><b>答案：</b>' + fmt(result.answer) + '</div></section>' : '');
    const extraMethodsHTML = (result.classification && result.classification.length) || (result.alternativeMethods && result.alternativeMethods.length)
      ? '<div class="diag-extra-methods">' + classificationHTML(result.classification) + alternativeMethodsHTML(result.alternativeMethods) + '</div>'
      : '';

    const checkpointHTML = result.checkpoint
      ? '<div class="diag-checkpoint"><b>最后检查：</b>' + fmt(result.checkpoint) + '</div>'
      : '';
    const detailHTML = (result.solutionSteps || []).length
      ? detailLevelControlHTML('diag-detail-level', 'diagnose', result.detailLevel, state.diagnose.detailBusy, result.solutionVersions)
      : '';
    const savedWrong = state.diagnose.savedWrongId
      ? state.wrongs.find(function (w) { return w.id === state.diagnose.savedWrongId; })
      : null;
    const savedHTML = savedWrong
      ? '<div class="diag-auto-saved"><div class="diag-auto-saved-main"><span class="diag-auto-saved-icon">✓</span><div><b>题目已自动加入错题本</b><span>已收录题目文字与题目图片；草稿图片不会写入错题本。</span></div></div><a class="btn btn--ghost btn--sm" href="#/wrong/' + esc(savedWrong.id) + '">查看错题 →</a></div>'
      : (state.diagnose.saveError ? '<div class="diag-auto-saved diag-auto-saved--error"><span>' + esc(state.diagnose.saveError) + '</span></div>' : '');

    return '<article class="detail-card diag-result-card" id="diagnose-result">' +
      '<div class="diag-result-head diag-result-head--' + meta.cls + '">' +
        '<div class="diag-result-icon">' + meta.icon + '</div>' +
        '<div class="diag-result-copy"><div class="diag-result-kicker">AI 思路诊断 · ' + esc(meta.label) + '</div><h2>' + meta.title + '</h2>' +
          (result.verdictReason ? '<p>' + fmt(result.verdictReason) + '</p>' : '') +
        '</div>' +
        '<span class="wrong-date">' + esc(fmtDate(result.createdAt)) + '</span>' +
      '</div>' +
      readbackHTML +
      reviewHTML +
      errorHTML +
      solutionHTML +
      extraMethodsHTML +
      checkpointHTML +
      detailHTML +
      savedHTML +
      '<div class="diag-result-actions">' +
        '<button type="button" class="btn btn--primary btn--sm" data-action="diag-retry"' + (state.diagnose.detailBusy ? ' disabled' : '') + '>修改后重新诊断</button>' +
        '<button type="button" class="btn btn--ghost btn--sm" data-action="diag-clear"' + (state.diagnose.detailBusy ? ' disabled' : '') + '>清空重来</button>' +
      '</div>' +
    '</article>';
  }

  /* ================= 上传 / 编辑错题 ================= */
  function loadUploadFrom(id) {
    const w = state.wrongs.find(function (x) { return x.id === id; });
    if (!w) { state.upload = emptyUpload(); return; }
    state.upload = {
      images: (w.images || []).slice(),
      errorTypes: (w.errorTypes || []).slice(),
      editingId: w.id,
      ocrBusy: false,
      ocrStatus: '',
      text: w.text || '',
      note: w.note || '',
      moduleId: (w.moduleId && w.moduleId !== 'other') ? w.moduleId : ''
    };
  }

  function viewUpload(route) {
    if (route.editId) {
      if (state.upload.editingId !== route.editId) loadUploadFrom(route.editId);
    } else if (state.upload.editingId) {
      state.upload = emptyUpload();
    }
    const u = state.upload;
    const junior = state.stage === 'junior';
    const previews = u.images.map(function (src, i) {
      return '<div class="preview-item"><img src="' + esc(src) + '" alt="已选图片 ' + (i + 1) + '"><button type="button" class="preview-remove" data-action="remove-image" data-index="' + i + '" aria-label="移除">×</button></div>';
    }).join('');
    const moduleOptions = '<option value="">自动识别模块</option>' + MODULES.map(function (m) {
      return '<option value="' + esc(m.id) + '"' + (u.moduleId === m.id ? ' selected' : '') + '>' + esc(m.title) + '</option>';
    }).join('');
    const errorChips = ERROR_TYPES.map(function (t) {
      return '<button type="button" class="chip chip--select' + (u.errorTypes.indexOf(t) >= 0 ? ' is-active' : '') + '" data-action="toggle-errtype" data-type="' + esc(t) + '">' + esc(t) + '</button>';
    }).join('');
    const editing = !!u.editingId;
    const suggest = u.text ? detectModule(u.text) : null;

    return '<div class="container container-page">' +
      '<div class="page-head"><div><div class="page-title">' + (editing ? '编辑错题' : (junior ? '上传初中错题' : '上传错题')) + '</div><div class="page-sub">当前为' + (junior ? '武汉中考（初中）' : '高中') + '模式：拍照或输入题目后，会匹配当前阶段的模块、知识卡和变式。保存后可一键生成讲解。</div></div>' + (editing ? '' : '<a class="btn btn--ghost" href="#/wrong">查看错题本</a>') + '</div>' +
      '<div class="form-layout">' +
        '<div class="form-card">' +
          '<div class="form-field">' +
            '<div class="field-label">1. 上传题目图片 <small>最多 3 张，自动压缩后保存在本机</small></div>' +
            '<div class="upload-zone">' +
              '<div class="upload-icon">📷</div>' +
              '<div class="upload-text">拍下错题，或从相册选择</div>' +
              '<div class="upload-sub">支持 JPG / PNG / WebP；图片只保存在当前浏览器</div>' +
              '<div class="upload-actions">' +
                '<label class="btn btn--primary btn--sm">' + ICONS.camera + ' 拍照<input type="file" id="camera-input" accept="image/*" capture="environment" hidden></label>' +
                '<label class="btn btn--ghost btn--sm">' + ICONS.upload + ' 从相册选择<input type="file" id="gallery-input" accept="image/*" multiple hidden></label>' +
              '</div>' +
              (previews ? '<div class="preview-row">' + previews + '</div>' : '') +
              (u.images.length ? '<div class="ocr-bar"><button type="button" class="btn btn--ghost btn--sm" data-action="run-ocr"' + (u.ocrBusy ? ' disabled' : '') + '>' + (u.ocrBusy ? '识别中…' : '识别图片文字（可选）') + '</button><span class="ocr-status" id="ocr-status">' + esc(u.ocrStatus || 'OCR 需要联网，公式识别有限；也可以直接手动输入，或配置 AI 看图。') + '</span></div>' : '') +
            '</div>' +
          '</div>' +

          '<div class="form-field">' +
            '<div class="field-label">2. 题目内容 <small>' + (u.images.length ? '可手动输入或先 OCR 再核对' : '没有图片时请填写') + '</small></div>' +
            '<textarea class="textarea" id="problem-text" placeholder="' + (junior ? '例：已知二次函数 y=x²−2x−3，求它的顶点坐标和最小值。&#10;也可以只写关键条件，AI 会结合图片分析。' : '例：已知函数 f(x)=x³−3x，求 f(x) 的单调区间。&#10;也可以只写关键条件，AI 会结合图片分析。') + '">' + esc(u.text) + '</textarea>' +
            '<div class="hint" id="module-suggest">' + (suggest ? '当前可能属于：' + esc(MODULE_MAP[suggest].title) + '（可在下方修改）' : '小提示：输入题目后会自动猜测所属模块，也可以手动选择。') + '</div>' +
          '</div>' +

          '<div class="form-field">' +
            '<div class="field-label">3. 所属模块</div>' +
            '<select class="select" id="problem-module">' + moduleOptions + '</select>' +
          '</div>' +

          '<div class="form-field">' +
            '<div class="field-label">4. 错因标签 <small>可多选，用于生成针对性的错因建议</small></div>' +
            '<div class="chip-row" id="errtype-row">' + errorChips + '</div>' +
          '</div>' +

          '<div class="form-field">' +
            '<div class="field-label">5. 备注 <small>选填，如：卡在哪一步、老师强调的点</small></div>' +
            '<textarea class="textarea" id="problem-note" style="min-height:80px" placeholder="例：奇偶性忘记先看定义域；单调区间写成了并集。">' + esc(u.note) + '</textarea>' +
          '</div>' +

          '<div class="submit-row">' +
            '<button type="button" class="btn btn--ghost btn--lg" data-action="save-wrong" data-mode="save">' + (editing ? '保存修改' : '仅保存错题') + '</button>' +
            '<button type="button" class="btn btn--primary btn--lg" data-action="save-wrong" data-mode="explain">' + ICONS.sparkles + ' ' + (editing ? '保存并重新生成讲解' : '保存并生成讲解') + '</button>' +
          '</div>' +
        '</div>' +

        '<div class="side-tips">' +
          '<div class="box">' +
            '<div class="box-title">📷 上传后会发生什么</div>' +
            '<div style="display:flex;flex-direction:column;gap:10px;margin-top:13px">' +
              '<div class="tip-item"><span class="tip-num">1</span><span>图片压缩后存入本机错题本，可随时回看、编辑、标记已掌握。</span></div>' +
              '<div class="tip-item"><span class="tip-num">2</span><span>未配置 AI 时：匹配当前阶段内置知识卡、同类例题和变式题，给出错因建议。</span></div>' +
              '<div class="tip-item"><span class="tip-num">3</span><span>配置 AI 接口后：可看图分析、分步讲解，并现场生成 2 道新变式。</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="box">' +
            '<div class="box-title">🔒 隐私说明</div>' +
            '<div class="box-desc" style="margin-top:8px">本站没有服务器，图片、错题和进度只保存在你的浏览器里。只有你主动点击“生成 AI 讲解”时，题目内容（勾选看图时含图片）才会发送给你在设置中填写的 API 地址。</div>' +
          '</div>' +
          '<div class="box">' +
            '<div class="box-title">⚙ AI 接口状态</div>' +
            '<div class="box-desc" style="margin-top:8px">' + (hasAI() ? '已配置：' + esc(state.settings.model) : '未配置：当前使用本地知识库讲解。可在“设置”中填写 OpenAI 兼容接口。') + '</div>' +
            '<div style="margin-top:12px"><a class="btn btn--ghost btn--sm" href="#/settings">去设置</a></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function updateModuleSuggest() {
    const el = document.getElementById('module-suggest');
    if (!el) return;
    if (state.upload.moduleId && MODULE_MAP[state.upload.moduleId]) {
      el.textContent = '已手动选择：' + MODULE_MAP[state.upload.moduleId].title;
      return;
    }
    const det = state.upload.text ? detectModule(state.upload.text) : null;
    el.textContent = det ? '当前可能属于：' + MODULE_MAP[det].title + '（可在下方修改）' : '小提示：输入题目后会自动猜测所属模块，也可以手动选择。';
  }

  function bindUpload() {
    const cam = document.getElementById('camera-input');
    const gal = document.getElementById('gallery-input');
    function onChange(e) {
      handleUploadFiles(e.target.files);
      e.target.value = '';
    }
    if (cam) cam.addEventListener('change', onChange);
    if (gal) gal.addEventListener('change', onChange);
    const text = document.getElementById('problem-text');
    if (text) text.addEventListener('input', function () { state.upload.text = text.value; updateModuleSuggest(); });
    const note = document.getElementById('problem-note');
    if (note) note.addEventListener('input', function () { state.upload.note = note.value; });
    const sel = document.getElementById('problem-module');
    if (sel) sel.addEventListener('change', function () { state.upload.moduleId = sel.value; updateModuleSuggest(); });
  }

  function compressImage(file, maxSide, quality) {
    maxSide = maxSide || 1400;
    quality = quality || 0.82;
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error('图片读取失败')); };
      reader.onload = function () {
        const img = new Image();
        img.onerror = function () { reject(new Error('图片解码失败')); };
        img.onload = function () {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          const scale = Math.min(1, maxSide / Math.max(w, h));
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleUploadFiles(fileList) {
    const files = Array.prototype.slice.call(fileList || []).filter(function (f) { return f && f.type && f.type.indexOf('image/') === 0; });
    if (!files.length) { toast('请选择图片文件', 'error'); return; }
    const remain = 3 - state.upload.images.length;
    if (remain <= 0) { toast('最多上传 3 张图片', 'error'); return; }
    for (let i = 0; i < files.length && i < remain; i++) {
      try {
        const dataUrl = await compressImage(files[i]);
        state.upload.images.push(dataUrl);
      } catch (e) { toast('有一张图片处理失败', 'error'); }
    }
    if (files.length > remain) toast('最多上传 3 张图片，已保留前 ' + remain + ' 张', 'error');
    render();
  }

  function loadScriptOnce(src) {
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('识别组件加载失败，请检查网络')); };
      document.head.appendChild(s);
    });
  }

  let ocrLoading = null;
  async function ensureTesseract() {
    if (window.Tesseract) return window.Tesseract;
    if (!ocrLoading) {
      ocrLoading = loadScriptOnce('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js').catch(function (err) {
        ocrLoading = null;
        throw err;
      });
    }
    await ocrLoading;
    return window.Tesseract;
  }

  async function runOCR() {
    if (!state.upload.images.length || state.upload.ocrBusy) return;
    state.upload.ocrBusy = true;
    state.upload.ocrStatus = '正在加载识别组件…';
    render();
    try {
      const T = await ensureTesseract();
      const img = state.upload.images[state.upload.images.length - 1];
      const result = await T.recognize(img, 'chi_sim+eng', {
        logger: function (m) {
          if (!m) return;
          const el = document.getElementById('ocr-status');
          let txt = '识别中…';
          if (m.status === 'recognizing text') txt = '正在识别文字 ' + Math.round((m.progress || 0) * 100) + '%';
          else if (m.status) txt = '识别组件：' + m.status;
          if (el) el.textContent = txt;
          state.upload.ocrStatus = txt;
        }
      });
      const text = String((result && result.data && result.data.text) || '').replace(/\n{3,}/g, '\n\n').trim();
      if (text) {
        state.upload.text = (state.upload.text ? state.upload.text + '\n' : '') + text;
        state.upload.ocrStatus = '识别完成，请核对并修改公式。';
        toast('已识别文字，请核对公式', 'ok');
      } else {
        state.upload.ocrStatus = '没有识别到文字，可以手动输入，或配置 AI 看图。';
        toast('未识别到文字', 'error');
      }
    } catch (err) {
      state.upload.ocrStatus = '识别失败：' + (err && err.message ? err.message : '网络或组件问题') + '，可以手动输入题目。';
      toast('OCR 识别失败', 'error');
    } finally {
      state.upload.ocrBusy = false;
      render();
    }
  }

  async function saveWrong(mode) {
    const u = state.upload;
    const text = (u.text || '').trim();
    if (!text && !u.images.length) { toast('请上传图片或输入题目内容', 'error'); return; }
    const now = Date.now();
    let record = null;
    if (u.editingId) record = state.wrongs.find(function (w) { return w.id === u.editingId; }) || null;
    if (record) {
      record.text = text;
      record.note = (u.note || '').trim();
      record.images = u.images.slice();
      record.moduleId = u.moduleId || 'auto';
      record.errorTypes = u.errorTypes.slice();
      record.updatedAt = now;
      if (!record.stage) record.stage = state.stage;
    } else {
      record = {
        id: uid('w'),
        createdAt: now,
        updatedAt: now,
        text: text,
        note: (u.note || '').trim(),
        images: u.images.slice(),
        moduleId: u.moduleId || 'auto',
        errorTypes: u.errorTypes.slice(),
        status: 'new',
        explanation: null,
        stage: state.stage
      };
    }
    if (!record.moduleId || record.moduleId === 'auto') {
      const det = detectModule(record.text);
      record.moduleId = det || 'other';
    }
    try {
      await WrongDB.put(record);
    } catch (err) {
      toast('保存失败：' + (err && err.message ? err.message : '存储不可用'), 'error');
      return;
    }
    const idx = state.wrongs.findIndex(function (w) { return w.id === record.id; });
    if (idx >= 0) state.wrongs[idx] = record; else state.wrongs.unshift(record);
    sortWrongs();
    if (window.CloudSync) window.CloudSync.scheduleSync();
    const id = record.id;
    state.upload = emptyUpload();
    if (mode === 'explain') state.autoExplain = id;
    const target = '#/wrong/' + id;
    if (location.hash === target) render(); else location.hash = target;
    toast(mode === 'explain' ? '已保存，正在生成讲解…' : '错题已保存', 'ok');
  }

  /* ================= 错题详情 ================= */
  function viewWrongDetail(id) {
    const w = state.wrongs.find(function (x) { return x.id === id; });
    if (!w) return notFoundHTML('没有找到这道错题', '#/wrong', '返回错题本');
    const explainBusy = !!state.busyExplain[w.id];
    const deepenLevel = state.busyDeepen[w.id] || 0;
    const busy = explainBusy || !!deepenLevel;
    const gallery = (w.images || []).map(function (src) {
      return '<div class="gallery-item"><img src="' + esc(src) + '" alt="错题图片"></div>';
    }).join('');
    const errBadges = (w.errorTypes || []).map(function (t) { return '<span class="badge badge--gold">' + esc(t) + '</span>'; }).join('');
    const mastered = w.status === 'mastered';
    return '<div class="container container-page">' +
      '<a class="crumb" href="#/wrong">← 错题本</a>' +
      '<div class="page-head"><div><div class="page-title">错题详情</div><div class="page-sub">' + esc(fmtDate(w.createdAt)) + ' 收录 · 最近更新 ' + esc(fmtDate(w.updatedAt || w.createdAt)) + '</div></div>' +
        '<div class="detail-actions" style="margin:0">' +
          '<a class="btn btn--ghost btn--sm" href="#/upload/' + esc(w.id) + '">编辑</a>' +
          '<button type="button" class="btn btn--danger btn--sm" data-action="delete-wrong" data-id="' + esc(w.id) + '">删除</button>' +
        '</div>' +
      '</div>' +
      '<div class="detail-grid">' +
        '<div class="detail-card">' +
          '<div class="detail-meta-row" style="margin-top:0">' + moduleBadge(w.moduleId) +
            (mastered ? '<span class="badge badge--green">已掌握</span>' : '<span class="badge badge--gold">待复习</span>') + errBadges + '</div>' +
          (gallery ? '<div class="gallery" style="margin-top:14px">' + gallery + '</div>' : '') +
          (w.text ? '<div class="detail-text">' + fmt(w.text) + '</div>' : '<div class="detail-text" style="color:var(--muted)">（仅上传了图片，没有输入文字题干）</div>') +
          (w.note ? '<div class="detail-note">备注：' + esc(w.note) + '</div>' : '') +
          '<div class="detail-actions">' +
            '<button type="button" class="btn btn--primary" data-action="explain-wrong" data-id="' + esc(w.id) + '"' + (busy ? ' disabled' : '') + '>' + ICONS.sparkles + ' ' + (explainBusy ? '正在生成…' : (deepenLevel ? '正在细化讲解…' : (hasAI() ? '生成 AI 讲解与变式' : '生成本地讲解与变式'))) + '</button>' +
            '<button type="button" class="btn btn--ghost" data-action="toggle-mastered" data-id="' + esc(w.id) + '">' + (mastered ? '标回待复习' : '✓ 标记已掌握') + '</button>' +
          '</div>' +
          '<div class="hint">' + (hasAI() ? '将调用你在设置中配置的 AI 接口分析题目。' : '当前未配置 AI：使用内置知识库匹配考点、例题与变式。可在“设置”中配置 AI 接口解锁看图分析。') + '</div>' +
        '</div>' +
        '<div id="explain-wrap">' + (busy ? explanationLoadingHTML(deepenLevel) : (w.explanation ? renderExplanation(w) : explanationEmptyHTML(w))) + '</div>' +
      '</div>' +
    '</div>';
  }

  function explanationLoadingHTML(deepenLevel) {
    const msg = deepenLevel
      ? 'AI 正在原解答基础上展开为“' + detailMeta(deepenLevel).name + '”，会补全公式依据和中间步骤…'
      : (hasAI() ? 'AI 正在分析题目、定位考点并生成变式…' : '正在匹配知识卡与同类变式…');
    return '<div class="detail-card explain-card"><div class="loading-box"><span class="spinner"></span><span>' + esc(msg) + '</span></div></div>';
  }

  function explanationEmptyHTML(w) {
    return '<div class="detail-card explain-card"><div class="explain-head"><h2>错题讲解与变式</h2></div>' +
      '<div class="explain-paragraph">还没有生成讲解。点击上方“生成讲解与变式”：系统会匹配对应知识卡、同类例题和变式题，并针对你选择的错因给出改进建议。' + (hasAI() ? '' : '（配置 AI 接口后还能直接看图分析并生成新题。）') + '</div>' +
    '</div>';
  }

  function bindWrongDetail() {
    const imgs = document.querySelectorAll('.gallery-item img');
    Array.prototype.forEach.call(imgs, function (img) {
      img.addEventListener('click', function () { openLightbox(img.src); });
    });
    const id = state.route && state.route.id;
    if (id && state.autoExplain === id) {
      state.autoExplain = null;
      explainWrong(id, true);
    }
  }

  function openLightbox(src) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    lightboxImg.removeAttribute('src');
    document.body.style.overflow = '';
  }

  async function toggleMastered(id) {
    const w = state.wrongs.find(function (x) { return x.id === id; });
    if (!w) return;
    w.status = w.status === 'mastered' ? 'new' : 'mastered';
    w.updatedAt = Date.now();
    try { await WrongDB.put(w); } catch (e) { toast('保存失败', 'error'); }
    if (window.CloudSync) window.CloudSync.scheduleSync();
    render();
    toast(w.status === 'mastered' ? '已标记为掌握' : '已标回待复习', 'ok');
  }

  async function deleteWrong(id) {
    const w = state.wrongs.find(function (x) { return x.id === id; });
    if (!w) return;
    if (!window.confirm('确定删除这道错题吗？删除后无法恢复。')) return;
    if (window.CloudSync) window.CloudSync.onLocalDelete(id);
    try { await WrongDB.remove(id); } catch (e) { toast('删除失败', 'error'); return; }
    state.wrongs = state.wrongs.filter(function (x) { return x.id !== id; });
    if (window.CloudSync) window.CloudSync.scheduleSync();
    location.hash = '#/wrong';
    toast('已删除', 'ok');
  }

  /* ================= 文本匹配与本地讲解 ================= */
  function tokensOf(text) {
    const s = String(text || '').toLowerCase();
    const set = new Set();
    const cjk = s.replace(/[^\u4e00-\u9fff]+/g, '');
    for (let i = 0; i < cjk.length - 1; i++) set.add(cjk.slice(i, i + 2));
    const words = s.match(/[a-z]{2,}|[0-9]{2,}/g) || [];
    words.forEach(function (w) { set.add(w); });
    return set;
  }

  function overlapScore(targetSet, text) {
    const t = tokensOf(text);
    let n = 0;
    targetSet.forEach(function (x) { if (t.has(x)) n++; });
    return n;
  }

  function overlapRatio(targetSet, text) {
    const t = tokensOf(text);
    let n = 0;
    targetSet.forEach(function (x) { if (t.has(x)) n++; });
    return n;
  }

  function detectModule(text, explicitId) {
    if (explicitId && MODULE_MAP[explicitId]) return explicitId;
    const s = String(text || '').toLowerCase();
    if (!s.trim()) return null;
    let best = null, bestScore = 0;
    MODULES.forEach(function (m) {
      let score = 0;
      (m.keywords || []).forEach(function (k) {
        const kk = String(k).toLowerCase();
        if (kk && s.indexOf(kk) >= 0) score += Math.max(2, kk.length);
      });
      if (s.indexOf(String(m.title).toLowerCase()) >= 0) score += 6;
      if (m.short && s.indexOf(String(m.short).toLowerCase()) >= 0) score += 3;
      const titleTokens = tokensOf(m.knowledge.map(function (k) { return k.title; }).join(' '));
      score += overlapRatio(titleTokens, s) * 0.5;
      if (score > bestScore) { bestScore = score; best = m.id; }
    });
    return bestScore >= 2 ? best : null;
  }

  function buildErrorAdvice(types) {
    const src = (types && types.length) ? types : ['其他'];
    const out = [];
    src.forEach(function (t) {
      const tip = ERROR_ADVICE[t] || ERROR_ADVICE['其他'];
      if (out.indexOf(tip) < 0) out.push(tip);
    });
    return out;
  }

  function normalizeText(s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); }

  function localExplain(w) {
    const explicit = (w.moduleId && w.moduleId !== 'auto' && w.moduleId !== 'other') ? w.moduleId : null;
    const moduleId = detectModule(w.text, explicit);
    const errorAdvice = buildErrorAdvice(w.errorTypes);
    const studySteps = [
      '先对照“考点定位”的知识卡，用自己的话复述定义、公式和适用条件。',
      '遮住“同类例题”的解答，独立重做原题，再一步一步对照。',
      '完成下面的变式题；仍然卡住的地方，用一句话记到错题备注里。'
    ];
    if (!moduleId) {
      return {
        source: 'local', createdAt: Date.now(), moduleId: null, points: [], errorAdvice: errorAdvice, studySteps: studySteps,
        knowledge: [], example: null, variants: [],
        note: '没有从题干中匹配到明确的知识模块。可以在编辑错题时手动选择模块，或配置 AI 接口后让它分析题目。'
      };
    }
    const m = moduleById(moduleId);
    const baseText = (w.text || '') + ' ' + (w.errorTypes || []).join(' ');
    const toks = tokensOf(baseText);
    const kpScored = m.knowledge.map(function (k) {
      return { item: k, score: overlapScore(toks, [k.title, k.body, (k.formulas || []).join(' '), (k.connections || []).join(' '), k.memory || '', k.trap || ''].join(' ')) };
    }).sort(function (a, b) { return b.score - a.score; });
    const kps = kpScored.slice(0, 2).map(function (x) {
      return { id: x.item.id, title: x.item.title, body: x.item.body, formulas: x.item.formulas || [], connections: x.item.connections || [], memory: x.item.memory || '', trap: x.item.trap || '' };
    });
    const exScored = m.examples.map(function (ex) {
      return { item: ex, score: overlapScore(toks, [ex.title, ex.question, ex.point, (ex.steps || []).join(' '), ex.answer].join(' ')) };
    }).sort(function (a, b) { return b.score - a.score; });
    const ex = exScored[0] ? exScored[0].item : null;
    const wNorm = normalizeText(w.text);
    const qPool = m.questions.filter(function (q) { return normalizeText(q.question) !== wNorm; });
    const qScored = qPool.map(function (q) {
      return { item: q, score: overlapScore(toks, [q.title, q.question, (q.options || []).join(' '), q.point].join(' ')) };
    }).sort(function (a, b) { return b.score - a.score; });
    const variants = qScored.slice(0, 2).map(function (x) {
      const q = x.item;
      return {
        question: q.question + (q.options && q.options.length ? '\n' + q.options.join('  ') : ''),
        answer: q.answer,
        analysis: (q.steps || []).join('\n'),
        point: q.point,
        source: q.source,
        isAI: false
      };
    });
    return {
      source: 'local', createdAt: Date.now(), moduleId: moduleId,
      points: kps.map(function (k) { return k.title; }),
      errorAdvice: errorAdvice, studySteps: studySteps,
      knowledge: kps,
      example: ex ? { title: ex.title, question: ex.question, steps: ex.steps, answer: ex.answer, point: ex.point } : null,
      variants: variants,
      note: ''
    };
  }

  /* ================= AI 接口 ================= */
  function chatUrl(base) {
    let b = String(base || '').trim().replace(/\/+$/, '');
    if (!b) return '';
    if (/\/chat\/completions$/i.test(b)) return b;
    return b + '/chat/completions';
  }

  function extractJson(raw) {
    let s = String(raw || '').trim();
    s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    try { return JSON.parse(s); } catch (e) { /* continue */ }
    const start = s.indexOf('{');
    const end = s.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try { return JSON.parse(s.slice(start, end + 1)); } catch (e) { /* ignore */ }
    }
    return null;
  }

  function guessModuleIdByName(name, fallbackText) {
    const nameStr = String(name || '');
    let hit = null;
    MODULES.forEach(function (m) {
      if (hit) return;
      if (nameStr && (nameStr.indexOf(m.title) >= 0 || nameStr.indexOf(m.short) >= 0 || m.title.indexOf(nameStr) >= 0)) hit = m.id;
    });
    return hit || detectModule(fallbackText) || null;
  }

  async function requestAI(systemPrompt, content, temperature) {
    const s = state.settings;
    const url = chatUrl(s.apiUrl);
    if (!url || !s.apiKey || !s.model) throw new Error('请先配置 AI 接口地址、API Key 和模型名');
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + s.apiKey
      },
      body: JSON.stringify({
        model: s.model,
        temperature: typeof temperature === 'number' ? temperature : 0.2,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: content }
        ]
      })
    });

    const rawText = await res.text();
    if (!res.ok) {
      let detail = '';
      try {
        const j = JSON.parse(rawText);
        detail = (j && j.error && (j.error.message || j.error)) || (j && j.message) || rawText;
      } catch (e) { detail = rawText; }
      detail = String(detail).slice(0, 260);
      const err = new Error('接口返回 ' + res.status + (detail ? '：' + detail : ''));
      err.status = res.status;
      throw err;
    }
    let data;
    try { data = JSON.parse(rawText); } catch (e) { throw new Error('接口返回的不是合法 JSON'); }
    const raw = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!raw) throw new Error('接口没有返回内容');
    if (Array.isArray(raw)) {
      return raw.map(function (part) { return (part && (part.text || part.content)) || ''; }).join('');
    }
    return String(raw);
  }

  function friendlyAIError(err) {
    let msg = err && err.message ? String(err.message) : '未知错误';
    const status = err && err.status;
    if (status === 401 || status === 403) return 'API Key 无效或没有权限，请到“设置”检查 Key 和模型名。';
    if (status === 404) return '接口地址或模型名不正确，请到“设置”检查 API 地址和模型名。';
    if (status === 429) return '接口请求过于频繁或额度不足，请稍后再试或检查账户余额。';
    if (status === 400 && /image|vision|multimodal|modalit/i.test(msg)) return '当前模型或接口不支持图片输入，请换用视觉模型，或关闭看图后全部手动输入文字。';
    if (/failed to fetch|networkerror|load failed|fetch/i.test(msg)) {
      return '网络请求失败：请检查 API 地址、Key、网络，以及该接口是否允许浏览器跨域（CORS）。';
    }
    return msg;
  }

  async function callAI(w, options) {
    options = options || {};
    const targetLevel = parseInt(options.detailLevel, 10) || 1;
    const previous = options.previous || null;
    const deep = !!previous && targetLevel > 1;
    const s = state.settings;
    const junior = wrongStage(w) === 'junior';
    const systemPrompt = deep ? [
      '你是一位极其耐心、擅长把' + (junior ? '初中' : '高中') + '数学推导拆到每一步的' + (junior ? '初中' : '高中') + '数学老师。',
      '学生已经看过给出的“已有讲解”，但仍然不明白。请严格在已有解答的同一方法、同一结论上继续细化，不能换解法、不能改答案。',
      detailLevelInstruction(targetLevel),
      '必须遵守：',
      '1. 保留原解答的主线和关键步骤，不得给出与原解答矛盾的结论。',
      '2. 最终答案保持已有答案不变。',
      '3. 每条步骤尽量写清“做什么—依据—具体怎么算/变形—结果”，不要用“显然、易得、同理”跳过关键过程。',
      '4. 细化时必须保留所有分类讨论、特殊值和可能情况；若已有解答漏掉某个会影响答案的情况，在 classification 中补充，不能只讲一种。',
      '5. 数学式子用纯文本线性写法（例如 x^2、x_1、a/b、√(...)、log_2 x、f(x)），不要使用 LaTeX 代码块。',
      '6. 只输出一个 JSON 对象，不要输出 JSON 以外的任何文字：',
      '{',
      '  "steps": ["第1步：做什么；依据；具体计算；结果", "第2步：……"],',
      '  "classification": ["必须保留或补充讨论的情况"],',
      '  "answer": "保持原答案",',
      '  "tips": "适合当前细致度的检查提醒"',
      '}'
    ].join('\n') : [
      junior
        ? '你是一位熟悉武汉中考数学的初中数学老师，擅长把基础概念、计算步骤和几何证明讲清楚。'
        : '你是一位熟悉湖北新高考数学（新课标Ⅰ卷）的高三数学老师。',
      '你的任务是讲解学生上传的错题：定位考点、分析错因、给出严谨而分步的解答，并给出 2 道同考点的变式题。',
      '解题总要求：',
      '1. 先做完整性检查：参数是否为 0、判别式、定义域、空集、端点能否取到、直线斜率是否存在、动点在不同线段或象限、图形不同位置、函数开口方向等。凡是题目中真正出现的不同情况，都必须写进 classification，不能只讨论一种。',
      '2. steps 是主解法，必须完整、严谨、分步；若是解答题或压轴题，不要只给答案或跳跃式摘要。',
      '3. 对方法不唯一或综合性强的大题，在 alternativeMethods 中补充其他真正不同的可行方法，最多 4 种。优先考虑代数法与几何法、坐标法与综合法、函数法与方程法、向量法与三角法、直接法与间接法。每种方法写清核心思想和关键步骤，不能把同一方法改个名字重复写。数学上只有一种合理方法时数组留空，不要硬凑。',
      '4. 最后再次检查是否漏掉其他解、特殊情况或分类，确保答案完整。',
      '语言：简体中文。数学式子用纯文本线性写法（例如 x^2、x_1、a/b、√(...)、log_2 x、f(x)），不要使用 LaTeX 代码块；系统会自动排成课本样式。',
      '只输出一个 JSON 对象，不要输出 JSON 以外的任何文字。字段如下：',
      '{',
      '  "module": "最匹配的知识模块名称",',
      '  "points": ["考点1", "考点2"],',
      '  "errorAnalysis": "错因分析（2-4句，针对学生可能的错误）",',
      '  "steps": ["步骤1", "步骤2", "..."],',
      '  "classification": ["本题必须讨论的情形、特殊值或其他解；没有则为空数组"],',
      '  "alternativeMethods": [{"name": "另一种方法名称", "idea": "核心思想", "steps": ["关键步骤1", "关键步骤2"]}],',
      '  "answer": "最终答案（没有唯一答案可留空）",',
      '  "tips": "易错提醒（1-2句）",',
      '  "variants": [',
      '    {"question": "变式题1题干", "answer": "答案", "analysis": "解析"}',
      '  ]',
      '}',
      '如果图片模糊或信息不足，请在 errorAnalysis 中说明，并仍然基于能看清的部分给出最合理的讲解。'
    ].join('\n');

    const mod = moduleById(w.moduleId);
    let userText = '错题内容：\n' + (w.text || '（题目在图片中，请先识别图片内容）') +
      '\n\n所属模块：' + (mod ? mod.title : '未知（请判断）') +
      '\n错因标签：' + ((w.errorTypes && w.errorTypes.length) ? w.errorTypes.join('、') : '未填写') +
      '\n备注：' + (w.note || '无');
    if (deep) {
      userText += '\n\n已有讲解（必须在此基础上细化，不能改答案）：\n' +
        JSON.stringify({ steps: previous.steps || [], classification: previous.classification || [], answer: previous.answer || '', tips: previous.tips || '' }) +
        '\n\n请按目标细致等级 ' + targetLevel + ' 展开，只输出 JSON。';
    } else {
      userText += '\n请按系统要求的 JSON 输出。';
    }

    let content = userText;
    const useVision = !!s.vision && w.images && w.images.length > 0;
    if (useVision) {
      content = [{ type: 'text', text: userText }];
      w.images.slice(0, 2).forEach(function (img) {
        content.push({ type: 'image_url', image_url: { url: img } });
      });
    }

    const raw = await requestAI(systemPrompt, content, deep ? 0.12 : 0.2);

    const parsed = extractJson(raw);
    if (parsed && (Array.isArray(parsed.steps) || Array.isArray(parsed.solutionSteps) || parsed.errorAnalysis || parsed.analysis)) {
      let steps = Array.isArray(parsed.steps) ? parsed.steps.map(String) : [];
      if (!steps.length && Array.isArray(parsed.solutionSteps)) steps = parsed.solutionSteps.map(String);
      if (!steps.length && parsed.solution) steps = String(parsed.solution).split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
      let variants = [];
      if (!deep && Array.isArray(parsed.variants)) {
        variants = parsed.variants.slice(0, 3).map(function (v) {
          return {
            question: String((v && v.question) || ''),
            answer: String((v && v.answer) || ''),
            analysis: String((v && (v.analysis || v.explanation)) || ''),
            source: 'AI 生成变式',
            isAI: true
          };
        }).filter(function (v) { return v.question; });
      }
      const moduleId = guessModuleIdByName(parsed.module, w.text);
      const points = Array.isArray(parsed.points) ? parsed.points.map(String).filter(Boolean) : [];
      return {
        source: 'ai', createdAt: Date.now(),
        moduleId: moduleId,
        points: points,
        errorAnalysis: String(parsed.errorAnalysis || parsed.analysis || ''),
        steps: steps,
        classification: normalizeDiagList(parsed.classification),
        alternativeMethods: normalizeMethodList(parsed.alternativeMethods),
        answer: deep ? (previous.answer || '') : String(parsed.answer || ''),
        tips: String(parsed.tips || ''),
        variants: variants,
        detailLevel: targetLevel,
        raw: ''
      };
    }
    return {
      source: 'ai', createdAt: Date.now(), moduleId: detectModule(w.text, mod ? mod.id : null),
      points: [], errorAnalysis: '', steps: [], classification: [], alternativeMethods: [], answer: '', tips: '', variants: [], detailLevel: targetLevel,
      raw: String(raw)
    };
  }

  async function explainWrong(id, force) {
    const w = state.wrongs.find(function (x) { return x.id === id; });
    if (!w) return;
    if (state.busyExplain[id] || state.busyDeepen[id]) return;
    if (!(w.text && w.text.trim()) && !(w.images && w.images.length)) { toast('这道错题没有题干，请先编辑补充', 'error'); return; }
    if (!force && w.explanation) return;
    state.busyExplain[id] = true;
    render();
    try {
      let exp;
      if (hasAI()) exp = await callAI(w);
      else exp = localExplain(w);
      if (exp.source === 'ai' && !exp.raw) ensureWrongExplanationVersions(exp);
      w.explanation = exp;
      w.updatedAt = Date.now();
      if ((!w.moduleId || w.moduleId === 'auto' || w.moduleId === 'other') && exp.moduleId) w.moduleId = exp.moduleId;
      await WrongDB.put(w);
      const idx = state.wrongs.findIndex(function (x) { return x.id === id; });
      if (idx >= 0) state.wrongs[idx] = w;
      sortWrongs();
      if (window.CloudSync) window.CloudSync.scheduleSync();
      toast(exp.source === 'ai' ? 'AI 讲解已生成' : '本地讲解已生成', 'ok');
    } catch (err) {
      console.error(err);
      const msg = friendlyAIError(err);
      toast('生成失败：' + msg, 'error');
    } finally {
      delete state.busyExplain[id];
      render();
    }
  }

  async function deepenWrongExplanation(id, targetLevel) {
    const w = state.wrongs.find(function (x) { return x.id === id; });
    if (!w || !w.explanation) return;
    if (state.busyExplain[id] || state.busyDeepen[id]) return;
    const exp = w.explanation;
    targetLevel = parseInt(targetLevel, 10);
    if ([1, 2, 3].indexOf(targetLevel) < 0) return;
    if (exp.source !== 'ai' || exp.raw) {
      toast('当前是本地知识库讲解，配置 AI 接口后可继续按细致度展开', 'error');
      return;
    }
    ensureWrongExplanationVersions(exp);
    if (exp.versions[String(targetLevel)]) {
      applyWrongExplanationVersion(exp, targetLevel);
      w.updatedAt = Date.now();
      try { await WrongDB.put(w); } catch (e) { /* 当前页面仍可切换 */ }
      if (window.CloudSync) window.CloudSync.scheduleSync();
      render();
      toast('已切换到“' + detailMeta(targetLevel).name + '”', 'ok');
      return;
    }
    if (!hasAI()) {
      toast('继续展开讲解需要先配置 AI 接口', 'error');
      return;
    }
    const currentLevel = parseInt(exp.detailLevel, 10) || 1;
    const previous = exp.versions[String(currentLevel)] || wrongExplanationVersion(exp);
    state.busyDeepen[id] = targetLevel;
    render();
    try {
      const expanded = await callAI(w, { detailLevel: targetLevel, previous: previous });
      if (!expanded.steps || !expanded.steps.length) throw new Error('AI 返回的细化步骤为空，请再试一次');
      exp.versions[String(targetLevel)] = {
        steps: expanded.steps.slice(),
        classification: (expanded.classification && expanded.classification.length ? expanded.classification : (previous.classification || exp.classification || [])).slice(),
        answer: previous.answer || '',
        tips: expanded.tips || previous.tips || ''
      };
      if ((!exp.alternativeMethods || !exp.alternativeMethods.length) && expanded.alternativeMethods && expanded.alternativeMethods.length) {
        exp.alternativeMethods = expanded.alternativeMethods.slice();
      }
      applyWrongExplanationVersion(exp, targetLevel);
      w.updatedAt = Date.now();
      await WrongDB.put(w);
      const idx = state.wrongs.findIndex(function (x) { return x.id === id; });
      if (idx >= 0) state.wrongs[idx] = w;
      sortWrongs();
      if (window.CloudSync) window.CloudSync.scheduleSync();
      toast('已展开为“' + detailMeta(targetLevel).name + '”', 'ok');
    } catch (err) {
      console.error(err);
      toast('细化失败：' + friendlyAIError(err), 'error');
    } finally {
      delete state.busyDeepen[id];
      render();
      const panel = document.querySelector('.detail-depth-panel');
      if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  /* ================= 讲解渲染 ================= */
  function renderMarkdown(md) {
    const src = esc(md || '');
    const lines = src.split(/\r?\n/);
    let html = ''; let list = null;
    function closeList() { if (list) { html += '</' + list + '>'; list = null; } }
    function inline(s) {
      return s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
    }
    lines.forEach(function (raw) {
      const line = raw.trim();
      if (!line) { closeList(); return; }
      let m;
      if ((m = line.match(/^#{1,3}\s+(.*)$/))) { closeList(); html += '<h3>' + inline(m[1]) + '</h3>'; return; }
      if ((m = line.match(/^#{4,6}\s+(.*)$/))) { closeList(); html += '<h4>' + inline(m[1]) + '</h4>'; return; }
      if ((m = line.match(/^[-*]\s+(.*)$/))) { if (list !== 'ul') { closeList(); html += '<ul>'; list = 'ul'; } html += '<li>' + inline(m[1]) + '</li>'; return; }
      if ((m = line.match(/^\d+[.)]\s+(.*)$/))) { if (list !== 'ol') { closeList(); html += '<ol>'; list = 'ol'; } html += '<li>' + inline(m[1]) + '</li>'; return; }
      closeList();
      html += '<p>' + inline(line) + '</p>';
    });
    closeList();
    return html;
  }

  function variantCardHTML(v, i, isAI) {
    const srcLabel = v.source ? ' · ' + esc(v.source) : '';
    let inner = '';
    if (isAI) {
      if (v.answer) inner += '<div class="answer-box"><b>答案：</b>' + fmt(v.answer) + '</div>';
      if (v.analysis) inner += '<div class="explain-paragraph" style="margin-top:8px">' + fmt(v.analysis) + '</div>';
    } else {
      if (v.analysis) inner += '<div class="explain-paragraph" style="margin-top:10px">' + fmt(v.analysis) + '</div>';
      if (v.answer) inner += '<div class="answer-box"><b>答案：</b>' + fmt(v.answer) + '</div>';
    }
    return '<div class="variant-card">' +
      '<span class="variant-label">变式 ' + (i + 1) + srcLabel + '</span>' +
      '<div class="variant-q">' + fmt(v.question) + '</div>' +
      '<details class="reveal"><summary>先自己做，再看答案与解析</summary>' + inner + '</details>' +
    '</div>';
  }

  function renderExplainKP(k) {
    return '<div class="explain-kp">' +
      '<div class="kp-title">' + fmt(k.title) + '</div>' +
      '<p class="kp-body">' + fmt(k.body) + '</p>' +
      formulaDetailsHTML(k.formulas) + connectionsHTML(k.connections) +
      pillHTML('memory', '💡 记忆', k.memory) + pillHTML('trap', '⚠ 易错', k.trap) +
    '</div>';
  }

  function renderExplanation(w) {
    const exp = w.explanation;
    const m = exp.moduleId ? moduleById(exp.moduleId) : null;
    const isAI = exp.source === 'ai';
    const detailLevel = parseInt(exp.detailLevel, 10) || 1;
    if (isAI && !exp.raw) ensureWrongExplanationVersions(exp);
    const srcBadge = isAI ? '<span class="badge badge--brand">AI 讲解</span>' : '<span class="badge badge--core">本地知识库讲解</span>';
    const detailBadge = isAI && !exp.raw ? '<span class="badge badge--gold">讲解细致度：' + esc(detailMeta(detailLevel).name) + '</span>' : '';
    const modBadge = m ? '<span class="badge badge--must">' + esc(m.title) + '</span>' : '<span class="badge badge--muted">未匹配模块</span>';
    let body = '';

    if (isAI && exp.raw) {
      body = '<div class="ai-raw">' + renderMarkdown(exp.raw) + '</div>';
    } else if (isAI) {
      const pts = (exp.points || []).map(function (p) { return '<span class="badge badge--core">' + fmt(p) + '</span>'; }).join('');
      const stepTitle = detailLevel >= 3 ? '超细致逐步讲解' : (detailLevel === 2 ? '更详细的解答过程' : '详细解答');
      body += '<div class="explain-body">';
      if (pts) body += '<div><div class="explain-sub">考点定位</div><div class="detail-meta-row" style="margin-top:0">' + pts + '</div></div>';
      if (exp.errorAnalysis) body += '<div><div class="explain-sub">错因分析</div><div class="explain-paragraph">' + fmt(exp.errorAnalysis) + '</div></div>';
      if (exp.steps && exp.steps.length) body += '<div><div class="explain-sub">' + stepTitle + '</div>' + stepsHTML(exp.steps) + '</div>';
      if (exp.answer) body += '<div class="answer-box"><b>答案：</b>' + fmt(exp.answer) + '</div>';
      if (exp.classification && exp.classification.length) body += classificationHTML(exp.classification);
      if (exp.alternativeMethods && exp.alternativeMethods.length) body += alternativeMethodsHTML(exp.alternativeMethods);
      if (exp.tips) body += pillHTML('trap', '⚠ 易错提醒', exp.tips);
      body += detailLevelControlHTML('wrong-detail-level', w.id, detailLevel, state.busyDeepen[w.id] || 0, exp.versions || {});
      if (exp.variants && exp.variants.length) {
        body += '<div><div class="explain-sub">变式训练</div><div style="display:flex;flex-direction:column;gap:10px">' +
          exp.variants.map(function (v, i) { return variantCardHTML(v, i, true); }).join('') + '</div></div>';
      }
      body += '</div>';
    } else {
      body += '<div class="explain-body">';
      if (exp.note) body += '<div class="explain-paragraph">' + fmt(exp.note) + '</div>';
      if (exp.knowledge && exp.knowledge.length) {
        body += '<div><div class="explain-sub">考点定位 · 对应知识卡</div><div style="display:flex;flex-direction:column;gap:10px">' +
          exp.knowledge.map(renderExplainKP).join('') + '</div></div>';
      }
      if (exp.errorAdvice && exp.errorAdvice.length) {
        body += '<div><div class="explain-sub">错因自查</div><ol class="steps">' +
          exp.errorAdvice.map(function (a, i) { return '<li><span class="step-dot">' + (i + 1) + '</span><span>' + fmt(a) + '</span></li>'; }).join('') + '</ol></div>';
      }
      if (exp.studySteps && exp.studySteps.length) {
        body += '<div><div class="explain-sub">建议重做步骤</div><ol class="steps">' +
          exp.studySteps.map(function (a, i) { return '<li><span class="step-dot">' + (i + 1) + '</span><span>' + fmt(a) + '</span></li>'; }).join('') + '</ol></div>';
      }
      if (exp.example) {
        body += '<div><div class="explain-sub">同类例题</div><div class="variant-card">' +
          '<span class="variant-label">例题 · ' + fmt(exp.example.point) + '</span>' +
          '<div class="variant-q">' + fmt(exp.example.question) + '</div>' +
          '<details class="reveal"><summary>先自己重做，再看解答</summary>' + stepsHTML(exp.example.steps) +
            '<div class="answer-box"><b>答案：</b>' + fmt(exp.example.answer) + '</div>' +
          '</details></div></div>';
      }
      if (exp.variants && exp.variants.length) {
        body += '<div><div class="explain-sub">变式训练</div><div style="display:flex;flex-direction:column;gap:10px">' +
          exp.variants.map(function (v, i) { return variantCardHTML(v, i, false); }).join('') + '</div></div>';
      }
      if (m) {
        body += '<div><a class="btn btn--ghost btn--sm" href="#/module/' + esc(m.id) + '">打开完整模块：' + esc(m.title) + ' →</a></div>';
      }
      body += '</div>';
    }

    return '<div class="detail-card explain-card" id="explain-card">' +
      '<div class="explain-head"><h2>错题讲解与变式</h2>' + srcBadge + detailBadge + modBadge + '<span class="wrong-date" style="margin-left:auto">' + esc(fmtDate(exp.createdAt)) + '</span></div>' +
      body +
    '</div>';
  }

  /* ================= 设置 ================= */
  /* ================= 设置：Supabase 云同步 ================= */
  function cloudInfo() {
    if (!window.CloudSync) {
      return { available: false, configured: false, signedIn: false, user: null, meta: null, config: { url: '', anonKey: '' } };
    }
    const cfg = window.CloudSync.getConfig();
    return {
      available: true,
      configured: !!(cfg.url && cfg.anonKey),
      config: cfg,
      signedIn: window.CloudSync.isSignedIn(),
      user: window.CloudSync.getUser(),
      meta: window.CloudSync.getMeta()
    };
  }

  function cloudBoxHTML() {
    const ci = cloudInfo();
    if (!ci.available) {
      return '<div class="box"><div class="box-title">☁ 云端同步</div><div class="box-desc">同步模块未加载，请刷新页面。</div></div>';
    }
    const cfg = ci.config;
    const badge = ci.signedIn
      ? '<span class="badge badge--green">已登录 · 自动同步</span>'
      : (ci.configured ? '<span class="badge badge--gold">已配置 · 未登录</span>' : '<span class="badge badge--muted">未配置</span>');
    let html = '<div class="box" id="cloud-box">' +
      '<div class="box-title">☁ 云端同步（Supabase） ' + badge + '</div>' +
      '<div class="box-desc">让手机和电脑共用同一份错题本、图片与学习进度。请先在 Supabase 建项目、在 SQL Editor 运行文件夹里的 <code>supabase-setup.sql</code>，并关闭邮箱验证（Authentication → Providers → Email → 关闭 Confirm email）。</div>' +
      '<div class="settings-row" style="margin-top:14px">' +
        '<div><div class="field-label">Project URL</div><input class="input" id="cloud-url" type="url" value="' + esc(cfg.url) + '" placeholder="https://xxxx.supabase.co"></div>' +
        '<div><div class="field-label">anon / publishable key</div><input class="input" id="cloud-key" type="password" value="' + esc(cfg.anonKey) + '" placeholder="eyJ..." autocomplete="off"></div>' +
      '</div>' +
      '<div class="btn-row"><button type="button" class="btn btn--ghost btn--sm" data-action="cloud-save-config">保存云端配置</button></div>';
    if (ci.configured && !ci.signedIn) {
      html += '<div class="cloud-divider"></div>' +
        '<div class="settings-row">' +
          '<div><div class="field-label">邮箱</div><input class="input" id="cloud-email" type="email" placeholder="you@example.com" autocomplete="username"></div>' +
          '<div><div class="field-label">密码</div><input class="input" id="cloud-password" type="password" placeholder="至少 6 位" autocomplete="current-password"></div>' +
        '</div>' +
        '<div class="btn-row"><button type="button" class="btn btn--primary" data-action="cloud-signin">登录</button><button type="button" class="btn btn--ghost" data-action="cloud-signup">注册并登录</button></div>' +
        '<div class="hint">注册不需要邮箱验证码：确认 Supabase 后台已关闭 “Confirm email”。第一次在电脑登录会把本机已有错题上传到云端；在手机登录会自动下载。密码只用于 Supabase 登录，建议不要与其它网站共用。</div>';
    } else if (ci.signedIn) {
      const m = ci.meta || {};
      const sum = m.lastSummary ? window.CloudSync.summaryText(m.lastSummary) : '尚未同步';
      html += '<div class="cloud-divider"></div>' +
        '<div class="cloud-account"><div><b>' + esc((ci.user && ci.user.email) || '已登录') + '</b><span>上次同步：' + (m.lastSync ? esc(fmtDate(m.lastSync)) : '尚未同步') + ' · ' + esc(sum) + '</span></div></div>' +
        '<div class="btn-row"><button type="button" class="btn btn--primary" data-action="cloud-sync">立即同步</button><button type="button" class="btn btn--ghost" data-action="cloud-signout">退出登录</button></div>' +
        '<div class="hint">保存错题、编辑、删除、生成讲解、标记掌握后会自动同步；也可以随时点“立即同步”。退出登录不会删除本机数据。云同步只上传错题内容、图片和学习进度，不会上传 AI 的 API Key。</div>';
    } else {
      html += '<div class="hint" style="margin-top:8px">保存配置后才会显示邮箱/密码登录框。anon / publishable key 可以放在前端；绝对不要填 service_role key。</div>';
    }
    html += '</div>';
    return html;
  }

  async function saveCloudConfig() {
    if (!window.CloudSync) { toast('同步模块未加载', 'error'); return; }
    const urlEl = document.getElementById('cloud-url');
    const keyEl = document.getElementById('cloud-key');
    try {
      const cfg = window.CloudSync.setConfig(urlEl ? urlEl.value : '', keyEl ? keyEl.value : '');
      toast('云端配置已保存：' + cfg.url, 'ok');
      render();
    } catch (e) {
      toast(e && e.message ? e.message : '云端配置有误', 'error');
    }
  }

  async function cloudAuth(mode) {
    if (!window.CloudSync) return;
    if (cloudBusy) { toast('正在处理，请稍候…', 'ok'); return; }
    const emailEl = document.getElementById('cloud-email');
    const pwdEl = document.getElementById('cloud-password');
    const email = emailEl ? emailEl.value.trim() : '';
    const pwd = pwdEl ? pwdEl.value : '';
    if (!email) { toast('请输入邮箱', 'error'); return; }
    if (!pwd || pwd.length < 6) { toast('密码至少 6 位', 'error'); return; }
    cloudBusy = true;
    try {
      if (mode === 'signup') {
        await window.CloudSync.signUp(email, pwd);
        toast('注册并登录成功，正在同步…', 'ok');
      } else {
        await window.CloudSync.signIn(email, pwd);
        toast('登录成功，正在同步…', 'ok');
      }
      const sum = await window.CloudSync.syncNow({ reason: mode });
      render();
      toast('同步完成：' + window.CloudSync.summaryText(sum), 'ok');
    } catch (e) {
      toast((mode === 'signup' ? '注册失败：' : '登录失败：') + (e && e.message ? e.message : '未知错误'), 'error');
      render();
    } finally {
      cloudBusy = false;
    }
  }

  async function cloudSyncNowManual() {
    if (!window.CloudSync) return;
    if (cloudBusy) { toast('正在同步，请稍候…', 'ok'); return; }
    cloudBusy = true;
    try {
      const sum = await window.CloudSync.syncNow({ reason: 'manual' });
      render();
      toast('同步完成：' + window.CloudSync.summaryText(sum), 'ok');
    } catch (e) {
      toast('同步失败：' + (e && e.message ? e.message : '未知错误'), 'error');
      render();
    } finally {
      cloudBusy = false;
    }
  }

  async function cloudSignOut() {
    if (!window.CloudSync) return;
    if (!window.confirm('退出云同步登录？本机已有的错题和进度会保留，重新登录后可继续同步。')) return;
    await window.CloudSync.signOut();
    render();
    toast('已退出云同步（本机数据保留）', 'ok');
  }

  function initCloudSync() {
    if (!window.CloudSync) return;
    window.CloudSync.init({
      getWrongs: function () { return state.wrongs; },
      putWrongLocal: async function (rec) {
        await WrongDB.put(rec);
        const i = state.wrongs.findIndex(function (w) { return w.id === rec.id; });
        if (i >= 0) state.wrongs[i] = rec; else state.wrongs.unshift(rec);
        sortWrongs();
      },
      removeWrongLocal: async function (id) {
        await WrongDB.remove(id);
        state.wrongs = state.wrongs.filter(function (w) { return w.id !== id; });
      },
      getProgress: function () { return state.progress; },
      setProgress: function (p) {
        state.progress = (p && p.kp) ? { kp: p.kp } : { kp: {} };
        store.set('progress', state.progress);
      },
      onSyncDone: function (summary) {
        if (!summary) return;
        const active = document.activeElement;
        const typing = active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName);
        const rn = state.route && state.route.name;
        if (!typing && ['home', 'wrongList', 'wrongDetail', 'settings', 'library', 'module'].indexOf(rn) >= 0) render();
      }
    });
    window.CloudSync.bootstrap().catch(function () { /* 静默失败，之后可手动同步 */ });
  }

  function viewSettings() {
    const s = state.settings;
    const junior = state.stage === 'junior';
    const backup = backupStats();
    const lastBackup = store.get('backup-last', 0);
    return '<div class="container container-page">' +
      '<div class="page-head"><div><div class="page-title">设置 <span class="badge badge--muted" style="vertical-align:5px">' + APP_VERSION + '</span></div><div class="page-sub">云同步（Supabase）与 AI 接口都是可选项：不配置也能离线使用；配置后可跨手机、电脑同步错题与进度，或让大模型分析题目。</div></div></div>' +
      '<div class="settings-grid">' +
        cloudBoxHTML() +
        '<div class="box">' +
          '<div class="box-title">🤖 AI 讲解、诊断与作图 <span class="badge ' + (hasAI() ? 'badge--green' : 'badge--muted') + '">' + (hasAI() ? '已配置' : '未配置 · 本地模式') + '</span></div>' +
          '<div class="box-desc">支持任何 OpenAI 兼容的 <code>/chat/completions</code> 接口，用于错题讲解、“思路诊断”和“几何条件作图”。手写草稿、题目照片和几何条件照片都需要读取图片，请使用支持视觉的模型并勾选下方“让模型直接看图”。API Key 只保存在本机浏览器，不会发送到本站。</div>' +
          '<div style="margin-top:16px">' +
            '<div class="form-field"><div class="field-label">API 地址</div><input class="input" id="set-url" type="url" value="' + esc(s.apiUrl) + '" placeholder="https://api.openai.com/v1"></div>' +
            '<div class="form-field"><div class="field-label">API Key</div><input class="input" id="set-key" type="password" value="' + esc(s.apiKey) + '" placeholder="sk-..." autocomplete="off"></div>' +
            '<div class="form-field"><div class="field-label">模型名</div><input class="input" id="set-model" type="text" value="' + esc(s.model) + '" placeholder="gpt-4o-mini / deepseek-chat"></div>' +
            '<label class="check-line"><input type="checkbox" id="set-vision"' + (s.vision ? ' checked' : '') + '><span>上传图片时让模型直接看图（需要支持视觉的模型，如 gpt-4o-mini、gpt-4o）。DeepSeek 等纯文本模型请勿勾选。</span></label>' +
            '<div class="preset-row">' +
              '<button type="button" class="chip" data-action="preset" data-url="https://api.openai.com/v1" data-model="gpt-4o-mini" data-vision="1">OpenAI 预设（支持看图）</button>' +
              '<button type="button" class="chip" data-action="preset" data-url="https://api.deepseek.com/v1" data-model="deepseek-chat" data-vision="0">DeepSeek 预设（纯文本）</button>' +
            '</div>' +
            '<div class="btn-row"><button type="button" class="btn btn--primary" data-action="save-settings">保存设置</button><button type="button" class="btn btn--ghost" data-action="clear-key">清空 Key（回到本地模式）</button></div>' +
            '<div class="hint">提示：若直接双击 index.html 打开时 AI 调用失败，请改为运行“启动网站.bat”，用 http://localhost:8765 打开后再试（部分接口对本地文件来源有跨域限制）。纯文本模型仍需到“设置”取消看图，并在思路诊断页手动填写题目和草稿文字。</div>' +
          '</div>' +
        '</div>' +

        '<div class="box">' +
          '<div class="box-title">💾 数据备份与恢复 <span class="badge badge--core">电脑 / 手机通用</span></div>' +
          '<div class="box-desc">备份包含错题文字、题目图片、讲解、高中/初中学习进度、练习“已练会”记录和函数图像状态。AI API Key 与 Supabase 密钥不会写入备份。</div>' +
          '<div class="backup-stats-grid">' +
            '<div><b>' + backup.wrongs + '</b><span>错题</span></div>' +
            '<div><b>' + backup.images + '</b><span>题目图片</span></div>' +
            '<div><b>' + backup.progress + '</b><span>已掌握知识点</span></div>' +
            '<div><b>' + backup.practice + '</b><span>已练会题目</span></div>' +
          '</div>' +
          '<div class="backup-last">上次导出备份：' + (lastBackup ? esc(fmtDate(lastBackup)) : '尚未备份') + '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn--primary" data-action="export-data">导出完整备份</button>' +
            '<button type="button" class="btn btn--ghost" data-action="import-data">选择备份并恢复</button>' +
            '<input type="file" id="import-file" accept="application/json,.json" hidden>' +
          '</div>' +
          '<div class="hint">电脑端会下载 JSON 文件；手机端会优先调起系统分享/保存面板，可保存到文件、网盘或发给另一台设备。导入时会先校验文件，再覆盖当前本机数据。</div>' +
          '<details class="backup-text-tools">' +
            '<summary>手机复制 / 粘贴备份文本（备用方式）</summary>' +
            '<textarea class="textarea" id="backup-text-area" placeholder="点击“生成并复制”，或把另一台设备复制来的完整备份文本粘贴到这里。"></textarea>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn--ghost btn--sm" data-action="copy-backup-text">生成并复制备份文本</button>' +
              '<button type="button" class="btn btn--ghost btn--sm" data-action="import-backup-text">从粘贴文本恢复</button>' +
            '</div>' +
          '</details>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn--danger btn--sm" data-action="clear-progress">清空学习进度</button>' +
            '<button type="button" class="btn btn--danger btn--sm" data-action="clear-wrongs">清空全部错题本</button>' +
          '</div>' +
        '</div>' +

        '<div class="box">' +
          '<div class="box-title">📖 使用说明</div>' +
          '<div class="box-desc">' +
            (junior
              ? '· 当前为初中模式，武汉中考知识库覆盖 8 个模块：数与式、方程与不等式、函数、三角形、四边形与圆、图形变换与锐角三角函数、统计与概率、综合与实践。<br>'
              : '· 当前为高中模式，知识库覆盖 11 个模块：集合与逻辑、不等式、函数、指数对数、三角、向量复数、立体几何、解析几何、数列、导数、概率统计。<br>') +
            '· 每张知识卡可点“标记掌握”，进度自动保存。<br>' +
            '· 高、初中每个模块都先提供一段“本讲怎么理解”的完整讲解，再按解释型知识卡展开；公式收在“理解后展开”中，综合链接用连贯说明代替简单条目。<br>' +
            '· 错题上传支持拍照/相册、最多 3 张图；OCR 文字识别需要联网且对公式识别有限，可以手动修改。<br>' +
            '· 不配置 AI 时：错题讲解用本地知识库匹配（知识卡 + 同类例题 + 变式题）；配置 AI 后可看图分析并现场生成新变式。<br>' +
            '· 思路诊断：分别上传题目与草稿。AI 会逐点核对草稿；正确时沿用你的方法继续解，错误时指出第一个关键问题并给出修正思路。题目会自动收录进错题本，草稿不会收录。<br>' +
            '· 解析逐步细化：思路诊断和错题 AI 讲解都提供“标准讲解 / 更详细 / 超细致逐步版”三档；看不懂时可继续展开，严格沿用原方法与原答案，已生成档位可随时切换。<br>' +
            '· 多解与分类：AI 解题会先检查参数、定义域、斜率、端点、图形位置等特殊情况，必要时单列分类讨论；综合大题在数学上存在不同方法时，会补充其他可行解法的核心思路和关键步骤。<br>' +
            '· 几何作图：输入或拍摄题目条件，AI 转换为坐标与图形数据，本地引擎绘制平面图或可旋转的 3D 立体图，支持显示隐藏虚线、缩放与保存 PNG。<br>' +
            '· 函数图像：可手写解析式，也可拍照/从相册选择题目中的函数式；AI 识别 1–3 个函数后会校验、自动填表并绘图。拍照识别需要开启“让模型直接看图”。<br>' +
            '· 分层练习：按真题、变式和原创挑战筛选。每题可看解析，也可拍照或上传草稿进入思路诊断；已经练过的题可标记“已练会”。<br>' +
            '· 数据备份：设置页可导出完整 JSON 备份并在另一台设备恢复；电脑端下载文件，手机端优先调起系统分享，也支持复制/粘贴备份文本备用。<br>' +
            '· 手机使用：用浏览器打开并“添加到主屏幕”，即可像 App 一样全屏使用。'
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function bindSettings() {
    const file = document.getElementById('import-file');
    if (file) {
      file.addEventListener('change', function () {
        const f = file.files && file.files[0];
        if (f) importData(f);
        file.value = '';
      });
    }
  }

  function saveSettings() {
    const urlEl = document.getElementById('set-url');
    const keyEl = document.getElementById('set-key');
    const modelEl = document.getElementById('set-model');
    const visionEl = document.getElementById('set-vision');
    state.settings = {
      apiUrl: (urlEl && urlEl.value.trim()) || DEFAULT_SETTINGS.apiUrl,
      apiKey: (keyEl && keyEl.value.trim()) || '',
      model: (modelEl && modelEl.value.trim()) || DEFAULT_SETTINGS.model,
      vision: !!(visionEl && visionEl.checked)
    };
    store.set('settings', state.settings);
    render();
    toast(hasAI() ? '设置已保存，AI 讲解已启用' : '设置已保存，当前为本地讲解模式', 'ok');
  }

  function backupStats() {
    return {
      wrongs: state.wrongs.length,
      images: state.wrongs.reduce(function (n, w) { return n + ((w.images && w.images.length) || 0); }, 0),
      progress: Object.keys(state.progress.kp || {}).filter(function (k) { return !!state.progress.kp[k]; }).length,
      practice: Object.keys(state.practiceDone || {}).filter(function (k) { return !!state.practiceDone[k]; }).length
    };
  }

  function buildBackupPayload() {
    let graph = null;
    try {
      const raw = localStorage.getItem('mathpass:graph-v1');
      if (raw) graph = JSON.parse(raw);
    } catch (e) { graph = null; }
    return {
      app: 'mathpass',
      version: 2,
      exportedAt: new Date().toISOString(),
      stage: state.stage,
      progress: { kp: Object.assign({}, state.progress.kp || {}) },
      practiceDone: Object.assign({}, state.practiceDone || {}),
      wrongs: state.wrongs,
      graph: graph,
      summary: backupStats()
    };
  }

  function backupFileName() {
    const d = new Date();
    return '数学通关完整备份-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json';
  }

  function markBackupExported() {
    store.set('backup-last', Date.now());
  }

  function downloadBackupBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  async function exportData() {
    try {
      const payload = buildBackupPayload();
      const json = JSON.stringify(payload);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const filename = backupFileName();
      const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
      if (mobile && typeof File === 'function' && navigator.share && navigator.canShare) {
        try {
          const file = new File([blob], filename, { type: 'application/json' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: '数学通关完整备份', text: '请保存此备份文件，换设备时用于恢复。' });
            markBackupExported();
            toast('完整备份已调起系统保存/分享', 'ok');
            render();
            return;
          }
        } catch (shareErr) {
          if (shareErr && shareErr.name === 'AbortError') {
            toast('已取消分享', '');
            return;
          }
        }
      }
      downloadBackupBlob(blob, filename);
      markBackupExported();
      toast('完整备份已导出：' + payload.wrongs.length + ' 道错题', 'ok');
      render();
    } catch (err) {
      toast('备份失败：' + (err && err.message ? err.message : '浏览器无法生成文件'), 'error');
    }
  }

  async function copyBackupText() {
    const area = document.getElementById('backup-text-area');
    try {
      const json = JSON.stringify(buildBackupPayload());
      if (area) {
        area.value = json;
        area.focus();
        area.select();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(json);
        markBackupExported();
        toast('完整备份文本已复制，可粘贴到聊天、备忘录或文件中保存', 'ok');
        render();
      } else {
        toast('备份文本已生成在文本框中，请长按或按 Ctrl+C 手动复制', 'ok');
      }
    } catch (err) {
      if (area) {
        try { area.value = JSON.stringify(buildBackupPayload()); area.focus(); area.select(); } catch (e) { /* ignore */ }
      }
      toast('自动复制失败，备份已生成在文本框，请手动复制', 'error');
    }
  }

  function validateBackupData(data) {
    if (!data || typeof data !== 'object') throw new Error('备份内容不是有效数据');
    if (data.app && data.app !== 'mathpass') throw new Error('这不是数学通关的备份文件');
    if (!Array.isArray(data.wrongs)) throw new Error('备份文件缺少错题数据');
    const wrongs = [];
    data.wrongs.forEach(function (w, i) {
      if (!w || typeof w !== 'object' || !w.id) throw new Error('第 ' + (i + 1) + ' 条错题数据损坏');
      const copy = Object.assign({}, w);
      copy.images = Array.isArray(w.images) ? w.images.filter(function (x) { return typeof x === 'string'; }) : [];
      wrongs.push(copy);
    });
    const progress = data.progress && data.progress.kp && typeof data.progress.kp === 'object'
      ? { kp: Object.assign({}, data.progress.kp) }
      : { kp: {} };
    const practiceDone = data.practiceDone && typeof data.practiceDone === 'object'
      ? Object.assign({}, data.practiceDone)
      : {};
    const stage = data.stage === 'junior' ? 'junior' : (data.stage === 'high' ? 'high' : state.stage);
    const graph = data.graph && typeof data.graph === 'object' ? data.graph : null;
    return { wrongs: wrongs, progress: progress, practiceDone: practiceDone, stage: stage, graph: graph };
  }

  async function importBackupText(text) {
    let data;
    try {
      data = JSON.parse(String(text || '').trim());
    } catch (e) {
      toast('导入失败：备份文本不是合法 JSON', 'error');
      return;
    }
    await restoreBackup(data);
  }

  async function importData(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      await restoreBackup(data);
    } catch (err) {
      toast('导入失败：' + (err && err.message ? err.message : '文件无法读取'), 'error');
    }
  }

  async function restoreBackup(data) {
    let clean;
    try {
      clean = validateBackupData(data);
    } catch (err) {
      toast('导入失败：' + err.message, 'error');
      return;
    }
    const imageCount = clean.wrongs.reduce(function (n, w) { return n + w.images.length; }, 0);
    const current = backupStats();
    const ok = window.confirm(
      '准备用备份覆盖当前本机数据：\n\n' +
      '备份内容：' + clean.wrongs.length + ' 道错题、' + imageCount + ' 张题目图片、' +
      Object.keys(clean.progress.kp).filter(function (k) { return clean.progress.kp[k]; }).length + ' 条已掌握进度、' +
      Object.keys(clean.practiceDone).filter(function (k) { return clean.practiceDone[k]; }).length + ' 条已练会记录。\n\n' +
      '当前本机：' + current.wrongs + ' 道错题、' + current.images + ' 张图片。\n' +
      'AI API Key、Supabase 配置不会改变。确定继续吗？'
    );
    if (!ok) return;
    const oldWrongs = state.wrongs.slice();
    try {
      await WrongDB.clear();
      for (let i = 0; i < clean.wrongs.length; i++) await WrongDB.put(clean.wrongs[i]);
      state.wrongs = await WrongDB.getAll();
    } catch (err) {
      try {
        await WrongDB.clear();
        for (let i = 0; i < oldWrongs.length; i++) await WrongDB.put(oldWrongs[i]);
        state.wrongs = oldWrongs.slice();
      } catch (rollbackErr) { /* ignore */ }
      toast('导入失败：写入本机存储时出错，已尽量保留原数据', 'error');
      return;
    }
    if (window.CloudSync) {
      const importedIds = {};
      clean.wrongs.forEach(function (w) { importedIds[w.id] = true; });
      oldWrongs.forEach(function (w) { if (!importedIds[w.id]) window.CloudSync.onLocalDelete(w.id); });
    }
    state.progress = clean.progress;
    store.set('progress', state.progress);
    state.practiceDone = clean.practiceDone;
    store.set('practice-done', state.practiceDone);
    state.stage = clean.stage;
    store.set('stage', state.stage);
    rebuildModuleCatalog(state.stage);
    if (clean.graph) {
      try { localStorage.setItem('mathpass:graph-v1', JSON.stringify(clean.graph)); } catch (e) { /* ignore */ }
    }
    state.libFilter = 'all';
    state.libQuery = '';
    state.practiceFilterType = 'all';
    state.practiceFilterModule = 'all';
    state.practiceQuery = '';
    state.wrongQuery = '';
    state.wrongFilterModule = 'all';
    state.wrongFilterStatus = 'all';
    state.upload = emptyUpload();
    state.diagnose = emptyDiagnose();
    sortWrongs();
    if (window.CloudSync) { window.CloudSync.markStateDirty(); window.CloudSync.scheduleSync(800); }
    render();
    toast('恢复成功：' + state.wrongs.length + ' 道错题，已完成本机数据恢复', 'ok');
  }

  function clearProgress() {
    if (!window.confirm('确定清空所有“已掌握”标记吗？')) return;
    state.progress = { kp: {} };
    store.set('progress', state.progress);
    if (window.CloudSync) { window.CloudSync.markStateDirty(); window.CloudSync.scheduleSync(800); }
    render();
    toast('学习进度已清空', 'ok');
  }

  async function clearWrongs() {
    if (!window.confirm('确定清空整个错题本吗？图片和讲解会一起删除，无法恢复。')) return;
    if (window.CloudSync) {
      state.wrongs.forEach(function (w) { window.CloudSync.onLocalDelete(w.id); });
    }
    try { await WrongDB.clear(); } catch (e) { toast('清空失败', 'error'); return; }
    state.wrongs = [];
    if (window.CloudSync) window.CloudSync.scheduleSync(800);
    render();
    toast('错题本已清空', 'ok');
  }

  /* ================= 路由与渲染 ================= */
  function parseRoute() {
    const hash = (location.hash || '').replace(/^#\/?/, '');
    const parts = hash.split('/').filter(Boolean);
    if (!parts.length) return { name: 'home' };
    switch (parts[0]) {
      case 'library': return { name: 'library' };
      case 'practice': return { name: 'practice' };
      case 'graph': return { name: 'graph' };
      case 'diagnose': return { name: 'diagnose' };
      case 'geometry': return { name: 'geometry' };
      case 'module': return { name: 'module', id: decodeURIComponent(parts[1] || '') };
      case 'wrong': return parts[1] ? { name: 'wrongDetail', id: decodeURIComponent(parts[1]) } : { name: 'wrongList' };
      case 'upload': return { name: 'upload', editId: parts[1] ? decodeURIComponent(parts[1]) : null };
      case 'settings': return { name: 'settings' };
      default: return { name: 'home' };
    }
  }

  function notFoundHTML(title, href, label) {
    return '<div class="container container-page"><div class="empty"><div class="empty-icon">🧭</div><div class="empty-title">' + esc(title) + '</div><div class="empty-text">页面可能已被移动，或者链接有误。</div><div style="margin-top:16px"><a class="btn btn--primary" href="' + esc(href) + '">' + esc(label) + '</a></div></div></div>';
  }

  function render() {
    if (graphInstance) {
      try { graphInstance.destroy(); } catch (e) { /* ignore */ }
      graphInstance = null;
    }
    if (geometryInstance) {
      try { geometryInstance.destroy(); } catch (e) { /* ignore */ }
      geometryInstance = null;
    }
    const route = parseRoute();
    state.route = route;
    const key = location.hash || '#/home';
    const changed = key !== lastKey;
    lastKey = key;
    let active = 'home';
    let content = '';
    let bind = null;
    switch (route.name) {
      case 'home': active = 'home'; content = viewHome(); break;
      case 'library': active = 'library'; content = viewLibrary(); bind = bindLibrary; break;
      case 'practice': active = 'practice'; content = viewPractice(); bind = bindPractice; break;
      case 'graph': active = 'graph'; content = viewGraph(); bind = bindGraph; break;
      case 'diagnose': active = 'diagnose'; content = viewDiagnose(); bind = bindDiagnose; break;
      case 'geometry': active = 'geometry'; content = viewGeometry(); bind = bindGeometry; break;
      case 'module': active = 'library'; content = viewModule(route.id); break;
      case 'wrongList': active = 'wrong'; content = viewWrongList(); bind = bindWrongList; break;
      case 'wrongDetail': active = 'wrong'; content = viewWrongDetail(route.id); bind = bindWrongDetail; break;
      case 'upload': active = 'upload'; content = viewUpload(route); bind = bindUpload; break;
      case 'settings': active = 'settings'; content = viewSettings(); bind = bindSettings; break;
      default: active = 'home'; content = viewHome(); break;
    }
    app.innerHTML = shellHTML(active, content);
    if (bind) { try { bind(); } catch (e) { console.error(e); } }
    if (changed) window.scrollTo(0, 0);
  }

  /* ================= 事件委托 ================= */
  document.addEventListener('click', function (e) {
    const el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    const action = el.getAttribute('data-action');
    switch (action) {
      case 'switch-stage': switchStage(el.getAttribute('data-stage')); break;
      case 'scroll-to': {
        e.preventDefault();
        const target = document.getElementById(el.getAttribute('data-target'));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }
      case 'lib-filter': {
        state.libFilter = el.getAttribute('data-value') || 'all';
        render();
        break;
      }
      case 'toggle-kp': {
        const mid = el.getAttribute('data-module');
        const kid = el.getAttribute('data-kp');
        const key = kpKey(mid, kid);
        if (state.progress.kp[key]) delete state.progress.kp[key];
        else state.progress.kp[key] = true;
        store.set('progress', state.progress);
        if (window.CloudSync) { window.CloudSync.markStateDirty(); window.CloudSync.scheduleSync(); }
        const done = !!state.progress.kp[key];
        el.classList.toggle('is-done', done);
        el.textContent = done ? '✓ 已掌握' : '标记掌握';
        const card = el.closest('.kp-card');
        if (card) card.classList.toggle('is-done', done);
        updateModuleProgressUI(mid);
        break;
      }
      case 'wrong-status': {
        state.wrongFilterStatus = el.getAttribute('data-value') || 'all';
        render();
        break;
      }
      case 'remove-image': {
        const idx = parseInt(el.getAttribute('data-index'), 10);
        if (!isNaN(idx)) state.upload.images.splice(idx, 1);
        render();
        break;
      }
      case 'diag-remove-image': {
        if (state.diagnose.busy || state.diagnose.detailBusy) break;
        const kind = el.getAttribute('data-kind') === 'draft' ? 'draftImages' : 'problemImages';
        const idx = parseInt(el.getAttribute('data-index'), 10);
        if (!isNaN(idx)) state.diagnose[kind].splice(idx, 1);
        render();
        break;
      }
      case 'diag-clear': clearDiagnose(); break;
      case 'run-diagnose': runDiagnosis(); break;
      case 'diag-retry': {
        if (state.diagnose.busy || state.diagnose.detailBusy) break;
        state.diagnose.result = null;
        state.diagnose.error = '';
        render();
        window.scrollTo({ top: 120, behavior: 'smooth' });
        break;
      }
      case 'diag-detail-level': changeDiagnosisDetail(el.getAttribute('data-level')); break;
      case 'geo-remove-image': {
        if (state.geometry.busy) break;
        const idx = parseInt(el.getAttribute('data-index'), 10);
        if (!isNaN(idx)) state.geometry.images.splice(idx, 1);
        render();
        break;
      }
      case 'geo-dimension': {
        if (state.geometry.busy) break;
        state.geometry.dimension = el.getAttribute('data-value') || 'auto';
        render();
        break;
      }
      case 'run-geometry': runGeometry(); break;
      case 'geo-preset': {
        const idx = parseInt(el.getAttribute('data-index'), 10);
        if (!isNaN(idx)) loadGeometryPreset(idx);
        break;
      }
      case 'geo-reset': resetGeometry(); break;
      case 'graph-photo-remove': {
        if (state.graphPhoto.busy) break;
        state.graphPhoto = emptyGraphPhoto();
        render();
        break;
      }
      case 'graph-photo-recognize': {
        if (state.graphPhoto.image) recognizeGraphPhoto(state.graphPhoto.image);
        break;
      }
      case 'practice-type': {
        state.practiceFilterType = el.getAttribute('data-value') || 'all';
        render();
        break;
      }
      case 'practice-toggle': {
        const key = el.getAttribute('data-key');
        if (!key) break;
        if (state.practiceDone[key]) delete state.practiceDone[key];
        else state.practiceDone[key] = true;
        store.set('practice-done', state.practiceDone);
        render();
        toast(state.practiceDone[key] ? '已标记为练会' : '已取消练会标记', 'ok');
        break;
      }
      case 'practice-diagnose':
        openPracticeDiagnosis(el.getAttribute('data-key'));
        break;
      case 'toggle-errtype': {
        const type = el.getAttribute('data-type');
        const i = state.upload.errorTypes.indexOf(type);
        if (i >= 0) state.upload.errorTypes.splice(i, 1);
        else state.upload.errorTypes.push(type);
        render();
        break;
      }
      case 'run-ocr': runOCR(); break;
      case 'save-wrong': saveWrong(el.getAttribute('data-mode') || 'save'); break;
      case 'explain-wrong': explainWrong(el.getAttribute('data-id'), true); break;
      case 'wrong-detail-level': deepenWrongExplanation(el.getAttribute('data-id'), el.getAttribute('data-level')); break;
      case 'toggle-mastered': toggleMastered(el.getAttribute('data-id')); break;
      case 'delete-wrong': deleteWrong(el.getAttribute('data-id')); break;
      case 'save-settings': saveSettings(); break;
      case 'cloud-save-config': saveCloudConfig(); break;
      case 'cloud-signin': cloudAuth('signin'); break;
      case 'cloud-signup': cloudAuth('signup'); break;
      case 'cloud-sync': cloudSyncNowManual(); break;
      case 'cloud-signout': cloudSignOut(); break;
      case 'clear-key': {
        const keyEl = document.getElementById('set-key');
        if (keyEl) keyEl.value = '';
        toast('已清空输入框，记得点“保存设置”', 'ok');
        break;
      }
      case 'preset': {
        const urlEl = document.getElementById('set-url');
        const modelEl = document.getElementById('set-model');
        const visionEl = document.getElementById('set-vision');
        if (urlEl) urlEl.value = el.getAttribute('data-url') || '';
        if (modelEl) modelEl.value = el.getAttribute('data-model') || '';
        if (visionEl) visionEl.checked = el.getAttribute('data-vision') === '1';
        toast('已填入预设，请填写 API Key 后保存', 'ok');
        break;
      }
      case 'export-data': exportData(); break;
      case 'copy-backup-text': copyBackupText(); break;
      case 'import-backup-text': {
        const area = document.getElementById('backup-text-area');
        const text = area ? area.value.trim() : '';
        if (!text) { toast('请先粘贴完整备份文本', 'error'); break; }
        importBackupText(text);
        break;
      }
      case 'import-data': {
        const f = document.getElementById('import-file');
        if (f) f.click();
        break;
      }
      case 'clear-progress': clearProgress(); break;
      case 'clear-wrongs': clearWrongs(); break;
      default: break;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLightbox();
  });

  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target && e.target.id !== 'lightbox-img') closeLightbox();
    });
  }
  const lightboxCloseBtn = document.getElementById('lightbox-close');
  if (lightboxCloseBtn) lightboxCloseBtn.addEventListener('click', closeLightbox);

  window.addEventListener('hashchange', function () { render(); });

  /* ================= 启动 ================= */
  async function init() {
    if (!location.hash) {
      try { history.replaceState(null, '', '#/home'); } catch (e) { location.hash = '#/home'; }
    }
    render();
    try {
      const list = await WrongDB.getAll();
      if (Array.isArray(list) && list.length) {
        state.wrongs = list;
        sortWrongs();
        render();
      }
    } catch (e) { /* fallback stays empty */ }
    initCloudSync();
    if ('serviceWorker' in navigator && /^https?:/i.test(location.protocol)) {
      const hadController = !!navigator.serviceWorker.controller;
      let swReloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController || swReloaded) return;
        swReloaded = true;
        location.reload();
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
        if (reg && reg.update) reg.update().catch(function () { /* ignore */ });
      }).catch(function () { /* ignore */ });
    }
  }

  init();
})();
