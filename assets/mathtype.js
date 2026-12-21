/* 本地数学排版引擎：把线性写法转换成高中课本式样（指数、下标、分数、根号、函数名等）。
   不依赖网络，供 assets/app.js 通过 window.MathType.format(text) 调用。 */
(function () {
  'use strict';

  var SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '−', '⁼': '=', '⁽': '(', '⁾': ')', 'ⁿ': 'n', 'ⁱ': 'i', 'ˣ': 'x', 'ʸ': 'y' };
  var SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', '₊': '+', '₋': '−', '₌': '=', '₍': '(', '₎': ')', 'ₙ': 'n', 'ₖ': 'k', 'ₘ': 'm', 'ₐ': 'a', 'ₑ': 'e', 'ₒ': 'o', 'ₓ': 'x', 'ᵢ': 'i', 'ⱼ': 'j', 'ᵣ': 'r', 'ᵤ': 'u', 'ᵥ': 'v' };
  var FRAC = { '½': [1, 2], '⅓': [1, 3], '⅔': [2, 3], '¼': [1, 4], '¾': [3, 4], '⅕': [1, 5], '⅖': [2, 5], '⅗': [3, 5], '⅘': [4, 5], '⅙': [1, 6], '⅚': [5, 6], '⅛': [1, 8], '⅜': [3, 8], '⅝': [5, 8], '⅞': [7, 8] };
  var FUNC_RE = /^(arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|log|lg|ln|lim|max|min)/;
  var EXTRA = '+−-*/^_=<>≤≥≠≈≡±∓·×÷()[]{},.;:!|′″°…√∛∜∞⟨⟩∠△⊥∥∴∵∈∉⊆⊂⊃∪∩∅∀∃⇒⇔→←↔¬∑∏∫∂∁%Ā\u0304';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function isMathChar(ch) {
    if (!ch) return false;
    if (/[A-Za-z0-9]/.test(ch)) return true;
    if (/[\u0370-\u03ff]/.test(ch)) return true;
    if (SUP[ch] || SUB[ch] || FRAC[ch]) return true;
    return EXTRA.indexOf(ch) >= 0;
  }

  function fracHTML(top, bottom) {
    return '<span class="mt-frac"><span class="mt-frac-top">' + top + '</span><span class="mt-frac-bot">' + bottom + '</span></span>';
  }

  function findMatching(s, start, open, close) {
    var stack = [close];
    for (var k = start + 1; k < s.length; k++) {
      var c = s[k];
      if (c === '(') stack.push(')');
      else if (c === '[') stack.push(']');
      else if (c === '{') stack.push('}');
      else if (c === ')' || c === ']' || c === '}') {
        if (stack[stack.length - 1] !== c) return -1;
        stack.pop();
        if (!stack.length) return k;
      }
    }
    return -1;
  }

  function findBar(s, start) {
    var depth = 0;
    for (var k = start; k < s.length; k++) {
      var c = s[k];
      if (c === '(' || c === '[' || c === '{') depth++;
      else if (c === ')' || c === ']' || c === '}') {
        if (depth === 0) return -1;
        depth--;
      } else if (c === '|' && depth === 0) {
        return k;
      }
    }
    return -1;
  }

  function parseRadical(s, i) {
    var j = i + 1;
    if (s[j] === '(') {
      var end = findMatching(s, j, '(', ')');
      if (end > j) {
        return { html: '<span class="mt-sqrt"><span class="mt-rad">' + typesetExpr(s.slice(j + 1, end)) + '</span></span>', next: end + 1 };
      }
    }
    var k = j;
    if (k < s.length) {
      if (/[0-9]/.test(s[k])) { while (k < s.length && /[0-9.]/.test(s[k])) k++; }
      else if (/[A-Za-z\u0370-\u03ff]/.test(s[k])) { k++; }
      else if (FRAC[s[k]]) { k++; }
      else { k++; }
    }
    var inner = s.slice(j, k);
    return { html: '<span class="mt-sqrt"><span class="mt-rad">' + (inner ? typesetExpr(inner) : '') + '</span></span>', next: k };
  }

  function readScriptArg(s, pos) {
    if (pos >= s.length) return { raw: '', next: pos };
    var ch = s[pos];
    if (ch === '{' || ch === '(') {
      var close = ch === '{' ? '}' : ')';
      var end = findMatching(s, pos, ch, close);
      if (end > pos) return { raw: s.slice(pos + 1, end), next: end + 1 };
    }
    if (ch === '+' || ch === '−' || ch === '-' || ch === '±') {
      var k = pos + 1;
      if (k < s.length && /[0-9]/.test(s[k])) { while (k < s.length && /[0-9.]/.test(s[k])) k++; }
      else if (k < s.length && /[A-Za-z\u0370-\u03ff]/.test(s[k])) k++;
      return { raw: s.slice(pos, k), next: k };
    }
    if (/[0-9]/.test(ch)) {
      var kn = pos;
      while (kn < s.length && /[0-9.]/.test(s[kn])) kn++;
      return { raw: s.slice(pos, kn), next: kn };
    }
    if (/[A-Za-z\u0370-\u03ff]/.test(ch)) {
      var ka = pos;
      while (ka < s.length && /[A-Za-z0-9\u0370-\u03ff]/.test(s[ka])) ka++;
      return { raw: s.slice(pos, ka), next: ka };
    }
    return { raw: ch, next: pos + 1 };
  }

  function applyPostfix(els, s, i) {
    if (!els.length || els[els.length - 1].kind !== 'atom') return i;
    var last = els[els.length - 1];
    var n = s.length;
    var touched = false;
    while (i < n) {
      var ch = s[i];
      if (ch === '!' || ch === '′' || ch === "'" || ch === '%') {
        last.html += '<span class="mt-post">' + (ch === "'" ? '′' : esc(ch)) + '</span>';
        i++;
        touched = true;
        continue;
      }
      if (ch === '^' || ch === '_') {
        var arg = readScriptArg(s, i + 1);
        var inner = typesetExpr(arg.raw);
        if (ch === '^') last._sup = (last._sup || '') + inner;
        else last._sub = (last._sub || '') + inner;
        i = arg.next;
        touched = true;
        continue;
      }
      if (SUP[ch] || SUB[ch]) {
        var isSup = !!SUP[ch];
        var run = '';
        while (i < n && (SUP[s[i]] || SUB[s[i]])) {
          if (!!SUP[s[i]] !== isSup) break;
          run += (SUP[s[i]] || SUB[s[i]]);
          i++;
        }
        var mapped = typesetExpr(run);
        if (isSup) last._sup = (last._sup || '') + mapped;
        else last._sub = (last._sub || '') + mapped;
        touched = true;
        continue;
      }
      break;
    }
    if (touched) last.canStripParen = false;
    if (last._sup && last._sub) {
      last.html += '<span class="mt-scr"><span class="mt-sup">' + last._sup + '</span><span class="mt-sub">' + last._sub + '</span></span>';
    } else if (last._sup) {
      last.html += '<sup>' + last._sup + '</sup>';
    } else if (last._sub) {
      last.html += '<sub>' + last._sub + '</sub>';
    }
    last._sup = null;
    last._sub = null;
    return i;
  }

  function trimRange(els, a, b) {
    while (a < b && (els[a].kind === 'space' || els[a].kind === 'mul')) a++;
    while (b > a && (els[b - 1].kind === 'space' || els[b - 1].kind === 'mul')) b--;
    return [a, b];
  }

  function rangeHasAtom(els, a, b) {
    for (var k = a; k < b; k++) {
      if (els[k].kind === 'atom') return true;
    }
    return false;
  }

  function rangeHtml(els, a, b, stripParen) {
    if (stripParen && b - a === 1 && els[a].canStripParen) return els[a].groupInner;
    var out = '';
    for (var k = a; k < b; k++) out += els[k].html;
    return out;
  }

  function combineFractions(els) {
    var guard = 0;
    while (guard++ < 200) {
      var found = false;
      for (var idx = 0; idx < els.length; idx++) {
        var el = els[idx];
        if (el.kind !== 'op' || el.raw !== '/') continue;
        var s = idx;
        while (s - 1 >= 0 && (els[s - 1].kind === 'atom' || els[s - 1].kind === 'space' || els[s - 1].kind === 'mul')) s--;
        var e = idx + 1;
        while (e < els.length && (els[e].kind === 'atom' || els[e].kind === 'space' || els[e].kind === 'mul')) e++;
        var lr = trimRange(els, s, idx);
        var rr = trimRange(els, idx + 1, e);
        if (lr[1] > lr[0] && rr[1] > rr[0] && rangeHasAtom(els, lr[0], lr[1]) && rangeHasAtom(els, rr[0], rr[1])) {
          var top = rangeHtml(els, lr[0], lr[1], true);
          var bottom = rangeHtml(els, rr[0], rr[1], true);
          els.splice(lr[0], rr[1] - lr[0], { kind: 'atom', html: fracHTML(top, bottom) });
          found = true;
          break;
        }
      }
      if (!found) break;
    }
    var out = '';
    for (var i = 0; i < els.length; i++) out += els[i].html;
    return out;
  }

  function typesetExpr(src) {
    var els = [];
    var i = 0;
    var n = src.length;

    function pushAtom(html, extra) {
      var el = { kind: 'atom', html: html };
      if (extra) {
        for (var key in extra) if (Object.prototype.hasOwnProperty.call(extra, key)) el[key] = extra[key];
      }
      els.push(el);
      return el;
    }
    function pushOp(raw, html, kind) {
      els.push({ kind: kind || 'op', raw: raw, html: html });
    }

    while (i < n) {
      var ch = src[i];

      if (/\s/.test(ch)) {
        while (i < n && /\s/.test(src[i])) i++;
        els.push({ kind: 'space', html: ' ' });
        continue;
      }

      var rootMatch = /^([⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ⁺⁻]+)√/.exec(src.slice(i));
      if (rootMatch) {
        var idxRaw = '';
        for (var ri = 0; ri < rootMatch[1].length; ri++) idxRaw += (SUP[rootMatch[1][ri]] || rootMatch[1][ri]);
        i += rootMatch[1].length;
        var radRoot = parseRadical(src, i);
        pushAtom('<sup class="mt-rootidx">' + typesetExpr(idxRaw) + '</sup>' + radRoot.html);
        i = radRoot.next;
        i = applyPostfix(els, src, i);
        continue;
      }

      if (ch === '√') {
        var rad = parseRadical(src, i);
        pushAtom(rad.html);
        i = rad.next;
        i = applyPostfix(els, src, i);
        continue;
      }

      if (ch === '(' || ch === '[' || ch === '{') {
        var close = ch === '(' ? ')' : ch === '[' ? ']' : '}';
        var end = findMatching(src, i, ch, close);
        if (end > i) {
          var innerHtml = typesetExpr(src.slice(i + 1, end));
          pushAtom('<span class="mt-br">' + esc(ch) + '</span>' + innerHtml + '<span class="mt-br">' + esc(close) + '</span>', {
            canStripParen: ch === '(',
            groupInner: innerHtml
          });
          i = end + 1;
          i = applyPostfix(els, src, i);
          continue;
        }
      }

      if (ch === '|') {
        var bend = findBar(src, i + 1);
        if (bend > i + 1) {
          var binh = typesetExpr(src.slice(i + 1, bend));
          pushAtom('<span class="mt-bar">|</span>' + binh + '<span class="mt-bar">|</span>');
          i = bend + 1;
          i = applyPostfix(els, src, i);
          continue;
        }
        pushOp('|', '<span class="mt-bar">|</span>', 'op');
        i++;
        continue;
      }

      var sqrtWord = /^sqrt\s*\(/.exec(src.slice(i));
      if (sqrtWord) {
        var sp = i + sqrtWord[0].length - 1;
        var send = findMatching(src, sp, '(', ')');
        if (send > sp) {
          pushAtom('<span class="mt-sqrt"><span class="mt-rad">' + typesetExpr(src.slice(sp + 1, send)) + '</span></span>');
          i = send + 1;
          i = applyPostfix(els, src, i);
          continue;
        }
      }

      if (/[A-Za-z]/.test(ch)) {
        var fm = FUNC_RE.exec(src.slice(i));
        if (fm) {
          pushAtom('<span class="mt-fn">' + fm[1] + '</span>');
          i += fm[1].length;
          i = applyPostfix(els, src, i);
          continue;
        }
        pushAtom('<span class="mt-var">' + ch + '</span>');
        i++;
        i = applyPostfix(els, src, i);
        continue;
      }

      if (/[\u0370-\u03ff]/.test(ch)) {
        if (ch === 'π') pushAtom('<span class="mt-c">π</span>');
        else if (/[\u0391-\u03a9]/.test(ch)) pushAtom('<span class="mt-c">' + ch + '</span>');
        else pushAtom('<span class="mt-var">' + ch + '</span>');
        i++;
        i = applyPostfix(els, src, i);
        continue;
      }

      if (/[0-9]/.test(ch)) {
        var jn = i;
        while (jn < n && /[0-9]/.test(src[jn])) jn++;
        if (src[jn] === '.' && /[0-9]/.test(src[jn + 1] || '')) {
          jn++;
          while (jn < n && /[0-9]/.test(src[jn])) jn++;
        }
        pushAtom('<span class="mt-n">' + src.slice(i, jn) + '</span>');
        i = jn;
        i = applyPostfix(els, src, i);
        continue;
      }

      if (FRAC[ch]) {
        var fr = FRAC[ch];
        pushAtom(fracHTML('<span class="mt-n">' + fr[0] + '</span>', '<span class="mt-n">' + fr[1] + '</span>'));
        i++;
        i = applyPostfix(els, src, i);
        continue;
      }

      if (SUP[ch] || SUB[ch]) {
        var isSup = !!SUP[ch];
        var run = '';
        while (i < n && (SUP[src[i]] || SUB[src[i]])) {
          if (!!SUP[src[i]] !== isSup) break;
          run += (SUP[src[i]] || SUB[src[i]]);
          i++;
        }
        pushAtom((isSup ? '<sup>' : '<sub>') + typesetExpr(run) + (isSup ? '</sup>' : '</sub>'));
        continue;
      }

      if (ch === '∁') {
        pushAtom('<span class="mt-c">∁</span>');
        i++;
        i = applyPostfix(els, src, i);
        continue;
      }

      var two = src.substr(i, 2);
      if (two === '<=' || two === '>=' || two === '!=' || two === '=>' || two === '->') {
        var rep = two === '<=' ? '≤' : two === '>=' ? '≥' : two === '!=' ? '≠' : two === '=>' ? '⇒' : '→';
        pushOp(two, '<span class="mt-op">' + rep + '</span>', 'op');
        i += 2;
        continue;
      }

      if (ch === '·' || ch === '×' || ch === '*') {
        pushOp(ch, '<span class="mt-op mt-tight">' + (ch === '*' ? '·' : esc(ch)) + '</span>', 'mul');
        i++;
        continue;
      }

      if (ch === '+' || ch === '−' || ch === '-') {
        var prev = null;
        for (var pi = els.length - 1; pi >= 0; pi--) {
          if (els[pi].kind !== 'space') { prev = els[pi]; break; }
        }
        var unary = !prev || prev.kind !== 'atom';
        pushOp(ch, '<span class="mt-op' + (unary ? ' mt-unary' : '') + '">' + esc(ch === '-' ? '−' : ch) + '</span>', 'op');
        i++;
        continue;
      }

      if ('=<>≤≥≠≈±∓→←⇒⇔∈∉⊆⊂⊃∪∩⊥∥∠△°∞∴∵'.indexOf(ch) >= 0) {
        pushOp(ch, '<span class="mt-op">' + esc(ch) + '</span>', 'op');
        i++;
        continue;
      }

      if (ch === ',' || ch === ';' || ch === ':') {
        pushOp(ch, '<span class="mt-p">' + esc(ch) + '</span>', 'op');
        i++;
        continue;
      }

      if (ch === '!' || ch === '′' || ch === "'" || ch === '%') {
        pushOp(ch, '<span class="mt-post">' + esc(ch === "'" ? '′' : ch) + '</span>', 'op');
        i++;
        continue;
      }

      pushOp(ch, '<span class="mt-c">' + esc(ch) + '</span>', 'op');
      i++;
    }

    return combineFractions(els);
  }

  function format(text) {
    var s = text == null ? '' : String(text);
    var out = '';
    var buf = '';

    function flush() {
      if (!buf) return;
      var lead = (/^\s*/.exec(buf) || [''])[0];
      var trail = (/\s*$/.exec(buf) || [''])[0];
      var core = buf.slice(lead.length, buf.length - trail.length);
      if (core) out += esc(lead) + '<span class="mth">' + typesetExpr(core) + '</span>' + esc(trail);
      else out += esc(buf);
      buf = '';
    }

    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === 'h' || ch === 'H') {
        var urlMatch = /^https?:\/\/[^\s，。；、）)]+/i.exec(s.slice(i));
        if (urlMatch) {
          flush();
          out += esc(urlMatch[0]);
          i += urlMatch[0].length - 1;
          continue;
        }
      }
      if (isMathChar(ch)) {
        buf += ch;
      } else if (/\s/.test(ch) && buf) {
        var j = i;
        while (j < s.length && /\s/.test(s[j])) j++;
        if (j < s.length && isMathChar(s[j])) {
          buf += ' ';
          i = j - 1;
        } else {
          flush();
          out += esc(ch);
        }
      } else {
        flush();
        out += esc(ch);
      }
    }
    flush();
    return out;
  }

  window.MathType = { format: format };
})();
