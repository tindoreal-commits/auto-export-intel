/*
 * 汽车出口情报工作台 · core.js
 * 纯函数层：数据归一化、筛选、评分、文案生成、CSV 解析、格式化。
 * 不依赖 DOM，可在浏览器与 Node 测试中直接跑。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AEI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = '1.0.0';
  const STORAGE_KEY = 'aei.workbench.v1';

  const PLATFORMS = {
    x: { id: 'x', name: 'X', short: 'X', color: '#e7e9ea', action: '打开 X 发帖', url: 'https://x.com/compose/post' },
    wechat: { id: 'wechat', name: '微信公众号', short: '公众号', color: '#35c48a', action: '打开公众号后台', url: 'https://mp.weixin.qq.com/' },
    xhs: { id: 'xhs', name: '小红书', short: '小红书', color: '#ff5c8a', action: '打开小红书创作页', url: 'https://creator.xiaohongshu.com/publish/publish' },
    linkedin: { id: 'linkedin', name: 'LinkedIn', short: '领英', color: '#6aa9ff', action: '打开 LinkedIn', url: 'https://www.linkedin.com/feed/' }
  };

  const CONFIDENCE = {
    official: { label: '官方原文', level: 4 },
    'official-analysis': { label: '官方解读', level: 3 },
    industry: { label: '行业信源', level: 2 },
    media: { label: '权威媒体', level: 2 },
    snapshot: { label: '快照', level: 1 }
  };

  const RISK = {
    high: { label: '高', color: '#f0616d' },
    medium: { label: '中', color: '#e3b341' },
    low: { label: '低', color: '#7d8b9e' }
  };

  const STATUS_LABEL = {
    implementing: '落地中',
    review: '复审中',
    effective: '已生效',
    active: '已生效',
    proposed: '提案',
    draft: '草案',
    repeal: '已废止'
  };

  function statusLabel(value) {
    return STATUS_LABEL[value] || value || '—';
  }

  const STATUS = {
    production: { label: '投产', color: '#35c48a' },
    trial: { label: '试生产', color: '#6aa9ff' },
    construction: { label: '在建', color: '#e3b341' },
    planned: { label: '规划', color: '#7d8b9e' },
    paused: { label: '暂停', color: '#f0616d' }
  };

  // ---------- 基础工具 ----------
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const sum = (arr, pick) => (arr || []).reduce((acc, item) => {
    const value = Number(pick ? pick(item) : item);
    return acc + (Number.isFinite(value) ? value : 0);
  }, 0);
  const deepClone = (obj) => JSON.parse(JSON.stringify(obj));

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(value, digits) {
    if (value == null || value === '' || Number.isNaN(Number(value))) return '—';
    const n = Number(value);
    const fixed = digits == null ? 0 : digits;
    return n.toLocaleString('zh-CN', { minimumFractionDigits: fixed, maximumFractionDigits: fixed });
  }

  function fmtPct(value, digits) {
    if (value == null || value === '' || Number.isNaN(Number(value))) return '—';
    const n = Number(value);
    const sign = n > 0 ? '+' : '';
    return sign + n.toFixed(digits == null ? 1 : digits) + '%';
  }

  function fmtWan(value, digits) {
    if (value == null) return '—';
    return fmtNum(value, digits == null ? 1 : digits) + ' 万辆';
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function isoDate(d) {
    const x = d instanceof Date ? d : new Date(d);
    return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  }

  function parseDate(value) {
    if (!value) return null;
    const s = String(value).slice(0, 10);
    const d = new Date(s + 'T00:00:00');
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function daysBetween(a, b) {
    const d1 = parseDate(a), d2 = parseDate(b);
    if (!d1 || !d2) return 0;
    return Math.round((d2 - d1) / 86400000);
  }

  function relTime(value, now) {
    const d = parseDate(value);
    if (!d) return '';
    const base = parseDate(now || isoDate(new Date()));
    const diff = Math.round((base - d) / 86400000);
    if (diff <= 0) return '今天';
    if (diff === 1) return '昨天';
    if (diff < 30) return diff + ' 天前';
    if (diff < 365) return Math.floor(diff / 30) + ' 个月前';
    return Math.floor(diff / 365) + ' 年前';
  }

  function weekStart(value) {
    const d = parseDate(value) || new Date();
    const day = (d.getDay() + 6) % 7; // 周一为 0
    d.setDate(d.getDate() - day);
    return d;
  }

  function truncate(text, limit) {
    const chars = Array.from(String(text == null ? '' : text));
    if (chars.length <= limit) return chars.join('');
    return chars.slice(0, Math.max(0, limit - 1)).join('') + '…';
  }

  function countChars(text) { return Array.from(String(text || '')).length; }

  // ---------- 状态 ----------
  function normalizeState(raw, seed) {
    const base = deepClone(seed);
    const out = Object.assign({}, base, raw || {});
    ['policies', 'signals', 'launches', 'factories', 'newsAlerts'].forEach((k) => {
      if (!Array.isArray(out[k]) || !out[k].length) out[k] = base[k];
    });
    out.trade = Object.assign({}, base.trade, raw && raw.trade);
    out.marketStats = Object.assign({}, base.marketStats, raw && raw.marketStats);
    out.social = Object.assign({}, base.social, raw && raw.social);
    out.checklist = Object.assign({}, raw && raw.checklist);
    out.todos = Array.isArray(raw && raw.todos) ? raw.todos : [
      { id: 't1', text: '复核高风险政策对在手订单的影响', done: false },
      { id: 't2', text: '更新目的国到岸成本表', done: false },
      { id: 't3', text: '检查本月出口数据是否已导入', done: false }
    ];
    out.settings = Object.assign({}, base.settings, raw && raw.settings);
    out.meta = Object.assign({}, base.meta, raw && raw.meta);
    return out;
  }

  function loadState(seed, storage) {
    const fresh = () => normalizeState({}, seed);
    try {
      const raw = storage && storage.getItem(STORAGE_KEY);
      if (!raw) return { state: fresh(), restored: false, reason: 'first-run' };
      const saved = JSON.parse(raw);
      if (!saved || !saved.meta || saved.meta.version !== seed.meta.version) {
        return { state: fresh(), restored: false, reason: 'version-changed' };
      }
      return { state: normalizeState(saved, seed), restored: true, reason: 'saved' };
    } catch (err) {
      return { state: fresh(), restored: false, reason: 'corrupt' };
    }
  }

  function serializeState(state) {
    const copy = deepClone(state);
    delete copy.ui;
    copy.savedAt = new Date().toISOString();
    return JSON.stringify(copy);
  }

  function saveState(state, storage) {
    try { storage.setItem(STORAGE_KEY, serializeState(state)); return true; }
    catch (err) { return false; }
  }

  // ---------- 筛选与检索 ----------
  function policyFilter(list, query) {
    const q = String(query && query.q || '').trim().toLowerCase();
    const scope = query && query.scope;
    const region = query && query.region;
    const type = query && query.type;
    const risk = query && query.risk;
    return (list || []).filter((p) => {
      if (scope && p.scope !== scope) return false;
      if (region && p.region !== region) return false;
      if (type && p.type !== type) return false;
      if (risk && p.risk !== risk) return false;
      if (!q) return true;
      return [p.title, p.summary, p.country, p.type, (p.tags || []).join(' ')]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    }).sort((a, b) => String(b.published || '').localeCompare(String(a.published || '')));
  }

  function policyStats(list) {
    const stat = { total: 0, risk: { high: 0, medium: 0, low: 0 }, type: {}, confidence: {} };
    (list || []).forEach((p) => {
      stat.total += 1;
      stat.risk[p.risk] = (stat.risk[p.risk] || 0) + 1;
      stat.type[p.type] = (stat.type[p.type] || 0) + 1;
      stat.confidence[p.confidence] = (stat.confidence[p.confidence] || 0) + 1;
    });
    return stat;
  }

  function regionRisk(list) {
    const map = new Map();
    (list || []).forEach((p) => {
      const row = map.get(p.region) || { region: p.region, high: 0, medium: 0, low: 0, total: 0 };
      row[p.risk] = (row[p.risk] || 0) + 1;
      row.total += 1;
      map.set(p.region, row);
    });
    return Array.from(map.values())
      .map((r) => Object.assign(r, { score: r.high * 3 + r.medium * 2 + r.low }))
      .sort((a, b) => b.score - a.score);
  }

  function searchAll(state, q, limit) {
    const key = String(q || '').trim().toLowerCase();
    const cap = limit || 12;
    if (!key) return [];
    const out = [];
    const hit = (haystack) => String(haystack || '').toLowerCase().indexOf(key) >= 0;
    (state.policies || []).forEach((p) => {
      if (hit([p.title, p.country, p.summary, (p.tags || []).join(' ')].join(' '))) {
        out.push({ type: 'policy', id: p.id, title: p.title, sub: p.country + ' · ' + p.type });
      }
    });
    (state.launches || []).forEach((l) => {
      if (hit([l.brand, l.model, l.market, l.highlight].join(' '))) {
        out.push({ type: 'launch', id: l.id, title: l.brand + ' ' + l.model, sub: l.market + ' · ' + l.date });
      }
    });
    (state.factories || []).forEach((f) => {
      if (hit([f.brand, f.name, f.country, f.city, f.products].join(' '))) {
        out.push({ type: 'factory', id: f.id, title: f.brand + ' · ' + f.name, sub: f.country + ' ' + f.city });
      }
    });
    (state.marketStats.countries || []).forEach((c) => {
      if (hit([c.name, c.code, c.region].join(' '))) {
        out.push({ type: 'market', id: c.code, title: c.name, sub: c.region + ' · 进口 ' + fmtNum(c.imports.total) + ' 辆' });
      }
    });
    (state.newsAlerts || []).forEach((n) => {
      if (hit([n.title, n.summary, n.country, n.topic].join(' '))) {
        out.push({ type: 'alert', id: n.id, title: n.title, sub: n.country + ' · ' + n.topic });
      }
    });
    return out.slice(0, cap);
  }

  // ---------- 出口数据 ----------
  function tradeKpis(trade) {
    const months = trade.monthly || [];
    const ytd = sum(months, (m) => m.units);
    const nev = sum(months, (m) => m.nev);
    const last = months[months.length - 1] || { units: 0, nev: 0 };
    const prev = months[months.length - 2] || { units: 0, nev: 0 };
    return {
      ytd,
      nev,
      nevShare: ytd ? (nev / ytd) * 100 : 0,
      lastUnits: last.units,
      mom: prev.units ? ((last.units - prev.units) / prev.units) * 100 : 0,
      lastNevShare: last.units ? (last.nev / last.units) * 100 : 0,
      usedYtd: trade.usedCar ? trade.usedCar.ytd : 0,
      usedYoy: trade.usedCar ? trade.usedCar.yoy : 0,
      months: months.length
    };
  }

  function monthlySeries(trade) {
    const months = trade.monthly || [];
    return {
      labels: months.map((m) => m.month),
      units: months.map((m) => m.units),
      nev: months.map((m) => m.nev),
      used: months.map((m) => m.used || 0),
      estimated: months.map((m) => Boolean(m.estimated))
    };
  }

  function destinationRank(trade, limit) {
    return (trade.destinations || []).slice().sort((a, b) => b.units - a.units).slice(0, limit || 99);
  }

  // ---------- 发布节奏 ----------
  function nextLaunches(launches, today, count) {
    const base = isoDate(today || new Date());
    return (launches || [])
      .map((l) => Object.assign({}, l, { dday: daysBetween(base, l.date) }))
      .filter((l) => l.dday >= 0)
      .sort((a, b) => a.dday - b.dday)
      .slice(0, count || 4);
  }

  function launchTimeline(launches, today, weeks) {
    const span = weeks || 8;
    const start = weekStart(today || new Date());
    const columns = [];
    for (let i = 0; i < span; i += 1) {
      const d = new Date(start);
      d.setDate(d.getDate() + i * 7);
      columns.push({ index: i, start: isoDate(d), items: [] });
    }
    (launches || []).forEach((l) => {
      const d = parseDate(l.date);
      if (!d) return;
      const idx = Math.floor((d - start) / (7 * 86400000));
      if (idx >= 0 && idx < span) columns[idx].items.push(l);
    });
    return columns;
  }

  // ---------- 工厂 ----------
  function factorySummary(factories) {
    const list = factories || [];
    const by = { china: 0, tesla: 0, other: 0 };
    const status = { production: 0, trial: 0, construction: 0, planned: 0, paused: 0 };
    let capacity = 0;
    list.forEach((f) => {
      by[f.group] = (by[f.group] || 0) + 1;
      status[f.status] = (status[f.status] || 0) + 1;
      capacity += Number(f.capacity) || 0;
    });
    return { total: list.length, by, status, capacity };
  }

  // ---------- 市场机会评分 ----------
  function norm(value, min, max) {
    if (max === min) return 0;
    return clamp(((value - min) / (max - min)) * 100, 0, 100);
  }

  function marketScore(market, weights) {
    const w = weights;
    const imports = market.imports || {};
    const size = norm(
      Math.log10(Math.max(imports.total || 1, 1)),
      Math.log10(w.sizeRange[0]),
      Math.log10(w.sizeRange[1])
    );
    const growth = norm(imports.yoy || 0, w.growthRange[0], w.growthRange[1]);

    const brands = market.brands || [];
    let chinaShare = 0;
    let topOther = 0;
    brands.forEach((b) => {
      const share = Number(b.share) || 0;
      if (w.chineseBrands.some((name) => String(b.name).indexOf(name) >= 0)) chinaShare += share;
      else topOther = Math.max(topOther, share);
    });
    const chinaBase = norm(chinaShare, w.chinaShareRange[0], w.chinaShareRange[1]);
    const competition = 100 - norm(topOther, w.competitionRange[0], w.competitionRange[1]);
    const barrier = w.barrier[market.code] != null ? w.barrier[market.code] : 50;
    const logistics = w.regionLogistics[market.region] != null ? w.regionLogistics[market.region] : 60;

    const dims = {};
    (w.dimensions || []).forEach((d) => { dims[d.key] = d; });
    const makePart = (key, score) => {
      const d = dims[key] || { label: key, weight: 0 };
      return { key, label: d.label, weight: d.weight, score, points: (score * d.weight) / 100 };
    };
    const parts = [
      makePart('size', size),
      makePart('growth', growth),
      makePart('chinaBase', chinaBase),
      makePart('barrier', barrier),
      makePart('competition', competition),
      makePart('logistics', logistics)
    ];
    const total = parts.reduce((a, p) => a + p.points, 0);
    const grade = total >= w.grades.A ? 'A' : total >= w.grades.B ? 'B' : total >= w.grades.C ? 'C' : 'D';
    return {
      code: market.code,
      name: market.name,
      region: market.region,
      flag: market.flag,
      total: Math.round(total * 10) / 10,
      grade,
      chinaShare,
      parts
    };
  }

  function rankMarkets(state, weights) {
    return (state.marketStats.countries || [])
      .map((m) => marketScore(m, weights))
      .sort((a, b) => b.total - a.total);
  }

  // ---------- 运营数据 ----------
  function socialWindow(analytics, days, endIndex) {
    const list = analytics || [];
    const end = endIndex == null ? list.length : endIndex;
    const span = days || 30;
    const cur = list.slice(Math.max(0, end - span), end);
    const prev = list.slice(Math.max(0, end - span * 2), Math.max(0, end - span));
    const agg = (rows) => {
      const out = { days: rows.length, reach: 0, engagement: 0, clicks: 0, followers: 0, followersStart: 0, byPlatform: {} };
      rows.forEach((row, i) => {
        ['x', 'wechat', 'xhs'].forEach((p) => {
          const v = row[p];
          if (!v) return;
          const slot = out.byPlatform[p] || (out.byPlatform[p] = { reach: 0, engagement: 0, clicks: 0, followers: 0 });
          slot.reach += v.reach || 0;
          slot.engagement += v.engagement || 0;
          slot.clicks += v.clicks || 0;
          slot.followers = v.followers || slot.followers;
          out.reach += v.reach || 0;
          out.engagement += v.engagement || 0;
          out.clicks += v.clicks || 0;
          if (i === 0) out.followersStart += v.followers || 0;
        });
        out.followers = 0;
      });
      Object.keys(out.byPlatform).forEach((p) => { out.followers += out.byPlatform[p].followers; });
      return out;
    };
    const current = agg(cur);
    const previous = agg(prev);
    const delta = (a, b) => (b ? ((a - b) / b) * 100 : 0);
    return {
      days: span,
      current,
      previous,
      delta: {
        reach: delta(current.reach, previous.reach),
        engagement: delta(current.engagement, previous.engagement),
        clicks: delta(current.clicks, previous.clicks),
        followers: current.followers - previous.followers
      },
      series: cur.map((row) => ({ date: row.date, x: row.x, wechat: row.wechat, xhs: row.xhs }))
    };
  }

  function funnel(state, days) {
    const win = socialWindow(state.social.analytics, days);
    const posts = state.social.topPosts || [];
    const leads = sum(posts, (p) => p.leads || 0);
    const c = win.current;
    return [
      { label: '曝光', value: c.reach, rate: 100 },
      { label: '互动', value: c.engagement, rate: c.reach ? (c.engagement / c.reach) * 100 : 0 },
      { label: '点击', value: c.clicks, rate: c.engagement ? (c.clicks / c.engagement) * 100 : 0 },
      { label: '线索', value: leads, rate: c.clicks ? (leads / c.clicks) * 100 : 0 }
    ];
  }

  // ---------- 文案 ----------
  function toMaterial(kind, item) {
    if (kind === 'launch') {
      return {
        eyebrow: item.brand + ' · ' + item.market,
        title: item.brand + ' ' + item.model,
        summary: item.highlight || '',
        impact: [item.power, item.price, item.range].filter(Boolean).join(' / '),
        actions: ['盯住定价与配置', '判断是否影响现有车型的出口窗口'],
        source: item.source || {}, date: item.date
      };
    }
    if (kind === 'signal') {
      return {
        eyebrow: (item.source || '快讯') + ' · ' + (item.tag || '信号'),
        title: item.title,
        summary: item.title,
        impact: '',
        actions: [],
        source: { name: item.source, url: item.url },
        date: item.time
      };
    }
    if (kind === 'alert') {
      return {
        eyebrow: item.country + ' · ' + item.topic,
        title: item.title,
        summary: item.summary,
        impact: '',
        actions: item.actions || [],
        source: item.source || {},
        date: item.publishedAt
      };
    }
    return {
      eyebrow: item.country + ' · ' + item.type,
      title: item.title,
      summary: item.summary,
      impact: item.impact,
      actions: item.actions || [],
      source: item.source || {},
      date: item.effective || item.published
    };
  }

  function compose(kind, item, platform, tone) {
    const m = toMaterial(kind, item);
    const steady = tone !== 'sharp';
    const caveat = steady ? '政策仍在落地，具体执行口径以官方公告为准。' : '窗口期不长，动作要快，但别赌单一条款。';
    const src = (m.source && m.source.name) || '公开信息';
    const acts = (m.actions || []).slice(0, 3);

    if (platform === 'x') {
      const head = '【' + m.eyebrow + '】' + m.title;
      const body = truncate(m.summary, 90);
      const impact = m.impact ? '影响：' + truncate(m.impact, 70) : '';
      let text = head + '\n' + body + (impact ? '\n' + impact : '') + '\n' + src;
      if (countChars(text) > 280) text = truncate(head, 120) + '\n' + truncate(body, 70) + '\n' + src;
      return { platform, title: truncate(m.title, 60), text: truncate(text, 280), chars: Math.min(countChars(text), 280) };
    }

    if (platform === 'wechat') {
      const lines = [
        truncate(m.title, 64), '',
        '发生了什么', m.summary, '',
        '对出口业务的影响', m.impact || '影响尚待评估，先盯住执行细则。', ''
      ];
      if (acts.length) {
        lines.push('建议动作');
        acts.forEach((a, i) => lines.push((i + 1) + '. ' + a));
        lines.push('');
      }
      lines.push(caveat, '', '来源：' + src + (m.date ? '（' + String(m.date).slice(0, 10) + '）' : ''));
      const text = lines.join('\n');
      return { platform, title: truncate(m.title, 64), text, chars: countChars(text) };
    }

    if (platform === 'xhs') {
      const tags = ['#' + (m.eyebrow.split(' · ')[0] || '汽车出口') + '汽车出口', '#中国汽车出海', '#出口情报'];
      const lines = [
        '🚗 ' + truncate(m.title, 24), '',
        '📍 ' + m.eyebrow,
        truncate(m.summary, 120), ''
      ];
      if (m.impact) lines.push('⚠️ 影响', truncate(m.impact, 90), '');
      if (acts.length) {
        lines.push('✅ 可以先做');
        acts.slice(0, 2).forEach((a) => lines.push('· ' + a));
        lines.push('');
      }
      lines.push(tags.join(' '));
      const text = lines.join('\n');
      return { platform, title: truncate(m.title, 20), text, chars: countChars(text) };
    }

    const generic = [
      '【' + m.eyebrow + '】' + m.title, '',
      m.summary, '',
      m.impact ? '影响：' + m.impact : '',
      acts.length ? '建议：' + acts.join('；') : '',
      '来源：' + src
    ].filter((x) => x !== '').join('\n');
    return { platform: platform || 'custom', title: truncate(m.title, 64), text: generic, chars: countChars(generic) };
  }

  function publishUrl(platform) {
    return (PLATFORMS[platform] || {}).url || '';
  }

  // ---------- CSV ----------
  function toNum(value) {
    if (value == null) return NaN;
    const cleaned = String(value).replace(/[,，\s]/g, '').replace(/万辆|辆|%|％/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : NaN;
  }

  function splitCsvLine(line) {
    const out = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') { cur += '"'; i += 1; }
        else quoted = !quoted;
      } else if ((ch === ',' || ch === ';' || ch === '\t') && !quoted) {
        out.push(cur); cur = '';
      } else cur += ch;
    }
    out.push(cur);
    return out;
  }

  function parseCsv(text) {
    const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
    if (!lines.length) return { header: [], rows: [] };
    const header = splitCsvLine(lines[0]).map((h) => h.trim());
    const rows = lines.slice(1).map((l) => {
      const cells = splitCsvLine(l);
      const obj = {};
      header.forEach((h, i) => { obj[h] = (cells[i] || '').trim(); });
      return obj;
    });
    return { header, rows };
  }

  function pick(row, names) {
    for (let i = 0; i < names.length; i += 1) {
      if (row[names[i]] != null && row[names[i]] !== '') return row[names[i]];
    }
    return '';
  }

  function detectCsv(text) {
    const { header, rows } = parseCsv(text);
    const joined = header.join(',');
    if (/目的国|国家|country|市场/i.test(joined)) return { kind: 'destinations', header, rows };
    if (/月份|月|month|期间/i.test(joined)) return { kind: 'monthly', header, rows };
    if (/平台|platform/i.test(joined) && /曝光|reach/i.test(joined)) return { kind: 'metrics', header, rows };
    return { kind: 'unknown', header, rows };
  }

  function parseCustomsCsv(text) {
    const detected = detectCsv(text);
    const warnings = [];
    const errors = [];
    if (detected.kind === 'unknown') {
      return { kind: 'unknown', monthly: [], destinations: [], warnings, errors: ['表头无法识别：需要「月份 + 出口量」或「目的国 + 出口量」'] };
    }

    if (detected.kind === 'monthly') {
      const monthly = [];
      detected.rows.forEach((row, i) => {
        const month = String(pick(row, ['月份', '月', 'month', '期间'])).trim();
        const units = toNum(pick(row, ['出口量(万辆)', '出口量（万辆）', '出口量', 'units', '销量']));
        const nev = toNum(pick(row, ['新能源(万辆)', '新能源（万辆）', '新能源', 'nev']));
        const used = toNum(pick(row, ['二手车(万辆)', '二手车（万辆）', '二手车', 'used']));
        if (!month || !Number.isFinite(units)) {
          errors.push('第 ' + (i + 2) + ' 行：月份或出口量无法解析');
          return;
        }
        if (units < 0 || units > 1000) warnings.push('第 ' + (i + 2) + ' 行：出口量 ' + units + ' 万辆，量级可疑');
        monthly.push({ month, units, nev: Number.isFinite(nev) ? nev : 0, used: Number.isFinite(used) ? used : 0, estimated: false });
      });
      if (!monthly.length && !errors.length) errors.push('没有解析出任何月度记录');
      return { kind: 'monthly', monthly, destinations: [], warnings, errors };
    }

    const destinations = [];
    detected.rows.forEach((row, i) => {
      const country = String(pick(row, ['目的国', '国家', 'country', '市场'])).trim();
      const units = toNum(pick(row, ['出口量(万辆)', '出口量（万辆）', '出口量', 'units']));
      const share = toNum(pick(row, ['占比(%)', '占比（%）', '占比', 'share']));
      const yoy = toNum(pick(row, ['同比(%)', '同比（%）', '同比', 'yoy']));
      const flag = String(pick(row, ['国旗', 'flag'])).trim();
      if (!country || !Number.isFinite(units)) {
        errors.push('第 ' + (i + 2) + ' 行：目的国或出口量无法解析');
        return;
      }
      destinations.push({
        country, units,
        share: Number.isFinite(share) ? share : 0,
        yoy: Number.isFinite(yoy) ? yoy : 0,
        flag: flag || ''
      });
    });
    const total = sum(destinations, (d) => d.units);
    destinations.forEach((d) => {
      if (!d.share && total) d.share = Math.round((d.units / total) * 1000) / 10;
    });
    if (!destinations.length && !errors.length) errors.push('没有解析出任何目的国记录');
    return { kind: 'destinations', monthly: [], destinations, warnings, errors };
  }

  function parseMetricsCsv(text) {
    const detected = detectCsv(text);
    const errors = [];
    const rows = [];
    if (detected.kind !== 'metrics') return { rows, errors: ['表头需要包含「日期 / 平台 / 曝光 / 互动 / 点击 / 粉丝」'] };
    detected.rows.forEach((row, i) => {
      const date = String(pick(row, ['日期', 'date'])).trim();
      const platform = String(pick(row, ['平台', 'platform'])).trim().toLowerCase();
      const reach = toNum(pick(row, ['曝光', 'reach']));
      const engagement = toNum(pick(row, ['互动', 'engagement']));
      const clicks = toNum(pick(row, ['点击', 'clicks']));
      const followers = toNum(pick(row, ['粉丝', 'followers']));
      if (!date || !platform || !Number.isFinite(reach)) {
        errors.push('第 ' + (i + 2) + ' 行：日期、平台或曝光无法解析');
        return;
      }
      rows.push({ date, platform, reach, engagement: engagement || 0, clicks: clicks || 0, followers: followers || 0 });
    });
    return { rows, errors };
  }

  function applyCustomsImport(state, parsed) {
    const next = normalizeState(state, state);
    if (parsed.kind === 'monthly' && parsed.monthly.length) {
      next.trade.monthly = parsed.monthly;
      next.trade.period = parsed.monthly[0].month + ' – ' + parsed.monthly[parsed.monthly.length - 1].month;
      next.trade.updatedAt = new Date().toISOString().slice(0, 10);
      next.trade.sourceNote = '用户导入的海关数据（CSV）';
    }
    if (parsed.kind === 'destinations' && parsed.destinations.length) {
      next.trade.destinations = parsed.destinations;
      next.trade.updatedAt = new Date().toISOString().slice(0, 10);
      next.trade.sourceNote = '用户导入的海关数据（CSV）';
    }
    return next;
  }

  // ---------- 合规清单 ----------
  function checklistFor(state, country) {
    const saved = (state.checklist && state.checklist[country]) || {};
    const items = [
      { id: 'hs', label: '确认 HS 归类与申报要素（8703/8704/8708…）' },
      { id: 'cert', label: '目的国认证证书或批次许可在有效期内' },
      { id: 'tariff', label: '按最新税则重算到岸成本与终端建议价' },
      { id: 'invoice', label: '三单一致：合同、发票、箱单与提单' },
      { id: 'battery', label: '新能源：UN38.3、危包证与 SOC 区间确认' },
      { id: 'after', label: '售后网点与备件承诺已落纸' }
    ];
    const policies = (state.policies || []).filter((p) => p.country === country);
    policies.slice(0, 3).forEach((p, i) => {
      items.push({ id: 'p' + i, label: '跟踪：' + truncate(p.title, 40), policyId: p.id });
    });
    return items.map((it) => Object.assign({}, it, { done: Boolean(saved[it.id]) }));
  }

  function checklistProgress(state, country) {
    const items = checklistFor(state, country);
    const done = items.filter((i) => i.done).length;
    return { done, total: items.length, pct: items.length ? (done / items.length) * 100 : 0 };
  }

  // ---------- 轻量校验（完整校验在 scripts/validate_data.py） ----------
  function validateState(state) {
    const issues = [];
    const push = (level, field, message) => issues.push({ level, field, message });
    if (!state.meta || !state.meta.asOf) push('error', 'meta.asOf', '缺少数据基准日');
    (state.policies || []).forEach((p) => {
      if (!p.source || !p.source.name) push('warn', 'policies.' + p.id, '缺少来源名称');
      if (!CONFIDENCE[p.confidence]) push('warn', 'policies.' + p.id, '置信度取值未知：' + p.confidence);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.published || ''))) push('warn', 'policies.' + p.id, '发布日期格式不是 YYYY-MM-DD');
    });
    (state.trade.monthly || []).forEach((m, i) => {
      if (typeof m.estimated !== 'boolean') push('error', 'trade.monthly[' + i + ']', '缺少 estimated 标记（演示/实测必须可区分）');
    });
    if (!state.marketStats.note) push('warn', 'marketStats.note', '缺少口径说明');
    const ids = (state.policies || []).map((p) => p.id);
    if (new Set(ids).size !== ids.length) push('error', 'policies', '存在重复 id');
    return issues;
  }

  return {
    VERSION, STORAGE_KEY, PLATFORMS, CONFIDENCE, RISK, STATUS, statusLabel,
    clamp, sum, deepClone, esc, fmtNum, fmtPct, fmtWan, isoDate, parseDate, daysBetween,
    relTime, weekStart, truncate, countChars,
    normalizeState, loadState, saveState, serializeState,
    policyFilter, policyStats, regionRisk, searchAll,
    tradeKpis, monthlySeries, destinationRank,
    nextLaunches, launchTimeline, factorySummary,
    norm, marketScore, rankMarkets,
    socialWindow, funnel,
    toMaterial, compose, publishUrl,
    parseCsv, detectCsv, parseCustomsCsv, parseMetricsCsv, applyCustomsImport, toNum,
    checklistFor, checklistProgress, validateState
  };
});
