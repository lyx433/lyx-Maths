/* 函数图像实验室：表达式解析 + Canvas 绘图 + 取点标注（无外部依赖）。 */
(function () {
  'use strict';

  var COLORS = ['#0f7a8a', '#dd6f36', '#6a4c93'];
  var LS_KEY = 'mathpass:graph-v1';
  var PRESETS = [
    { name: '二次函数', expr: 'x^2-2x-3', xr: [-3, 5] },
    { name: '反比例函数', expr: '1/x', xr: [-6, 6] },
    { name: '对勾函数', expr: 'x+4/x', xr: [-6, 6] },
    { name: '指数函数', expr: '2^x', xr: [-4, 4] },
    { name: '对数函数', expr: 'log_2(x)', xr: [-1, 9] },
    { name: '正弦函数', expr: 'sin(x)', xr: [-6.6, 6.6] },
    { name: '绝对值', expr: '|x|', xr: [-5, 5] },
    { name: '根式', expr: 'sqrt(x)', xr: [-2, 9] },
    { name: '三次函数', expr: 'x^3-3x', xr: [-3, 3] },
    { name: '分段函数', expr: 'x<=0: x+2; x>0: x^2', xr: [-5, 5] },
    { name: '相切零点', expr: 'x^2-2x+1', xr: [-3, 5] },
    { name: '指数 vs 幂', multi: ['2^x', 'x^2'], xr: [-4, 4] }
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function typeText(s) {
    if (window.MathType && typeof window.MathType.format === 'function') return window.MathType.format(s);
    return esc(s);
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmtNum(v, digits) {
    if (!isFinite(v)) return '无定义';
    if (Math.abs(v) < 1e-9) return '0';
    if (Math.abs(v) >= 100000) return v.toExponential(2);
    var r = Number(v.toFixed(digits == null ? 4 : digits));
    return String(r);
  }
  function fmtRoot(r) {
    if (Math.abs(r) < 1e-6) return '0';
    var rn = Math.round(r);
    if (Math.abs(r - rn) < 1e-4) return String(rn);
    return String(Number(r.toFixed(3)));
  }

  /* ================= 表达式解析 ================= */
  var FUNC_NAMES = ['arcsin', 'arccos', 'arctan', 'asin', 'acos', 'atan', 'logbase', 'log10', 'log2', 'sqrt', 'floor', 'ceil', 'round', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'abs', 'exp', 'pow', 'log', 'lg', 'ln'];
  var SUP_CHARS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };

  function stripPrefix(s) {
    var prev;
    s = String(s == null ? '' : s).trim();
    do {
      prev = s;
      s = s.replace(/^\s*(?:[A-Za-z]\s*\(\s*x\s*\)|y)\s*=\s*/i, '').trim();
    } while (s !== prev);
    return s;
  }

  function normalizeChars(s) {
    s = s.replace(/[−–—]/g, '-')
      .replace(/＋/g, '+')
      .replace(/[×·∙]/g, '*')
      .replace(/÷/g, '/')
      .replace(/（/g, '(')
      .replace(/）/g, ')')
      .replace(/，/g, ',')
      .replace(/；/g, ';')
      .replace(/：/g, ':')
      .replace(/≤/g, '<=')
      .replace(/≥/g, '>=')
      .replace(/＜/g, '<')
      .replace(/＞/g, '>')
      .replace(/＝/g, '=')
      .replace(/π/g, 'pi')
      .replace(/\*\*/g, '^');
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, function (run) {
      var out = '';
      for (var i = 0; i < run.length; i++) out += (SUP_CHARS[run[i]] || '');
      return '^(' + out + ')';
    });
    return s.replace(/\s+/g, '');
  }

  function tokenize(src) {
    var tokens = [];
    var i = 0;
    var n = src.length;
    while (i < n) {
      var ch = src[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        var j = i;
        var dots = 0;
        while (j < n && /[0-9.]/.test(src[j])) {
          if (src[j] === '.') dots++;
          j++;
        }
        var numStr = src.slice(i, j);
        if (dots > 1 || numStr === '.') throw new Error('数字写法有误：' + numStr);
        tokens.push({ type: 'num', value: parseFloat(numStr) });
        i = j;
        continue;
      }
      var lm = /^log_([0-9]+(?:\.[0-9]+)?)/.exec(src.slice(i));
      if (lm) {
        tokens.push({ type: 'func', name: 'logbase', base: parseFloat(lm[1]) });
        i += lm[0].length;
        continue;
      }
      if (/[A-Za-z]/.test(ch)) {
        var rest = src.slice(i);
        var matched = null;
        for (var f = 0; f < FUNC_NAMES.length; f++) {
          var fn = FUNC_NAMES[f];
          if (rest.slice(0, fn.length).toLowerCase() === fn) { matched = fn; break; }
        }
        if (matched) {
          tokens.push({ type: 'func', name: matched });
          i += matched.length;
          continue;
        }
        if (rest.slice(0, 2).toLowerCase() === 'pi') {
          tokens.push({ type: 'const', name: 'pi' });
          i += 2;
          continue;
        }
        var low = ch.toLowerCase();
        if (low === 'x') { tokens.push({ type: 'var' }); i++; continue; }
        if (low === 'e') { tokens.push({ type: 'const', name: 'e' }); i++; continue; }
        throw new Error('不认识的符号“' + ch + '”（只支持变量 x，常数 e、pi）');
      }
      var two = src.substr(i, 2);
      if (two === '<=' || two === '>=' || two === '==' || two === '!=') {
        tokens.push({ type: 'op', value: two });
        i += 2;
        continue;
      }
      if (ch === '=') { tokens.push({ type: 'op', value: '==' }); i++; continue; }
      if ('+-*/^<>'.indexOf(ch) >= 0) { tokens.push({ type: 'op', value: ch }); i++; continue; }
      if ('(),|√'.indexOf(ch) >= 0) { tokens.push({ type: 'sym', value: ch }); i++; continue; }
      throw new Error('无法识别的字符“' + ch + '”');
    }
    tokens.push({ type: 'eof', value: '' });
    return tokens;
  }

  function parseTokens(tokens) {
    var pos = 0;
    var barDepth = 0;
    function peek() { return tokens[pos]; }
    function next() { return tokens[pos++]; }
    function expectSym(v) {
      var t = peek();
      if (t && t.type === 'sym' && t.value === v) { pos++; return; }
      throw new Error('缺少“' + v + '”');
    }
    function startsPrimary(t) {
      if (!t) return false;
      if (t.type === 'num' || t.type === 'var' || t.type === 'const' || t.type === 'func') return true;
      if (t.type === 'sym' && t.value === '|') return barDepth === 0;
      return t.type === 'sym' && (t.value === '(' || t.value === '√');
    }
    function parseComparison() {
      var left = parseAdd();
      while (peek() && peek().type === 'op' && ['<', '<=', '>', '>=', '==', '!='].indexOf(peek().value) >= 0) {
        var op = next().value;
        left = { type: 'cmp', op: op, left: left, right: parseAdd() };
      }
      return left;
    }
    function parseAdd() {
      var node = parseMul();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        var op = next().value;
        node = { type: 'bin', op: op, left: node, right: parseMul() };
      }
      return node;
    }
    function parseMul() {
      var node = parseUnary();
      while (true) {
        var t = peek();
        if (t && t.type === 'op' && (t.value === '*' || t.value === '/')) {
          var op = next().value;
          node = { type: 'bin', op: op, left: node, right: parseUnary() };
          continue;
        }
        if (startsPrimary(t)) {
          node = { type: 'bin', op: '*', left: node, right: parseUnary() };
          continue;
        }
        break;
      }
      return node;
    }
    function parseUnary() {
      var t = peek();
      if (t && t.type === 'op' && (t.value === '+' || t.value === '-')) {
        next();
        var arg = parseUnary();
        return t.value === '-' ? { type: 'neg', arg: arg } : arg;
      }
      if (t && t.type === 'sym' && t.value === '√') {
        next();
        return { type: 'call', name: 'sqrt', args: [parseUnary()] };
      }
      return parsePower();
    }
    function parsePower() {
      var base = parsePrimary();
      if (peek() && peek().type === 'op' && peek().value === '^') {
        next();
        return { type: 'bin', op: '^', left: base, right: parseUnary() };
      }
      return base;
    }
    function parseCall(t) {
      if (peek() && peek().type === 'sym' && peek().value === '(') {
        next();
        var args = [];
        if (!(peek() && peek().type === 'sym' && peek().value === ')')) {
          args.push(parseComparison());
          while (peek() && peek().type === 'sym' && peek().value === ',') {
            next();
            args.push(parseComparison());
          }
        }
        expectSym(')');
        return { type: 'call', name: t.name, args: args };
      }
      return { type: 'call', name: t.name, args: [parseUnary()] };
    }
    function parsePrimary() {
      var t = next();
      if (!t || t.type === 'eof') throw new Error('式子不完整');
      if (t.type === 'num') return { type: 'num', value: t.value };
      if (t.type === 'var') return { type: 'var' };
      if (t.type === 'const') return { type: 'const', name: t.name };
      if (t.type === 'sym' && t.value === '(') {
        var e = parseComparison();
        expectSym(')');
        return e;
      }
      if (t.type === 'sym' && t.value === '|') {
        barDepth++;
        var inner = parseComparison();
        expectSym('|');
        barDepth--;
        return { type: 'call', name: 'abs', args: [inner] };
      }
      if (t.type === 'func') {
        var call = parseCall(t);
        if (t.name === 'logbase') call.args.unshift({ type: 'num', value: t.base });
        return call;
      }
      throw new Error('式子不完整或有多余符号');
    }
    var ast = parseComparison();
    if (peek() && peek().type !== 'eof') throw new Error('有多余的内容：' + (peek().value || ''));
    return ast;
  }

  function applyFunc(name, args) {
    var a = args[0], b = args[1];
    switch (name) {
      case 'sin': return Math.sin(a);
      case 'cos': return Math.cos(a);
      case 'tan': return Math.tan(a);
      case 'cot': { var tv = Math.tan(a); return tv === 0 ? NaN : 1 / tv; }
      case 'sec': { var cv = Math.cos(a); return cv === 0 ? NaN : 1 / cv; }
      case 'csc': { var sv = Math.sin(a); return sv === 0 ? NaN : 1 / sv; }
      case 'asin': case 'arcsin': return Math.asin(a);
      case 'acos': case 'arccos': return Math.acos(a);
      case 'atan': case 'arctan': return Math.atan(a);
      case 'sqrt': return a < 0 ? NaN : Math.sqrt(a);
      case 'abs': return Math.abs(a);
      case 'exp': return Math.exp(a);
      case 'ln': return a > 0 ? Math.log(a) : NaN;
      case 'lg': case 'log10': return a > 0 ? Math.log(a) / Math.LN10 : NaN;
      case 'log2': return a > 0 ? Math.log(a) / Math.LN2 : NaN;
      case 'log':
        if (args.length === 2) {
          var base1 = a, val1 = b;
          return (base1 > 0 && base1 !== 1 && val1 > 0) ? Math.log(val1) / Math.log(base1) : NaN;
        }
        return a > 0 ? Math.log(a) / Math.LN10 : NaN;
      case 'logbase': {
        var base2 = a, val2 = b;
        return (base2 > 0 && base2 !== 1 && val2 > 0) ? Math.log(val2) / Math.log(base2) : NaN;
      }
      case 'pow': return Math.pow(a, b);
      case 'floor': return Math.floor(a);
      case 'ceil': return Math.ceil(a);
      case 'round': return Math.round(a);
      default: return NaN;
    }
  }

  function evalNode(node, x) {
    switch (node.type) {
      case 'num': return node.value;
      case 'var': return x;
      case 'const': return node.name === 'pi' ? Math.PI : Math.E;
      case 'neg': return -evalNode(node.arg, x);
      case 'bin': {
        var a = evalNode(node.left, x);
        var b = evalNode(node.right, x);
        switch (node.op) {
          case '+': return a + b;
          case '-': return a - b;
          case '*': return a * b;
          case '/': return a / b;
          case '^': return Math.pow(a, b);
          default: return NaN;
        }
      }
      case 'cmp': {
        var l = evalNode(node.left, x);
        var r = evalNode(node.right, x);
        switch (node.op) {
          case '<': return l < r;
          case '<=': return l <= r;
          case '>': return l > r;
          case '>=': return l >= r;
          case '==': return Math.abs(l - r) < 1e-9;
          case '!=': return Math.abs(l - r) >= 1e-9;
          default: return false;
        }
      }
      case 'call': {
        var args = [];
        for (var i = 0; i < node.args.length; i++) args.push(evalNode(node.args[i], x));
        return applyFunc(node.name, args);
      }
      default: return NaN;
    }
  }

  function compile(raw) {
    var original = stripPrefix(raw);
    if (!original) throw new Error('请输入解析式，例如 x^2-2x-3');
    var s = normalizeChars(original);
    if (!s) throw new Error('请输入解析式');
    var display = original.replace(/\s+/g, ' ');
    if (s.indexOf(':') >= 0) {
      if (s.charAt(0) === '{' && s.charAt(s.length - 1) === '}') s = s.slice(1, -1);
      var parts = s.split(';').filter(function (p) { return p.trim() !== ''; });
      if (!parts.length) throw new Error('分段函数写法：条件:式子; 条件:式子');
      var rules = parts.map(function (p, idx) {
        var ci = p.indexOf(':');
        if (ci <= 0 || ci === p.length - 1) throw new Error('第 ' + (idx + 1) + ' 段请写成“条件:式子”');
        var condStr = p.slice(0, ci);
        var exprStr = p.slice(ci + 1);
        return {
          cond: parseTokens(tokenize(condStr)),
          expr: parseTokens(tokenize(exprStr))
        };
      });
      return {
        display: display,
        piecewise: true,
        fn: function (x) {
          for (var i = 0; i < rules.length; i++) {
            if (evalNode(rules[i].cond, x)) return evalNode(rules[i].expr, x);
          }
          return NaN;
        }
      };
    }
    var ast = parseTokens(tokenize(s));
    return {
      display: display,
      piecewise: false,
      fn: function (x) { return evalNode(ast, x); }
    };
  }

  /* ================= 数值辅助 ================= */
  function niceStep(range, target) {
    if (!(range > 0)) return 1;
    var raw = range / Math.max(2, target);
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var norm = raw / mag;
    var step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
    return step * mag;
  }
  function ticksOf(min, max, step) {
    var out = [];
    var start = Math.ceil(min / step - 1e-9) * step;
    var count = Math.floor((max - start) / step + 1e-9);
    for (var i = 0; i <= count && i < 80; i++) out.push(start + i * step);
    return out;
  }
  function goldenMinAbs(fn, a, b) {
    var phi = (Math.sqrt(5) - 1) / 2;
    var c = b - phi * (b - a);
    var d = a + phi * (b - a);
    var fc = Math.abs(fn(c));
    var fd = Math.abs(fn(d));
    for (var k = 0; k < 42; k++) {
      if (fc < fd) {
        b = d; d = c; fd = fc;
        c = b - phi * (b - a); fc = Math.abs(fn(c));
      } else {
        a = c; c = d; fc = fd;
        d = a + phi * (b - a); fd = Math.abs(fn(d));
      }
    }
    return (a + b) / 2;
  }
  function findZeros(fn, xmin, xmax) {
    var N = 1200;
    var xs = [], ys = [];
    for (var i = 0; i <= N; i++) {
      var x = xmin + (xmax - xmin) * i / N;
      var y = fn(x);
      xs.push(x);
      ys.push(isFinite(y) && Math.abs(y) < 1e9 ? y : NaN);
    }
    var roots = [];
    var tolX = (xmax - xmin) * 1e-4;
    function addRoot(r) {
      if (!isFinite(r) || r < xmin - 1e-7 || r > xmax + 1e-7) return;
      for (var q = 0; q < roots.length; q++) if (Math.abs(roots[q] - r) < tolX) return;
      roots.push(r);
    }
    for (var k = 0; k < N; k++) {
      if (!isFinite(ys[k])) continue;
      if (Math.abs(ys[k]) < 1e-9) addRoot(xs[k]);
      if (k + 1 <= N && isFinite(ys[k + 1]) && ys[k] * ys[k + 1] < 0) {
        var lo = xs[k], hi = xs[k + 1], flo = ys[k], ok = true;
        for (var it = 0; it < 55; it++) {
          var mid = (lo + hi) / 2;
          var fm = fn(mid);
          if (!isFinite(fm)) { ok = false; break; }
          if (fm === 0) { lo = hi = mid; flo = 0; break; }
          if (flo * fm < 0) hi = mid;
          else { lo = mid; flo = fm; }
        }
        if (ok) {
          var cand = (lo + hi) / 2;
          var fr = fn(cand);
          var scale = Math.max(1, Math.abs(ys[k]), Math.abs(ys[k + 1]));
          if (isFinite(fr) && Math.abs(fr) < 1e-4 * scale) addRoot(cand);
        }
      }
    }
    // 定义域边界上的零点（如 sqrt(x) 在 x=0 处）
    for (var kb = 0; kb < N; kb++) {
      if (!isFinite(ys[kb]) && isFinite(ys[kb + 1])) {
        var bl = xs[kb], br = xs[kb + 1];
        for (var itb = 0; itb < 46; itb++) {
          var mb = (bl + br) / 2;
          if (isFinite(fn(mb))) br = mb; else bl = mb;
        }
        var vb = fn(br);
        if (isFinite(vb) && Math.abs(vb) < 1e-4 * Math.max(1, Math.abs(ys[kb + 1]))) addRoot(br);
      } else if (isFinite(ys[kb]) && !isFinite(ys[kb + 1])) {
        var cl = xs[kb], cr = xs[kb + 1];
        for (var itc = 0; itc < 46; itc++) {
          var mc = (cl + cr) / 2;
          if (isFinite(fn(mc))) cl = mc; else cr = mc;
        }
        var vc = fn(cl);
        if (isFinite(vc) && Math.abs(vc) < 1e-4 * Math.max(1, Math.abs(ys[kb]))) addRoot(cl);
      }
    }
    for (var j = 1; j < N; j++) {
      if (!isFinite(ys[j - 1]) || !isFinite(ys[j]) || !isFinite(ys[j + 1])) continue;
      var aj = Math.abs(ys[j]);
      if (aj <= Math.abs(ys[j - 1]) && aj <= Math.abs(ys[j + 1]) && aj < Math.max(Math.abs(ys[j - 1]), Math.abs(ys[j + 1]))) {
        var best = goldenMinAbs(fn, xs[j - 1], xs[j + 1]);
        var fbest = fn(best);
        if (isFinite(fbest) && Math.abs(fbest) < 1e-6 * Math.max(1, aj)) {
          var hh = Math.max((xmax - xmin) / N * 0.5, 1e-7);
          var fl = fn(best - hh), fr = fn(best + hh);
          var neigh = Math.max(Math.abs(ys[j - 1]), Math.abs(ys[j + 1]));
          if (isFinite(fl) && isFinite(fr) && Math.max(Math.abs(fl), Math.abs(fr)) <= 0.75 * neigh + 1e-9) addRoot(best);
        }
      }
    }
    roots.sort(function (a, b) { return a - b; });
    return roots.slice(0, 8);
  }
  function judgeParity(fn, xmin, xmax) {
    var M = Math.min(Math.abs(xmin), Math.abs(xmax));
    if (!(M > 0)) return '当前视图不包含对称区间';
    var evenOk = true, oddOk = true, count = 0, domainIssue = false;
    for (var i = 1; i <= 36; i++) {
      var t = M * 0.97 * i / 36;
      if (t < 1e-6) continue;
      var fp = fn(t), fm = fn(-t);
      var vp = isFinite(fp), vm = isFinite(fm);
      if (!vp && !vm) continue;
      if (vp !== vm) { domainIssue = true; evenOk = false; oddOk = false; continue; }
      count++;
      var scale = Math.max(1, Math.abs(fp), Math.abs(fm));
      if (Math.abs(fp - fm) > 1e-6 * scale) evenOk = false;
      if (Math.abs(fp + fm) > 1e-6 * scale) oddOk = false;
    }
    if (domainIssue) return '非奇非偶（定义域不关于原点对称）';
    if (count < 5) return '无法判断（样本不足）';
    if (evenOk && oddOk) return '既奇又偶（图像判断）';
    if (evenOk) return '偶函数（图像判断）';
    if (oddOk) return '奇函数（图像判断）';
    return '非奇非偶（图像判断）';
  }

  /* ================= 状态持久化 ================= */
  function defaultState() {
    return {
      exprs: ['x^2-2x-3'], xmin: -3, xmax: 5, ymin: -6, ymax: 14,
      autoY: true, markers: [], showZeros: true, showYint: true, baseRange: [-3, 5]
    };
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !Array.isArray(s.exprs) || !s.exprs.length) return null;
      var d = defaultState();
      var out = {
        exprs: s.exprs.slice(0, 3).map(String),
        xmin: isFinite(s.xmin) ? Number(s.xmin) : d.xmin,
        xmax: isFinite(s.xmax) ? Number(s.xmax) : d.xmax,
        ymin: isFinite(s.ymin) ? Number(s.ymin) : d.ymin,
        ymax: isFinite(s.ymax) ? Number(s.ymax) : d.ymax,
        autoY: s.autoY !== false,
        markers: Array.isArray(s.markers) ? s.markers.filter(function (v) { return isFinite(v); }).slice(0, 30) : [],
        showZeros: s.showZeros !== false,
        showYint: s.showYint !== false,
        baseRange: (Array.isArray(s.baseRange) && s.baseRange.length === 2 && isFinite(s.baseRange[0]) && isFinite(s.baseRange[1])) ? [Number(s.baseRange[0]), Number(s.baseRange[1])] : d.baseRange
      };
      if (!(out.xmax > out.xmin)) { out.xmin = d.xmin; out.xmax = d.xmax; }
      if (!(out.ymax > out.ymin)) { out.ymin = d.ymin; out.ymax = d.ymax; }
      return out;
    } catch (e) { return null; }
  }
  function saveState(state) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  /* ================= 图像界面 ================= */
  function mount(root) {
    if (!root) return { destroy: function () {} };
    var state = loadState() || defaultState();
    if (!Array.isArray(state.exprs) || !state.exprs.length) state.exprs = ['x^2-2x-3'];
    var curves = [];
    var geom = { W: 0, H: 0, padL: 50, padT: 16, padR: 16, padB: 30, plotW: 0, plotH: 0 };
    var rowsEl = root.querySelector('#g-rows');
    var legendEl = root.querySelector('#g-legend');
    var analysisEl = root.querySelector('#g-analysis');
    var tableBox = root.querySelector('#g-table-box');
    var presetsEl = root.querySelector('#g-presets');
    var canvas = root.querySelector('#g-canvas');
    var wrap = root.querySelector('#g-wrap');
    var tooltip = root.querySelector('#g-tooltip');
    var xminInput = root.querySelector('#g-xmin');
    var xmaxInput = root.querySelector('#g-xmax');
    var markersInput = root.querySelector('#g-markers');
    var markerErrEl = root.querySelector('#g-marker-err');
    var showZerosEl = root.querySelector('#g-show-zeros');
    var showYintEl = root.querySelector('#g-show-yint');
    var ctx = canvas.getContext('2d');
    var timers = {};
    var raf = null;
    var destroyed = false;
    var hover = null;
    var pointers = {};
    var drag = null;
    var pinch = null;
    var wasPinch = false;
    var wheelTimer = null;

    function setTimer(name, fn, ms) {
      clearTimeout(timers[name]);
      timers[name] = setTimeout(fn, ms);
    }

    function renderRows() {
      var html = '';
      for (var i = 0; i < state.exprs.length; i++) {
        html += '<div class="graph-row">' +
          '<span class="graph-row-dot" style="background:' + COLORS[i] + '"></span>' +
          '<input class="input" data-g-expr="' + i + '" value="' + esc(state.exprs[i]) + '" placeholder="输入解析式，如 x^2-2x-3" spellcheck="false" autocomplete="off" autocapitalize="off">' +
          (state.exprs.length > 1 ? '<button type="button" class="graph-row-remove" data-g-remove="' + i + '" aria-label="删除这个函数">×</button>' : '') +
          '</div><div class="graph-row-err" data-g-err="' + i + '"></div>';
      }
      rowsEl.innerHTML = html;
    }

    function renderPresets() {
      presetsEl.innerHTML = PRESETS.map(function (p, i) {
        return '<button type="button" class="chip" data-g-preset="' + i + '">' + esc(p.name) + '</button>';
      }).join('');
    }

    function compileAll() {
      curves = state.exprs.map(function (expr, i) {
        if (!String(expr).trim()) return { expr: expr, color: COLORS[i], ok: false, empty: true, error: '' };
        try {
          var c = compile(expr);
          return { expr: expr, color: COLORS[i], ok: true, fn: c.fn, display: c.display, piecewise: c.piecewise, zeros: [] };
        } catch (e) {
          return { expr: expr, color: COLORS[i], ok: false, error: e.message || '解析失败' };
        }
      });
      for (var i = 0; i < curves.length; i++) {
        var errEl = rowsEl.querySelector('[data-g-err="' + i + '"]');
        if (errEl) errEl.textContent = curves[i].ok ? '' : (curves[i].error || '');
      }
    }

    function computeZeros() {
      for (var i = 0; i < curves.length; i++) {
        var c = curves[i];
        if (!c.ok) continue;
        c.identicallyZero = false;
        try {
          var near = 0, total = 0;
          for (var k = 0; k < 40; k++) {
            var yy = c.fn(state.xmin + (state.xmax - state.xmin) * k / 39);
            if (isFinite(yy)) { total++; if (Math.abs(yy) < 1e-10) near++; }
          }
          c.identicallyZero = total > 10 && near === total;
          if (!state.showZeros) c.zeros = [];
          else if (c.identicallyZero) c.zeros = [];
          else c.zeros = findZeros(c.fn, state.xmin, state.xmax);
        } catch (e) { c.zeros = []; c.identicallyZero = false; }
      }
    }

    function computeAutoY() {
      var vals = [];
      var N = 700;
      for (var c = 0; c < curves.length; c++) {
        if (!curves[c].ok) continue;
        for (var i = 0; i <= N; i++) {
          var x = state.xmin + (state.xmax - state.xmin) * i / N;
          var y;
          try { y = curves[c].fn(x); } catch (e) { y = NaN; }
          if (isFinite(y) && Math.abs(y) < 1e6) vals.push(y);
        }
      }
      if (!vals.length) { state.ymin = -10; state.ymax = 10; return; }
      vals.sort(function (a, b) { return a - b; });
      var at = function (p) { return vals[clamp(Math.floor(p * (vals.length - 1)), 0, vals.length - 1)]; };
      var p2 = at(0.02), p98 = at(0.98), mn = vals[0], mx = vals[vals.length - 1];
      var core = Math.max(1e-6, p98 - p2);
      var lo = (p2 - mn > core * 0.8) ? p2 : mn;
      var hi = (mx - p98 > core * 0.8) ? p98 : mx;
      var lo2 = Math.min(lo, 0);
      var hi2 = Math.max(hi, 0);
      var span = Math.max(hi2 - lo2, 1e-6);
      var pad = Math.max(span * 0.12, 0.5);
      lo2 -= pad; hi2 += pad;
      if (!isFinite(lo2) || !isFinite(hi2) || hi2 - lo2 < 1e-6) { lo2 = -10; hi2 = 10; }
      state.ymin = lo2;
      state.ymax = hi2;
    }

    function toPx(x) { return geom.padL + (x - state.xmin) / (state.xmax - state.xmin) * geom.plotW; }
    function toPy(y) { return geom.padT + (state.ymax - y) / (state.ymax - state.ymin) * geom.plotH; }
    function fromPx(px) { return state.xmin + (px - geom.padL) / geom.plotW * (state.xmax - state.xmin); }
    function inPlot(px, py) { return px >= geom.padL - 0.5 && px <= geom.padL + geom.plotW + 0.5 && py >= geom.padT - 0.5 && py <= geom.padT + geom.plotH + 0.5; }

    function roundRectPath(x, y, w, h, r) {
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
    function drawLabel(text, x, y, color, align) {
      ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif';
      var w = ctx.measureText(text).width + 10;
      var h = 18;
      var lx = x;
      if (align === 'right') lx = x - w;
      else if (align === 'center') lx = x - w / 2;
      roundRectPath(lx, y - h / 2, w, h, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(28,42,50,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, lx + 5, y + 0.5);
    }

    function draw() {
      if (destroyed) return;
      var W = Math.max(240, Math.round(wrap.clientWidth));
      var H = Math.max(240, Math.round(wrap.clientHeight));
      var dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var compact = W < 520;
      geom.W = W; geom.H = H;
      geom.padL = compact ? 38 : 52;
      geom.padT = compact ? 14 : 16;
      geom.padR = compact ? 12 : 16;
      geom.padB = compact ? 26 : 30;
      geom.plotW = Math.max(10, W - geom.padL - geom.padR);
      geom.plotH = Math.max(10, H - geom.padT - geom.padB);
      var padL = geom.padL, padT = geom.padT, plotW = geom.plotW, plotH = geom.plotH;
      var xmin = state.xmin, xmax = state.xmax, ymin = state.ymin, ymax = state.ymax;

      ctx.fillStyle = '#fcfbf8';
      ctx.fillRect(0, 0, W, H);
      var xStep = niceStep(xmax - xmin, Math.round(plotW / (compact ? 58 : 78)));
      var yStep = niceStep(ymax - ymin, Math.round(plotH / (compact ? 42 : 52)));
      var xTicks = ticksOf(xmin, xmax, xStep);
      var yTicks = ticksOf(ymin, ymax, yStep);

      var axisY = (ymin <= 0 && ymax >= 0) ? toPy(0) : null;
      var axisX = (xmin <= 0 && xmax >= 0) ? toPx(0) : null;

      // 网格
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#ece7db';
      ctx.beginPath();
      xTicks.forEach(function (tx) { var px = Math.round(toPx(tx)) + 0.5; ctx.moveTo(px, padT); ctx.lineTo(px, padT + plotH); });
      yTicks.forEach(function (ty) { var py = Math.round(toPy(ty)) + 0.5; ctx.moveTo(padL, py); ctx.lineTo(padL + plotW, py); });
      ctx.stroke();
      // 坐标轴
      ctx.strokeStyle = '#87929a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (axisY !== null) { ctx.moveTo(padL, axisY); ctx.lineTo(padL + plotW, axisY); }
      if (axisX !== null) { ctx.moveTo(axisX, padT); ctx.lineTo(axisX, padT + plotH); }
      ctx.stroke();
      // 轴箭头与轴名
      ctx.fillStyle = '#87929a';
      if (axisY !== null) {
        ctx.beginPath();
        ctx.moveTo(padL + plotW, axisY);
        ctx.lineTo(padL + plotW - 8, axisY - 4);
        ctx.lineTo(padL + plotW - 8, axisY + 4);
        ctx.closePath(); ctx.fill();
        ctx.font = 'italic 12px Georgia, serif';
        ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
        ctx.fillText('x', padL + plotW - 2, axisY - 5);
      }
      if (axisX !== null) {
        ctx.beginPath();
        ctx.moveTo(axisX, padT);
        ctx.lineTo(axisX - 4, padT + 8);
        ctx.lineTo(axisX + 4, padT + 8);
        ctx.closePath(); ctx.fill();
        ctx.font = 'italic 12px Georgia, serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText('y', axisX + 6, padT + 2);
      }
      // 刻度标签
      ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#6d7a83';
      var xLabelBelow = axisY === null || axisY < padT + plotH - 16;
      var xLabelY = axisY === null ? padT + plotH + 7 : (xLabelBelow ? axisY + 6 : axisY - 6);
      ctx.textAlign = 'center';
      ctx.textBaseline = xLabelBelow ? 'top' : 'bottom';
      xTicks.forEach(function (tx) {
        if (Math.abs(tx) < xStep * 1e-4 && axisX !== null) return;
        var px = toPx(tx);
        if (px < padL - 1 || px > padL + plotW + 1) return;
        if (axisY !== null) {
          ctx.strokeStyle = '#87929a'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(px, axisY - 3); ctx.lineTo(px, axisY + 3); ctx.stroke();
        }
        ctx.fillText(fmtNum(tx, 4), px, xLabelY);
      });
      var yLabelLeft = axisX === null || axisX > padL + 34;
      var yLabelX = axisX === null ? padL - 6 : (yLabelLeft ? axisX - 6 : axisX + 6);
      ctx.textAlign = yLabelLeft ? 'right' : 'left';
      ctx.textBaseline = 'middle';
      yTicks.forEach(function (ty) {
        if (Math.abs(ty) < yStep * 1e-4 && axisY !== null) return;
        var py = toPy(ty);
        if (py < padT - 1 || py > padT + plotH + 1) return;
        if (axisX !== null) {
          ctx.strokeStyle = '#87929a'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(axisX - 3, py); ctx.lineTo(axisX + 3, py); ctx.stroke();
        }
        ctx.fillText(fmtNum(ty, 4), yLabelX, py);
      });
      if (axisX !== null && axisY !== null) {
        ctx.fillStyle = '#6d7a83';
        ctx.textAlign = 'right'; ctx.textBaseline = 'top';
        ctx.fillText('O', axisX - 4, axisY + 4);
      }

      // 曲线
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL, padT, plotW, plotH);
      ctx.clip();
      var anyValid = false;
      for (var ci = 0; ci < curves.length; ci++) {
        var c = curves[ci];
        if (!c.ok) continue;
        anyValid = true;
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 2.6;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        var N = Math.max(900, Math.round(plotW * 2.2));
        var started = false;
        var prevY = null;
        var spanY = ymax - ymin;
        for (var i = 0; i <= N; i++) {
          var x = xmin + (xmax - xmin) * i / N;
          var y;
          try { y = c.fn(x); } catch (e) { y = NaN; }
          if (!isFinite(y) || Math.abs(y) > 1e12) { started = false; prevY = null; continue; }
          var px = toPx(x), py = toPy(y);
          if (started && Math.abs(y - prevY) > spanY * 2.2 && (prevY > ymax || y > ymax || prevY < ymin || y < ymin)) {
            started = false;
          }
          if (!started) { ctx.moveTo(px, py); started = true; }
          else ctx.lineTo(px, py);
          prevY = y;
        }
        ctx.stroke();
      }
      ctx.restore();

      if (!anyValid) {
        ctx.fillStyle = '#8a97a0';
        ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('输入一个解析式，图像会出现在这里', padL + plotW / 2, padT + plotH / 2);
      }

      // 自动零点
      if (state.showZeros) {
        for (var zi = 0; zi < curves.length; zi++) {
          var zc = curves[zi];
          if (!zc.ok || !zc.zeros || !zc.zeros.length) continue;
          var zAxisY = clamp(toPy(0), padT, padT + plotH);
          for (var zj = 0; zj < zc.zeros.length; zj++) {
            var zx = zc.zeros[zj];
            if (zx < xmin || zx > xmax) continue;
            var zpx = toPx(zx);
            ctx.beginPath();
            ctx.arc(zpx, zAxisY, 4.2, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
            ctx.strokeStyle = zc.color;
            ctx.lineWidth = 2;
            ctx.stroke();
            var below = axisY === null || axisY < padT + plotH - 34;
            var ly = below ? Math.min(zAxisY + 16 + zi * 10, padT + plotH - 8) : Math.max(zAxisY - 16 - zi * 10, padT + 8);
            drawLabel('x≈' + fmtRoot(zx), clamp(zpx, padL + 30, padL + plotW - 30), ly, zc.color, 'center');
          }
        }
      }

      // 与 y 轴交点
      if (state.showYint && axisX !== null) {
        for (var yi = 0; yi < curves.length; yi++) {
          var yc = curves[yi];
          if (!yc.ok) continue;
          var y0;
          try { y0 = yc.fn(0); } catch (e) { y0 = NaN; }
          if (!isFinite(y0) || y0 < ymin || y0 > ymax) continue;
          var nearlyManualZero = state.markers.some(function (m) { return Math.abs(m) < (xmax - xmin) * 0.005; });
          if (Math.abs(y0) < 1e-9 || nearlyManualZero) continue;
          var yy = toPy(y0);
          ctx.beginPath();
          ctx.arc(axisX, yy, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = yc.color;
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          var yLabel = '(0, ' + fmtNum(y0, 3) + ')';
          var rightSide = axisX < padL + plotW * 0.68;
          drawLabel(yLabel, rightSide ? axisX + 9 : axisX - 9, clamp(yy - 13, padT + 10, padT + plotH - 10), yc.color, rightSide ? 'left' : 'right');
        }
      }

      // 手动标注点
      for (var mi = 0; mi < state.markers.length; mi++) {
        var mx = state.markers[mi];
        if (mx < xmin || mx > xmax) continue;
        var mpx = toPx(mx);
        ctx.strokeStyle = 'rgba(28,42,50,0.22)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(mpx, padT); ctx.lineTo(mpx, padT + plotH); ctx.stroke();
        ctx.setLineDash([]);
        var labels = [];
        for (var fi = 0; fi < curves.length; fi++) {
          var fc = curves[fi];
          if (!fc.ok) continue;
          var fy;
          try { fy = fc.fn(mx); } catch (e) { fy = NaN; }
          if (!isFinite(fy) || fy < ymin || fy > ymax) continue;
          var fpy = toPy(fy);
          ctx.beginPath();
          ctx.arc(mpx, fpy, 5, 0, Math.PI * 2);
          ctx.fillStyle = fc.color;
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          labels.push({ color: fc.color, text: '(' + fmtNum(mx, 3) + ', ' + fmtNum(fy, 3) + ')', py: fpy });
        }
        if (labels.length) {
          var right = mpx < padL + plotW * 0.62;
          var usedY = [];
          for (var li = 0; li < labels.length; li++) {
            var ly = clamp(labels[li].py, padT + 11, padT + plotH - 11);
            var tries = 0;
            while (usedY.some(function (u) { return Math.abs(u - ly) < 19; }) && tries < 12) {
              ly += 19;
              if (ly > padT + plotH - 10) ly = labels[li].py - 19 * (tries + 1);
              tries++;
            }
            ly = clamp(ly, padT + 11, padT + plotH - 11);
            usedY.push(ly);
            drawLabel(labels[li].text, right ? mpx + 9 : mpx - 9, ly, labels[li].color, right ? 'left' : 'right');
          }
        }
      }

      // 悬停辅助线与点
      if (hover && !drag && hover.x >= xmin && hover.x <= xmax) {
        var hpx = toPx(hover.x);
        ctx.strokeStyle = 'rgba(28,42,50,0.2)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(hpx, padT); ctx.lineTo(hpx, padT + plotH); ctx.stroke();
        ctx.setLineDash([]);
        for (var hi = 0; hi < curves.length; hi++) {
          var hc = curves[hi];
          if (!hc.ok) continue;
          var hy;
          try { hy = hc.fn(hover.x); } catch (e) { hy = NaN; }
          if (!isFinite(hy) || hy < ymin || hy > ymax) continue;
          ctx.beginPath();
          ctx.arc(hpx, toPy(hy), 4, 0, Math.PI * 2);
          ctx.fillStyle = '#fff';
          ctx.fill();
          ctx.strokeStyle = hc.color;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }

    function redraw() {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        draw();
      });
    }

    function updateLegend() {
      var items = [];
      for (var i = 0; i < curves.length; i++) {
        var c = curves[i];
        if (!c.ok) continue;
        items.push('<span class="legend-item"><span class="legend-dot" style="background:' + c.color + '"></span><span>y = ' + typeText(c.display) + '</span></span>');
      }
      legendEl.innerHTML = items.length ? items.join('') : '<span class="legend-empty">暂无有效函数</span>';
    }

    function updateAnalysis() {
      var cards = '';
      for (var i = 0; i < curves.length; i++) {
        var c = curves[i];
        if (!c.ok) {
          if (!c.empty) cards += '<div class="analysis-card"><div class="analysis-head"><span class="analysis-dot" style="background:' + c.color + '"></span>解析式 ' + (i + 1) + '</div><div class="analysis-error">' + esc(c.error || '解析失败') + '</div></div>';
          continue;
        }
        var f0;
        try { f0 = c.fn(0); } catch (e) { f0 = NaN; }
        var parity = judgeParity(c.fn, state.xmin, state.xmax);
        var zeros = (c.zeros || []).filter(function (r) { return r >= state.xmin && r <= state.xmax; });
        var zeroText = c.identicallyZero ? '恒为 0（整个定义域都是零点）' : (zeros.length ? zeros.map(function (r) { return 'x≈' + fmtRoot(r); }).join('、') : '当前范围内未找到');
        cards += '<div class="analysis-card">' +
          '<div class="analysis-head"><span class="analysis-dot" style="background:' + c.color + '"></span><span class="analysis-expr">y = ' + typeText(c.display) + '</span></div>' +
          '<ul class="analysis-list">' +
            '<li><b>与 y 轴交点：</b>' + (isFinite(f0) ? '(0, ' + fmtNum(f0, 3) + ')' : '无定义') + '</li>' +
            '<li><b>可见范围内零点：</b>' + zeroText + '</li>' +
            '<li><b>奇偶性：</b>' + parity + '</li>' +
            (c.piecewise ? '<li><b>类型：</b>分段函数（按条件从上到下取第一个成立的式子）</li>' : '') +
          '</ul>' +
        '</div>';
      }
      analysisEl.innerHTML = cards;
    }

    function sampleXs() {
      var step = niceStep(state.xmax - state.xmin, 9);
      var list = [];
      var start = Math.ceil(state.xmin / step - 1e-9) * step;
      for (var v = start; v <= state.xmax + 1e-9 && list.length < 14; v += step) {
        list.push(Number(v.toFixed(6)));
      }
      state.markers.forEach(function (m) {
        if (!list.some(function (x) { return Math.abs(x - m) < 1e-6; })) list.push(m);
      });
      list.sort(function (a, b) { return a - b; });
      return list;
    }

    function updateTable() {
      var okCurves = curves.filter(function (c) { return c.ok; });
      if (!okCurves.length) {
        tableBox.innerHTML = '<div class="box-title">取值表</div><div class="box-desc">输入有效解析式后，这里会列出典型 x 对应的函数值。</div>';
        return;
      }
      var xs = sampleXs();
      var head = '<tr><th>x</th>' + okCurves.map(function (c) {
        return '<th><span class="legend-dot" style="display:inline-block;background:' + c.color + ';margin-right:5px;vertical-align:-1px"></span>y = ' + typeText(c.display) + '</th>';
      }).join('') + '</tr>';
      var rows = xs.map(function (x) {
        var isMarked = state.markers.some(function (m) { return Math.abs(m - x) < 1e-6; });
        return '<tr' + (isMarked ? ' class="is-marked"' : '') + '><td>' + fmtNum(x, 4) + '</td>' + okCurves.map(function (c) {
          var y;
          try { y = c.fn(x); } catch (e) { y = NaN; }
          return '<td>' + (isFinite(y) ? fmtNum(y, 4) : '<span class="muted">无定义</span>') + '</td>';
        }).join('') + '</tr>';
      }).join('');
      tableBox.innerHTML = '<div class="box-title">取值表 <span class="badge badge--muted">点击图像可添加标注行</span></div>' +
        '<div class="graph-table-wrap"><table class="graph-table"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>';
    }

    function syncInputs(force) {
      if (force || document.activeElement !== xminInput) xminInput.value = fmtNum(state.xmin, 4);
      if (force || document.activeElement !== xmaxInput) xmaxInput.value = fmtNum(state.xmax, 4);
      if (force || document.activeElement !== markersInput) markersInput.value = state.markers.map(function (m) { return fmtNum(m, 4); }).join(', ');
      showZerosEl.checked = !!state.showZeros;
      showYintEl.checked = !!state.showYint;
    }

    function refreshAll(keepFocus) {
      compileAll();
      if (state.autoY) computeAutoY();
      computeZeros();
      syncInputs(true);
      updateLegend();
      updateAnalysis();
      updateTable();
      redraw();
      saveState(state);
    }

    function refreshAfterViewChange() {
      if (state.autoY) computeAutoY();
      computeZeros();
      syncInputs(false);
      updateAnalysis();
      updateTable();
      redraw();
      saveState(state);
    }

    function setMarker(x) {
      var span = state.xmax - state.xmin;
      var tol = span * 0.006;
      var hit = -1;
      for (var i = 0; i < state.markers.length; i++) {
        if (Math.abs(state.markers[i] - x) < tol) { hit = i; break; }
      }
      if (hit >= 0) state.markers.splice(hit, 1);
      else {
        if (state.markers.length >= 12) state.markers.shift();
        state.markers.push(Number(x.toFixed(4)));
      }
      state.markers.sort(function (a, b) { return a - b; });
      syncInputs(true);
      updateTable();
      redraw();
      saveState(state);
    }

    /* ---------- 指针交互 ---------- */
    function localPoint(e) {
      var r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function updateHover(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var p = localPoint(e);
      if (!inPlot(p.x, p.y)) { hover = null; tooltip.hidden = true; redraw(); return; }
      var x = fromPx(p.x);
      hover = { x: x, sx: p.x, sy: p.y };
      var lines = ['<div class="tt-title">x = ' + fmtNum(x, 3) + '</div>'];
      for (var i = 0; i < curves.length; i++) {
        var c = curves[i];
        if (!c.ok) continue;
        var y;
        try { y = c.fn(x); } catch (err) { y = NaN; }
        var val = isFinite(y) ? fmtNum(y, 3) : '无定义';
        lines.push('<div class="tt-line"><span class="tt-dot" style="background:' + c.color + '"></span>' + (curves.length > 1 ? 'f' + (i + 1) + '(x) = ' : 'y = ') + val + '</div>');
      }
      tooltip.innerHTML = lines.join('');
      tooltip.hidden = false;
      var tw = tooltip.offsetWidth || 140;
      var left = p.x > geom.plotW * 0.58 ? p.x - tw - 12 : p.x + 12;
      tooltip.style.left = clamp(left, 6, geom.W - tw - 6) + 'px';
      tooltip.style.top = clamp(p.y, 24 + 16, geom.H - 24) + 'px';
      redraw();
    }
    function hideHover() {
      hover = null;
      tooltip.hidden = true;
      redraw();
    }

    function onPointerDown(e) {
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      var p = localPoint(e);
      pointers[e.pointerId] = p;
      var ids = Object.keys(pointers);
      if (ids.length === 1) {
        wasPinch = false;
        drag = { id: e.pointerId, sx: p.x, sy: p.y, xmin: state.xmin, xmax: state.xmax, ymin: state.ymin, ymax: state.ymax, moved: false };
      } else if (ids.length === 2) {
        wasPinch = true;
        drag = null;
        var a = pointers[ids[0]], b = pointers[ids[1]];
        pinch = {
          dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2,
          xmin: state.xmin, xmax: state.xmax, ymin: state.ymin, ymax: state.ymax
        };
      }
      hideHover();
    }
    function onPointerMove(e) {
      var p = localPoint(e);
      if (pointers[e.pointerId]) pointers[e.pointerId] = p;
      var ids = Object.keys(pointers);
      if (ids.length >= 2 && pinch) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        if (!a || !b) return;
        var dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        var factor = pinch.dist / dist;
        var fcx = (a.x + b.x) / 2, fcy = (a.y + b.y) / 2;
        var ux = clamp((pinch.cx - geom.padL) / geom.plotW, 0, 1);
        var uy = clamp((pinch.cy - geom.padT) / geom.plotH, 0, 1);
        var anchorX = pinch.xmin + ux * (pinch.xmax - pinch.xmin);
        var anchorY = pinch.ymax - uy * (pinch.ymax - pinch.ymin);
        var nx = (pinch.xmax - pinch.xmin) * factor;
        var ny = (pinch.ymax - pinch.ymin) * factor;
        nx = clamp(nx, 1e-4, 1e6); ny = clamp(ny, 1e-4, 1e6);
        var ux2 = clamp((fcx - geom.padL) / geom.plotW, 0, 1);
        var uy2 = clamp((fcy - geom.padT) / geom.plotH, 0, 1);
        state.xmin = anchorX - ux2 * nx;
        state.xmax = state.xmin + nx;
        state.ymax = anchorY + uy2 * ny;
        state.ymin = state.ymax - ny;
        state.autoY = false;
        redraw();
        return;
      }
      if (drag && drag.id === e.pointerId) {
        var dx = p.x - drag.sx, dy = p.y - drag.sy;
        if (!drag.moved && Math.hypot(dx, dy) > 4) drag.moved = true;
        if (drag.moved) {
          var wx = (state.xmax - state.xmin);
          var wy = (state.ymax - state.ymin);
          var ddx = dx / geom.plotW * wx;
          var ddy = dy / geom.plotH * wy;
          state.xmin = drag.xmin - ddx;
          state.xmax = drag.xmax - ddx;
          state.ymin = drag.ymin + ddy;
          state.ymax = drag.ymax + ddy;
          state.autoY = false;
          tooltip.hidden = true;
          redraw();
        }
        return;
      }
      updateHover(e);
    }
    function onPointerUp(e) {
      var p = pointers[e.pointerId] || localPoint(e);
      delete pointers[e.pointerId];
      if (pinch) {
        if (Object.keys(pointers).length < 2) {
          pinch = null;
          refreshAfterViewChange();
        }
        drag = null;
        return;
      }
      if (drag && drag.id === e.pointerId) {
        var moved = drag.moved;
        drag = null;
        if (!moved && !wasPinch && inPlot(p.x, p.y)) {
          if (e.pointerType !== 'mouse') tooltip.hidden = true;
          setMarker(fromPx(p.x));
          if (e.pointerType === 'mouse') hideHover();
          return;
        }
        if (moved) refreshAfterViewChange();
        else if (e.pointerType === 'mouse') updateHover(e);
      }
    }
    function onWheel(e) {
      if (e.ctrlKey) return;
      e.preventDefault();
      var p = localPoint(e);
      if (!inPlot(p.x, p.y)) return;
      var factor = e.deltaY > 0 ? 1.16 : 1 / 1.16;
      zoomAt(p.x, p.y, factor);
      hover = null;
      tooltip.hidden = true;
      redraw();
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(function () { if (!destroyed) refreshAfterViewChange(); }, 260);
    }
    function zoomAt(px, py, factor) {
      var ux = clamp((px - geom.padL) / geom.plotW, 0, 1);
      var uy = clamp((py - geom.padT) / geom.plotH, 0, 1);
      var ax = state.xmin + ux * (state.xmax - state.xmin);
      var ay = state.ymax - uy * (state.ymax - state.ymin);
      var nx = clamp((state.xmax - state.xmin) * factor, 1e-4, 1e6);
      var ny = clamp((state.ymax - state.ymin) * factor, 1e-4, 1e6);
      state.xmin = ax - ux * nx;
      state.xmax = state.xmin + nx;
      state.ymax = ay + uy * ny;
      state.ymin = state.ymax - ny;
      state.autoY = false;
    }
    function zoomCenter(factor) {
      var px = geom.padL + geom.plotW / 2;
      var py = geom.padT + geom.plotH / 2;
      zoomAt(px, py, factor);
      refreshAfterViewChange();
    }

    /* ---------- 控件事件 ---------- */
    rowsEl.addEventListener('input', function (e) {
      var input = e.target.closest ? e.target.closest('[data-g-expr]') : null;
      if (!input) return;
      var idx = parseInt(input.getAttribute('data-g-expr'), 10);
      if (isNaN(idx)) return;
      state.exprs[idx] = input.value;
      setTimer('expr', function () {
        if (destroyed) return;
        compileAll();
        if (state.autoY) computeAutoY();
        computeZeros();
        updateLegend();
        updateAnalysis();
        updateTable();
        redraw();
        saveState(state);
      }, 220);
    });
    rowsEl.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-g-remove]') : null;
      if (!btn) return;
      var idx = parseInt(btn.getAttribute('data-g-remove'), 10);
      if (isNaN(idx) || state.exprs.length <= 1) return;
      state.exprs.splice(idx, 1);
      renderRows();
      refreshAll();
    });
    var addBtn = root.querySelector('#g-add');
    if (addBtn) addBtn.addEventListener('click', function () {
      if (state.exprs.length >= 3) return;
      state.exprs.push('');
      renderRows();
      var inputs = rowsEl.querySelectorAll('[data-g-expr]');
      if (inputs.length) inputs[inputs.length - 1].focus();
      compileAll();
      redraw();
    });
    presetsEl.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-g-preset]') : null;
      if (!btn) return;
      var p = PRESETS[parseInt(btn.getAttribute('data-g-preset'), 10)];
      if (!p) return;
      state.exprs = p.multi ? p.multi.slice() : [p.expr];
      state.xmin = p.xr[0]; state.xmax = p.xr[1];
      state.baseRange = p.xr.slice();
      state.autoY = true; state.markers = [];
      renderRows();
      refreshAll();
    });
    xminInput.addEventListener('change', function () {
      var a = parseFloat(xminInput.value), b = parseFloat(xmaxInput.value);
      if (!isFinite(a) || !isFinite(b) || !(b > a + 1e-6)) {
        syncInputs(true);
        return;
      }
      state.xmin = a; state.xmax = b;
      if (state.autoY) computeAutoY();
      refreshAfterViewChange();
    });
    xmaxInput.addEventListener('change', function () { xminInput.dispatchEvent(new Event('change')); });
    markersInput.addEventListener('change', function () {
      var parts = markersInput.value.split(/[,，\s]+/).filter(Boolean);
      var out = [], bad = [];
      parts.forEach(function (p) {
        try {
          var c = compile(p);
          var v = c.fn(0);
          if (isFinite(v) && Math.abs(v) < 1e12) out.push(Number(v.toFixed(4)));
          else bad.push(p);
        } catch (e) { bad.push(p); }
      });
      out.sort(function (a, b) { return a - b; });
      out = out.filter(function (v, i) { return i === 0 || Math.abs(v - out[i - 1]) > 1e-9; });
      state.markers = out.slice(0, 12);
      markerErrEl.textContent = bad.length ? '无法识别的 x：' + bad.join('、') : '';
      syncInputs(true);
      updateTable();
      redraw();
      saveState(state);
    });
    showZerosEl.addEventListener('change', function () {
      state.showZeros = showZerosEl.checked;
      computeZeros();
      updateAnalysis();
      redraw();
      saveState(state);
    });
    showYintEl.addEventListener('change', function () {
      state.showYint = showYintEl.checked;
      redraw();
      saveState(state);
    });
    var zoomIn = root.querySelector('#g-zoom-in');
    var zoomOut = root.querySelector('#g-zoom-out');
    var fitBtn = root.querySelector('#g-fit');
    var resetBtn = root.querySelector('#g-reset');
    if (zoomIn) zoomIn.addEventListener('click', function () { zoomCenter(0.8); });
    if (zoomOut) zoomOut.addEventListener('click', function () { zoomCenter(1.25); });
    if (fitBtn) fitBtn.addEventListener('click', function () {
      state.autoY = true;
      computeAutoY();
      refreshAfterViewChange();
    });
    if (resetBtn) resetBtn.addEventListener('click', function () {
      var br = state.baseRange || [-6, 6];
      state.xmin = br[0]; state.xmax = br[1];
      state.autoY = true;
      computeAutoY();
      refreshAfterViewChange();
    });

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', function (e) { if (!drag && !pinch && e.pointerType === 'mouse') hideHover(); });
    canvas.addEventListener('wheel', onWheel, { passive: false });

    var resizeObs = null;
    function onResize() { redraw(); }
    if ('ResizeObserver' in window) {
      resizeObs = new ResizeObserver(function () { redraw(); });
      resizeObs.observe(wrap);
    } else {
      window.addEventListener('resize', onResize);
    }

    renderRows();
    renderPresets();
    syncInputs(true);
    compileAll();
    if (state.autoY) computeAutoY();
    computeZeros();
    updateLegend();
    updateAnalysis();
    updateTable();
    redraw();

    function setExpressions(exprs, range) {
      var list = Array.isArray(exprs) ? exprs.slice(0, 3) : [String(exprs || '')];
      list = list.map(function (x) { return String(x == null ? '' : x).trim(); }).filter(Boolean);
      if (!list.length) return false;
      state.exprs = list;
      if (Array.isArray(range) && range.length === 2) {
        var a = Number(range[0]), b = Number(range[1]);
        if (isFinite(a) && isFinite(b) && b > a + 0.1 && Math.abs(a) <= 1000 && Math.abs(b) <= 1000) {
          state.xmin = a;
          state.xmax = b;
          state.baseRange = [a, b];
        }
      }
      state.autoY = true;
      state.markers = [];
      renderRows();
      refreshAll();
      saveState(state);
      return true;
    }

    return {
      setExpressions: setExpressions,
      getExpressions: function () { return state.exprs.slice(); },
      saveNow: function () { saveState(state); },
      destroy: function () {
        destroyed = true;
        if (raf) cancelAnimationFrame(raf);
        Object.keys(timers).forEach(function (k) { clearTimeout(timers[k]); });
        clearTimeout(wheelTimer);
        if (resizeObs) resizeObs.disconnect(); else window.removeEventListener('resize', onResize);
      }
    };
  }

  window.FunctionGraph = { compile: compile, presets: PRESETS };
  window.GraphTool = { mount: mount };
})();
