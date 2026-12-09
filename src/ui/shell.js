/* 壳层：状态、路由、导航、搜索、弹层、事件委托 */
(function () {
  'use strict';
  const AEI = window.AEI;
  const UI = window.UI = window.UI || {};
  UI.pages = UI.pages || {};
  const esc = AEI.esc;

  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    factory: '<path d="M3 21V9l5 3V9l5 3V9l5 3v9z"/><path d="M7 21v-4M12 21v-4M17 21v-4"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/>',
    send: '<path d="M22 2 11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    pulse: '<path d="M3 12h4l3 8 4-16 3 8h4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M10 4H4v16h16v-6"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7M21 3v6h-6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
    moon: '<path d="M21 13a8.5 8.5 0 1 1-10-10 7 7 0 0 0 10 10z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
  };

  UI.icon = function (name, size) {
    const s = size || 18;
    return '<svg class="icon" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  };

  const NAV = [
    { id: 'overview', label: '态势总览', icon: 'grid', sub: '今天先看什么' },
    { id: 'customs', label: '全球海关', icon: 'globe', sub: '关税、准入、二手车规则' },
    { id: 'china', label: '国内政策', icon: 'doc', sub: '能不能出、要补什么' },
    { id: 'trade', label: '出口数据', icon: 'chart', sub: '多少、去哪、什么结构' },
    { id: 'factories', label: '海外工厂', icon: 'factory', sub: '谁在哪儿建厂' },
    { id: 'markets', label: '进口与销量', icon: 'pin', sub: '市场多大、谁在赢' },
    { id: 'alerts', label: '新闻预警', icon: 'bell', sub: '今天必须知道的' },
    { id: 'launches', label: '新车发布', icon: 'calendar', sub: '下一波发什么' },
    { id: 'content', label: '内容分发', icon: 'send', sub: '一条情报变三平台内容' },
    { id: 'social', label: '运营数据', icon: 'pulse', sub: '发出去之后怎么样' }
  ];

  function badgeFor(id) {
    const s = UI.state;
    if (!s) return 0;
    switch (id) {
      case 'customs': return (s.policies || []).filter((p) => p.scope === 'global').length;
      case 'china': return (s.policies || []).filter((p) => p.scope === 'china').length;
      case 'factories': return (s.factories || []).length;
      case 'markets': return (s.marketStats.countries || []).length;
      case 'alerts': return (s.newsAlerts || []).length;
      case 'launches': return (s.launches || []).filter((l) => l.status === 'upcoming').length;
      case 'content': return (s.social.queue || []).filter((q) => q.status !== 'done').length;
      default: return 0;
    }
  }

  // ---------- 共享组件 ----------
  UI.pill = function (text, tone) {
    return '<span class="pill" data-tone="' + esc(tone || 'neutral') + '">' + esc(text) + '</span>';
  };

  UI.riskDot = function (risk) {
    const meta = AEI.RISK[risk] || AEI.RISK.low;
    return '<span class="risk" data-tone="' + esc(risk) + '" title="影响：' + esc(meta.label) + '"><i></i>' + esc(meta.label) + '</span>';
  };

  UI.confidence = function (key) {
    const meta = AEI.CONFIDENCE[key] || AEI.CONFIDENCE.snapshot;
    return '<span class="conf" data-level="' + (meta.level || 1) + '">' + esc(meta.label) + '</span>';
  };

  UI.cardHead = function (title, sub, right) {
    return '<div class="card-head"><div><h3>' + esc(title) + '</h3>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' + (right ? '<div class="card-head-right">' + right + '</div>' : '') + '</div>';
  };

  UI.kpi = function (label, value, sub, tone) {
    return '<div class="kpi" data-tone="' + esc(tone || '') + '"><div class="kpi-label">' + esc(label) + '</div><div class="kpi-value">' + value + '</div><div class="kpi-sub">' + (sub || '') + '</div></div>';
  };

  UI.empty = function (text) {
    return '<div class="empty">' + esc(text) + '</div>';
  };

  UI.btn = function (label, opts) {
    const o = opts || {};
    return '<button class="btn' + (o.ghost ? ' btn-ghost' : '') + (o.small ? ' btn-sm' : '') + '"' +
      (o.act ? ' data-act="' + esc(o.act) + '"' : '') +
      (o.id ? ' data-id="' + esc(o.id) + '"' : '') +
      (o.name ? ' data-name="' + esc(o.name) + '"' : '') +
      (o.value ? ' data-value="' + esc(o.value) + '"' : '') +
      (o.title ? ' title="' + esc(o.title) + '"' : '') + '>' + label + '</button>';
  };

  UI.toolbar = function (inner) {
    return '<div class="toolbar">' + inner + '</div>';
  };

  UI.select = function (name, options, value) {
    return '<select class="select" data-act="filter" data-name="' + esc(name) + '">' + options.map((o) => {
      const v = typeof o === 'string' ? o : o.value;
      const label = typeof o === 'string' ? o : o.label;
      return '<option value="' + esc(v) + '"' + (String(value) === String(v) ? ' selected' : '') + '>' + esc(label) + '</option>';
    }).join('') + '</select>';
  };

  // ---------- 状态与持久化 ----------
  UI.save = function () {
    if (!UI.state) return;
    const ok = AEI.saveState(UI.state, window.localStorage);
    const el = document.getElementById('saveState');
    if (el) el.textContent = ok ? '已保存 ' + new Date().toTimeString().slice(0, 5) : '保存失败（浏览器禁用了本地存储）';
  };

  UI.applyTheme = function () {
    const theme = (UI.state.settings && UI.state.settings.theme) || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  };

  // ---------- 弹层 ----------
  UI.openModal = function (opts) {
    UI.runtime.modal = opts;
    renderOverlay();
  };
  UI.closeModal = function () {
    UI.runtime.modal = null;
    renderOverlay();
  };
  UI.openDetail = function (type, id) {
    UI.runtime.detail = { type, id };
    renderOverlay();
  };
  UI.closeDetail = function () {
    UI.runtime.detail = null;
    renderOverlay();
  };

  function renderOverlay() {
    const root = document.getElementById('overlay');
    if (!root) return;
    const m = UI.runtime.modal;
    const d = UI.runtime.detail;
    if (m) {
      root.innerHTML = '<div class="mask" data-act="close-modal"></div><div class="modal' + (m.wide ? ' modal-wide' : '') + '" role="dialog" aria-modal="true">' +
        '<div class="modal-head"><h3>' + esc(m.title) + '</h3><button class="icon-btn" data-act="close-modal" aria-label="关闭">' + UI.icon('close') + '</button></div>' +
        '<div class="modal-body">' + m.body + '</div>' +
        (m.actions ? '<div class="modal-foot">' + m.actions + '</div>' : '') + '</div>';
      return;
    }
    if (d) {
      const html = UI.detailHtml(d.type, d.id);
      root.innerHTML = '<div class="mask" data-act="close-detail"></div><aside class="drawer" role="dialog" aria-modal="true">' +
        '<div class="drawer-head"><span class="drawer-kind">' + esc(UI.typeLabel(d.type)) + '</span><button class="icon-btn" data-act="close-detail" aria-label="关闭">' + UI.icon('close') + '</button></div>' +
        '<div class="drawer-body">' + html + '</div></aside>';
      return;
    }
    root.innerHTML = '';
  }

  UI.typeLabel = function (type) {
    return { policy: '政策条目', launch: '新车', factory: '海外工厂', market: '市场', alert: '预警', signal: '实时信号' }[type] || type;
  };

  UI.toast = function (message, tone) {
    const root = document.getElementById('toast');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('data-tone', tone || 'ok');
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => { el.classList.add('out'); }, 2600);
    setTimeout(() => { el.remove(); }, 3200);
  };

  UI.copy = async function (text) {
    try {
      await navigator.clipboard.writeText(text);
      UI.toast('已复制到剪贴板');
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); UI.toast('已复制到剪贴板'); }
      catch (e) { UI.toast('复制失败，请手动选中', 'warn'); }
      ta.remove();
    }
  };

  UI.download = function (filename, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // ---------- 路由 ----------
  function currentTab() {
    const hash = location.hash.replace(/^#\/?/, '');
    return NAV.some((n) => n.id === hash) ? hash : 'overview';
  }

  UI.go = function (tab) {
    if (currentTab() === tab) { UI.render(); return; }
    location.hash = '#/' + tab;
  };

  // ---------- 渲染 ----------
  UI.render = function () {
    const state = UI.state;
    if (!state) return;
    const tab = UI.runtime.tab = currentTab();
    const nav = NAV.find((n) => n.id === tab);
    const active = document.activeElement;
    const focusId = active && active.id ? active.id : '';
    const caret = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;

    const rail = '<aside class="rail">' +
      '<a class="brand" href="#/overview"><span class="brand-mark">AE</span><span class="brand-text"><b>汽车出口</b><i>情报工作台</i></span></a>' +
      '<nav class="rail-nav">' + NAV.map((n) => {
        const b = badgeFor(n.id);
        return '<a class="rail-item' + (n.id === tab ? ' is-active' : '') + '" href="#/' + n.id + '">' + UI.icon(n.icon) +
          '<span>' + esc(n.label) + '</span>' + (b ? '<em class="rail-badge">' + b + '</em>' : '') + '</a>';
      }).join('') + '</nav>' +
      '<div class="rail-foot">' +
        '<button class="rail-act" data-act="theme">' + UI.icon(state.settings.theme === 'light' ? 'moon' : 'sun') + '<span>' + (state.settings.theme === 'light' ? '深色' : '浅色') + '</span></button>' +
        '<button class="rail-act" data-act="settings">' + UI.icon('settings') + '<span>设置与数据</span></button>' +
        '<div class="rail-note">v' + esc(AEI.VERSION) + ' · 数据 ' + esc(String(state.meta.asOf).slice(0, 7)) + '</div>' +
      '</div></aside>';

    const topbar = '<header class="topbar">' +
      '<div class="topbar-title"><h1>' + esc(nav.label) + '</h1><p>' + esc(nav.sub) + '</p></div>' +
      '<div class="search-wrap"><span class="search-icon">' + UI.icon('search', 16) + '</span>' +
        '<input id="globalSearch" class="search" type="search" placeholder="搜政策、国家、车型、工厂…  ⌘K" autocomplete="off" value="' + esc(UI.runtime.q || '') + '">' +
        '<div id="searchResults" class="search-results"></div></div>' +
      '<div class="topbar-meta"><span class="data-badge" data-mode="' + esc(state.meta.dataMode) + '">' + (state.meta.dataMode === 'demo-snapshot' ? '演示快照' : '已导入数据') + '</span>' +
        '<span id="saveState" class="save-state"></span>' +
        '<button class="icon-btn" data-act="settings" aria-label="设置">' + UI.icon('settings') + '</button></div>' +
      '</header>';

    const page = UI.pages[tab] ? UI.pages[tab](state, UI.runtime) : UI.empty('页面不存在');
    const banner = state.meta.dataMode === 'demo-snapshot'
      ? '<div class="banner">' + UI.icon('info', 15) + '<span>内置数据是<b>演示快照</b>，用于跑通流程；对外引用前请替换为官方一手数据，并在每条记录保留来源与置信度。</span><button class="link-btn" data-act="settings">替换数据</button></div>'
      : '';

    document.getElementById('app').innerHTML = rail + '<div class="main">' + topbar +
      '<main class="content">' + banner + '<div id="view">' + page + '</div></main>' +
      '<footer class="foot">汽车出口情报工作台 · 数据只在本机浏览器 · 不联网上报 · <a href="#/overview">回到总览</a></footer></div>';

    renderOverlay();
    renderSearchResults();

    if (focusId) {
      const el = document.getElementById(focusId);
      if (el) {
        el.focus();
        if (caret != null && el.setSelectionRange) { try { el.setSelectionRange(caret, caret); } catch (e) { /* noop */ } }
      }
    }
  };

  function renderSearchResults(forceOpen) {
    const box = document.getElementById('searchResults');
    if (!box) return;
    if (forceOpen != null) UI.runtime.searchOpen = forceOpen;
    const q = UI.runtime.q || '';
    if (!q.trim() || !UI.runtime.searchOpen) { box.innerHTML = ''; box.classList.remove('open'); return; }
    const hits = AEI.searchAll(UI.state, q, 10);
    box.classList.add('open');
    if (!hits.length) { box.innerHTML = '<div class="search-empty">没有匹配项</div>'; return; }
    box.innerHTML = hits.map((h) => '<button class="search-hit" data-act="jump" data-type="' + esc(h.type) + '" data-id="' + esc(h.id) + '">' +
      '<span class="hit-type">' + esc(UI.typeLabel(h.type)) + '</span>' +
      '<span class="hit-main"><span class="hit-title">' + esc(h.title) + '</span><span class="hit-sub">' + esc(h.sub) + '</span></span></button>').join('');
  }

  // ---------- 详情 ----------
  UI.detailHtml = function (type, id) {
    const s = UI.state;
    if (type === 'policy' || type === 'signal' || type === 'alert' || type === 'launch') {
      const list = { policy: s.policies, signal: s.signals, alert: s.newsAlerts, launch: s.launches }[type] || [];
      const item = list.find((x) => x.id === id);
      if (!item) return UI.empty('记录不存在');
      if (type === 'policy') {
        return '<h2>' + esc(item.title) + '</h2>' +
          '<div class="meta-row">' + UI.riskDot(item.risk) + '<span class="chip">' + esc(item.country) + ' · ' + esc(item.type) + '</span>' + UI.confidence(item.confidence) + '</div>' +
          '<div class="kv"><span>发布</span><b>' + esc(item.published) + '</b><span>生效</span><b>' + esc(item.effective) + '</b><span>状态</span><b>' + esc(AEI.statusLabel(item.status)) + '</b><span>更新</span><b>' + esc(String(item.updatedAt).slice(0, 10)) + '</b></div>' +
          '<h4>发生了什么</h4><p>' + esc(item.summary) + '</p>' +
          '<h4>对出口业务的影响</h4><p>' + esc(item.impact) + '</p>' +
          '<h4>建议动作</h4><ol class="acts">' + (item.actions || []).map((a) => '<li>' + esc(a) + '</li>').join('') + '</ol>' +
          '<h4>标签</h4><div class="tags">' + (item.tags || []).map((t) => '<span class="tag">' + esc(t) + '</span>').join('') + '</div>' +
          '<div class="source-card"><div class="source-name">' + esc(item.source.name) + '</div>' + (item.source.url ? '<a class="src-link" href="' + esc(item.source.url) + '" target="_blank" rel="noopener noreferrer">查看原文 ' + UI.icon('external', 13) + '</a>' : '<span class="muted">无原文链接</span>') + '</div>' +
          '<div class="drawer-actions">' + UI.btn('生成三平台内容', { act: 'compose', id: item.id, name: 'policy' }) + UI.btn('复制摘要', { ghost: true, act: 'copy', value: item.summary }) + '</div>';
      }
      if (type === 'launch') {
        return '<h2>' + esc(item.brand) + ' ' + esc(item.model) + '</h2>' +
          '<div class="meta-row">' + UI.pill(item.status === 'upcoming' ? '待发布' : '已发布', item.status === 'upcoming' ? 'mid' : 'low') +
          '<span class="chip">' + esc(item.market) + ' · ' + esc(item.date) + '</span>' + UI.pill(item.power, 'neutral') + '</div>' +
          '<div class="kv"><span>车身</span><b>' + esc(item.body) + '</b><span>价格</span><b>' + esc(item.price) + '</b><span>续航</span><b>' + esc(item.range) + '</b><span>倒计时</span><b>' + (AEI.daysBetween(AEI.isoDate(new Date()), item.date) >= 0 ? 'D-' + AEI.daysBetween(AEI.isoDate(new Date()), item.date) : '已发布') + '</b></div>' +
          '<h4>看点</h4><p>' + esc(item.highlight) + '</p>' +
          '<div class="source-card"><div class="source-name">' + esc(item.source.name) + '</div>' + (item.source.url ? '<a class="src-link" href="' + esc(item.source.url) + '" target="_blank" rel="noopener noreferrer">查看原文 ' + UI.icon('external', 13) + '</a>' : '') + '</div>' +
          '<div class="drawer-actions">' + UI.btn('写一篇前瞻', { act: 'compose', id: item.id, name: 'launch' }) + '</div>';
      }
      return '<h2>' + esc(item.title) + '</h2>' +
        '<div class="meta-row">' + UI.riskDot(item.risk || item.level || 'medium') + '<span class="chip">' + esc(item.source || item.country || '') + '</span></div>' +
        '<p>' + esc(item.summary || item.title) + '</p>' +
        (item.actions && item.actions.length ? '<h4>建议动作</h4><ol class="acts">' + item.actions.map((a) => '<li>' + esc(a) + '</li>').join('') + '</ol>' : '') +
        '<div class="drawer-actions">' + UI.btn('据此生成内容', { act: 'compose', id: item.id, name: type }) + '</div>';
    }
    if (type === 'factory') {
      const f = (s.factories || []).find((x) => x.id === id);
      if (!f) return UI.empty('记录不存在');
      const st = AEI.STATUS[f.status] || AEI.STATUS.planned;
      return '<h2>' + esc(f.brand) + ' · ' + esc(f.name) + '</h2>' +
        '<div class="meta-row">' + UI.pill(st.label, f.status === 'production' ? 'low' : f.status === 'paused' ? 'high' : 'mid') + '<span class="chip">' + esc(f.country) + ' ' + esc(f.city) + '</span></div>' +
        '<div class="kv"><span>年产能</span><b>' + AEI.fmtNum(f.capacity) + ' 辆</b><span>投资</span><b>' + esc(f.invest) + '</b><span>投产</span><b>' + esc(f.sop) + '</b><span>进度</span><b>' + esc(f.progress) + '%</b></div>' +
        '<h4>产品</h4><p>' + esc(f.products) + '</p><h4>备注</h4><p>' + esc(f.note) + '</p>' +
        '<div class="muted">数据截至 ' + esc(f.asOf) + '</div>';
    }
    if (type === 'market') {
      const m = (s.marketStats.countries || []).find((x) => x.code === id);
      if (!m) return UI.empty('记录不存在');
      const sc = AEI.marketScore(m, UI.weights);
      return '<h2>' + esc(m.flag || '') + ' ' + esc(m.name) + '</h2>' +
        '<div class="meta-row"><span class="chip">' + esc(m.region) + '</span>' + UI.pill('机会评分 ' + sc.total + ' · ' + sc.grade + ' 级', sc.grade === 'A' ? 'low' : sc.grade === 'D' ? 'high' : 'mid') + '</div>' +
        '<div class="kv"><span>进口合计</span><b>' + AEI.fmtNum(m.imports.total) + ' 辆</b><span>同比</span><b>' + AEI.fmtPct(m.imports.yoy) + '</b><span>新车/二手车</span><b>' + AEI.fmtNum(m.imports.new) + ' / ' + AEI.fmtNum(m.imports.used) + '</b><span>销量</span><b>' + AEI.fmtNum(m.sales.total) + ' 辆</b></div>' +
        '<h4>评分拆解</h4>' + sc.parts.map((p) => '<div class="score-line"><span>' + esc(p.label) + '</span><div class="meter"><i style="width:' + p.score.toFixed(1) + '%"></i></div><b>' + p.score.toFixed(0) + '</b><em>×' + p.weight + '%</em></div>').join('') +
        '<h4>品牌份额</h4>' + UI.hBars((m.brands || []).map((b) => ({ name: b.name, value: b.share, color: 'var(--accent)' })), { unit: '%' }) +
        '<div class="muted">' + esc(s.marketStats.note) + '</div>';
    }
    return UI.empty('未知类型');
  };

  // ---------- 导出 ----------
  UI.tradeCsv = function (state, tab) {
    const t = state.trade;
    if (tab === 'destinations') {
      return ['目的国,出口量(万辆),占比(%),同比(%),国旗'].concat((t.destinations || []).map((d) =>
        [d.country, d.units, d.share, d.yoy, d.flag || ''].join(','))).join('\n');
    }
    return ['月份,出口量(万辆),新能源(万辆),二手车(万辆),口径'].concat((t.monthly || []).map((m) =>
      [m.month, m.units, m.nev, m.used, m.estimated ? '示例' : '实测'].join(','))).join('\n');
  };

  UI.scoreMd = function (state) {
    const rank = AEI.rankMarkets(state, UI.weights);
    const rows = rank.map((r, i) => {
      const m = state.marketStats.countries.find((c) => c.code === r.code);
      return '| ' + (i + 1) + ' | ' + r.name + ' | ' + r.region + ' | ' + r.total.toFixed(1) + ' | ' + r.grade + ' | ' + AEI.fmtNum(m.imports.total) + ' | ' + AEI.fmtPct(m.imports.yoy) + ' | ' + r.chinaShare.toFixed(1) + '% |';
    });
    return ['# 市场机会排序', '',
      '| # | 市场 | 区域 | 评分 | 等级 | 进口合计 | 同比 | 中国品牌份额 |',
      '|---|---|---|---|---|---|---|---|'
    ].concat(rows).concat(['', '> 评分 = 规模 25% + 增长 20% + 中国品牌基础 15% + 准入友好度 20% + 竞争空间 10% + 物流可达 10%。', '> 只用于排序，不替代尽调；准入评级是人工输入，改 `data/weights.json` 后重跑脚本。']).join('\n');
  };

  function openMdModal(title, markdown, filename) {
    UI._md = { markdown, filename };
    UI.openModal({
      title, wide: true,
      body: '<pre class="md">' + esc(markdown) + '</pre>',
      actions: UI.btn('复制全文', { act: 'copy', value: markdown }) + UI.btn('下载 .md', { act: 'save-md' })
    });
  }

  function readFile(file, done) {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result || ''));
    reader.onerror = () => UI.toast('文件读取失败', 'warn');
    reader.readAsText(file, 'utf-8');
  }

  function setFilter(name, value) {
    const tab = UI.runtime.tab;
    const f = (UI.runtime.filters[tab] = UI.runtime.filters[tab] || {});
    f[name] = value;
    UI.render();
  }

  // ---------- 事件 ----------
  const ACTIONS = {
    'close-modal': () => UI.closeModal(),
    'close-detail': () => UI.closeDetail(),
    theme: () => {
      UI.state.settings.theme = UI.state.settings.theme === 'light' ? 'dark' : 'light';
      UI.applyTheme(); UI.save(); UI.render();
    },
    settings: () => UI.openSettings(),
    nav: (el) => UI.go(el.dataset.value),
    compose: (el) => {
      UI.composeTarget = { kind: el.dataset.name, id: el.dataset.id };
      UI.closeDetail();
      UI.runtime.material = { kind: el.dataset.name, id: el.dataset.id };
      UI.go('content');
    },
    copy: (el) => UI.copy(el.dataset.value || ''),
    jump: (el) => {
      UI.runtime.q = '';
      UI.runtime.searchOpen = false;
      UI.openDetail(el.dataset.type, el.dataset.id);
      UI.render();
    },
    chipfilter: (el) => {
      const f = (UI.runtime.filters[UI.runtime.tab] = UI.runtime.filters[UI.runtime.tab] || {});
      const name = el.dataset.name;
      f[name] = f[name] === el.dataset.value ? '' : el.dataset.value;
      UI.render();
    },
    exportjson: () => UI.download('auto-export-intel-' + AEI.isoDate(new Date()) + '.json', AEI.serializeState(UI.state), 'application/json'),
    reset: () => {
      UI.state = AEI.normalizeState({}, UI.seed);
      UI.runtime.material = null;
      UI.runtime.draft = null;
      UI.save(); UI.applyTheme(); UI.closeModal(); UI.render();
      UI.toast('已恢复内置快照');
    },
    brief: () => openMdModal('今日情报简报', UI.buildBrief(UI.state), 'brief-' + AEI.isoDate(new Date()) + '.md'),
    'alert-brief': (el) => {
      const n = UI.state.newsAlerts.find((x) => x.id === el.dataset.id);
      if (!n) return;
      const md = ['# 预警简报 · ' + n.title, '', '- 等级：' + (n.level === 'high' ? '高' : n.level === 'mid' ? '中' : '低'),
        '- 市场：' + n.country, '- 主题：' + n.topic, '- 时间：' + String(n.publishedAt).slice(0, 16).replace('T', ' '), '',
        '## 摘要', n.summary, '', '## 建议动作'].concat((n.actions || []).map((a, i) => (i + 1) + '. ' + a)).concat(['', '来源：' + ((n.source || {}).name || '待补')]).join('\n');
      openMdModal('预警简报', md, 'alert-' + n.id + '.md');
    },
    'save-md': () => { if (UI._md) UI.download(UI._md.filename, UI._md.markdown, 'text/markdown;charset=utf-8'); },
    'score-info': () => UI.scoreInfo(),
    'score-export': () => openMdModal('市场机会排序', UI.scoreMd(UI.state), 'market-score-' + AEI.isoDate(new Date()) + '.md'),
    'todo-add': () => {
      const input = document.getElementById('todoInput');
      const text = input ? input.value.trim() : '';
      if (!text) return;
      UI.state.todos.push({ id: 't' + Date.now(), text, done: false });
      UI.save(); UI.render();
    },
    'csv-template': () => {
      const csv = '\uFEFF月份,出口量(万辆),新能源(万辆),二手车(万辆)\n1月,78,34,4.8\n2月,72,32,4.2\n';
      UI.download('customs-monthly-template.csv', csv, 'text/csv;charset=utf-8');
    },
    'trade-export': () => {
      const tab = (UI.runtime.filters.trade || {}).tab || 'monthly';
      UI.download('auto-export-' + tab + '-' + AEI.isoDate(new Date()) + '.csv', '\uFEFF' + UI.tradeCsv(UI.state, tab), 'text/csv;charset=utf-8');
    },
    tone: (el) => { UI.runtime.tone = el.dataset.value; UI.render(); },
    regen: () => { UI.runtime.draft = null; UI.render(); },
    'queue-add': (el) => {
      const d = UI.runtime.draft;
      if (!d) return;
      const platform = el.dataset.value;
      UI.state.social.queue.push({
        id: 'q' + Date.now(),
        platform,
        title: d[platform].title,
        text: d[platform].text,
        at: new Date().toISOString(),
        status: 'pending'
      });
      UI.save(); UI.render();
      UI.toast('已加入发布队列');
    },
    'queue-done': (el) => {
      const q = UI.state.social.queue.find((x) => x.id === el.dataset.id);
      if (q) { q.status = 'done'; UI.save(); UI.render(); UI.toast('已标记发布'); }
    },
    'queue-remove': (el) => {
      UI.state.social.queue = UI.state.social.queue.filter((x) => x.id !== el.dataset.id);
      UI.save(); UI.render();
    },
    'open-platform': (el) => {
      const url = AEI.publishUrl(el.dataset.value);
      if (url) window.open(url, '_blank', 'noopener');
    },
    print: () => window.print()
  };

  UI.act = ACTIONS;

  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-act]');
    if (!el) {
      if (!event.target.closest('.search-wrap')) {
        renderSearchResults(false);
      }
      return;
    }
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
    const act = el.dataset.act;
    if (act === 'filter') {
      if (el.dataset.value != null) setFilter(el.dataset.name, el.dataset.value);
      return;
    }
    event.preventDefault();
    if (ACTIONS[act]) ACTIONS[act](el, event);
    else UI.toast('未实现的操作：' + act, 'warn');
  });

  document.addEventListener('change', (event) => {
    const el = event.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'filter') { setFilter(el.dataset.name, el.value); return; }
    if (act === 'chipfilter') { ACTIONS.chipfilter(el, event); return; }
    if (act === 'check') {
      const country = el.dataset.country, item = el.dataset.item;
      const box = UI.state.checklist[country] || (UI.state.checklist[country] = {});
      box[item] = el.checked;
      UI.save(); UI.render();
      return;
    }
    if (act === 'todo-toggle') {
      const todo = UI.state.todos.find((t) => t.id === el.dataset.id);
      if (todo) { todo.done = el.checked; UI.save(); UI.render(); }
      return;
    }
    if (act === 'check-country') { UI.runtime.checkCountry = el.value; UI.render(); return; }
    if (act === 'pick-material') {
      const parts = el.value.split(':');
      UI.runtime.material = { kind: parts[0], id: parts.slice(1).join(':') };
      UI.render();
      return;
    }
    if (act === 'csv-import') {
      const file = el.files && el.files[0];
      el.value = '';
      if (!file) return;
      readFile(file, (text) => {
        const parsed = AEI.parseCustomsCsv(text);
        if (parsed.errors.length) {
          UI.openModal({ title: 'CSV 解析失败', body: '<ul class="errs">' + parsed.errors.map((e) => '<li>' + esc(e) + '</li>').join('') + '</ul><p class="muted">请先下载模板，按表头填写后再导入。</p>' });
          return;
        }
        UI.state = AEI.applyCustomsImport(UI.state, parsed);
        UI.state.meta.dataMode = 'imported';
        UI.save(); UI.render();
        UI.toast('已导入 ' + (parsed.monthly.length || parsed.destinations.length) + ' 条数据' + (parsed.warnings.length ? '（' + parsed.warnings.length + ' 条提示）' : ''));
      });
      return;
    }
    if (act === 'import-json') {
      const file = el.files && el.files[0];
      el.value = '';
      if (!file) return;
      readFile(file, (text) => {
        try {
          const raw = JSON.parse(text);
          if (!raw.meta) throw new Error('不是工作台导出的 JSON（缺少 meta）');
          UI.state = AEI.normalizeState(raw, UI.seed);
          UI.state.meta.dataMode = UI.state.meta.dataMode || 'imported';
          UI.runtime.material = null; UI.runtime.draft = null;
          UI.save(); UI.applyTheme(); UI.closeModal(); UI.render();
          UI.toast('已导入数据备份');
        } catch (err) {
          UI.toast('导入失败：' + err.message, 'warn');
        }
      });
    }
  });

  document.addEventListener('input', (event) => {
    if (event.isComposing) return;
    const el = event.target;
    if (el.id === 'globalSearch') {
      UI.runtime.q = el.value;
      renderSearchResults(true);
      return;
    }
    if (el.dataset && el.dataset.key && el.classList.contains('editor-text')) {
      const key = el.dataset.key;
      if (UI.runtime.draft) {
        UI.runtime.draft[key].text = el.value;
        const counter = document.getElementById('count-' + key);
        if (counter) counter.textContent = AEI.countChars(el.value) + ' 字';
      }
      return;
    }
    if (el.dataset && el.dataset.live) {
      setFilter(el.dataset.live, el.value);
    }
  });

  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      const input = document.getElementById('globalSearch');
      if (input) input.focus();
    }
    if (event.key === 'Escape') {
      if (UI.runtime.modal) UI.closeModal();
      else if (UI.runtime.detail) UI.closeDetail();
      UI.runtime.q = '';
      renderSearchResults(false);
    }
    if (event.key === 'Enter' && event.target.id === 'globalSearch') {
      const hits = AEI.searchAll(UI.state, UI.runtime.q, 1);
      if (hits.length) { UI.openDetail(hits[0].type, hits[0].id); UI.runtime.q = ''; UI.render(); }
    }
    if (event.key === 'Enter' && event.target.id === 'todoInput') {
      ACTIONS['todo-add']();
    }
  });

  window.addEventListener('hashchange', () => {
    UI.runtime.detail = null;
    UI.runtime.q = '';
    UI.runtime.searchOpen = false;
    UI.render();
  });

  // ---------- 启动（由 boot.js 在所有页面注册后调用） ----------
  UI.start = function () {
    const seed = window.__AEI_SEED__;
    const weights = window.__AEI_WEIGHTS__;
    if (!seed || !weights) {
      document.getElementById('app').innerHTML = '<div class="boot-error">数据未注入：请用 scripts/build_workbench.py 生成 assets/workbench.html，不要直接打开 src/index.html。</div>';
      return;
    }
    const loaded = AEI.loadState(seed, window.localStorage);
    UI.seed = seed;
    UI.weights = weights;
    UI.state = loaded.state;
    UI.runtime = { tab: currentTab(), filters: {}, q: '', searchOpen: false, detail: null, modal: null, subtab: 'monthly' };
    UI.applyTheme();
    UI.render();
    if (loaded.reason === 'version-changed') UI.toast('数据版本变化，已载入新的内置快照', 'warn');
    if (loaded.reason === 'corrupt') UI.toast('本地数据损坏，已回退到内置快照', 'warn');
  };
})();
