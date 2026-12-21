/* Supabase 云同步（邮箱 + 密码，直接调用 REST/Auth/Storage，无需外部 SDK）。 */
(function () {
  'use strict';

  var CFG_KEY = 'mathpass:cloud-config';
  var SESS_KEY = 'mathpass:cloud-session';
  var META_KEY = 'mathpass:cloud-meta';
  var BUCKET = 'wrong-images';

  var hooks = null;
  var syncing = null;
  var pendingAgain = false;
  var scheduledTimer = null;
  var listenersBound = false;
  var lastFocusSync = 0;

  function loadJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }
  function getConfig() {
    var c = loadJson(CFG_KEY, null);
    return (c && typeof c === 'object') ? { url: c.url || '', anonKey: c.anonKey || '' } : { url: '', anonKey: '' };
  }
  function getSession() {
    var s = loadJson(SESS_KEY, null);
    return (s && s.access_token) ? s : null;
  }
  function saveSession(data, existingUser) {
    if (!data || !data.access_token) return null;
    var prev = getSession() || {};
    var sess = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || prev.refresh_token || '',
      expires_at: data.expires_at || (Math.floor(Date.now() / 1000) + (Number(data.expires_in) || 3600)),
      user: data.user || existingUser || prev.user || null
    };
    saveJson(SESS_KEY, sess);
    return sess;
  }
  function clearSession() { try { localStorage.removeItem(SESS_KEY); } catch (e) { /* ignore */ } }
  function getMeta() {
    var m = loadJson(META_KEY, null);
    if (!m || typeof m !== 'object') m = {};
    return {
      stateUpdatedAt: Number(m.stateUpdatedAt) || 0,
      tombstones: (m.tombstones && typeof m.tombstones === 'object') ? m.tombstones : {},
      lastSync: Number(m.lastSync) || 0,
      lastSummary: m.lastSummary || null
    };
  }
  function saveMeta(m) { saveJson(META_KEY, m); }

  function normalizeUrl(url) {
    var u = String(url || '').trim().replace(/\/+$/, '');
    u = u.replace(/\/(rest|auth|storage)\/v1$/i, '');
    return u.replace(/\/+$/, '');
  }
  function validateAnonKey(key) {
    var k = String(key || '').trim();
    if (!k) throw new Error('请填写 anon / publishable key');
    var parts = k.split('.');
    if (parts.length === 3) {
      try {
        var b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        var payload = JSON.parse(atob(b64));
        if (payload && payload.role === 'service_role') {
          throw new Error('不能在前端使用 service_role key，请改用 anon / publishable key');
        }
      } catch (e) {
        if (/service_role/.test(e && e.message ? e.message : '')) throw e;
      }
    }
    return k;
  }
  function setConfig(url, anonKey) {
    var u = normalizeUrl(url);
    if (!/^https?:\/\//i.test(u)) throw new Error('Project URL 需要以 https:// 开头');
    var key = validateAnonKey(anonKey);
    var prev = getConfig();
    var cfg = { url: u, anonKey: key };
    saveJson(CFG_KEY, cfg);
    if (prev.url && prev.url !== u) clearSession();
    return cfg;
  }

  function authHeaders(token, json) {
    var cfg = getConfig();
    var h = { apikey: cfg.anonKey };
    if (json) h['Content-Type'] = 'application/json';
    if (token) h.Authorization = 'Bearer ' + token;
    return h;
  }
  function msgFrom(data, status) {
    var m = '';
    if (data) {
      m = data.msg || data.message || data.error_description || (typeof data.error === 'string' ? data.error : (data.error && data.error.message)) || '';
    }
    if (!m) m = '请求失败（HTTP ' + status + '）';
    var s = String(m);
    if (/Invalid login credentials/i.test(s)) return '邮箱或密码不正确';
    if (/User already registered/i.test(s)) return '该邮箱已注册，请直接点“登录”';
    if (/Password should be at least/i.test(s)) return '密码至少需要 6 位';
    if (/Email not confirmed/i.test(s)) return '项目仍开启邮箱验证，请到 Supabase 后台关闭 Confirm email 后再登录';
    if (/Invalid API key/i.test(s)) return 'anon key 不正确，请检查 Supabase 配置';
    if (/relation .* does not exist/i.test(s)) return '云端数据表不存在，请先在 Supabase SQL Editor 运行 supabase-setup.sql';
    if (/Bucket not found/i.test(s)) return 'Storage 存储桶不存在，请先运行 supabase-setup.sql';
    return s;
  }
  async function readResponse(res) {
    var txt = await res.text();
    var data = null;
    if (txt) { try { data = JSON.parse(txt); } catch (e) { data = null; } }
    if (!res.ok) throw new Error(msgFrom(data, res.status));
    return data;
  }

  async function authRequest(path, body, token) {
    var cfg = getConfig();
    if (!cfg.url) throw new Error('请先填写 Supabase 配置');
    var res;
    try {
      res = await fetch(cfg.url + path, {
        method: 'POST',
        headers: authHeaders(token, true),
        body: JSON.stringify(body || {})
      });
    } catch (e) {
      throw new Error('无法连接 Supabase：请检查网络，以及 Project URL 是否正确');
    }
    return readResponse(res);
  }

  async function signUp(email, password) {
    var e = String(email || '').trim();
    if (!e || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error('请输入正确的邮箱地址');
    if (!password || String(password).length < 6) throw new Error('密码至少需要 6 位');
    var data = await authRequest('/auth/v1/signup', { email: e, password: password });
    var sessData = (data && data.session && data.session.access_token) ? data.session : (data && data.access_token ? data : null);
    if (sessData) {
      var user = sessData.user || (data && data.user) || { email: e };
      var saved = saveSession(sessData, user);
      return saved;
    }
    throw new Error('注册请求已提交，但项目仍要求邮箱验证。请到 Supabase 后台 Authentication → Providers → Email 关闭 “Confirm email”，删掉这条未验证用户后再注册。');
  }

  async function signIn(email, password) {
    var e = String(email || '').trim();
    if (!e || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error('请输入正确的邮箱地址');
    if (!password) throw new Error('请输入密码');
    var data = await authRequest('/auth/v1/token?grant_type=password', { email: e, password: password });
    if (!data || !data.access_token) throw new Error('登录失败：接口未返回会话');
    return saveSession(data);
  }

  async function signOut() {
    var sess = getSession();
    var cfg = getConfig();
    if (sess && cfg.url) {
      try {
        await fetch(cfg.url + '/auth/v1/logout', { method: 'POST', headers: authHeaders(sess.access_token, false) });
      } catch (e) { /* 离线也允许退出本地会话 */ }
    }
    clearSession();
  }

  async function ensureToken(force) {
    var cfg = getConfig();
    if (!cfg.url || !cfg.anonKey) throw new Error('请先填写 Supabase 配置');
    var sess = getSession();
    if (!sess) throw new Error('请先登录云同步');
    if (!force && sess.expires_at && Number(sess.expires_at) * 1000 > Date.now() + 60000) return sess.access_token;
    if (!sess.refresh_token) { clearSession(); throw new Error('登录已过期，请重新登录'); }
    var res;
    try {
      res = await fetch(cfg.url + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: authHeaders(null, true),
        body: JSON.stringify({ refresh_token: sess.refresh_token })
      });
    } catch (e) {
      throw new Error('无法连接 Supabase：请检查网络');
    }
    if (!res.ok) {
      clearSession();
      throw new Error('登录已过期，请重新登录');
    }
    var data = await res.json();
    var saved = saveSession(data, sess.user);
    if (!saved) { clearSession(); throw new Error('登录已过期，请重新登录'); }
    return saved.access_token;
  }

  async function rest(method, path, opts) {
    opts = opts || {};
    var cfg = getConfig();
    var token = await ensureToken();
    async function go(tok) {
      var headers = { apikey: cfg.anonKey, Authorization: 'Bearer ' + tok };
      if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
      if (opts.prefer) headers.Prefer = opts.prefer;
      return fetch(cfg.url + path, {
        method: method,
        headers: headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
      });
    }
    var res;
    try { res = await go(token); }
    catch (e) { throw new Error('无法连接 Supabase：请检查网络'); }
    if (res.status === 401) {
      token = await ensureToken(true);
      try { res = await go(token); }
      catch (e) { throw new Error('无法连接 Supabase：请检查网络'); }
    }
    return readResponse(res);
  }

  function storagePath(path) {
    return String(path || '').split('/').map(encodeURIComponent).join('/');
  }
  function dataURLtoBlob(dataUrl) {
    var parts = String(dataUrl || '').split(',');
    var m = (parts[0] || '').match(/:(.*?);/);
    var mime = m ? m[1] : 'image/jpeg';
    var bin = atob(parts[1] || '');
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  function blobToDataURL(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(new Error('图片读取失败')); };
      r.readAsDataURL(blob);
    });
  }
  async function storageUpload(path, dataUrl) {
    var cfg = getConfig();
    var token = await ensureToken();
    var blob = dataURLtoBlob(dataUrl);
    var res;
    try {
      res = await fetch(cfg.url + '/storage/v1/object/' + BUCKET + '/' + storagePath(path), {
        method: 'POST',
        headers: {
          apikey: cfg.anonKey,
          Authorization: 'Bearer ' + token,
          'Content-Type': blob.type || 'image/jpeg',
          'x-upsert': 'true'
        },
        body: blob
      });
    } catch (e) { throw new Error('图片上传失败：网络异常'); }
    if (!res.ok) {
      var txt = await res.text();
      var data = null;
      try { data = JSON.parse(txt); } catch (e) { /* ignore */ }
      throw new Error('图片上传失败：' + msgFrom(data, res.status));
    }
  }
  async function storageDownload(path) {
    var cfg = getConfig();
    var token = await ensureToken();
    var res;
    try {
      res = await fetch(cfg.url + '/storage/v1/object/' + BUCKET + '/' + storagePath(path), {
        headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + token }
      });
    } catch (e) { return null; }
    if (!res.ok) return null;
    try {
      var blob = await res.blob();
      return await blobToDataURL(blob);
    } catch (e) { return null; }
  }
  async function storageDelete(path) {
    try {
      var cfg = getConfig();
      var token = await ensureToken();
      await fetch(cfg.url + '/storage/v1/object/' + BUCKET + '/' + storagePath(path), {
        method: 'DELETE',
        headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + token }
      });
    } catch (e) { /* ignore */ }
  }

  async function deleteCloudRecord(userId, id, imagePaths) {
    var list = Array.isArray(imagePaths) ? imagePaths : [];
    await rest('DELETE', '/rest/v1/wrong_questions?id=eq.' + encodeURIComponent(id) + '&user_id=eq.' + encodeURIComponent(userId), { method: 'DELETE', prefer: 'return=minimal' });
    for (var i = 0; i < list.length; i++) await storageDelete(list[i]);
  }

  async function uploadRecordImages(userId, w, oldPaths) {
    var images = Array.isArray(w.images) ? w.images : [];
    var safeId = String(w.id).replace(/[^A-Za-z0-9_-]/g, '_');
    var paths = [];
    for (var i = 0; i < images.length; i++) {
      var p = userId + '/' + safeId + '/' + i + '.jpg';
      await storageUpload(p, images[i]);
      paths.push(p);
    }
    var old = Array.isArray(oldPaths) ? oldPaths : [];
    for (var k = 0; k < old.length; k++) {
      if (paths.indexOf(old[k]) < 0) await storageDelete(old[k]);
    }
    return paths;
  }

  function summaryText(s) {
    if (!s) return '';
    var parts = [];
    if (s.pushed) parts.push('上传 ' + s.pushed + ' 道');
    if (s.pulled) parts.push('下载 ' + s.pulled + ' 道');
    if (s.deleted) parts.push('同步删除 ' + s.deleted + ' 项');
    if (s.statePulled) parts.push('已恢复学习进度');
    if (s.statePushed) parts.push('已上传学习进度');
    return parts.length ? parts.join('，') : '已是最新';
  }

  async function syncNow(opts) {
    opts = opts || {};
    if (!hooks) throw new Error('同步模块尚未初始化');
    if (syncing) { pendingAgain = true; return syncing; }
    var cfg = getConfig();
    if (!cfg.url || !cfg.anonKey) throw new Error('请先填写并保存 Supabase 配置');
    var sess = getSession();
    if (!sess || !sess.user || !sess.user.id) throw new Error('请先登录云同步');
    var userId = sess.user.id;

    syncing = (async function () {
      try {
        await ensureToken();
        sess = getSession();
        if (!sess || !sess.user || !sess.user.id) throw new Error('登录已过期，请重新登录');
        userId = sess.user.id;
        var m = getMeta();
        var results = await Promise.all([
          rest('GET', '/rest/v1/wrong_questions?select=id,record,image_paths,updated_at&user_id=eq.' + encodeURIComponent(userId)),
          rest('GET', '/rest/v1/user_state?select=data,updated_at&user_id=eq.' + encodeURIComponent(userId))
        ]);
        var cloudRows = Array.isArray(results[0]) ? results[0] : [];
        var cloudState = (Array.isArray(results[1]) && results[1][0]) ? results[1][0] : null;
        var cloudMap = {};
        cloudRows.forEach(function (r) { if (r && r.id) cloudMap[r.id] = r; });

        var tombs = {};
        Object.keys(m.tombstones || {}).forEach(function (id) { tombs[id] = Number(m.tombstones[id]) || 0; });
        if (cloudState && cloudState.data && Array.isArray(cloudState.data.deleted)) {
          cloudState.data.deleted.forEach(function (t) {
            if (t && t.id) tombs[t.id] = Math.max(tombs[t.id] || 0, Number(t.at) || 0);
          });
        }
        var cutoff = Date.now() - 120 * 24 * 3600 * 1000;
        Object.keys(tombs).forEach(function (id) { if (tombs[id] < cutoff) delete tombs[id]; });

        var pushed = 0, pulled = 0, deleted = 0, statePulled = false, statePushed = false, errors = 0;

        // 1. 同步删除（墓碑）
        var tombIds = Object.keys(tombs);
        for (var ti = 0; ti < tombIds.length; ti++) {
          var tid = tombIds[ti];
          var tat = tombs[tid];
          var locals = hooks.getWrongs();
          var localRec = null;
          for (var li = 0; li < locals.length; li++) if (locals[li].id === tid) { localRec = locals[li]; break; }
          var localTime = localRec ? (localRec.updatedAt || localRec.createdAt || 0) : 0;
          if (localRec && localTime > tat + 20) { delete tombs[tid]; continue; }
          var crow = cloudMap[tid];
          if (crow && (Number(crow.updated_at) || 0) <= tat + 20) {
            try {
              await deleteCloudRecord(userId, tid, crow.image_paths || []);
              delete cloudMap[tid];
              deleted++;
            } catch (e) { errors++; }
          }
          if (localRec) {
            try { await hooks.removeWrongLocal(tid); deleted++; }
            catch (e) { errors++; }
          }
        }

        // 2. 学习进度
        var localStateTime = Number(m.stateUpdatedAt) || 0;
        var cloudStateTime = cloudState ? (Number(cloudState.updated_at) || 0) : 0;
        var stateTime = localStateTime;
        if (cloudState && cloudState.data && cloudState.data.progress && cloudStateTime > localStateTime + 50) {
          await hooks.setProgress(cloudState.data.progress);
          stateTime = cloudStateTime;
          statePulled = true;
        } else {
          stateTime = Math.max(localStateTime, cloudStateTime);
        }

        // 3. 拉取云端较新的错题
        var cloudIds = Object.keys(cloudMap);
        for (var ci = 0; ci < cloudIds.length; ci++) {
          var id = cloudIds[ci];
          if (tombs[id]) continue;
          var row = cloudMap[id];
          var nowLocals = hooks.getWrongs();
          var loc = null;
          for (var lj = 0; lj < nowLocals.length; lj++) if (nowLocals[lj].id === id) { loc = nowLocals[lj]; break; }
          var locTime = loc ? (loc.updatedAt || loc.createdAt || 0) : 0;
          var remTime = Number(row.updated_at) || 0;
          if (!loc || remTime > locTime + 20) {
            var rec = {};
            if (row.record && typeof row.record === 'object') {
              Object.keys(row.record).forEach(function (key) { rec[key] = row.record[key]; });
            }
            rec.id = id;
            rec.images = [];
            var paths = Array.isArray(row.image_paths) ? row.image_paths : [];
            var missingImage = false;
            for (var pi = 0; pi < paths.length; pi++) {
              var durl = await storageDownload(paths[pi]);
              if (durl) rec.images.push(durl); else missingImage = true;
            }
            rec.updatedAt = missingImage ? (remTime - 1) : remTime;
            try { await hooks.putWrongLocal(rec); pulled++; }
            catch (e) { errors++; }
          }
        }

        // 4. 上传本地更新或新增的错题
        var pushList = hooks.getWrongs();
        for (var pj = 0; pj < pushList.length; pj++) {
          var w = pushList[pj];
          if (!w || !w.id || tombs[w.id]) continue;
          var cRow = cloudMap[w.id];
          var wTime = w.updatedAt || w.createdAt || Date.now();
          var rTime = cRow ? (Number(cRow.updated_at) || 0) : 0;
          if (!cRow || wTime > rTime + 20) {
            try {
              var imgPaths = await uploadRecordImages(userId, w, cRow ? cRow.image_paths : []);
              var record = {};
              Object.keys(w).forEach(function (key) { if (key !== 'images') record[key] = w[key]; });
              await rest('POST', '/rest/v1/wrong_questions?on_conflict=id', {
                method: 'POST',
                prefer: 'resolution=merge-duplicates,return=minimal',
                body: [{ id: w.id, user_id: userId, record: record, image_paths: imgPaths, updated_at: wTime }]
              });
              pushed++;
            } catch (e) { errors++; }
          }
        }

        // 5. 上传进度与删除记录
        var tombArr = Object.keys(tombs).map(function (id) { return { id: id, at: Number(tombs[id]) || 0 }; }).sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
        var progress = hooks.getProgress() || { kp: {} };
        var pushTime = stateTime || Date.now();
        var cloudProgress = cloudState && cloudState.data ? (cloudState.data.progress || null) : null;
        var cloudDeleted = cloudState && cloudState.data && Array.isArray(cloudState.data.deleted) ? cloudState.data.deleted : [];
        var sameProgress = JSON.stringify(cloudProgress) === JSON.stringify(progress);
        var sameDeleted = JSON.stringify(cloudDeleted) === JSON.stringify(tombArr);
        var needStatePush = !cloudState || !sameProgress || !sameDeleted || pushTime !== cloudStateTime;
        if (needStatePush) {
          try {
            await rest('POST', '/rest/v1/user_state?on_conflict=user_id', {
              method: 'POST',
              prefer: 'resolution=merge-duplicates,return=minimal',
              body: [{ user_id: userId, data: { progress: progress, deleted: tombArr }, updated_at: pushTime }]
            });
            statePushed = true;
          } catch (e) { errors++; }
        }

        m.tombstones = tombs;
        m.stateUpdatedAt = pushTime;
        m.lastSync = Date.now();
        m.lastSummary = { pushed: pushed, pulled: pulled, deleted: deleted, statePulled: statePulled, statePushed: statePushed, errors: errors };
        saveMeta(m);
        var summary = m.lastSummary;
        if ((pulled || deleted || statePulled) && hooks.onSyncDone) {
          try { hooks.onSyncDone(summary); } catch (e) { /* ignore */ }
        }
        if (errors > 0 && !opts.silent && pushed === 0 && pulled === 0 && deleted === 0) {
          throw new Error('部分数据同步失败，请检查网络或确认已运行 supabase-setup.sql');
        }
        return summary;
      } finally {
        syncing = null;
        if (pendingAgain) {
          pendingAgain = false;
          scheduleSync(700);
        }
      }
    })();
    return syncing;
  }

  function markStateDirty() {
    var m = getMeta();
    m.stateUpdatedAt = Date.now();
    saveMeta(m);
  }
  function onLocalDelete(id) {
    if (!id) return;
    var m = getMeta();
    m.tombstones[id] = Date.now();
    saveMeta(m);
    scheduleSync(400);
  }
  function scheduleSync(delay) {
    if (!hooks) return;
    var cfg = getConfig();
    if (!cfg.url || !cfg.anonKey || !getSession()) return;
    clearTimeout(scheduledTimer);
    scheduledTimer = setTimeout(function () {
      syncNow({ silent: true }).catch(function () { /* 静默失败，下次再试 */ });
    }, delay || 1500);
  }

  function bindGlobalListeners() {
    if (listenersBound) return;
    listenersBound = true;
    window.addEventListener('online', function () { scheduleSync(600); });
    window.addEventListener('focus', function () {
      if (Date.now() - lastFocusSync < 20000) return;
      lastFocusSync = Date.now();
      scheduleSync(500);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        if (Date.now() - lastFocusSync < 20000) return;
        lastFocusSync = Date.now();
        scheduleSync(500);
      }
    });
  }

  async function bootstrap() {
    bindGlobalListeners();
    var cfg = getConfig();
    if (!cfg.url || !cfg.anonKey || !getSession()) return null;
    try {
      await syncNow({ silent: true });
      return getMeta().lastSummary;
    } catch (e) { return null; }
  }

  window.CloudSync = {
    init: function (h) { hooks = h; bindGlobalListeners(); },
    getConfig: getConfig,
    setConfig: setConfig,
    getSession: getSession,
    getUser: function () { var s = getSession(); return (s && s.user) ? { id: s.user.id, email: s.user.email || '' } : null; },
    isSignedIn: function () { var s = getSession(); return !!(s && s.user && s.user.id); },
    getMeta: getMeta,
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    syncNow: syncNow,
    scheduleSync: scheduleSync,
    onLocalDelete: onLocalDelete,
    markStateDirty: markStateDirty,
    bootstrap: bootstrap,
    summaryText: summaryText
  };
})();
