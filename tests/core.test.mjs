import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import fs from 'node:fs'

const require = createRequire(import.meta.url)
const AEI = require('../src/core.js')
const seed = JSON.parse(fs.readFileSync(new URL('../data/seed.json', import.meta.url), 'utf8'))
const weights = JSON.parse(fs.readFileSync(new URL('../data/weights.json', import.meta.url), 'utf8'))
const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/market-scores.json', import.meta.url), 'utf8'))

function memoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    dump: () => map
  }
}

test('权重合计为 100', () => {
  const total = weights.dimensions.reduce((a, d) => a + d.weight, 0)
  assert.equal(total, 100)
})

test('月度口径：9 个月、合计 863.2 万辆、新能源占比约 47%', () => {
  const k = AEI.tradeKpis(seed.trade)
  assert.equal(seed.trade.monthly.length, 9)
  assert.ok(Math.abs(k.ytd - 863.2) < 0.01)
  assert.ok(k.nevShare > 46 && k.nevShare < 48)
  assert.ok(k.mom > 0)
})

test('政策筛选：高风险 11 条、国内 10 条、区域不为空', () => {
  assert.equal(seed.policies.filter((p) => p.risk === 'high').length, 11)
  assert.equal(seed.policies.filter((p) => p.scope === 'china').length, 10)
  const list = AEI.policyFilter(seed.policies, { risk: 'high' })
  assert.equal(list.length, 11)
  assert.ok(list.every((p) => p.risk === 'high'))
  const byText = AEI.policyFilter(seed.policies, { q: '俄罗斯' })
  assert.ok(byText.length >= 1)
  assert.ok(AEI.regionRisk(seed.policies).length > 3)
})

test('检索：按国家/车型/工厂都能命中', () => {
  const state = AEI.normalizeState({}, seed)
  assert.ok(AEI.searchAll(state, '俄罗斯').length > 0)
  assert.ok(AEI.searchAll(state, '比亚迪').length > 0)
  assert.ok(AEI.searchAll(state, 'i3').length > 0)
  assert.equal(AEI.searchAll(state, '').length, 0)
})

test('评分：18 个市场、按分数降序、拆解分数与总分一致、结果与 fixture 一致', () => {
  const rank = AEI.rankMarkets(seed, weights)
  assert.equal(rank.length, 18)
  for (let i = 1; i < rank.length; i += 1) assert.ok(rank[i - 1].total >= rank[i].total)
  rank.forEach((r) => {
    const sum = r.parts.reduce((a, p) => a + p.points, 0)
    assert.ok(Math.abs(sum - r.total) < 0.11, r.name + ' 拆解与总分不一致')
    assert.ok(r.total >= 0 && r.total <= 100)
    assert.ok(['A', 'B', 'C', 'D'].includes(r.grade))
  })
  assert.deepEqual(rank.map((r) => [r.code, r.total, r.grade]), fixture)
})

test('文案：X 不超过 280 字，公众号含影响与动作，小红书带话题', () => {
  const policy = seed.policies[0]
  const x = AEI.compose('policy', policy, 'x', 'steady')
  assert.ok(x.chars <= 280)
  assert.ok(AEI.countChars(x.text) <= 280)
  const wx = AEI.compose('policy', policy, 'wechat', 'steady')
  assert.ok(wx.text.includes('对出口业务的影响'))
  assert.ok(wx.text.includes('建议动作'))
  assert.ok(wx.text.includes(policy.source.name))
  const xhs = AEI.compose('policy', policy, 'xhs', 'sharp')
  assert.ok(xhs.text.includes('汽车出口'))
  assert.ok(xhs.text.includes('#'))
  const generic = AEI.compose('policy', policy, 'linkedin', 'steady')
  assert.ok(generic.text.startsWith('【'))
})

test('文案：新车与预警也能生成，不因缺字段报错', () => {
  const launch = seed.launches[0]
  const a = AEI.compose('launch', launch, 'x', 'steady')
  assert.ok(a.text.length > 10)
  const alert = seed.newsAlerts[0]
  const b = AEI.compose('alert', alert, 'wechat', 'sharp')
  assert.ok(b.text.includes(alert.title))
})

