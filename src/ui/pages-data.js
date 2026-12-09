/* 页面：出口数据 / 海外工厂 / 进口与销量 */
(function () {
  'use strict';
  const AEI = window.AEI;
  const UI = window.UI;
  const esc = AEI.esc;
  const fmt = AEI.fmtNum;

  function card(title, sub, body, right, cls) {
    return '<section class="card' + (cls ? ' ' + cls : '') + '">' + UI.cardHead(title, sub, right) + body + '</section>';
  }

  // ---------------- 出口数据 ----------------
  UI.pages.trade = function (state, runtime) {
    const f = (runtime.filters.trade = runtime.filters.trade || {});
    const tab = f.tab || 'monthly';
    const trade = state.trade;
    const k = AEI.tradeKpis(trade);
    const series = AEI.monthlySeries(trade);

    const tabs = [['monthly', '月度'], ['destinations', '目的国'], ['types', '动力结构'], ['provinces', '省份'], ['used', '二手车']];
    const tabbar = '<div class="tabs">' + tabs.map((pair) => '<button class="tab' + (tab === pair[0] ? ' is-active' : '') + '" data-act="filter" data-name="tab" data-value="' + pair[0] + '">' + pair[1] + '</button>').join('') + '</div>';

    const toolbar = UI.toolbar(tabbar + '<div class="toolbar-right">' +
      '<button class="btn btn-ghost btn-sm" data-act="csv-template">下载 CSV 模板</button>' +
      '<label class="btn btn-ghost btn-sm file-btn">导入 CSV<input type="file" accept=".csv,text/csv" data-act="csv-import" hidden></label>' +
      '<button class="btn btn-ghost btn-sm" data-act="trade-export">导出当前数据</button>' +
      '</div>');

    let body = '';
    if (tab === 'monthly') {
      const rows = trade.monthly.map((m) => {
        const share = m.units ? (m.nev / m.units) * 100 : 0;
        return '<tr><td>' + esc(m.month) + '</td><td class="num">' + fmt(m.units, 1) + '</td><td class="num">' + fmt(m.nev, 1) + '</td><td class="num">' + share.toFixed(1) + '%</td><td class="num">' + fmt(m.used, 1) + '</td><td>' + (m.estimated ? '<span class="pill" data-tone="mid">示例</span>' : '<span class="pill" data-tone="low">实测</span>') + '</td></tr>';
      }).join('');
      body = card('月度出口', '柱=整车，线=新能源 · 单位 万辆', UI.comboChart(series.labels, series.units, series.nev, { barName: '整车', lineName: '新能源', height: 260 }) +
        '<div class="table-wrap"><table class="table"><thead><tr><th>月份</th><th class="num">整车</th><th class="num">新能源</th><th class="num">新能源占比</th><th class="num">二手车</th><th>口径</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div class="note">' + esc(trade.sourceNote || '') + '。演示月度拆分不是官方单月数据，导入海关 CSV 后自动替换。</div>', '<span class="pill" data-tone="mid">' + esc(trade.period || '2026 年 1–9 月') + '</span>');
    } else if (tab === 'destinations') {
      const list = AEI.destinationRank(trade, 20);
      const bars = UI.hBars(list.map((d) => ({ name: (d.flag || '') + ' ' + d.country, value: d.units })), { unit: ' 万辆' });
      const rows = list.map((d) => '<tr><td>' + esc(d.flag || '') + ' ' + esc(d.country) + '</td><td class="num">' + fmt(d.units, 1) + '</td><td class="num">' + d.share.toFixed(1) + '%</td><td class="num ' + (d.yoy >= 0 ? 'up' : 'down') + '">' + AEI.fmtPct(d.yoy) + '</td></tr>').join('');
      body = '<div class="grid g-main"><div class="stack">' + card('目的国结构', '按出口量排序 · 单位 万辆', bars) + '</div>' +
        '<div class="stack">' + card('集中度', '前五占 ' + list.slice(0, 5).reduce((a, b) => a + b.share, 0).toFixed(1) + '%', '<p class="muted">目的国过度集中时，一条关税或航线变化就能打穿全年计划。看结构，不只看总量。</p>' +
          '<div class="mini-stats"><div><b>' + list.length + '</b><span>目的国</span></div><div><b>' + list.filter((d) => d.yoy >= 30).length + '</b><span>增速 &gt;30%</span></div><div><b>' + list.filter((d) => d.yoy < 0).length + '</b><span>负增长</span></div></div>') +
        card('明细', '', '<div class="table-wrap"><table class="table"><thead><tr><th>目的国</th><th class="num">出口量</th><th class="num">占比</th><th class="num">同比</th></tr></thead><tbody>' + rows + '</tbody></table></div>') + '</div></div>';
    } else if (tab === 'types') {
      const types = trade.types || [];
      body = '<div class="grid g-main"><div class="stack">' + card('动力结构', '按出口量占比', '<div class="donut-wrap">' + UI.donut(types.map((t, i) => ({ name: t.name, value: t.value, color: t.color || ['#4da3ff', '#35c48a', '#e3b341', '#9b8cff'][i % 4] }))) + '<div class="donut-legend">' +
        types.map((t) => '<div class="dl-row"><i style="background:' + esc(t.color) + '"></i><span>' + esc(t.name) + '</span><b>' + t.value + '%</b></div>').join('') + '</div></div>') + '</div>' +
        '<div class="stack">' + card('这意味着什么', '', '<p class="muted">纯电占比越高，对目的国充电设施、电池法规与海运危包越敏感；燃油占比高的市场，排放标准与油耗税是主要变量。</p><p class="muted">结构变化比总量变化更早反映在经销商订单上——连续两个月纯电占比下滑，通常意味着某个市场在调价或清库存。</p>') + '</div></div>';
    } else if (tab === 'provinces') {
      const list = trade.provinces || [];
      body = card('出口省份', '谁在出货 · 单位 万辆', UI.hBars(list.map((p) => ({ name: p.name, value: p.units })), { unit: ' 万辆' }) +
        '<div class="note">省份结构决定你能拿到什么车源、什么口岸、什么补贴。做车源方案时先看这里。</div>');
    } else {
      const u = trade.usedCar || {};
      body = '<div class="grid g4">' +
        UI.kpi('二手车出口（1–8 月）', fmt(u.ytd, 1) + '<small>万辆</small>', '同比 <b class="up">' + AEI.fmtPct(u.yoy) + '</b>', 'accent') +
        UI.kpi('主要流向', (u.countries || []).slice(0, 2).join(' / ') || '—', '共 ' + (u.countries || []).length + ' 个市场', 'green') +
        UI.kpi('政策风险', state.policies.filter((p) => p.type === '二手车' && p.risk === 'high').length + '<small>条高影响</small>', '180 天 / 车龄 / 售后确认书', 'warn') +
        UI.kpi('新车挤出效应', '零公里二手车', '监管趋严，套利空间收窄', 'violet') + '</div>' +
        card('二手车出海', '机会在，但门槛从「有车」变成「有合规能力」', '<div class="chips">' + (u.countries || []).map((c) => '<span class="chip">' + esc(c) + '</span>').join('') + '</div><p class="muted">' + esc(u.note || '') + '</p>' +
          '<p class="muted">二手车生意的三个死穴：车龄超限、检测报告不被认可、售后没有承接方。任何一条没过，别发运。</p>');
    }

    return '<div class="page-head"><div><h2>出口数据</h2><p>' + esc(trade.period || '2026 年 1–9 月') + ' · 基准日 ' + esc(trade.updatedAt || state.meta.asOf) + '</p></div><div class="page-actions">' + UI.btn('生成周报', { ghost: true, act: 'brief' }) + '</div></div>' + toolbar + body;
  };

  // ---------------- 海外工厂 ----------------
  UI.pages.factories = function (state, runtime) {
    const f = (runtime.filters.factories = runtime.filters.factories || { group: '', status: '' });
    const all = state.factories || [];
    const sumInfo = AEI.factorySummary(all);
    const list = all.filter((x) => (!f.group || x.group === f.group) && (!f.status || x.status === f.status));

    const groups = [{ v: '', l: '全部' }, { v: 'china', l: '中国车企' }, { v: 'tesla', l: '特斯拉' }, { v: 'other', l: '其他车企' }];
    const chips = '<div class="chips">' + groups.map((g) => '<button class="chip' + ((f.group || '') === g.v ? ' is-active' : '') + '" data-act="chipfilter" data-name="group" data-value="' + esc(g.v) + '">' + esc(g.l) + '</button>').join('') + '</div>';

    const byBrand = {};
    list.forEach((x) => { (byBrand[x.brand] = byBrand[x.brand] || []).push(x); });

    const cards = Object.keys(byBrand).map((brand) => '<div class="brand-block"><div class="brand-head"><b>' + esc(brand) + '</b><span>' + byBrand[brand].length + ' 个项目</span></div>' +
      '<div class="grid g3">' + byBrand[brand].map((x) => {
        const st = AEI.STATUS[x.status] || AEI.STATUS.planned;
        return '<button class="factory-card" data-act="jump" data-type="factory" data-id="' + esc(x.id) + '">' +
          '<div class="fc-top"><span class="fc-country">' + esc(x.country) + ' · ' + esc(x.city) + '</span>' + UI.pill(st.label, x.status === 'production' ? 'low' : x.status === 'paused' ? 'high' : 'mid') + '</div>' +
          '<b class="fc-name">' + esc(x.name) + '</b>' +
          '<div class="fc-meta"><span>产能 ' + (x.capacity >= 10000 ? (x.capacity / 10000) + ' 万' : fmt(x.capacity)) + ' 辆/年</span><span>SOP ' + esc(x.sop) + '</span></div>' +
          '<div class="meter sm"><i style="width:' + (x.progress || 0) + '%"></i></div>' +
          '<p class="fc-note">' + esc(AEI.truncate(x.note, 46)) + '</p></button>';
      }).join('') + '</div></div>').join('');

    const kpis = '<div class="grid g4">' +
      UI.kpi('项目总数', sumInfo.total + '<small>个</small>', '中国车企 ' + sumInfo.by.china + ' · 特斯拉 ' + sumInfo.by.tesla + ' · 其他 ' + sumInfo.by.other, 'accent') +
      UI.kpi('规划/在建产能', fmt(Math.round(sumInfo.capacity / 10000)) + '<small>万辆/年</small>', '含已投产项目', 'green') +
      UI.kpi('已投产', sumInfo.status.production + '<small>个</small>', '在建 ' + sumInfo.status.construction + ' · 规划 ' + sumInfo.status.planned, 'warn') +
      UI.kpi('暂停/待定', sumInfo.status.paused + '<small>个</small>', '政策与需求变化都会改写进度', 'violet') + '</div>';

    return '<div class="page-head"><div><h2>海外工厂</h2><p>谁在哪儿建厂、走到哪一步 · 数据截至 ' + esc((all[0] || {}).asOf || state.meta.asOf) + '</p></div></div>' + kpis +
      card('筛选', '按集团与状态', UI.toolbar(chips + '<div class="toolbar-right">' + UI.select('status', [{ value: '', label: '全部状态' }, { value: 'production', label: '投产' }, { value: 'trial', label: '试生产' }, { value: 'construction', label: '在建' }, { value: 'planned', label: '规划' }, { value: 'paused', label: '暂停' }], f.status) + '</div>')) +
      (list.length ? cards : UI.empty('没有符合条件的项目'));
  };

  // ---------------- 进口与销量 ----------------
  UI.pages.markets = function (state, runtime) {
    const f = (runtime.filters.markets = runtime.filters.markets || { region: '', sort: 'score', q: '' });
    const regions = Array.from(new Set(state.marketStats.countries.map((c) => c.region)));
    const scored = state.marketStats.countries.map((m) => Object.assign({ market: m }, AEI.marketScore(m, UI.weights)));
    const rows = scored.filter((r) => {
      if (f.region && r.market.region !== f.region) return false;
      if (f.q && String(r.market.name + r.market.code + r.market.region).toLowerCase().indexOf(String(f.q).toLowerCase()) < 0) return false;
      return true;
    });
    rows.sort((a, b) => {
      if (f.sort === 'imports') return b.market.imports.total - a.market.imports.total;
      if (f.sort === 'growth') return b.market.imports.yoy - a.market.imports.yoy;
      return b.total - a.total;
    });

    const chips = '<div class="chips">' + [{ v: '', l: '全部' }].concat(regions.map((r) => ({ v: r, l: r }))).map((r) =>
      '<button class="chip' + ((f.region || '') === r.v ? ' is-active' : '') + '" data-act="chipfilter" data-name="region" data-value="' + esc(r.v) + '">' + esc(r.l) + '</button>').join('') + '</div>';

    const table = '<div class="table-wrap"><table class="table markets-table"><thead><tr><th>市场</th><th>区域</th><th class="num">进口合计</th><th class="num">同比</th><th class="num">新车/二手</th><th class="num">中国品牌份额</th><th>机会评分</th><th></th></tr></thead><tbody>' +
      rows.map((r) => {
        const m = r.market;
        return '<tr class="clickable" data-act="jump" data-type="market" data-id="' + esc(m.code) + '">' +
          '<td><span class="m-flag">' + esc(m.flag || '') + '</span> <b>' + esc(m.name) + '</b> <span class="muted">' + esc(m.code) + '</span></td>' +
          '<td>' + esc(m.region) + '</td>' +
          '<td class="num">' + fmt(m.imports.total) + '</td>' +
          '<td class="num ' + (m.imports.yoy >= 0 ? 'up' : 'down') + '">' + AEI.fmtPct(m.imports.yoy) + '</td>' +
          '<td class="num">' + fmt(m.imports.new) + ' / ' + fmt(m.imports.used) + '</td>' +
          '<td class="num">' + r.chinaShare.toFixed(1) + '%</td>' +
          '<td><div class="score-cell"><div class="meter sm"><i style="width:' + r.total + '%"></i></div><b>' + r.total.toFixed(1) + '</b><span class="grade" data-g="' + r.grade + '">' + r.grade + '</span></div></td>' +
          '<td class="num muted">' + UI.icon('arrow', 14) + '</td></tr>';
      }).join('') + '</tbody></table></div>';

    const top = rows.slice(0, 6);
    const kpis = '<div class="grid g4">' +
      UI.kpi('覆盖市场', state.marketStats.countries.length + '<small>个</small>', '按进口量、增长、竞争与准入打分', 'accent') +
      UI.kpi('A 级市场', scored.filter((r) => r.grade === 'A').length + '<small>个</small>', '评分 ≥ ' + UI.weights.grades.A + '，可优先配置资源', 'green') +
      UI.kpi('最大进口国', (scored.slice().sort((a, b) => b.market.imports.total - a.market.imports.total)[0] || {}).name || '—', '规模不等于机会，见评分', 'warn') +
      UI.kpi('口径', esc(state.marketStats.asOf || ''), '快照估算中值，导入真实数据后重算', 'violet') + '</div>';

    return '<div class="page-head"><div><h2>进口与销量</h2><p>' + esc(state.marketStats.note) + '</p></div><div class="page-actions">' +
      UI.btn('评分口径', { ghost: true, act: 'score-info' }) + UI.btn('生成市场排序', { ghost: true, act: 'score-export' }) + '</div></div>' + kpis +
      card('市场清单', '点任意一行看评分拆解与品牌份额', UI.toolbar(chips + '<div class="toolbar-right">' +
        '<input id="marketSearch" class="input input-sm" data-live="q" placeholder="搜国家" value="' + esc(f.q || '') + '">' +
        UI.select('sort', [{ value: 'score', label: '按机会评分' }, { value: 'imports', label: '按进口量' }, { value: 'growth', label: '按增速' }], f.sort) + '</div>') + table) +
      card('评分前六', '只做排序参考，不替代尽调', UI.hBars(top.map((r) => ({ name: r.name, value: r.total, color: r.grade === 'A' ? '#35c48a' : r.grade === 'B' ? '#4da3ff' : r.grade === 'C' ? '#e3b341' : '#f0616d' })), { unit: ' 分', max: 100 }));
  };

  UI.openSettings = function () {
    const s = UI.state;
    const body = '<div class="settings">' +
      '<div class="set-row"><div><b>数据模式</b><p>演示快照 / 已导入数据只影响提示，不会改你的文件。</p></div><span class="data-badge" data-mode="' + esc(s.meta.dataMode) + '">' + (s.meta.dataMode === 'demo-snapshot' ? '演示快照' : '已导入') + '</span></div>' +
      '<div class="set-row"><div><b>导出全部数据</b><p>JSON 备份包含政策、出口数据、工厂、清单与发布队列。</p></div><button class="btn btn-sm" data-act="exportjson">导出 JSON</button></div>' +
      '<div class="set-row"><div><b>导入数据</b><p>选择之前导出的 JSON，覆盖当前浏览器里的数据。</p></div><label class="btn btn-sm file-btn">选择文件<input type="file" accept=".json,application/json" data-act="import-json" hidden></label></div>' +
      '<div class="set-row"><div><b>恢复内置快照</b><p>清空本机修改，回到仓库自带的演示数据。</p></div><button class="btn btn-sm btn-danger" data-act="reset">恢复快照</button></div>' +
      '<div class="set-row"><div><b>数据基准日</b><p>' + esc(s.meta.asOf) + ' · 版本 v' + esc(String(s.meta.version)) + '</p></div><span class="muted">' + esc(s.meta.sourceNote || '') + '</span></div>' +
      '</div>';
    UI.openModal({ title: '设置与数据', body, wide: true });
  };

  UI.scoreInfo = function () {
    const dims = UI.weights.dimensions.map((d) => '<tr><td><b>' + esc(d.label) + '</b></td><td class="num">' + d.weight + '%</td><td>' + esc(d.desc) + '</td></tr>').join('');
    UI.openModal({
      title: '市场机会评分口径',
      wide: true,
      body: '<p class="muted">总分 = Σ（维度得分 × 权重）。维度得分归一到 0–100，权重合计 100%。分数只用于排序与资源分配，不替代实地尽调。</p>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>维度</th><th class="num">权重</th><th>怎么算</th></tr></thead><tbody>' + dims + '</tbody></table></div>' +
        '<p class="muted">准入友好度是分析师人工评级（关税 + 认证 + 贸易救济），不是自动推导；改评级请改 <code>data/weights.json</code> 后重跑 <code>python scripts/score_markets.py</code>。</p>' +
        '<p class="muted">等级：A ≥ ' + UI.weights.grades.A + '，B ≥ ' + UI.weights.grades.B + '，C ≥ ' + UI.weights.grades.C + '，其余 D。</p>'
    });
  };
})();
