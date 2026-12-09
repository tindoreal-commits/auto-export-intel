/* 页面：态势总览 / 全球海关 / 国内政策 */
(function () {
  'use strict';
  const AEI = window.AEI;
  const UI = window.UI;
  const esc = AEI.esc;
  const fmt = AEI.fmtNum;

  function card(title, sub, body, right, cls) {
    return '<section class="card' + (cls ? ' ' + cls : '') + '">' + UI.cardHead(title, sub, right) + body + '</section>';
  }

  // ---------------- 态势总览 ----------------
  UI.pages.overview = function (state) {
    const k = AEI.tradeKpis(state.trade);
    const stats = AEI.policyStats(state.policies);
    const rank = AEI.rankMarkets(state, UI.weights);
    const top = rank[0];
    const series = AEI.monthlySeries(state.trade);
    const highPolicies = state.policies.filter((p) => p.risk === 'high')
      .sort((a, b) => String(b.published).localeCompare(String(a.published))).slice(0, 5);
    const regions = AEI.regionRisk(state.policies.filter((p) => p.scope === 'global'));
    const upcoming = AEI.nextLaunches(state.launches, new Date(), 4);
    const alerts = state.newsAlerts.slice().sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt))).slice(0, 3);
    const todos = state.todos || [];
    const dest = AEI.destinationRank(state.trade, 6);

    const kpis = '<div class="grid g4">' +
      UI.kpi('1–9 月整车出口', fmt(k.ytd, 1) + '<small>万辆</small>', '9 月 ' + fmt(k.lastUnits, 1) + ' 万辆 · 环比 <b class="up">' + AEI.fmtPct(k.mom) + '</b>', 'accent') +
      UI.kpi('新能源出口', fmt(k.nev, 1) + '<small>万辆</small>', '占比 <b>' + k.nevShare.toFixed(1) + '%</b> · 9 月 ' + k.lastNevShare.toFixed(1) + '%', 'green') +
      UI.kpi('在跟政策', stats.total + '<small>条</small>', '高风险 <b class="down">' + stats.risk.high + '</b> · 国内 ' + state.policies.filter((p) => p.scope === 'china').length + ' 条', 'warn') +
      UI.kpi('机会最高市场', top ? top.name : '—', top ? ('评分 <b>' + top.total + '</b> · ' + top.grade + ' 级 · 进口 ' + fmt(state.marketStats.countries.find((c) => c.code === top.code).imports.total / 10000, 0) + ' 万辆') : '', 'violet') +
      '</div>';

    const pulse = card('出口脉搏', '月度整车出口与新能源走势 · 单位 万辆', UI.comboChart(series.labels, series.units, series.nev, {
      barName: '整车出口', lineName: '新能源', height: 250
    }) + '<div class="note">' + esc(state.trade.sourceNote || '') + '；带 estimated 标记的月份为结构化示例，导入 CSV 后替换。</div>', '<span class="pill" data-tone="mid">1–9 月</span>');

    const highList = '<div class="list">' + highPolicies.map((p) => '<button class="list-row" data-act="jump" data-type="policy" data-id="' + esc(p.id) + '">' +
      '<span class="row-flag">' + esc(p.flag || '') + '</span>' +
      '<span class="row-main"><b>' + esc(p.title) + '</b><em>' + esc(p.country) + ' · ' + esc(p.type) + ' · ' + esc(p.effective) + '</em></span>' +
      '<span class="row-side">' + UI.riskDot(p.risk) + '</span></button>').join('') + '</div>';

    const regionCard = card('区域风险', '按高风险条目加权', '<div class="list compact">' + regions.slice(0, 6).map((r) => {
      const total = r.total || 1;
      return '<div class="risk-row"><span class="risk-name">' + esc(r.region) + '</span>' +
        '<div class="stackbar" title="高 ' + r.high + ' / 中 ' + r.medium + ' / 低 ' + r.low + '">' +
        '<i class="s-high" style="width:' + (r.high / total) * 100 + '%"></i>' +
        '<i class="s-mid" style="width:' + (r.medium / total) * 100 + '%"></i>' +
        '<i class="s-low" style="width:' + (r.low / total) * 100 + '%"></i></div>' +
        '<b>' + r.total + '</b></div>';
    }).join('') + '</div><div class="legend legend-inline"><span><i class="s-high"></i>高</span><span><i class="s-mid"></i>中</span><span><i class="s-low"></i>低</span></div>');

    const launchCard = card('发布倒计时', '下一波值得盯的车型', '<div class="list">' + upcoming.map((l) => '<button class="list-row" data-act="jump" data-type="launch" data-id="' + esc(l.id) + '">' +
      '<span class="dday">D-' + l.dday + '</span>' +
      '<span class="row-main"><b>' + esc(l.brand) + ' ' + esc(l.model) + '</b><em>' + esc(l.market) + ' · ' + esc(l.date) + ' · ' + esc(l.power) + '</em></span></button>').join('') + '</div>');

    const todoCard = card('今日待办', '只放今天能推进的三件事', '<div class="todo-list">' + (todos.length ? todos.map((t) => '<label class="todo' + (t.done ? ' done' : '') + '"><input type="checkbox" data-act="todo-toggle" data-id="' + esc(t.id) + '"' + (t.done ? ' checked' : '') + '><span>' + esc(t.text) + '</span></label>').join('') : '<div class="empty">还没有待办</div>') + '</div>' +
      '<div class="todo-add"><input id="todoInput" class="input" placeholder="加一条今天要推进的事" maxlength="60"><button class="btn btn-sm" data-act="todo-add">' + UI.icon('plus', 14) + '添加</button></div>');

    const alertCard = card('最新预警', '按影响等级排序', '<div class="list">' + alerts.map((n) => '<button class="list-row" data-act="jump" data-type="alert" data-id="' + esc(n.id) + '">' +
      '<span class="row-main"><b>' + esc(n.title) + '</b><em>' + esc(n.country) + ' · ' + esc(n.topic) + ' · ' + AEI.relTime(n.publishedAt) + '</em></span>' +
      '<span class="row-side">' + UI.pill(n.level === 'high' ? '高' : n.level === 'mid' ? '中' : '低', n.level === 'high' ? 'high' : n.level === 'mid' ? 'mid' : 'low') + '</span></button>').join('') + '</div>', '<button class="link-btn" data-act="nav" data-value="alerts">全部</button>');

    return kpis +
      '<div class="grid g-main"><div class="stack">' + pulse + card('高影响变化', '风险等级为「高」，按发布时间倒序', highList, '<button class="link-btn" data-act="nav" data-value="customs">查看全部</button>') +
      card('目的地 Top 6', '出口量 · 单位 万辆', UI.hBars(dest.map((d) => ({ name: (d.flag || '') + ' ' + d.country, value: d.units })), { unit: ' 万辆' })) + '</div>' +
      '<div class="stack">' + regionCard + launchCard + todoCard + alertCard + '</div></div>';
  };

  // ---------------- 全球海关 ----------------
  UI.pages.customs = function (state, runtime) {
    const f = (runtime.filters.customs = runtime.filters.customs || { region: '', type: '', risk: '', q: '' });
    const all = state.policies.filter((p) => p.scope === 'global');
    const list = AEI.policyFilter(all, f);
    const regions = Array.from(new Set(all.map((p) => p.region)));
    const types = Array.from(new Set(all.map((p) => p.type)));
    const view = f.view || 'cards';

    const chips = '<div class="chips">' + [{ v: '', l: '全部' }].concat(regions.map((r) => ({ v: r, l: r }))).map((r) =>
      '<button class="chip' + ((f.region || '') === r.v ? ' is-active' : '') + '" data-act="chipfilter" data-name="region" data-value="' + esc(r.v) + '">' + esc(r.l) + '</button>').join('') + '</div>';

    const toolbar = UI.toolbar(chips +
      '<div class="toolbar-right">' +
      '<input id="customsSearch" class="input input-sm" data-live="q" placeholder="搜标题、国家、标签" value="' + esc(f.q || '') + '">' +
      UI.select('type', [{ value: '', label: '全部类型' }].concat(types.map((t) => ({ value: t, label: t }))), f.type) +
      UI.select('risk', [{ value: '', label: '全部影响' }, { value: 'high', label: '高影响' }, { value: 'medium', label: '中影响' }, { value: 'low', label: '低影响' }], f.risk) +
      '<div class="seg"><button class="seg-btn' + (view === 'cards' ? ' is-active' : '') + '" data-act="filter" data-name="view" data-value="cards">卡片</button><button class="seg-btn' + (view === 'timeline' ? ' is-active' : '') + '" data-act="filter" data-name="view" data-value="timeline">时间线</button></div>' +
      '</div>');

    let body;
    if (!list.length) body = UI.empty('没有符合筛选条件的条目');
    else if (view === 'timeline') {
      const byMonth = {};
      list.forEach((p) => { const m = String(p.effective || p.published).slice(0, 7); (byMonth[m] = byMonth[m] || []).push(p); });
      body = '<div class="timeline">' + Object.keys(byMonth).sort().reverse().map((m) => '<div class="tl-month"><span>' + esc(m) + '</span></div>' +
        byMonth[m].map((p) => '<button class="tl-item" data-act="jump" data-type="policy" data-id="' + esc(p.id) + '"><span class="tl-dot" data-tone="' + esc(p.risk) + '"></span><div class="tl-body"><b>' + esc(p.title) + '</b><em>' + esc(p.country) + ' · ' + esc(p.type) + ' · 生效 ' + esc(p.effective) + '</em></div>' + UI.confidence(p.confidence) + '</button>').join('')).join('') + '</div>';
    } else {
      body = '<div class="grid g3 policy-grid">' + list.map((p) => '<button class="policy-card" data-act="jump" data-type="policy" data-id="' + esc(p.id) + '">' +
        '<div class="pc-top"><span class="pc-flag">' + esc(p.flag || '') + '</span><div class="pc-title"><b>' + esc(p.title) + '</b><em>' + esc(p.country) + ' · ' + esc(p.type) + '</em></div>' + UI.riskDot(p.risk) + '</div>' +
        '<p class="pc-summary">' + esc(AEI.truncate(p.summary, 86)) + '</p>' +
        '<div class="pc-foot">' + UI.confidence(p.confidence) + '<span class="pc-date">生效 ' + esc(p.effective) + '</span><span class="pc-more">详情 →</span></div>' +
        '</button>').join('') + '</div>';
    }

    return '<div class="page-head"><div><h2>全球海关与准入</h2><p>' + all.length + ' 条政策 · 覆盖 ' + regions.length + ' 个区域 · 当前筛选 ' + list.length + ' 条</p></div>' +
      '<div class="page-actions">' + UI.btn('生成周报', { ghost: true, act: 'brief' }) + '</div></div>' +
      card('筛选', '先用区域缩小范围，再用类型和影响等级定位', toolbar) + body;
  };

  // ---------------- 国内政策 ----------------
  UI.pages.china = function (state, runtime) {
    const all = state.policies.filter((p) => p.scope === 'china');
    const gates = [
      { key: '许可与申报', types: ['海关/准入', '关税/贸易救济'], desc: '出口许可证、申报要素、联网核查' },
      { key: '退税与结算', types: ['补贴/产业'], desc: '退税率、单证与收汇匹配' },
      { key: '二手车合规', types: ['二手车'], desc: '180 天、检测、一车一档、售后' },
      { key: '运输与单证', types: ['运输/单证'], desc: '危包、UN38.3、提单与保险' }
    ];
    const gateCards = '<div class="grid g4">' + gates.map((g) => {
      const items = all.filter((p) => g.types.indexOf(p.type) >= 0);
      return '<div class="card gate-card"><div class="gate-head"><b>' + g.key + '</b><span>' + items.length + ' 条</span></div><p>' + esc(g.desc) + '</p>' +
        (items[0] ? '<button class="gate-first" data-act="jump" data-type="policy" data-id="' + esc(items[0].id) + '">' + esc(AEI.truncate(items[0].title, 34)) + ' →</button>' : '<span class="muted">暂无</span>') + '</div>';
    }).join('') + '</div>';

    const timeline = '<div class="timeline">' + all.slice().sort((a, b) => String(b.published).localeCompare(String(a.published))).map((p) => '<button class="tl-item" data-act="jump" data-type="policy" data-id="' + esc(p.id) + '">' +
      '<span class="tl-dot" data-tone="' + esc(p.risk) + '"></span><div class="tl-body"><b>' + esc(p.title) + '</b><em>' + esc(p.type) + ' · 发布 ' + esc(p.published) + ' · 生效 ' + esc(p.effective) + '</em></div>' + UI.confidence(p.confidence) + '</button>').join('') + '</div>';

    const countries = Array.from(new Set(state.policies.filter((p) => p.scope === 'global').map((p) => p.country)));
    const country = runtime.checkCountry && countries.indexOf(runtime.checkCountry) >= 0 ? runtime.checkCountry : countries[0];
    const items = AEI.checklistFor(state, country);
    const progress = AEI.checklistProgress(state, country);
    const checklist = '<div class="check-head"><select class="select" data-act="check-country">' + countries.map((c) => '<option value="' + esc(c) + '"' + (c === country ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>' +
      '<div class="progress"><i style="width:' + progress.pct.toFixed(0) + '%"></i></div><b>' + progress.done + '/' + progress.total + '</b></div>' +
      '<div class="checklist">' + items.map((it) => '<label class="check' + (it.done ? ' done' : '') + '"><input type="checkbox" data-act="check" data-country="' + esc(country) + '" data-item="' + esc(it.id) + '"' + (it.done ? ' checked' : '') + '><span>' + esc(it.label) + '</span></label>').join('') + '</div>';

    return '<div class="page-head"><div><h2>国内出口政策</h2><p>先判断能不能出，再补齐四类卡点</p></div><div class="page-actions">' + UI.btn('导出 JSON', { ghost: true, act: 'exportjson' }) + '</div></div>' +
      gateCards +
      '<div class="grid g-main"><div class="stack">' + card('政策时间线', '按发布时间倒序', timeline) + '</div>' +
      '<div class="stack">' + card('目的国合规清单', '勾选进度保存在本机', checklist) +
      card('口径提醒', '', '<p class="muted">清单是检查表，不是法律意见。许可证、退税、危包的具体要求以海关总署、税务总局、船公司最新公告为准；拿不准就找报关行与货代书面确认。</p>') + '</div></div>';
  };
})();