test('CSV：月度导入可解析，非法表头报错', () => {
  const csv = '月份,出口量(万辆),新能源(万辆),二手车(万辆)\n10月,120,60,5\n11月,125,63,5.2\n'
  const parsed = AEI.parseCustomsCsv(csv)
  assert.equal(parsed.kind, 'monthly')
  assert.equal(parsed.monthly.length, 2)
  assert.equal(parsed.monthly[0].units, 120)
  assert.equal(parsed.monthly[0].estimated, false)
  const state = AEI.applyCustomsImport(AEI.normalizeState({}, seed), parsed)
  assert.equal(state.trade.monthly.length, 2)
  assert.equal(state.trade.monthly[1].nev, 63)

  const bad = AEI.parseCustomsCsv('foo,bar\n1,2')
  assert.equal(bad.kind, 'unknown')
  assert.ok(bad.errors.length > 0)
})

test('CSV：目的国缺占比时按出口量重算', () => {
  const csv = '目的国,出口量(万辆)\n俄罗斯,50\n墨西哥,30\n'
  const parsed = AEI.parseCustomsCsv(csv)
  assert.equal(parsed.kind, 'destinations')
  assert.equal(parsed.destinations.length, 2)
  assert.equal(parsed.destinations[0].share, 62.5)
  assert.equal(parsed.destinations[1].share, 37.5)
})

test('CSV：运营数据解析与表头校验', () => {
  const ok = AEI.parseMetricsCsv('日期,平台,曝光,互动,点击,粉丝\n2026-12-01,X,6200,320,104,22840\n')
  assert.equal(ok.rows.length, 1)
  assert.equal(ok.rows[0].reach, 6200)
  const bad = AEI.parseMetricsCsv('日期,平台\n2026-12-01,X\n')
  assert.ok(bad.errors.length > 0)
})

test('状态：首次加载 / 保存后恢复 / 版本变化回退', () => {
  const storage = memoryStorage()
  const first = AEI.loadState(seed, storage)
  assert.equal(first.restored, false)
  assert.equal(first.reason, 'first-run')

  first.state.todos.push({ id: 'x', text: '测试', done: false })
  assert.ok(AEI.saveState(first.state, storage))
  const second = AEI.loadState(seed, storage)
  assert.equal(second.restored, true)
  assert.equal(second.state.todos.length, 4)

  const bumped = JSON.parse(JSON.stringify(seed))
  bumped.meta.version = 99
  const third = AEI.loadState(bumped, storage)
  assert.equal(third.restored, false)
  assert.equal(third.reason, 'version-changed')

  storage.setItem(AEI.STORAGE_KEY, '{broken')
  const fourth = AEI.loadState(seed, storage)
  assert.equal(fourth.reason, 'corrupt')
})

test('运营：30 天窗口为正、漏斗单调递减', () => {
  const win = AEI.socialWindow(seed.social.analytics, 30)
  assert.equal(win.current.days, 30)
  assert.ok(win.current.reach > 0)
  assert.ok(win.series.length === 30)
  const fn = AEI.funnel(AEI.normalizeState({}, seed), 30)
  assert.equal(fn[0].label, '曝光')
  for (let i = 1; i < fn.length; i += 1) assert.ok(fn[i].value <= fn[i - 1].value)
})

test('清单：勾选状态可保存并计算进度', () => {
  const state = AEI.normalizeState({}, seed)
  const country = state.policies.find((p) => p.scope === 'global').country
  const before = AEI.checklistProgress(state, country)
  assert.ok(before.total >= 6)
  state.checklist[country] = { hs: true }
  const after = AEI.checklistProgress(state, country)
  assert.equal(after.done, 1)
  assert.ok(after.pct > 0)
})

test('校验器：内置数据无 error', () => {
  const issues = AEI.validateState(AEI.normalizeState({}, seed))
  assert.deepEqual(issues.filter((i) => i.level === 'error'), [])
})

test('HTML 转义：脚本与引号不会穿透', () => {
  assert.equal(AEI.esc('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;')
  assert.equal(AEI.esc("a'b"), 'a&#39;b')
})

test('日期与倒计时：周一为周起点，D-day 可算', () => {
  assert.equal(AEI.isoDate(new Date(2026, 11, 9)), '2026-12-09')
  assert.equal(AEI.isoDate(AEI.weekStart('2026-12-09')), '2026-12-07')
  assert.equal(AEI.daysBetween('2026-12-09', '2026-12-20'), 11)
  const next = AEI.nextLaunches(seed.launches, '2026-12-09', 3)
  assert.equal(next.length, 3)
  assert.ok(next[0].dday >= 0)
})
