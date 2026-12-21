(function () {
  'use strict';

  /* ================= 基础常量与工具 ================= */
  const MODULES = window.MATH_MODULES || [];
  const MODULE_MAP = {};
  MODULES.forEach(function (m) { MODULE_MAP[m.id] = m; });
  const PRIORITY_LABEL = { must: '必拿', core: '核心', adv: '进阶' };
  const STORE_PREFIX = 'mathpass:';
  const ERROR_TYPES = ['概念不清', '公式记错', '计算失误', '审题错误', '思路卡住', '其他'];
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
    settings: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h7M15 18h5"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="13" cy="18" r="2"/></svg>',
    search: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    arrow: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    sparkles: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
    upload: '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/></svg>'
  };

  const NAV_ITEMS = [
    { key: 'home', href: '#/home', label: '首页', shortLabel: '首页', icon: 'home' },
    { key: 'library', href: '#/library', label: '知识库', shortLabel: '知识库', icon: 'book' },
    { key: 'graph', href: '#/graph', label: '函数图像', shortLabel: '图像', icon: 'chart' },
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
    progress: store.get('progress', { kp: {} }),
    settings: Object.assign({}, DEFAULT_SETTINGS, store.get('settings', {})),
    wrongs: [],
    libFilter: 'all',
    libQuery: '',
    wrongQuery: '',
    wrongFilterModule: 'all',
    wrongFilterStatus: 'all',
    upload: emptyUpload(),
    busyExplain: {},
    autoExplain: null
  };
  if (!state.progress || typeof state.progress !== 'object' || !state.progress.kp) state.progress = { kp: {} };

  function emptyUpload() {
    return { images: [], errorTypes: [], editingId: null, ocrBusy: false, ocrStatus: '', text: '', note: '', moduleId: '' };
  }

  /* ================= 通用渲染片段 ================= */
  function badgesForPriority(p) {
    return '<span class="badge badge--' + esc(p) + '">' + esc(PRIORITY_LABEL[p] || p) + '</span>';
  }

  function moduleBadge(moduleId) {
    const m = MODULE_MAP[moduleId];
    if (!m) return '<span class="badge badge--muted">未分类</span>';
    return '<span class="badge badge--core">' + esc(m.short || m.title) + '</span>';
  }

  function moduleTitle(moduleId) {
    const m = MODULE_MAP[moduleId];
    return m ? m.title : '未分类';
  }

  function formulasHTML(list) {
    if (!list || !list.length) return '';
    return '<div class="formula-list">' + list.map(function (f) { return '<code class="formula">' + fmt(f) + '</code>'; }).join('') + '</div>';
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
    const top = NAV_ITEMS.map(function (it) {
      return '<a class="nav-link' + (active === it.key ? ' is-active' : '') + '" href="' + it.href + '">' + ICONS[it.icon] + '<span>' + it.label + '</span></a>';
    }).join('');
    const bottom = NAV_ITEMS.map(function (it) {
      return '<a class="bnav-link' + (active === it.key ? ' is-active' : '') + (it.key === 'upload' ? ' is-accent' : '') + '" href="' + it.href + '">' + ICONS[it.icon] + '<span>' + it.shortLabel + '</span></a>';
    }).join('');
    return '' +
      '<header class="topbar"><div class="container topbar-inner">' +
        '<a class="brand" href="#/home"><span class="brand-mark">∑</span><span class="brand-text"><span class="brand-name">数学通关</span><span class="brand-sub">新课标Ⅰ卷 · 基础与错题本</span></span></a>' +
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
    const pending = state.wrongs.filter(function (w) { return w.status !== 'mastered'; }).length;
    const quickIds = ['sets', 'functions', 'trig', 'sequence'];
    const quick = quickIds.map(function (id) { return MODULE_MAP[id]; }).filter(Boolean);
    const recent = state.wrongs.slice(0, 3);
    return '' +
      '<section class="hero">' +
        '<div class="hero-deco"><span class="d1">∑</span><span class="d2">∫</span><span class="d3">π</span><span class="d4">√</span></div>' +
        '<div class="container hero-inner"><div class="hero-copy">' +
          '<span class="eyebrow"><span class="eyebrow-dot"></span>湖北 · 新课标Ⅰ卷 · 基础速通</span>' +
          '<h1>把高中数学，<br>从<em>基础</em>到<em>真题</em>一次打通。</h1>' +
          '<p>' + MODULES.length + ' 个核心模块的知识清单、例题精讲、高考真题与变式；错题拍照上传，自动归纳讲解并给出同类变式。电脑和手机都能用。</p>' +
          '<div class="hero-actions">' +
            '<a class="btn btn--light btn--lg" href="#/library">开始学习 ' + ICONS.arrow + '</a>' +
            '<a class="btn btn--accent btn--lg" href="#/upload">' + ICONS.camera + ' 上传错题</a>' +
          '</div>' +
        '</div></div>' +
      '</section>' +
      '<div class="container">' +
        '<div class="stat-grid">' +
          '<div class="stat-card"><div class="stat-num">' + MODULES.length + '</div><div class="stat-label">知识模块</div></div>' +
          '<div class="stat-card"><div class="stat-num">' + t.doneKp + '<small>/ ' + t.totalKp + '</small></div><div class="stat-label">已掌握知识点</div></div>' +
          '<div class="stat-card"><div class="stat-num">' + state.wrongs.length + '</div><div class="stat-label">错题本收录</div></div>' +
          '<div class="stat-card"><div class="stat-num">' + pending + '</div><div class="stat-label">待复习错题</div></div>' +
        '</div>' +

        '<section class="section">' +
          '<div class="section-head"><div><div class="section-title">三步提分法</div><div class="section-desc">先拿稳基础分，再攻中档题，压轴题先放。</div></div></div>' +
          '<div class="steps-grid">' +
            '<div class="step-card"><div class="step-num">1</div><div class="step-title">看知识卡，标记掌握</div><div class="step-text">每个模块 4–5 张知识卡，概念、公式、口诀、易错点一次看全，看完点“标记掌握”。</div></div>' +
            '<div class="step-card"><div class="step-num">2</div><div class="step-title">做例题与真题</div><div class="step-text">先遮住解答自己做，再展开逐步对照；真题标注了年份题号，改编题按同样套路练。</div></div>' +
            '<div class="step-card"><div class="step-num">3</div><div class="step-title">错题拍照，生成变式</div><div class="step-text">拍照上传错题，系统自动匹配知识卡和同类变式；配置 AI 接口后还能看图分析、生成新变式。</div></div>' +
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
              '<div class="notice-title">📌 新课标Ⅰ卷得分提醒</div>' +
              '<div class="notice-body">试卷结构：<b>8 单选 + 3 多选 + 3 填空 + 5 解答</b>，满分 150，时间 120 分钟。<br>多选没把握只选一个确定项；五道大题第一问普遍简单，务必每题都看第一问；选填控制在 50–55 分钟，给解答题留足时间。</div>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="section">' +
          '<div class="graph-banner">' +
            '<div><span class="graph-banner-badge">学习工具</span><div class="graph-banner-title">函数图像实验室</div><div class="graph-banner-desc">输入解析式就能画图：自动标出零点、与 y 轴交点，显示取值表并判断奇偶性；支持多函数对比、分段函数，点击图像还能直接标注函数值。</div></div>' +
            '<a class="btn btn--primary btn--lg" href="#/graph">' + ICONS.chart + ' 打开图像工具</a>' +
          '</div>' +
        '</section>' +

        '<section class="section">' +
          '<div class="section-head"><div><div class="section-title">最近的错题</div><div class="section-desc">' + (recent.length ? '继续复习，别让同一道题错第二次。' : '把做错的题拍下来，系统帮你归纳讲解。') + '</div></div>' + (state.wrongs.length ? '<a class="link-more" href="#/wrong">全部错题 →</a>' : '') + '</div>' +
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
    const hay = [m.title, m.short, m.book, m.summary, m.exam, (m.tags || []).join(' '), (m.keywords || []).join(' '), m.knowledge.map(function (k) { return k.title; }).join(' ')].join(' ').toLowerCase();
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
    return '<div class="container container-page">' +
      '<div class="page-head"><div><div class="page-title">知识库</div><div class="page-sub">按人教 A 版（2019）教材顺序整理，覆盖新课标Ⅰ卷核心考点。每个模块包含知识卡、例题精讲、高考真题与变式。</div></div></div>' +
      '<div class="toolbar">' +
        '<div class="search-box">' + ICONS.search + '<input class="search-input" id="lib-search" type="search" placeholder="搜索模块、知识点，如：单调性、离心率、裂项" value="' + esc(state.libQuery) + '"></div>' +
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

  /* ================= 模块详情 ================= */
  function viewModule(id) {
    const m = MODULE_MAP[id];
    if (!m) return notFoundHTML('没有找到这个知识模块', '#/library', '返回知识库');
    const p = getModuleProgress(m);
    const related = state.wrongs.filter(function (w) { return w.moduleId === m.id; });
    const idx = MODULES.findIndex(function (x) { return x.id === m.id; });
    const prev = idx > 0 ? MODULES[idx - 1] : null;
    const next = idx >= 0 && idx < MODULES.length - 1 ? MODULES[idx + 1] : null;

    const toc = '<aside class="toc"><div class="toc-inner"><div class="toc-title">本讲目录</div>' +
      '<a role="button" tabindex="0" data-action="scroll-to" data-target="sec-knowledge">知识清单</a>' +
      '<a role="button" tabindex="0" data-action="scroll-to" data-target="sec-examples">例题精讲</a>' +
      m.examples.map(function (e, i) { return '<a class="toc-sub" role="button" tabindex="0" data-action="scroll-to" data-target="ex-' + esc(e.id) + '">例 ' + (i + 1) + '：' + esc(e.title) + '</a>'; }).join('') +
      '<a role="button" tabindex="0" data-action="scroll-to" data-target="sec-questions">真题与变式</a>' +
      m.questions.map(function (q, i) { return '<a class="toc-sub" role="button" tabindex="0" data-action="scroll-to" data-target="q-' + esc(q.id) + '">' + (q.real ? '真题' : '变式') + ' ' + (i + 1) + '：' + esc(q.title) + '</a>'; }).join('') +
      (related.length ? '<a role="button" tabindex="0" data-action="scroll-to" data-target="sec-related">相关错题（' + related.length + '）</a>' : '') +
    '</div></aside>';

    const knowledgeHTML = m.knowledge.map(function (k, i) {
      const done = !!state.progress.kp[kpKey(m.id, k.id)];
      return '<article class="kp-card' + (done ? ' is-done' : '') + '" id="kp-' + esc(k.id) + '">' +
        '<div class="kp-head"><div class="kp-title">' + (i + 1) + '. ' + fmt(k.title) + '</div>' +
          '<button type="button" class="btn btn--ghost btn--sm kp-toggle' + (done ? ' is-done' : '') + '" data-action="toggle-kp" data-module="' + esc(m.id) + '" data-kp="' + esc(k.id) + '">' + (done ? '✓ 已掌握' : '标记掌握') + '</button></div>' +
        '<p class="kp-body">' + fmt(k.body) + '</p>' + formulasHTML(k.formulas) +
        pillHTML('memory', '💡 记忆', k.memory) + pillHTML('trap', '⚠ 易错', k.trap) +
      '</article>';
    }).join('');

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
      (['functions', 'explog', 'trig', 'derivative'].indexOf(m.id) >= 0 ? '<div class="graph-cta"><div><div class="graph-cta-title">📈 想把这一讲的函数画出来？</div><div class="graph-cta-desc">打开函数图像实验室：输入解析式即可画图、标零点、取点读数、判断奇偶性，还支持分段函数和多函数对比。</div></div><a class="btn btn--primary btn--sm" href="#/graph">打开图像工具 →</a></div>' : '') +
      '<div class="module-layout">' + toc + '<div class="module-content">' +
        '<section class="content-section" id="sec-knowledge"><div class="content-section-head"><h2>知识清单</h2><span class="count-pill">' + m.knowledge.length + ' 张知识卡</span></div>' + knowledgeHTML + '</section>' +
        '<section class="content-section" id="sec-examples"><div class="content-section-head"><h2>例题精讲</h2><span class="count-pill">' + m.examples.length + ' 道</span></div>' + examplesHTML + '</section>' +
        '<section class="content-section" id="sec-questions"><div class="content-section-head"><h2>高考真题与变式</h2><span class="count-pill">' + m.questions.length + ' 道</span></div>' + questionsHTML + '</section>' +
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
      '<div class="page-head"><div><div class="page-title">函数图像实验室</div><div class="page-sub">输入解析式，自动画出图像并标注零点、函数值与奇偶性；拖动平移，滚轮或双指缩放，点击图像可添加或取消标注点。</div></div><a class="btn btn--ghost" href="#/module/functions">← 回到函数章节</a></div>' +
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

  function bindGraph() {
    const root = document.getElementById('graph-root');
    if (root && window.GraphTool) {
      try { graphInstance = window.GraphTool.mount(root); }
      catch (e) { console.error(e); toast('图像工具初始化失败：' + (e && e.message ? e.message : '未知错误'), 'error'); }
    }
  }

  /* ================= 错题本列表 ================= */
  function wrongMatches(w) {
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
    const list = state.wrongs.filter(wrongMatches);
    if (!state.wrongs.length) {
      return '<div class="empty"><div class="empty-icon">📷</div><div class="empty-title">错题本还是空的</div><div class="empty-text">拍下做错的题上传，系统会归纳考点、分析错因，并推荐同类变式题。</div><div style="margin-top:16px"><a class="btn btn--primary" href="#/upload">' + ICONS.camera + ' 上传错题</a></div></div>';
    }
    if (!list.length) {
      return '<div class="empty"><div class="empty-icon">🔍</div><div class="empty-title">没有符合条件的错题</div><div class="empty-text">换一个关键词或筛选条件试试。</div></div>';
    }
    return '<div class="wrong-list">' + list.map(wrongCardHTML).join('') + '</div>';
  }

  function viewWrongList() {
    const total = state.wrongs.length;
    const mastered = state.wrongs.filter(function (w) { return w.status === 'mastered'; }).length;
    const pending = total - mastered;
    const statuses = [['all', '全部'], ['pending', '待复习'], ['mastered', '已掌握']];
    const options = '<option value="all">全部模块</option>' +
      MODULES.map(function (m) { return '<option value="' + esc(m.id) + '"' + (state.wrongFilterModule === m.id ? ' selected' : '') + '>' + esc(m.short || m.title) + '</option>'; }).join('') +
      '<option value="other"' + (state.wrongFilterModule === 'other' ? ' selected' : '') + '>未分类</option>';
    return '<div class="container container-page">' +
      '<div class="page-head"><div><div class="page-title">错题本</div><div class="page-sub">拍照收录、归纳考点、生成讲解与变式；复习后记得点“标记已掌握”。数据保存在本机浏览器。</div></div><a class="btn btn--accent" href="#/upload">' + ICONS.camera + ' 上传错题</a></div>' +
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
      '<div class="page-head"><div><div class="page-title">' + (editing ? '编辑错题' : '上传错题') + '</div><div class="page-sub">拍照或选择图片，也可以直接打字输入题目。保存后可一键生成讲解与同类变式。</div></div>' + (editing ? '' : '<a class="btn btn--ghost" href="#/wrong">查看错题本</a>') + '</div>' +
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
            '<textarea class="textarea" id="problem-text" placeholder="例：已知函数 f(x)=x³−3x，求 f(x) 的单调区间。&#10;也可以只写关键条件，AI 会结合图片分析。">' + esc(u.text) + '</textarea>' +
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
              '<div class="tip-item"><span class="tip-num">2</span><span>未配置 AI 时：匹配内置知识卡、同类例题和变式题，给出错因建议。</span></div>' +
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
        explanation: null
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
    const busy = !!state.busyExplain[w.id];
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
            '<button type="button" class="btn btn--primary" data-action="explain-wrong" data-id="' + esc(w.id) + '"' + (busy ? ' disabled' : '') + '>' + ICONS.sparkles + ' ' + (busy ? '正在生成…' : (hasAI() ? '生成 AI 讲解与变式' : '生成本地讲解与变式')) + '</button>' +
            '<button type="button" class="btn btn--ghost" data-action="toggle-mastered" data-id="' + esc(w.id) + '">' + (mastered ? '标回待复习' : '✓ 标记已掌握') + '</button>' +
          '</div>' +
          '<div class="hint">' + (hasAI() ? '将调用你在设置中配置的 AI 接口分析题目。' : '当前未配置 AI：使用内置知识库匹配考点、例题与变式。可在“设置”中配置 AI 接口解锁看图分析。') + '</div>' +
        '</div>' +
        '<div id="explain-wrap">' + (busy ? explanationLoadingHTML() : (w.explanation ? renderExplanation(w) : explanationEmptyHTML(w))) + '</div>' +
      '</div>' +
    '</div>';
  }

  function explanationLoadingHTML() {
    return '<div class="detail-card explain-card"><div class="loading-box"><span class="spinner"></span><span>' + (hasAI() ? 'AI 正在分析题目、定位考点并生成变式…' : '正在匹配知识卡与同类变式…') + '</span></div></div>';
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
    render();
    toast(w.status === 'mastered' ? '已标记为掌握' : '已标回待复习', 'ok');
  }

  async function deleteWrong(id) {
    const w = state.wrongs.find(function (x) { return x.id === id; });
    if (!w) return;
    if (!window.confirm('确定删除这道错题吗？删除后无法恢复。')) return;
    try { await WrongDB.remove(id); } catch (e) { toast('删除失败', 'error'); return; }
    state.wrongs = state.wrongs.filter(function (x) { return x.id !== id; });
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
    const m = MODULE_MAP[moduleId];
    const baseText = (w.text || '') + ' ' + (w.errorTypes || []).join(' ');
    const toks = tokensOf(baseText);
    const kpScored = m.knowledge.map(function (k) {
      return { item: k, score: overlapScore(toks, [k.title, k.body, (k.formulas || []).join(' '), k.memory || '', k.trap || ''].join(' ')) };
    }).sort(function (a, b) { return b.score - a.score; });
    const kps = kpScored.slice(0, 2).map(function (x) {
      return { id: x.item.id, title: x.item.title, body: x.item.body, formulas: x.item.formulas || [], memory: x.item.memory || '', trap: x.item.trap || '' };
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

  async function callAI(w) {
    const s = state.settings;
    const url = chatUrl(s.apiUrl);
    const systemPrompt = [
      '你是一位熟悉湖北新高考数学（新课标Ⅰ卷）的高三数学老师。',
      '你的任务是讲解学生上传的错题：定位考点、分析错因、给出严谨而分步的解答，并给出 2 道同考点的变式题。',
      '语言：简体中文。数学式子用纯文本线性写法（例如 x^2、x_1、a/b、√(...)、log_2 x、f(x)），不要使用 LaTeX 代码块；系统会自动排成课本样式。',
      '只输出一个 JSON 对象，不要输出 JSON 以外的任何文字。字段如下：',
      '{',
      '  "module": "最匹配的知识模块名称",',
      '  "points": ["考点1", "考点2"],',
      '  "errorAnalysis": "错因分析（2-4句，针对学生可能的错误）",',
      '  "steps": ["步骤1", "步骤2", "..."],',
      '  "answer": "最终答案（没有唯一答案可留空）",',
      '  "tips": "易错提醒（1-2句）",',
      '  "variants": [',
      '    {"question": "变式题1题干", "answer": "答案", "analysis": "解析"}',
      '  ]',
      '}',
      '如果图片模糊或信息不足，请在 errorAnalysis 中说明，并仍然基于能看清的部分给出最合理的讲解。'
    ].join('\n');

    const mod = MODULE_MAP[w.moduleId];
    const userText = '错题内容：\n' + (w.text || '（题目在图片中，请先识别图片内容）') +
      '\n\n所属模块：' + (mod ? mod.title : '未知（请判断）') +
      '\n错因标签：' + ((w.errorTypes && w.errorTypes.length) ? w.errorTypes.join('、') : '未填写') +
      '\n备注：' + (w.note || '无') +
      '\n请按系统要求的 JSON 输出。';

    let content = userText;
    const useVision = !!s.vision && w.images && w.images.length > 0;
    if (useVision) {
      content = [{ type: 'text', text: userText }];
      w.images.slice(0, 2).forEach(function (img) {
        content.push({ type: 'image_url', image_url: { url: img } });
      });
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + s.apiKey
      },
      body: JSON.stringify({
        model: s.model,
        temperature: 0.2,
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
      throw new Error('接口返回 ' + res.status + (detail ? '：' + detail : ''));
    }
    let data;
    try { data = JSON.parse(rawText); } catch (e) { throw new Error('接口返回的不是合法 JSON'); }
    const raw = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!raw) throw new Error('接口没有返回内容');

    const parsed = extractJson(raw);
    if (parsed && (Array.isArray(parsed.steps) || parsed.errorAnalysis || parsed.analysis)) {
      let steps = Array.isArray(parsed.steps) ? parsed.steps.map(String) : [];
      if (!steps.length && parsed.solution) steps = String(parsed.solution).split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
      let variants = [];
      if (Array.isArray(parsed.variants)) {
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
        answer: String(parsed.answer || ''),
        tips: String(parsed.tips || ''),
        variants: variants,
        raw: ''
      };
    }
    return {
      source: 'ai', createdAt: Date.now(), moduleId: detectModule(w.text, mod ? mod.id : null),
      points: [], errorAnalysis: '', steps: [], answer: '', tips: '', variants: [],
      raw: String(raw)
    };
  }

  async function explainWrong(id, force) {
    const w = state.wrongs.find(function (x) { return x.id === id; });
    if (!w) return;
    if (state.busyExplain[id]) return;
    if (!(w.text && w.text.trim()) && !(w.images && w.images.length)) { toast('这道错题没有题干，请先编辑补充', 'error'); return; }
    if (!force && w.explanation) return;
    state.busyExplain[id] = true;
    render();
    try {
      let exp;
      if (hasAI()) exp = await callAI(w);
      else exp = localExplain(w);
      w.explanation = exp;
      w.updatedAt = Date.now();
      if ((!w.moduleId || w.moduleId === 'auto' || w.moduleId === 'other') && exp.moduleId) w.moduleId = exp.moduleId;
      await WrongDB.put(w);
      const idx = state.wrongs.findIndex(function (x) { return x.id === id; });
      if (idx >= 0) state.wrongs[idx] = w;
      sortWrongs();
      toast(exp.source === 'ai' ? 'AI 讲解已生成' : '本地讲解已生成', 'ok');
    } catch (err) {
      console.error(err);
      let msg = err && err.message ? err.message : '未知错误';
      if (/failed to fetch|networkerror|load failed|fetch/i.test(msg)) {
        msg = '网络请求失败：请检查 API 地址、Key、网络，以及该接口是否允许浏览器跨域；也可以清空 Key 使用本地讲解';
      }
      toast('生成失败：' + msg, 'error');
    } finally {
      delete state.busyExplain[id];
      render();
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
      formulasHTML(k.formulas) +
      pillHTML('memory', '💡 记忆', k.memory) + pillHTML('trap', '⚠ 易错', k.trap) +
    '</div>';
  }

  function renderExplanation(w) {
    const exp = w.explanation;
    const m = exp.moduleId && MODULE_MAP[exp.moduleId] ? MODULE_MAP[exp.moduleId] : null;
    const isAI = exp.source === 'ai';
    const srcBadge = isAI ? '<span class="badge badge--brand">AI 讲解</span>' : '<span class="badge badge--core">本地知识库讲解</span>';
    const modBadge = m ? '<span class="badge badge--must">' + esc(m.title) + '</span>' : '<span class="badge badge--muted">未匹配模块</span>';
    let body = '';

    if (isAI && exp.raw) {
      body = '<div class="ai-raw">' + renderMarkdown(exp.raw) + '</div>';
    } else if (isAI) {
      const pts = (exp.points || []).map(function (p) { return '<span class="badge badge--core">' + fmt(p) + '</span>'; }).join('');
      body += '<div class="explain-body">';
      if (pts) body += '<div><div class="explain-sub">考点定位</div><div class="detail-meta-row" style="margin-top:0">' + pts + '</div></div>';
      if (exp.errorAnalysis) body += '<div><div class="explain-sub">错因分析</div><div class="explain-paragraph">' + fmt(exp.errorAnalysis) + '</div></div>';
      if (exp.steps && exp.steps.length) body += '<div><div class="explain-sub">详细解答</div>' + stepsHTML(exp.steps) + '</div>';
      if (exp.answer) body += '<div class="answer-box"><b>答案：</b>' + fmt(exp.answer) + '</div>';
      if (exp.tips) body += pillHTML('trap', '⚠ 易错提醒', exp.tips);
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
      '<div class="explain-head"><h2>错题讲解与变式</h2>' + srcBadge + modBadge + '<span class="wrong-date" style="margin-left:auto">' + esc(fmtDate(exp.createdAt)) + '</span></div>' +
      body +
    '</div>';
  }

  /* ================= 设置 ================= */
  function viewSettings() {
    const s = state.settings;
    return '<div class="container container-page">' +
      '<div class="page-head"><div><div class="page-title">设置</div><div class="page-sub">AI 接口为可选项：不填也能用本地知识库讲解错题；填写后可用大模型分析题目并生成新变式。</div></div></div>' +
      '<div class="settings-grid">' +
        '<div class="box">' +
          '<div class="box-title">🤖 AI 讲解接口 <span class="badge ' + (hasAI() ? 'badge--green' : 'badge--muted') + '">' + (hasAI() ? '已配置' : '未配置 · 本地模式') + '</span></div>' +
          '<div class="box-desc">支持任何 OpenAI 兼容的 <code>/chat/completions</code> 接口。API Key 只保存在本机浏览器，不会发送到本站（本站没有服务器）。</div>' +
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
            '<div class="hint">提示：若直接双击 index.html 打开时 AI 调用失败，请改为运行“启动网站.bat”，用 http://localhost:8765 打开后再试（部分接口对本地文件来源有跨域限制）。</div>' +
          '</div>' +
        '</div>' +

        '<div class="box">' +
          '<div class="box-title">💾 数据管理</div>' +
          '<div class="box-desc">错题、进度保存在当前浏览器。清除浏览器数据会丢失，建议定期导出备份。</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn--ghost" data-action="export-data">导出备份（JSON）</button>' +
            '<button type="button" class="btn btn--ghost" data-action="import-data">导入备份</button>' +
            '<input type="file" id="import-file" accept="application/json,.json" hidden>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn--danger btn--sm" data-action="clear-progress">清空学习进度</button>' +
            '<button type="button" class="btn btn--danger btn--sm" data-action="clear-wrongs">清空错题本</button>' +
          '</div>' +
        '</div>' +

        '<div class="box">' +
          '<div class="box-title">📖 使用说明</div>' +
          '<div class="box-desc">' +
            '· 知识库覆盖 11 个模块：集合与逻辑、不等式、函数、指数对数、三角、向量复数、立体几何、解析几何、数列、导数、概率统计。<br>' +
            '· 每张知识卡可点“标记掌握”，进度自动保存。<br>' +
            '· 错题上传支持拍照/相册、最多 3 张图；OCR 文字识别需要联网且对公式识别有限，可以手动修改。<br>' +
            '· 不配置 AI 时：错题讲解用本地知识库匹配（知识卡 + 同类例题 + 变式题）；配置 AI 后可看图分析并现场生成新变式。<br>' +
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

  function exportData() {
    const payload = { app: 'mathpass', version: 1, exportedAt: new Date().toISOString(), progress: state.progress, wrongs: state.wrongs };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '数学通关备份-' + dateStamp() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast('备份文件已导出', 'ok');
  }

  async function importData(file) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data || !Array.isArray(data.wrongs)) throw new Error('文件格式不正确');
      if (!window.confirm('导入会覆盖当前错题本与学习进度，确定继续吗？')) return;
      state.progress = (data.progress && data.progress.kp) ? { kp: data.progress.kp } : { kp: {} };
      store.set('progress', state.progress);
      await WrongDB.clear();
      for (let i = 0; i < data.wrongs.length; i++) {
        const w = data.wrongs[i];
        if (w && w.id) await WrongDB.put(w);
      }
      state.wrongs = await WrongDB.getAll();
      sortWrongs();
      render();
      toast('导入成功，共 ' + data.wrongs.length + ' 道错题', 'ok');
    } catch (err) {
      toast('导入失败：' + (err && err.message ? err.message : '文件无法读取'), 'error');
    }
  }

  function clearProgress() {
    if (!window.confirm('确定清空所有“已掌握”标记吗？')) return;
    state.progress = { kp: {} };
    store.set('progress', state.progress);
    render();
    toast('学习进度已清空', 'ok');
  }

  async function clearWrongs() {
    if (!window.confirm('确定清空整个错题本吗？图片和讲解会一起删除，无法恢复。')) return;
    try { await WrongDB.clear(); } catch (e) { toast('清空失败', 'error'); return; }
    state.wrongs = [];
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
      case 'graph': return { name: 'graph' };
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
      case 'graph': active = 'graph'; content = viewGraph(); bind = bindGraph; break;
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
      case 'toggle-mastered': toggleMastered(el.getAttribute('data-id')); break;
      case 'delete-wrong': deleteWrong(el.getAttribute('data-id')); break;
      case 'save-settings': saveSettings(); break;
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
    if ('serviceWorker' in navigator && /^https?:/i.test(location.protocol)) {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* ignore */ });
    }
  }

  init();
})();
