/* 页面：新闻预警 / 新车发布 / 内容分发 / 运营数据 */
(function () {
  'use strict';
  const AEI = window.AEI;
  const UI = window.UI;
  const esc = AEI.esc;
  const fmt = AEI.fmtNum;

  function card(title, sub, body, right, cls) {
    return '<section class="card' + (cls ? ' ' + cls : '') + '">' + UI.cardHead(title, sub, right) + body + '</section>';
  }

  UI.buildBrief = function (state) {
    const high = state.policies.filter((p) => p.risk === 'high').sort((a, b) => String(b.published).localeCompare(String(a.published))).slice(0, 5);
    const k = AEI.tradeKpis(state.trade);
    const upcoming = AEI.nextLaunches(state.launches, new Date(), 3);
    const lines = [];
    lines.push('# 汽车出口情报简报');
    lines.push('');
    lines.push('基准日：' + state.meta.asOf + ' · 生成：' + AEI.isoDate(new Date()) + ' · 数据模式：' + (state.meta.dataMode === 'demo-snapshot' ? '演示快照' : '已导入'));
    lines.push('');
    lines.push('## 一、今天必须知道');
    high.forEach((p, i) => {
      lines.push((i + 1) + '. **' + p.title + '**（' + p.country + ' · ' + p.type + ' · 生效 ' + p.effective + '）');
      lines.push('   - 影响：' + p.impact);
      lines.push('   - 来源：' + p.source.name + '（' + (AEI.CONFIDENCE[p.confidence] || {}).label + '）');
    });
    lines.push('');
    lines.push('## 二、数据脉搏');
    lines.push('- 1–9 月整车出口 ' + fmt(k.ytd, 1) + ' 万辆，9 月 ' + fmt(k.lastUnits, 1) + ' 万辆（环比 ' + AEI.fmtPct(k.mom) + '）');
    lines.push('- 新能源 ' + fmt(k.nev, 1) + ' 万辆，占比 ' + k.nevShare.toFixed(1) + '%');
    lines.push('- 二手车 1–8 月 ' + fmt(k.usedYtd, 1) + ' 万辆，同比 ' + AEI.fmtPct(k.usedYoy));
    lines.push('');
    lines.push('## 三、发布节奏');
    upcoming.forEach((l) => lines.push('- ' + l.date + '（D-' + l.dday + '）' + l.brand + ' ' + l.model + ' · ' + l.market + ' · ' + l.power));
    lines.push('');
    lines.push('## 四、本周动作');
    const acts = [];
    high.forEach((p) => { if (p.actions && p.actions[0] && acts.indexOf(p.actions[0]) < 0) acts.push(p.actions[0]); });
    acts.slice(0, 5).forEach((a, i) => lines.push((i + 1) + '. ' + a));
    lines.push('');
    lines.push('---');
    lines.push('> 数据是演示快照时，本简报只用于跑通流程，不能对外。引用前把每条政策换成官方原文，并保留来源链接。');
    return lines.join('\n');
  };

  // ---------------- 新闻预警 ----------------
  UI.pages.alerts = function (state, runtime) {
    const f = (runtime.filters.alerts = runtime.filters.alerts || { level: '' });
    const all = state.newsAlerts || [];
    const list = all.filter((n) => !f.level || n.level === f.level);
    const levels = [{ v: '', l: '全部' }, { v: 'high', l: '高影响' }, { v: 'mid', l: '中影响' }, { v: 'low', l: '低影响' }];
    const chips = '<div class="chips">' + levels.map((l) => '<button class="chip' + ((f.level || '') === l.v ? ' is-active' : '') + '" data-act="chipfilter" data-name="level" data-value="' + esc(l.v) + '">' + esc(l.l) + '</button>').join('') + '</div>';

    const rows = list.map((n) => '<div class="alert-row" data-level="' + esc(n.level) + '">' +
      '<div class="alert-main"><div class="alert-title"><b>' + esc(n.title) + '</b>' + (AEI.daysBetween(String(n.publishedAt).slice(0, 10), AEI.isoDate(new Date())) <= 1 ? '<span class="pill" data-tone="high">新</span>' : '') + '</div>' +
      '<p>' + esc(n.summary) + '</p>' +
      '<div class="alert-meta"><span>' + esc(n.country) + ' · ' + esc(n.topic) + '</span><span>' + AEI.relTime(n.publishedAt) + '</span><span>' + esc((n.source || {}).name || '') + '</span></div></div>' +
      '<div class="alert-side">' + UI.pill(n.level === 'high' ? '高' : n.level === 'mid' ? '中' : '低', n.level === 'high' ? 'high' : n.level === 'mid' ? 'mid' : 'low') +
      '<button class="btn btn-sm btn-ghost" data-act="alert-brief" data-id="' + esc(n.id) + '">生成简报</button>' +
      '<button class="btn btn-sm btn-ghost" data-act="compose" data-name="alert" data-id="' + esc(n.id) + '">转内容</button></div></div>').join('');

    return '<div class="page-head"><div><h2>新闻预警</h2><p>' + all.length + ' 条 · 先处理高影响，再看中影响</p></div><div class="page-actions">' +
      UI.btn('生成今日简报', { act: 'brief' }) + '</div></div>' +
      card('筛选与口径', '预警是线索，不是结论；每条都带来源，点开核对原文', UI.toolbar(chips + '<div class="toolbar-right"><span class="muted">24 小时内的条目标「新」</span></div>')) +
      (rows ? '<div class="alert-list">' + rows + '</div>' : UI.empty('没有符合筛选条件的预警'));
  };

  // ---------------- 新车发布 ----------------
  UI.pages.launches = function (state) {
    const columns = AEI.launchTimeline(state.launches, new Date(), 10);
    const upcoming = AEI.nextLaunches(state.launches, new Date(), 6);
    const grid = '<div class="weeks">' + columns.map((c) => '<div class="week"><div class="week-head">' + esc(c.start.slice(5)) + '</div>' +
      c.items.map((l) => '<button class="launch-mini" data-act="jump" data-type="launch" data-id="' + esc(l.id) + '">' +
        '<span class="lm-date">' + esc(l.date.slice(5)) + '</span>' +
        '<b>' + esc(l.brand) + '</b><span>' + esc(l.model) + '</span>' +
        '<em>' + esc(l.market) + ' · ' + esc(l.power) + '</em></button>').join('') + '</div>').join('') + '</div>';

    const list = upcoming.map((l) => '<button class="launch-row" data-act="jump" data-type="launch" data-id="' + esc(l.id) + '">' +
      '<span class="dday big">D-' + l.dday + '</span>' +
      '<span class="row-main"><b>' + esc(l.brand) + ' ' + esc(l.model) + '</b><em>' + esc(l.date) + ' · ' + esc(l.market) + ' · ' + esc(l.body) + ' · ' + esc(l.power) + '</em></span>' +
      '<span class="row-side">' + esc(l.price) + '</span></button>').join('');

    return '<div class="page-head"><div><h2>新车发布</h2><p>未来十周 · 只关心会影响出口窗口的发布</p></div><div class="page-actions">' + UI.btn('写一篇前瞻', { ghost: true, act: 'compose', name: 'launch', id: upcoming[0] ? upcoming[0].id : '' }) + '</div></div>' +
      card('发布节奏', '一周一列，按上市日期落位', grid) +
      '<div class="grid g-main"><div class="stack">' + card('重点倒计时', '按 D-day 排序', list) + '</div>' +
      '<div class="stack">' + card('怎么用', '', '<p class="muted">新车发布不是看热闹：国内上市价决定出口报价的锚点，海外首发决定渠道谈判的筹码。</p>' +
        '<ul class="tips"><li>国内先上、海外后上：盯国内定价，倒推海外到岸价。</li><li>全球首发：盯产能与出口计划，判断是否会挤压你的车源。</li><li>改款/降价：老款库存会先流向出口市场，价格体系要提前防。</li></ul>') + '</div></div>';
  };

  // ---------------- 内容分发 ----------------
  function materialList(state) {
    const out = [];
    state.policies.forEach((p) => out.push({ kind: 'policy', id: p.id, label: '【政策】' + p.country + ' · ' + p.title }));
    state.newsAlerts.forEach((n) => out.push({ kind: 'alert', id: n.id, label: '【预警】' + n.title }));
    state.launches.forEach((l) => out.push({ kind: 'launch', id: l.id, label: '【新车】' + l.brand + ' ' + l.model }));
    return out;
  }

  function findMaterial(state, kind, id) {
    const map = { policy: state.policies, alert: state.newsAlerts, launch: state.launches, signal: state.signals };
    return (map[kind] || []).find((x) => x.id === id);
  }

  UI.makeDraft = function (state, kind, id, tone) {
    const item = findMaterial(state, kind, id);
    if (!item) return null;
    return {
      meta: { kind, id, title: AEI.toMaterial(kind, item).title },
      x: AEI.compose(kind, item, 'x', tone),
      wechat: AEI.compose(kind, item, 'wechat', tone),
      xhs: AEI.compose(kind, item, 'xhs', tone)
    };
  };

  UI.pages.content = function (state, runtime) {
    const materials = materialList(state);
    const target = runtime.material || { kind: 'policy', id: state.policies[0].id };
    runtime.material = target;
    const tone = runtime.tone || 'steady';
    if (!runtime.draft || runtime.draft.meta.kind !== target.kind || runtime.draft.meta.id !== target.id || runtime.draftTone !== tone) {
      runtime.draft = UI.makeDraft(state, target.kind, target.id, tone);
      runtime.draftTone = tone;
    }
    const d = runtime.draft;
    if (!d) return UI.empty('素材不存在');

    const picker = '<div class="material-pick"><select class="select" data-act="pick-material">' + materials.map((m) => '<option value="' + esc(m.kind + ':' + m.id) + '"' + (m.kind === target.kind && m.id === target.id ? ' selected' : '') + '>' + esc(AEI.truncate(m.label, 50)) + '</option>').join('') + '</select>' +
      '<div class="seg"><button class="seg-btn' + (tone === 'steady' ? ' is-active' : '') + '" data-act="tone" data-value="steady">稳健</button><button class="seg-btn' + (tone === 'sharp' ? ' is-active' : '') + '" data-act="tone" data-value="sharp">锐利</button></div>' +
      '<button class="btn btn-sm btn-ghost" data-act="regen">' + UI.icon('refresh', 14) + '重新生成</button></div>';

    const editors = ['x', 'wechat', 'xhs'].map((p) => {
      const meta = AEI.PLATFORMS[p];
      return '<div class="editor" data-platform="' + p + '">' +
        '<div class="editor-head"><span class="pf" style="--pf:' + meta.color + '">' + esc(meta.name) + '</span>' +
        '<span class="count" id="count-' + p + '">' + AEI.countChars(d[p].text) + ' 字</span>' +
        '<div class="editor-actions"><button class="icon-btn" title="复制" data-act="copy" data-value="' + esc(d[p].text) + '">' + UI.icon('copy', 15) + '</button>' +
        '<button class="icon-btn" title="打开平台" data-act="open-platform" data-value="' + p + '">' + UI.icon('external', 15) + '</button></div></div>' +
        '<textarea id="contentEditor-' + p + '" data-key="' + p + '" class="editor-text" rows="' + (p === 'wechat' ? 10 : 6) + '">' + esc(d[p].text) + '</textarea>' +
        '<button class="btn btn-sm" data-act="queue-add" data-value="' + p + '">加入发布队列</button></div>';
    }).join('');

    const queue = state.social.queue || [];
    const queueTable = queue.length ? '<div class="table-wrap"><table class="table"><thead><tr><th>平台</th><th>标题</th><th>状态</th><th>时间</th><th></th></tr></thead><tbody>' +
      queue.map((q) => '<tr><td>' + esc((AEI.PLATFORMS[q.platform] || {}).name || q.platform) + '</td><td>' + esc(AEI.truncate(q.title, 38)) + '</td>' +
        '<td><span class="pill" data-tone="' + (q.status === 'done' ? 'low' : 'mid') + '">' + (q.status === 'done' ? '已发布' : '待发布') + '</span></td>' +
        '<td class="muted">' + esc(q.at ? String(q.at).slice(0, 16).replace('T', ' ') : '—') + '</td>' +
        '<td class="num"><button class="icon-btn" title="标记已发布" data-act="queue-done" data-id="' + esc(q.id) + '">' + UI.icon('check', 15) + '</button>' +
        '<button class="icon-btn" title="删除" data-act="queue-remove" data-id="' + esc(q.id) + '">' + UI.icon('trash', 15) + '</button></td></tr>').join('') + '</tbody></table></div>'
      : UI.empty('队列是空的。生成文案后加入队列，发完回来打勾。');

    return '<div class="page-head"><div><h2>内容分发</h2><p>一条情报，三套文案；发布仍由你确认，工作台不替你点发送</p></div></div>' +
      '<div class="grid g-main"><div class="stack">' + card('素材与口吻', '选一条情报，生成三平台版本', picker) + card('三平台版本', '可直接改，改完复制或入队', '<div class="editors">' + editors + '</div>') + '</div>' +
      '<div class="stack">' + card('发布队列', queue.length + ' 条', queueTable) +
      card('发布方式', '', '<p class="muted">默认路径：复制文案 → 打开平台 → 手动发布 → 回队列打勾。工作台不内置任何平台密钥，也不调用非公开接口。</p>' +
        '<p class="muted">要自动化，接自己的中继（n8n / Make / 自建服务），把 token 留在服务端，不要写进浏览器。</p>') + '</div></div>';
  };

  // ---------------- 运营数据 ----------------
  UI.pages.social = function (state, runtime) {
    const f = (runtime.filters.social = runtime.filters.social || { window: 30 });
    const days = Number(f.window) || 30;
    const win = AEI.socialWindow(state.social.analytics, days);
    const c = win.current;
    const delta = win.delta;
    const platforms = ['x', 'wechat', 'xhs'];

    const kpis = '<div class="grid g4">' +
      UI.kpi('曝光', fmt(c.reach), '较上一周期 <b class="' + (delta.reach >= 0 ? 'up' : 'down') + '">' + AEI.fmtPct(delta.reach) + '</b>', 'accent') +
      UI.kpi('互动', fmt(c.engagement), '互动率 <b>' + (c.reach ? ((c.engagement / c.reach) * 100).toFixed(2) : '0') + '%</b>', 'green') +
      UI.kpi('点击', fmt(c.clicks), '点击率 <b>' + (c.engagement ? ((c.clicks / c.engagement) * 100).toFixed(2) : '0') + '%</b>', 'warn') +
      UI.kpi('粉丝合计', fmt(c.followers), '较上一周期 <b class="' + (delta.followers >= 0 ? 'up' : 'down') + '">' + (delta.followers >= 0 ? '+' : '') + fmt(delta.followers) + '</b>', 'violet') + '</div>';

    const platformCards = '<div class="grid g3">' + platforms.map((p) => {
      const meta = AEI.PLATFORMS[p];
      const data = c.byPlatform[p] || { reach: 0, engagement: 0, clicks: 0, followers: 0 };
      const prev = win.previous.byPlatform[p] || { reach: 0 };
      const d = prev.reach ? ((data.reach - prev.reach) / prev.reach) * 100 : 0;
      const series = win.series.map((s) => (s[p] || {}).reach || 0);
      return '<div class="pf-card"><div class="pf-head"><span class="pf" style="--pf:' + meta.color + '">' + esc(meta.name) + '</span><b class="' + (d >= 0 ? 'up' : 'down') + '">' + AEI.fmtPct(d) + '</b></div>' +
        '<div class="pf-value">' + fmt(data.reach) + '<small>曝光</small></div>' +
        UI.sparkline(series, { width: 200, height: 36, color: meta.color }) +
        '<div class="pf-foot"><span>互动 ' + fmt(data.engagement) + '</span><span>点击 ' + fmt(data.clicks) + '</span><span>粉丝 ' + fmt(data.followers) + '</span></div></div>';
    }).join('') + '</div>';

    const labels = win.series.map((s) => s.date);
    const trend = card('曝光趋势', '按平台拆分 · 最近 ' + days + ' 天', UI.lineChart(labels, platforms.map((p) => ({
      name: AEI.PLATFORMS[p].name, color: AEI.PLATFORMS[p].color, values: win.series.map((s) => ((s[p] || {}).reach || 0))
    })), { height: 230 }));

    const fn = AEI.funnel(state, days);
    const funnel = card('转化漏斗', '曝光 → 互动 → 点击 → 线索', '<div class="funnel">' + fn.map((s) => '<div class="fn-row"><span class="fn-label">' + s.label + '</span><div class="fn-track"><i style="width:' + Math.max(6, s.rate) + '%"></i></div><b>' + fmt(s.value) + '</b><em>' + s.rate.toFixed(1) + '%</em></div>').join('') + '</div><p class="note">线索来自「内容榜」里各条的 leads 字段，不是全量归因。</p>');

    const posts = state.social.topPosts || [];
    const postTable = '<div class="table-wrap"><table class="table"><thead><tr><th>内容</th><th>平台</th><th class="num">曝光</th><th class="num">互动</th><th class="num">点击</th><th class="num">线索</th></tr></thead><tbody>' +
      posts.map((p) => '<tr><td>' + esc(p.title) + '<div class="muted">' + esc(p.date) + '</div></td><td>' + esc((AEI.PLATFORMS[p.platform] || {}).name || p.platform) + '</td>' +
        '<td class="num">' + fmt(p.reach) + '</td><td class="num">' + fmt(p.engagement) + '</td><td class="num">' + fmt(p.clicks) + '</td><td class="num">' + fmt(p.leads) + '</td></tr>').join('') + '</tbody></table></div>';

    return '<div class="page-head"><div><h2>运营数据</h2><p>先看转化，不要只看曝光</p></div><div class="page-actions">' +
      '<div class="seg"><button class="seg-btn' + (days === 7 ? ' is-active' : '') + '" data-act="filter" data-name="window" data-value="7">7 天</button>' +
      '<button class="seg-btn' + (days === 30 ? ' is-active' : '') + '" data-act="filter" data-name="window" data-value="30">30 天</button>' +
      '<button class="seg-btn' + (days === 90 ? ' is-active' : '') + '" data-act="filter" data-name="window" data-value="90">90 天</button></div></div></div>' +
      kpis + platformCards +
      '<div class="grid g-main"><div class="stack">' + trend + card('内容榜', '按曝光排序', postTable) + '</div><div class="stack">' + funnel +
      card('口径', '', '<p class="muted">内置 90 天数据是演示数据；真实数据要在插件版接连接器或导入 CSV。工作台只做汇总与对比，不改你的原始报表。</p>' +
        '<p class="muted">判断内容好坏：先看线索/点击，再看互动，最后才看曝光。曝光涨、点击不动，通常是标题党。</p>') + '</div></div>';
  };
})();

