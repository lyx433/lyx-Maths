/* 几何作图实验室：条件图形渲染、2D/3D 投影与交互（无外部依赖）。 */
(function () {
  'use strict';

  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  var ALLOWED_TYPES = {
    segment: 'segment',
    vector: 'vector',
    line: 'line',
    ray: 'ray',
    polygon: 'polygon',
    face: 'face',
    circle: 'circle',
    circlethrough: 'circle',
    circle3d: 'circle3d',
    angle: 'angle',
    arc: 'arc'
  };

  function finiteNum(v, fallback) {
    var n = typeof v === 'number' ? v : parseFloat(v);
    return isFinite(n) ? n : (fallback == null ? 0 : fallback);
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function cleanText(v, max) {
    var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    return s.slice(0, max || 200);
  }
  function safeColor(v, fallback) {
    var s = String(v == null ? '' : v).trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s)) return s;
    if (/^rgba?\([\d\s.,%+-]+\)$/i.test(s)) return s;
    if (/^[a-z]{3,20}$/i.test(s) && s.toLowerCase() !== 'none') return s;
    return fallback;
  }
  function addBounds(b, x, y) {
    if (!isFinite(x) || !isFinite(y)) return;
    if (x < b.minX) b.minX = x;
    if (x > b.maxX) b.maxX = x;
    if (y < b.minY) b.minY = y;
    if (y > b.maxY) b.maxY = y;
  }
  function niceStep(raw) {
    if (!isFinite(raw) || raw <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var n = raw / p;
    return p * (n < 1.5 ? 1 : (n < 3.5 ? 2 : (n < 7.5 ? 5 : 10)));
  }
  function styleInfo(obj, fallbackColor) {
    var style = String((obj && obj.style) || 'solid').toLowerCase();
    var color = safeColor(obj && obj.color, fallbackColor || '#174f5a');
    var width = finiteNum(obj && obj.width, 0);
    if (!width) width = style === 'thin' ? 1.25 : 2;
    width = clamp(width, 0.7, 6);
    var dash = [];
    if (style === 'dashed' || style === 'hidden') dash = [7, 5];
    else if (style === 'dotted') dash = [2, 5];
    else if (style === 'auxiliary') {
      dash = [6, 4];
      if (!obj || !obj.color) color = '#78858d';
      if (!obj || obj.width == null) width = 1.45;
    }
    return { color: color, width: width, dash: dash, style: style };
  }

  /* ================= 场景标准化 ================= */
  function normalizeSpec(raw, fallbackDimension) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var dimRaw = String(raw.dimension || raw.dim || '').toLowerCase();
    var dimension = dimRaw.indexOf('3') >= 0 ? '3d' : (dimRaw.indexOf('2') >= 0 ? '2d' : (fallbackDimension === '3d' ? '3d' : '2d'));
    var points = [];
    var pointMap = {};
    (Array.isArray(raw.points) ? raw.points : []).slice(0, 120).forEach(function (p, idx) {
      if (!p || typeof p !== 'object') return;
      var id = cleanText(p.id || p.name || ('P' + idx), 32);
      if (!id || pointMap[id]) return;
      var pt = {
        id: id,
        name: cleanText(p.name || p.label || id, 40),
        x: finiteNum(p.x, 0),
        y: finiteNum(p.y, 0),
        z: finiteNum(p.z, 0),
        kind: cleanText(p.kind || 'given', 20).toLowerCase(),
        showLabel: p.showLabel !== false && p.label !== false,
        labelPos: cleanText(p.labelPos || '', 20).toLowerCase()
      };
      points.push(pt);
      pointMap[id] = pt;
    });
    var objects = [];
    (Array.isArray(raw.objects) ? raw.objects : []).slice(0, 180).forEach(function (obj) {
      if (!obj || typeof obj !== 'object') return;
      var typeKey = cleanText(obj.type || '', 30).toLowerCase().replace(/[\s_-]/g, '');
      var type = ALLOWED_TYPES[typeKey];
      if (!type) return;
      var copy = {};
      Object.keys(obj).forEach(function (k) { copy[k] = obj[k]; });
      copy.type = type;
      ['from', 'to', 'through', 'center', 'label', 'style', 'color', 'fill', 'plane'].forEach(function (k) {
        if (typeof copy[k] === 'string') copy[k] = copy[k].slice(0, 120);
      });
      if (Array.isArray(copy.through)) copy.through = copy.through.slice(0, 2);
      if (Array.isArray(copy.points)) copy.points = copy.points.slice(0, 16);
      objects.push(copy);
    });
    return {
      dimension: dimension,
      title: cleanText(raw.title || raw.name || '几何图形', 100),
      given: (Array.isArray(raw.given) ? raw.given : []).slice(0, 12).map(function (x) { return cleanText(x, 180); }).filter(Boolean),
      notes: (Array.isArray(raw.notes) ? raw.notes : []).slice(0, 12).map(function (x) { return cleanText(x, 180); }).filter(Boolean),
      warnings: (Array.isArray(raw.warnings) ? raw.warnings : []).slice(0, 8).map(function (x) { return cleanText(x, 180); }).filter(Boolean),
      points: points,
      pointMap: pointMap,
      objects: objects
    };
  }

  /* ================= 内置示例 ================= */
  var PRESETS = [
    {
      name: '三角形中线',
      problem: '在 △ABC 中，D 是 BC 的中点，连接 AD。',
      spec: {
        dimension: '2d', title: '△ABC 与中线 AD',
        given: ['D 是边 BC 的中点', 'AD 为中线'],
        notes: ['图中 AD 用强调色标出。'],
        points: [
          { id: 'A', name: 'A', x: -3.1, y: -1.5 }, { id: 'B', name: 'B', x: 3.3, y: -1.5 },
          { id: 'C', name: 'C', x: 1.1, y: 3.4 }, { id: 'D', name: 'D', x: 2.2, y: 0.95, kind: 'derived' }
        ],
        objects: [
          { type: 'polygon', points: ['A', 'B', 'C'], fill: '#e7f3f5', opacity: 0.45 },
          { type: 'segment', from: 'A', to: 'D', color: '#dd6f36', width: 2.5, label: '中线 AD' }
        ]
      }
    },
    {
      name: '圆与切线',
      problem: '圆 O 的半径为 3，A 为圆上一点，过 A 作圆的切线 AT。',
      spec: {
        dimension: '2d', title: '圆 O 与切线 AT',
        given: ['OA = 3', 'AT 与圆 O 相切于点 A'],
        notes: ['切线半径定理：OA ⟂ AT。'],
        points: [
          { id: 'O', name: 'O', x: 0, y: 0 }, { id: 'A', name: 'A', x: 2.7, y: -0.75 },
          { id: 'T', name: 'T', x: 4.45, y: 2.2 }
        ],
        objects: [
          { type: 'circle', center: 'O', through: 'A', fill: '#eef8f9', opacity: 0.42 },
          { type: 'segment', from: 'O', to: 'A', color: '#dd6f36', label: 'r = 3' },
          { type: 'line', through: ['A', 'T'], label: '切线 AT' },
          { type: 'angle', points: ['O', 'A', 'T'], right: true }
        ]
      }
    },
    {
      name: '直角三角形高',
      problem: '在 △ABC 中，∠ACB = 90°，CD ⟂ AB，垂足为 D。',
      spec: {
        dimension: '2d', title: 'Rt△ABC 与斜边上的高 CD',
        given: ['∠ACB = 90°', 'CD ⟂ AB，D 为垂足'],
        notes: ['图中标出两个直角。'],
        points: [
          { id: 'A', name: 'A', x: -3, y: 0 }, { id: 'B', name: 'B', x: 3, y: 0 },
          { id: 'C', name: 'C', x: 0, y: 3 }, { id: 'D', name: 'D', x: 0, y: 0, kind: 'derived' }
        ],
        objects: [
          { type: 'polygon', points: ['A', 'B', 'C'], fill: '#e8f3f4', opacity: 0.4 },
          { type: 'segment', from: 'C', to: 'D', style: 'dashed', color: '#dd6f36', label: '高 CD' },
          { type: 'angle', points: ['A', 'C', 'B'], right: true },
          { type: 'angle', points: ['C', 'D', 'B'], right: true }
        ]
      }
    },
    {
      name: '正方体',
      problem: '正方体 ABCD-A₁B₁C₁D₁，棱长为 3，连接各顶点。',
      spec: {
        dimension: '3d', title: '正方体 ABCD-A₁B₁C₁D₁',
        given: ['正方体棱长为 3', 'ABCD 与 A₁B₁C₁D₁ 为相对的面'],
        notes: ['拖动图形可旋转观察；被遮挡的棱用虚线表示。'],
        points: cubePoints(3),
        objects: cubeObjects()
      }
    },
    {
      name: '正四棱锥',
      problem: '正四棱锥 P-ABCD 中，底面 ABCD 是正方形，PO ⟂ 底面，O 为底面中心。',
      spec: {
        dimension: '3d', title: '正四棱锥 P-ABCD',
        given: ['底面 ABCD 是正方形', 'PO ⟂ 平面 ABCD'],
        notes: ['PO 为高，OA、OB 等为底面中心到顶点的连线。'],
        points: [
          { id: 'A', name: 'A', x: -2.1, y: -2.1, z: 0 }, { id: 'B', name: 'B', x: 2.1, y: -2.1, z: 0 },
          { id: 'C', name: 'C', x: 2.1, y: 2.1, z: 0 }, { id: 'D', name: 'D', x: -2.1, y: 2.1, z: 0 },
          { id: 'O', name: 'O', x: 0, y: 0, z: 0, kind: 'derived' }, { id: 'P', name: 'P', x: 0, y: 0, z: 4.2 }
        ],
        objects: [
          { type: 'face', points: ['P', 'A', 'B'], fill: '#5fb3bf', opacity: 0.1 },
          { type: 'face', points: ['P', 'B', 'C'], fill: '#0f7888', opacity: 0.08 },
          { type: 'face', points: ['P', 'C', 'D'], fill: '#5fb3bf', opacity: 0.08 },
          { type: 'segment', from: 'A', to: 'B' }, { type: 'segment', from: 'B', to: 'C' },
          { type: 'segment', from: 'C', to: 'D', style: 'dashed' }, { type: 'segment', from: 'D', to: 'A', style: 'dashed' },
          { type: 'segment', from: 'P', to: 'A' }, { type: 'segment', from: 'P', to: 'B' },
          { type: 'segment', from: 'P', to: 'C' }, { type: 'segment', from: 'P', to: 'D' },
          { type: 'segment', from: 'P', to: 'O', style: 'auxiliary', label: '高 PO' },
          { type: 'segment', from: 'O', to: 'A', style: 'auxiliary' },
          { type: 'angle', points: ['P', 'O', 'A'], right: true }
        ]
      }
    },
    {
      name: '圆柱',
      problem: '圆柱 OO₁ 的底面半径为 2，高为 4。',
      spec: {
        dimension: '3d', title: '圆柱 OO₁',
        given: ['底面圆的半径为 2', '圆柱的高 OO₁ = 4'],
        notes: ['上、下底面用空间圆表示；拖动可旋转观察。'],
        points: [
          { id: 'O', name: 'O', x: 0, y: 0, z: 0 }, { id: 'O1', name: 'O₁', x: 0, y: 0, z: 4 },
          { id: 'L', name: 'L', x: -2, y: 0, z: 0, showLabel: false }, { id: 'L1', name: 'L₁', x: -2, y: 0, z: 4, showLabel: false },
          { id: 'R', name: 'R', x: 2, y: 0, z: 0, showLabel: false }, { id: 'R1', name: 'R₁', x: 2, y: 0, z: 4, showLabel: false }
        ],
        objects: [
          { type: 'circle3d', center: 'O1', plane: 'xy', radius: 2, fill: '#dff1f3', opacity: 0.28 },
          { type: 'circle3d', center: 'O', plane: 'xy', radius: 2, style: 'auto' },
          { type: 'segment', from: 'L', to: 'L1' }, { type: 'segment', from: 'R', to: 'R1' },
          { type: 'segment', from: 'O', to: 'O1', style: 'auxiliary', label: '高' }
        ]
      }
    },
    {
      name: '圆锥',
      problem: '圆锥 PO 的底面半径为 2，高 PO = 4。',
      spec: {
        dimension: '3d', title: '圆锥 PO',
        given: ['底面圆的半径为 2', '高 PO = 4'],
        notes: ['PA、PB 为两条母线，虚线表示底面中被遮挡的部分。'],
        points: [
          { id: 'O', name: 'O', x: 0, y: 0, z: 0 }, { id: 'P', name: 'P', x: 0, y: 0, z: 4 },
          { id: 'L', name: 'A', x: -2, y: 0, z: 0 }, { id: 'R', name: 'B', x: 2, y: 0, z: 0 }
        ],
        objects: [
          { type: 'circle3d', center: 'O', plane: 'xy', radius: 2, style: 'auto' },
          { type: 'segment', from: 'P', to: 'L' }, { type: 'segment', from: 'P', to: 'R' },
          { type: 'segment', from: 'P', to: 'O', style: 'auxiliary', label: '高' }
        ]
      }
    }
  ];

  function cubePoints(s) {
    return [
      { id: 'A', name: 'A', x: 0, y: 0, z: 0 }, { id: 'B', name: 'B', x: s, y: 0, z: 0 },
      { id: 'C', name: 'C', x: s, y: s, z: 0 }, { id: 'D', name: 'D', x: 0, y: s, z: 0 },
      { id: 'A1', name: 'A₁', x: 0, y: 0, z: s }, { id: 'B1', name: 'B₁', x: s, y: 0, z: s },
      { id: 'C1', name: 'C₁', x: s, y: s, z: s }, { id: 'D1', name: 'D₁', x: 0, y: s, z: s }
    ];
  }
  function cubeObjects() {
    return [
      { type: 'face', points: ['A', 'B', 'C', 'D'], fill: '#8ccbd3', opacity: 0.09 },
      { type: 'face', points: ['A', 'B', 'B1', 'A1'], fill: '#0f7888', opacity: 0.06 },
      { type: 'face', points: ['B', 'C', 'C1', 'B1'], fill: '#4aa5b2', opacity: 0.08 },
      { type: 'segment', from: 'A', to: 'B' }, { type: 'segment', from: 'B', to: 'C' },
      { type: 'segment', from: 'C', to: 'D' }, { type: 'segment', from: 'D', to: 'A', style: 'dashed' },
      { type: 'segment', from: 'A1', to: 'B1' }, { type: 'segment', from: 'B1', to: 'C1' },
      { type: 'segment', from: 'C1', to: 'D1' }, { type: 'segment', from: 'D1', to: 'A1' },
      { type: 'segment', from: 'A', to: 'A1' }, { type: 'segment', from: 'B', to: 'B1' },
      { type: 'segment', from: 'C', to: 'C1' }, { type: 'segment', from: 'D', to: 'D1', style: 'dashed' }
    ];
  }

  /* ================= 2D 渲染 ================= */
  function drawLabel(ctx, text, x, y, color, align, baseline) {
    text = String(text || '');
    if (!text) return;
    ctx.save();
    ctx.font = '700 14px ' + FONT;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = baseline || 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.94)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color || '#1c2a32';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawRoundedLabel(ctx, text, x, y, color) {
    text = String(text || '');
    if (!text) return;
    ctx.save();
    ctx.font = '650 12px ' + FONT;
    var w = ctx.measureText(text).width + 12;
    var h = 22;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = 'rgba(205,209,206,0.9)';
    ctx.lineWidth = 1;
    roundRect(ctx, x - w / 2, y - h / 2, w, h, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color || '#174f5a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.4);
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function arrowHead(ctx, a, b, color, size) {
    var ang = Math.atan2(b.y - a.y, b.x - a.x);
    size = size || 8;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - size * Math.cos(ang - 0.42), b.y - size * Math.sin(ang - 0.42));
    ctx.lineTo(b.x - size * Math.cos(ang + 0.42), b.y - size * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function clipLineParam(a, b, w, h, lo, hi) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var t0 = lo, t1 = hi;
    function edge(p, q) {
      if (Math.abs(p) < 1e-9) return q >= 0;
      var r = q / p;
      if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
      else { if (r < t0) return false; if (r < t1) t1 = r; }
      return true;
    }
    if (!edge(-dx, a.x) || !edge(dx, w - a.x) || !edge(-dy, a.y) || !edge(dy, h - a.y)) return null;
    return { t0: t0, t1: t1 };
  }

  function draw2D(ctx, scene, w, h, view) {
    var bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    scene.points.forEach(function (p) { addBounds(bounds, p.x, p.y); });
    function getPt(id) {
      if (Array.isArray(id) && id.length >= 2) return { x: finiteNum(id[0]), y: finiteNum(id[1]) };
      return scene.pointMap[id] || null;
    }
    function circleRadius(o) {
      var r = finiteNum(o.radius, NaN);
      if (isFinite(r) && r > 0) return r;
      var c = getPt(o.center), p = getPt(o.through);
      if (c && p) return Math.hypot(p.x - c.x, p.y - c.y);
      return 0;
    }
    scene.objects.forEach(function (o) {
      if (o.type !== 'circle') return;
      var c = getPt(o.center), r = circleRadius(o);
      if (c && r > 0) {
        addBounds(bounds, c.x - r, c.y - r);
        addBounds(bounds, c.x + r, c.y + r);
      }
    });
    if (!isFinite(bounds.minX)) bounds = { minX: -5, maxX: 5, minY: -4, maxY: 4 };
    var rangeX = Math.max(2, bounds.maxX - bounds.minX);
    var rangeY = Math.max(2, bounds.maxY - bounds.minY);
    var midX = (bounds.minX + bounds.maxX) / 2;
    var midY = (bounds.minY + bounds.maxY) / 2;
    var scale = Math.min((w - 94) / rangeX, (h - 94) / rangeY);
    scale = Math.max(12, scale);
    var currentScale = scale * view.zoom;
    function toScreen(p) {
      return {
        x: w / 2 + (p.x - midX) * currentScale + view.panX,
        y: h / 2 - (p.y - midY) * currentScale + view.panY
      };
    }
    function fromScreen(x, y) {
      return {
        x: (x - w / 2 - view.panX) / currentScale + midX,
        y: -(y - h / 2 - view.panY) / currentScale + midY
      };
    }

    if (view.grid) {
      var step = niceStep(68 / currentScale);
      var corners = [fromScreen(0, 0), fromScreen(w, 0), fromScreen(w, h), fromScreen(0, h)];
      var minX = Math.min(corners[0].x, corners[2].x), maxX = Math.max(corners[0].x, corners[2].x);
      var minY = Math.min(corners[0].y, corners[2].y), maxY = Math.max(corners[0].y, corners[2].y);
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#eef0ed';
      var count = 0;
      for (var gx = Math.ceil(minX / step) * step; gx <= maxX && count < 220; gx += step, count++) {
        var sx = toScreen({ x: gx, y: 0 }).x;
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, h); ctx.stroke();
      }
      count = 0;
      for (var gy = Math.ceil(minY / step) * step; gy <= maxY && count < 220; gy += step, count++) {
        var sy = toScreen({ x: 0, y: gy }).y;
        ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(w, sy); ctx.stroke();
      }
      if (minX <= 0 && maxX >= 0) {
        var ax = toScreen({ x: 0, y: 0 }).x;
        ctx.strokeStyle = '#cfd8d9'; ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(ax, h); ctx.stroke();
      }
      if (minY <= 0 && maxY >= 0) {
        var ay = toScreen({ x: 0, y: 0 }).y;
        ctx.strokeStyle = '#cfd8d9'; ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(0, ay); ctx.lineTo(w, ay); ctx.stroke();
      }
      ctx.restore();
    }

    function tracePolyline(points, close, fill, opacity, strokeInfo) {
      if (points.length < 2) return;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (var i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      if (close) ctx.closePath();
      if (fill) {
        ctx.globalAlpha = clamp(opacity == null ? 0.14 : opacity, 0, 1);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (strokeInfo) {
        ctx.strokeStyle = strokeInfo.color;
        ctx.lineWidth = strokeInfo.width;
        ctx.setLineDash(strokeInfo.dash);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }

    /* 面与圆填充 */
    scene.objects.forEach(function (o) {
      if (o.type === 'polygon' || o.type === 'face') {
        var pts = (o.points || []).map(getPt).filter(Boolean).map(toScreen);
        var fill = safeColor(o.fill, '#8fc8cf');
        tracePolyline(pts, true, fill, o.opacity == null ? 0.13 : o.opacity, null);
      } else if (o.type === 'circle') {
        var c = getPt(o.center), r = circleRadius(o);
        if (!c || r <= 0) return;
        var sc = toScreen(c);
        if (o.fill || o.opacity) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, r * currentScale, 0, Math.PI * 2);
          ctx.globalAlpha = clamp(o.opacity == null ? 0.12 : o.opacity, 0, 1);
          ctx.fillStyle = safeColor(o.fill, '#8fc8cf');
          ctx.fill();
          ctx.restore();
        }
      }
    });

    /* 线、圆、弧 */
    scene.objects.forEach(function (o) {
      var si = styleInfo(o, '#174f5a');
      if (o.type === 'polygon' || o.type === 'face') {
        var pts = (o.points || []).map(getPt).filter(Boolean).map(toScreen);
        tracePolyline(pts, true, null, 0, si);
      } else if (o.type === 'circle') {
        var c = getPt(o.center), r = circleRadius(o);
        if (!c || r <= 0) return;
        var sc = toScreen(c);
        ctx.save();
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, r * currentScale, 0, Math.PI * 2);
        ctx.strokeStyle = si.color;
        ctx.lineWidth = si.width;
        ctx.setLineDash(si.dash);
        ctx.stroke();
        ctx.restore();
        if (o.label) drawRoundedLabel(ctx, o.label, sc.x, sc.y - r * currentScale - 12, si.color);
      } else if (o.type === 'segment' || o.type === 'vector') {
        var a = getPt(o.from), b = getPt(o.to);
        if (!a || !b) return;
        var sa = toScreen(a), sb = toScreen(b);
        ctx.save();
        ctx.beginPath(); ctx.moveTo(sa.x, sa.y); ctx.lineTo(sb.x, sb.y);
        ctx.strokeStyle = si.color; ctx.lineWidth = si.width; ctx.setLineDash(si.dash);
        ctx.lineCap = 'round'; ctx.stroke();
        ctx.restore();
        if (o.type === 'vector') arrowHead(ctx, sa, sb, si.color, 9);
        if (o.label) drawRoundedLabel(ctx, o.label, (sa.x + sb.x) / 2, (sa.y + sb.y) / 2, si.color);
      } else if (o.type === 'line' || o.type === 'ray') {
        var arr = Array.isArray(o.through) ? o.through : [o.from, o.to];
        var a1 = getPt(arr[0]), b1 = getPt(arr[1]);
        if (!a1 || !b1) return;
        var s1 = toScreen(a1), s2 = toScreen(b1);
        var dx = s2.x - s1.x, dy = s2.y - s1.y;
        if (Math.abs(dx) + Math.abs(dy) < 0.5) return;
        var far = (w + h) * 3;
        var end, start;
        if (o.type === 'ray') {
          start = s1;
          var len = Math.hypot(dx, dy);
          end = { x: s1.x + dx / len * far, y: s1.y + dy / len * far };
        } else {
          start = { x: s1.x - dx / Math.hypot(dx, dy) * far, y: s1.y - dy / Math.hypot(dx, dy) * far };
          end = { x: s1.x + dx / Math.hypot(dx, dy) * far, y: s1.y + dy / Math.hypot(dx, dy) * far };
        }
        var clip = clipLineParam(start, end, w, h, 0, 1);
        if (!clip) return;
        var p0 = { x: start.x + (end.x - start.x) * clip.t0, y: start.y + (end.y - start.y) * clip.t0 };
        var p1 = { x: start.x + (end.x - start.x) * clip.t1, y: start.y + (end.y - start.y) * clip.t1 };
        ctx.save();
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = si.color; ctx.lineWidth = si.width; ctx.setLineDash(si.dash);
        ctx.stroke();
        ctx.restore();
        if (o.type === 'ray') arrowHead(ctx, s1, s2, si.color, 9);
        if (o.label) {
          var lx = clamp((s1.x + s2.x) / 2, 70, w - 70);
          var ly = clamp((s1.y + s2.y) / 2 - 14, 20, h - 20);
          drawRoundedLabel(ctx, o.label, lx, ly, si.color);
        }
      } else if (o.type === 'arc') {
        var ac = getPt(o.center), ar = circleRadius(o);
        if (!ac || ar <= 0) return;
        var asc = toScreen(ac);
        var angles = Array.isArray(o.angles) && o.angles.length >= 2 ? o.angles : [0, 180];
        ctx.save();
        ctx.beginPath();
        ctx.arc(asc.x, asc.y, ar * currentScale, -finiteNum(angles[0]) * Math.PI / 180, -finiteNum(angles[1]) * Math.PI / 180, true);
        ctx.strokeStyle = si.color; ctx.lineWidth = si.width; ctx.setLineDash(si.dash);
        ctx.stroke();
        ctx.restore();
      }
    });

    /* 角度标记 */
    scene.objects.forEach(function (o) {
      if (o.type !== 'angle' || !Array.isArray(o.points) || o.points.length < 3) return;
      var A = getPt(o.points[0]), B = getPt(o.points[1]), C = getPt(o.points[2]);
      if (!A || !B || !C) return;
      var sb = toScreen(B), sa = toScreen(A), sc = toScreen(C);
      var ux = sa.x - sb.x, uy = sa.y - sb.y, vx = sc.x - sb.x, vy = sc.y - sb.y;
      var lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
      if (lu < 1 || lv < 1) return;
      ux /= lu; uy /= lu; vx /= lv; vy /= lv;
      var dot = clamp(ux * vx + uy * vy, -1, 1);
      var angle = Math.acos(dot);
      var right = o.right === true || Math.abs(angle - Math.PI / 2) < 0.025 || /90/.test(String(o.value || ''));
      var si = styleInfo(o, '#dd6f36');
      ctx.save();
      ctx.strokeStyle = si.color;
      ctx.lineWidth = 1.65;
      if (right) {
        var s = 15;
        var p1 = { x: sb.x + ux * s, y: sb.y + uy * s };
        var p2 = { x: sb.x + vx * s, y: sb.y + vy * s };
        var p3 = { x: p1.x + vx * s, y: p1.y + vy * s };
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      } else {
        var r = 27;
        var a1 = Math.atan2(uy, ux), a2 = Math.atan2(vy, vx);
        var diff = a2 - a1;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ctx.beginPath();
        ctx.arc(sb.x, sb.y, r, a1, a1 + diff, diff < 0);
        ctx.stroke();
        var mid = a1 + diff / 2;
        var txt = o.value != null && String(o.value) !== '' ? String(o.value) : Math.round(angle * 180 / Math.PI) + '°';
        drawLabel(ctx, txt, sb.x + Math.cos(mid) * (r + 18), sb.y + Math.sin(mid) * (r + 18), si.color);
      }
      ctx.restore();
    });

    /* 点与标签 */
    scene.points.forEach(function (p) {
      if (p.hidden === true) return;
      var sp = toScreen(p);
      if (sp.x < -30 || sp.y < -30 || sp.x > w + 30 || sp.y > h + 30) return;
      var color = p.kind === 'auxiliary' ? '#7a8790' : (p.kind === 'derived' ? '#dd6f36' : '#0f5c6b');
      ctx.save();
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, p.kind === 'auxiliary' ? 3.2 : 4.1, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.restore();
      if (view.labels && p.showLabel !== false) {
        var dx = 11, dy = -12;
        if (p.labelPos.indexOf('left') >= 0) dx = -11;
        if (p.labelPos.indexOf('bottom') >= 0) dy = 14;
        if (p.labelPos.indexOf('top') >= 0) dy = -14;
        drawLabel(ctx, p.name, sp.x + dx, sp.y + dy, color, p.labelPos.indexOf('left') >= 0 ? 'right' : (p.labelPos.indexOf('right') >= 0 ? 'left' : 'center'));
      }
    });
  }

  /* ================= 3D 渲染 ================= */
  function vecNorm(a) {
    var l = Math.hypot(a[0], a[1], a[2]);
    return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 1];
  }
  function vecCross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function vecDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  function draw3D(ctx, scene, w, h, view) {
    function getPt(id) {
      if (Array.isArray(id) && id.length >= 3) return { x: finiteNum(id[0]), y: finiteNum(id[1]), z: finiteNum(id[2]) };
      var p = scene.pointMap[id];
      return p ? { x: p.x, y: p.y, z: p.z } : null;
    }
    function projectRaw(p) {
      var cy = Math.cos(view.yaw), sy = Math.sin(view.yaw);
      var cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
      var X = p.x * cy - p.y * sy;
      var Y = p.x * sy + p.y * cy;
      return { x: X, y: -(p.z * cp + Y * sp), depth: -Y * cp + p.z * sp };
    }
    function circle3DPoints(o) {
      var c = getPt(o.center);
      if (!c) return [];
      var r = finiteNum(o.radius, NaN);
      if (!isFinite(r) || r <= 0) {
        var tp = getPt(o.through);
        if (tp) r = Math.hypot(tp.x - c.x, tp.y - c.y, tp.z - c.z);
      }
      if (!isFinite(r) || r <= 0) return [];
      var n = [0, 0, 1];
      var plane = cleanText(o.plane || o.normal || '', 30).toLowerCase();
      if (Array.isArray(o.normal) && o.normal.length >= 3) n = [finiteNum(o.normal[0]), finiteNum(o.normal[1]), finiteNum(o.normal[2])];
      else if (plane === 'xz') n = [0, 1, 0];
      else if (plane === 'yz') n = [1, 0, 0];
      n = vecNorm(n);
      var helper = Math.abs(n[2]) < 0.88 ? [0, 0, 1] : [1, 0, 0];
      var u = vecNorm(vecCross(n, helper));
      var v = vecNorm(vecCross(n, u));
      var segs = clamp(Math.round(finiteNum(o.segments, 72)), 24, 120);
      var arr = [];
      for (var i = 0; i < segs; i++) {
        var ang = Math.PI * 2 * i / segs;
        var ca = Math.cos(ang) * r, sa = Math.sin(ang) * r;
        arr.push({
          x: c.x + ca * u[0] + sa * v[0],
          y: c.y + ca * u[1] + sa * v[1],
          z: c.z + ca * u[2] + sa * v[2]
        });
      }
      return arr;
    }

    var rawBounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    scene.points.forEach(function (p) {
      var q = projectRaw(p);
      addBounds(rawBounds, q.x, q.y);
    });
    scene.objects.forEach(function (o) {
      if (o.type !== 'circle3d') return;
      circle3DPoints(o).forEach(function (p) { var q = projectRaw(p); addBounds(rawBounds, q.x, q.y); });
    });
    if (!isFinite(rawBounds.minX)) rawBounds = { minX: -2, maxX: 2, minY: -2, maxY: 2 };
    var rangeX = Math.max(1, rawBounds.maxX - rawBounds.minX);
    var rangeY = Math.max(1, rawBounds.maxY - rawBounds.minY);
    var midX = (rawBounds.minX + rawBounds.maxX) / 2;
    var midY = (rawBounds.minY + rawBounds.maxY) / 2;
    var scale = Math.max(12, Math.min((w - 108) / rangeX, (h - 108) / rangeY));
    var currentScale = scale * view.zoom;
    function project(p) {
      var q = projectRaw(p);
      return {
        x: w / 2 + (q.x - midX) * currentScale + view.panX,
        y: h / 2 + (q.y - midY) * currentScale + view.panY,
        depth: q.depth
      };
    }

    /* 地面参考网格 */
    if (view.grid) {
      var minZ = Infinity, maxZ = -Infinity, minPX = Infinity, maxPX = -Infinity, minPY = Infinity, maxPY = -Infinity;
      scene.points.forEach(function (p) {
        minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
        minPX = Math.min(minPX, p.x); maxPX = Math.max(maxPX, p.x);
        minPY = Math.min(minPY, p.y); maxPY = Math.max(maxPY, p.y);
      });
      if (isFinite(minZ)) {
        var rangeP = Math.max(4, maxPX - minPX, maxPY - minPY);
        var cx0 = (minPX + maxPX) / 2, cy0 = (minPY + maxPY) / 2;
        var half = rangeP * 0.9 + 1.2;
        var divisions = 8;
        var floorZ = minZ - 0.2;
        ctx.save();
        ctx.strokeStyle = '#e8ece9';
        ctx.lineWidth = 1;
        for (var gi = 0; gi <= divisions; gi++) {
          var t = gi / divisions;
          var x0 = cx0 - half + t * half * 2, y0 = cy0 - half + t * half * 2;
          var g1 = project({ x: x0, y: cy0 - half, z: floorZ }), g2 = project({ x: x0, y: cy0 + half, z: floorZ });
          ctx.beginPath(); ctx.moveTo(g1.x, g1.y); ctx.lineTo(g2.x, g2.y); ctx.stroke();
          var h1 = project({ x: cx0 - half, y: y0, z: floorZ }), h2 = project({ x: cx0 + half, y: y0, z: floorZ });
          ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); ctx.stroke();
        }
        ctx.restore();
      }
    }

    function polygonsOf(o) {
      if (o.type === 'circle3d') return circle3DPoints(o).map(project);
      if (!Array.isArray(o.points)) return [];
      return o.points.map(getPt).filter(Boolean).map(project);
    }

    /* 按深度先画面 */
    var fills = [];
    scene.objects.forEach(function (o, idx) {
      if (o.type !== 'face' && o.type !== 'polygon' && o.type !== 'circle3d') return;
      var pts = polygonsOf(o);
      if (pts.length < 3) return;
      var fill = safeColor(o.fill, o.type === 'face' || o.type === 'polygon' ? '#8fc8cf' : '');
      if (!fill) return;
      var depth = 0;
      pts.forEach(function (p) { depth += p.depth; });
      depth /= pts.length;
      fills.push({ o: o, pts: pts, fill: fill, depth: depth, idx: idx });
    });
    fills.sort(function (a, b) { return a.depth - b.depth || a.idx - b.idx; });
    fills.forEach(function (item) {
      var o = item.o, pts = item.pts;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.globalAlpha = clamp(o.opacity == null ? 0.12 : o.opacity, 0, 1);
      ctx.fillStyle = item.fill;
      ctx.fill();
      if (o.type !== 'face' && o.stroke !== false && o.fillOnly !== true) {
        ctx.globalAlpha = 1;
        var si = styleInfo(o, '#174f5a');
        ctx.strokeStyle = si.color;
        ctx.lineWidth = si.width;
        ctx.setLineDash(si.dash);
        ctx.stroke();
      }
      ctx.restore();
    });

    /* 棱、曲线与辅助线 */
    scene.objects.forEach(function (o) {
      var si = styleInfo(o, '#174f5a');
      if (o.type === 'face' && o.outline === true) {
        var fpts = polygonsOf(o);
        if (fpts.length >= 3) {
          ctx.save(); ctx.beginPath(); ctx.moveTo(fpts[0].x, fpts[0].y);
          for (var fi = 1; fi < fpts.length; fi++) ctx.lineTo(fpts[fi].x, fpts[fi].y);
          ctx.closePath(); ctx.strokeStyle = si.color; ctx.lineWidth = si.width; ctx.setLineDash(si.dash); ctx.stroke(); ctx.restore();
        }
      } else if (o.type === 'circle3d') {
        var cpts = polygonsOf(o);
        if (cpts.length >= 3) {
          if (String(o.style || '').toLowerCase() === 'auto') {
            var cc = getPt(o.center);
            var centerDepth = cc ? project(cc).depth : 0;
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = si.width;
            function strokeCircleRuns(visibleRun) {
              var started = false;
              ctx.beginPath();
              for (var ei = 0; ei < cpts.length; ei++) {
                var ep0 = cpts[ei], ep1 = cpts[(ei + 1) % cpts.length];
                var edgeVisible = ((ep0.depth + ep1.depth) / 2 - centerDepth) >= -0.015;
                if (edgeVisible === visibleRun) {
                  if (!started) { ctx.moveTo(ep0.x, ep0.y); started = true; }
                  ctx.lineTo(ep1.x, ep1.y);
                } else {
                  started = false;
                }
              }
              ctx.strokeStyle = visibleRun ? si.color : '#667b82';
              ctx.setLineDash(visibleRun ? [] : [7, 5]);
              ctx.stroke();
            }
            strokeCircleRuns(false);
            strokeCircleRuns(true);
            ctx.restore();
          } else {
            ctx.save(); ctx.beginPath(); ctx.moveTo(cpts[0].x, cpts[0].y);
            for (var ci = 1; ci < cpts.length; ci++) ctx.lineTo(cpts[ci].x, cpts[ci].y);
            ctx.closePath(); ctx.strokeStyle = si.color; ctx.lineWidth = si.width; ctx.setLineDash(si.dash); ctx.stroke(); ctx.restore();
          }
        }
      } else if (o.type === 'segment' || o.type === 'vector') {
        var a = getPt(o.from), b = getPt(o.to);
        if (!a || !b) return;
        var sa = project(a), sb = project(b);
        ctx.save();
        ctx.beginPath(); ctx.moveTo(sa.x, sa.y); ctx.lineTo(sb.x, sb.y);
        ctx.strokeStyle = si.color; ctx.lineWidth = si.width; ctx.setLineDash(si.dash);
        ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
        if (o.type === 'vector') arrowHead(ctx, sa, sb, si.color, 9);
        if (o.label) drawRoundedLabel(ctx, o.label, (sa.x + sb.x) / 2, (sa.y + sb.y) / 2, si.color);
      } else if (o.type === 'line' || o.type === 'ray') {
        var through = Array.isArray(o.through) ? o.through : [o.from, o.to];
        var a1 = getPt(through[0]), b1 = getPt(through[1]);
        if (!a1 || !b1) return;
        var p1 = project(a1), p2 = project(b1);
        ctx.save();
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = si.color; ctx.lineWidth = si.width; ctx.setLineDash(si.dash); ctx.stroke(); ctx.restore();
      }
    });

    /* 3D 直角标记 */
    scene.objects.forEach(function (o) {
      if (o.type !== 'angle' || !Array.isArray(o.points) || o.points.length < 3) return;
      var A = getPt(o.points[0]), B = getPt(o.points[1]), C = getPt(o.points[2]);
      if (!A || !B || !C) return;
      var sb = project(B), sa = project(A), sc = project(C);
      var ux = sa.x - sb.x, uy = sa.y - sb.y, vx = sc.x - sb.x, vy = sc.y - sb.y;
      var lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
      if (lu < 1 || lv < 1) return;
      ux /= lu; uy /= lu; vx /= lv; vy /= lv;
      var si = styleInfo(o, '#dd6f36');
      var s = 13;
      var q1 = { x: sb.x + ux * s, y: sb.y + uy * s };
      var q2 = { x: sb.x + vx * s, y: sb.y + vy * s };
      var q3 = { x: q1.x + vx * s, y: q1.y + vy * s };
      ctx.save(); ctx.strokeStyle = si.color; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q3.x, q3.y); ctx.lineTo(q2.x, q2.y); ctx.stroke(); ctx.restore();
      if (o.value) drawLabel(ctx, String(o.value), sb.x + (ux + vx) * 24, sb.y + (uy + vy) * 24, si.color);
    });

    /* 点与标签 */
    scene.points.forEach(function (p) {
      if (p.hidden === true) return;
      var sp = project(p);
      if (sp.x < -30 || sp.y < -30 || sp.x > w + 30 || sp.y > h + 30) return;
      var color = p.kind === 'auxiliary' ? '#7a8790' : (p.kind === 'derived' ? '#dd6f36' : '#0f5c6b');
      ctx.save();
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, p.kind === 'auxiliary' ? 3.1 : 4, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.7; ctx.stroke();
      ctx.restore();
      if (view.labels && p.showLabel !== false) {
        var dx = 11, dy = -12;
        if (p.labelPos.indexOf('left') >= 0) dx = -11;
        if (p.labelPos.indexOf('bottom') >= 0) dy = 14;
        if (p.labelPos.indexOf('top') >= 0) dy = -14;
        drawLabel(ctx, p.name, sp.x + dx, sp.y + dy, color, p.labelPos.indexOf('left') >= 0 ? 'right' : (p.labelPos.indexOf('right') >= 0 ? 'left' : 'center'));
      }
    });
  }

  /* ================= 画布挂载与交互 ================= */
  function mount(root, initialSpec) {
    if (!root) return { setScene: function () {}, destroy: function () {} };
    var wrap = root.querySelector('#geo-wrap');
    var canvas = root.querySelector('#geo-canvas');
    if (!wrap || !canvas) return { setScene: function () {}, destroy: function () {} };
    var ctx = canvas.getContext('2d');
    var scene = null;
    var destroyed = false;
    var resizeObs = null;
    var view = {
      dimension: '2d', zoom: 1, panX: 0, panY: 0,
      yaw: -0.62, pitch: 0.36, grid: true, labels: true
    };
    var pointers = {};
    var lastSingle = null;
    var lastPinchDist = 0;
    var cssW = 0, cssH = 0;

    function resetView() {
      view.zoom = 1; view.panX = 0; view.panY = 0;
      view.yaw = -0.62; view.pitch = 0.36;
      draw();
    }

    function syncControls() {
      var gridBtn = root.querySelector('[data-geo-control="grid"]');
      var labelsBtn = root.querySelector('[data-geo-control="labels"]');
      if (gridBtn) gridBtn.classList.toggle('is-active', view.grid);
      if (labelsBtn) labelsBtn.classList.toggle('is-active', view.labels);
      var only3d = root.querySelectorAll('[data-geo-only="3d"]');
      Array.prototype.forEach.call(only3d, function (el) { el.hidden = view.dimension !== '3d'; });
      var only2d = root.querySelectorAll('[data-geo-only="2d"]');
      Array.prototype.forEach.call(only2d, function (el) { el.hidden = view.dimension !== '2d'; });
      var tip = root.querySelector('#geo-interaction-tip');
      if (tip) tip.textContent = view.dimension === '3d'
        ? '拖动旋转 · 滚轮/双指缩放 · 双击复位'
        : '拖动平移 · 滚轮/双指缩放 · 双击复位';
      var dimBadge = root.querySelector('#geo-dimension-badge');
      if (dimBadge) dimBadge.textContent = view.dimension === '3d' ? '立体几何 · 3D' : '平面几何 · 2D';
      var titleEl = root.querySelector('#geo-canvas-title');
      if (titleEl && scene) titleEl.textContent = scene.title || '几何图形';
    }

    function resizeCanvas() {
      if (destroyed) return;
      var rect = wrap.getBoundingClientRect();
      cssW = Math.max(240, Math.round(rect.width));
      cssH = Math.max(280, Math.round(rect.height));
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      var pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw; canvas.height = ph;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function draw() {
      if (destroyed) return;
      if (!cssW || !cssH) resizeCanvas();
      if (!cssW || !cssH) return;
      ctx.save();
      ctx.setTransform(canvas.width / cssW, 0, 0, canvas.height / cssH, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cssW, cssH);
      if (scene) {
        if (view.dimension === '3d') draw3D(ctx, scene, cssW, cssH, view);
        else draw2D(ctx, scene, cssW, cssH, view);
      }
      ctx.restore();
    }

    function setScene(spec) {
      scene = normalizeSpec(spec, '2d');
      view.dimension = scene.dimension;
      view.zoom = 1; view.panX = 0; view.panY = 0;
      view.yaw = -0.62; view.pitch = 0.36;
      syncControls();
      resizeCanvas();
      return scene;
    }

    function pointerPos(e) {
      var r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function pointerCount() { return Object.keys(pointers).length; }
    function pinchDistance() {
      var keys = Object.keys(pointers);
      if (keys.length < 2) return 0;
      var a = pointers[keys[0]], b = pointers[keys[1]];
      return Math.hypot(a.x - b.x, a.y - b.y);
    }

    function onPointerDown(e) {
      if (e.button != null && e.button !== 0) return;
      pointers[e.pointerId] = pointerPos(e);
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (pointerCount() === 1) {
        lastSingle = pointers[e.pointerId];
        lastPinchDist = 0;
      } else {
        lastPinchDist = pinchDistance();
        lastSingle = null;
      }
    }
    function onPointerMove(e) {
      if (!pointers[e.pointerId]) return;
      var pos = pointerPos(e);
      pointers[e.pointerId] = pos;
      if (pointerCount() >= 2) {
        var dist = pinchDistance();
        if (lastPinchDist > 0 && dist > 0) {
          view.zoom = clamp(view.zoom * (dist / lastPinchDist), 0.25, 6);
        }
        lastPinchDist = dist;
        draw();
        return;
      }
      if (lastSingle) {
        var dx = pos.x - lastSingle.x, dy = pos.y - lastSingle.y;
        if (view.dimension === '3d') {
          view.yaw += dx * 0.0085;
          view.pitch = clamp(view.pitch + dy * 0.0085, -1.15, 1.15);
        } else {
          view.panX += dx; view.panY += dy;
        }
        draw();
      }
      lastSingle = pos;
    }
    function onPointerUp(e) {
      delete pointers[e.pointerId];
      var keys = Object.keys(pointers);
      if (keys.length === 1) lastSingle = pointers[keys[0]];
      else if (!keys.length) lastSingle = null;
      lastPinchDist = 0;
    }
    function onWheel(e) {
      e.preventDefault();
      var factor = Math.exp(-e.deltaY * 0.0014);
      view.zoom = clamp(view.zoom * factor, 0.25, 6);
      draw();
    }
    function onDoubleClick() { resetView(); }

    function exportPNG() {
      var a = document.createElement('a');
      var d = new Date();
      var stamp = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + ('0' + d.getHours()).slice(-2) + ('0' + d.getMinutes()).slice(-2);
      a.download = '几何图形-' + stamp + '.png';
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (!blob) return;
          var url = URL.createObjectURL(blob);
          a.href = url;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
        }, 'image/png');
      } else {
        a.href = canvas.toDataURL('image/png');
        a.click();
      }
    }

    function onClick(e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-geo-control]') : null;
      if (!btn) return;
      var action = btn.getAttribute('data-geo-control');
      if (action === 'reset') resetView();
      else if (action === 'grid') { view.grid = !view.grid; syncControls(); draw(); }
      else if (action === 'labels') { view.labels = !view.labels; syncControls(); draw(); }
      else if (action === 'export') exportPNG();
      else if (action === 'rotate-left') { view.yaw -= 0.32; draw(); }
      else if (action === 'rotate-right') { view.yaw += 0.32; draw(); }
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('dblclick', onDoubleClick);
    root.addEventListener('click', onClick);

    if ('ResizeObserver' in window) {
      resizeObs = new ResizeObserver(function () { if (!destroyed) resizeCanvas(); });
      resizeObs.observe(wrap);
    } else {
      window.addEventListener('resize', resizeCanvas);
    }

    if (initialSpec) setScene(initialSpec);
    else resizeCanvas();

    return {
      setScene: setScene,
      resetView: resetView,
      exportPNG: exportPNG,
      getSpec: function () { return scene; },
      destroy: function () {
        destroyed = true;
        if (resizeObs) resizeObs.disconnect();
        else window.removeEventListener('resize', resizeCanvas);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
        canvas.removeEventListener('wheel', onWheel);
        canvas.removeEventListener('dblclick', onDoubleClick);
        root.removeEventListener('click', onClick);
      }
    };
  }

  window.GeometryTool = {
    mount: mount,
    normalize: normalizeSpec,
    presets: PRESETS
  };
})();
