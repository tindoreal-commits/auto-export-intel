# 架构与数据流

## 一张图

```
data/seed.json ─┐
data/weights.json ─┤
                   ├─ scripts/build_workbench.py ─→ assets/workbench.html（单文件）
src/index.html ────┤                                    │
src/styles.css ────┤                                    ├─ 双击打开：浏览器 localStorage
src/core.js ───────┤                                    └─ 数据导入/导出：CSV / JSON
src/ui/*.js ───────┘

src/core.js ───────→ tests/core.test.mjs（Node，纯逻辑）
data/seed.json ────→ scripts/validate_data.py
                   → scripts/score_markets.py ─→ tests/fixtures/market-scores.json
                   → scripts/make_brief.py
```

## 三层职责

| 层 | 文件 | 负责 | 不负责 |
|---|---|---|---|
| 数据 | `data/*.json` | 事实、口径、权重 | 展示逻辑 |
| 逻辑 | `src/core.js` | 筛选、评分、文案、CSV、状态 | DOM |
| 视图 | `src/ui/*.js` | 渲染、事件、路由 | 业务公式 |

`core.js` 用 UMD 包装：浏览器挂到 `window.AEI`，Node 里 `require()` 直接用，所以核心逻辑可以脱离浏览器测试。

## 构建

`scripts/build_workbench.py` 做四件事：

1. 读 `src/index.html` 模板；
2. 内联 CSS、`core.js`、六个 UI 模块（顺序固定：charts → shell → pages → boot）；
3. 把 `seed.json` 与 `weights.json` 序列化进 `window.__AEI_SEED__` / `__AEI_WEIGHTS__`；
4. 写入 `assets/workbench.html`，并在 `<head>` 加数据指纹注释。

构建是**确定性**的：同一份输入产出同一份字节（不含时间戳），所以 `--check` 可以判断产物是否过期。

注入顺序很重要：`shell.js` 只定义 `UI.start`，不自动执行；`boot.js` 最后调用 `UI.start()`，确保十个页面都注册完毕。

## 状态生命周期

```
首次打开 → 无 localStorage → 用内置快照
再次打开 → 版本一致 → 合并本地状态
版本变化 → 丢弃旧状态 → 回到快照并提示
数据损坏 → 捕获异常 → 回到快照并提示
```

保存时 `serializeState` 会剔除运行时字段（`ui`），只留下业务数据；导出 JSON 与备份走同一条路径。

## 评分一致性

市场评分在两端各实现一次：

- `src/core.js` 的 `marketScore()`（界面实时算）
- `scripts/aei_common.py` 的 `market_score()`（脚本与报告）

两者都读同一份 `data/weights.json`。为了防漂移：

1. `tests/fixtures/market-scores.json` 存 `[code, total, grade]`；
2. JS 测试断言 `rankMarkets()` 与 fixture 完全一致；
3. Python 测试断言 `aei_common.rank_markets()` 与 fixture 完全一致；
4. CI 跑 `score_markets.py --check`。

改公式或权重时，必须同时更新 fixture，否则三方都会红。

## 扩展点

| 想加什么 | 改哪里 |
|---|---|
| 新页面 | `src/ui/pages-*.js` 注册 `UI.pages.xxx`，在 `shell.js` 的 `NAV` 加一项 |
| 新图表 | `src/ui/charts.js` 加函数，返回 SVG 字符串 |
| 新数据源 | `scripts/` 加导入脚本，写回 `data/seed.json` |
| 新导出格式 | `core.js` 加序列化函数 + `shell.js` 加 action |
| 新评分维度 | `weights.json` + 两端 `marketScore` + fixture |

## 安全与隐私

- 工作台不发起网络请求，所有数据在页面内；
- 不使用 `eval`、不加载远程脚本、不引 CDN；
- 所有动态文本经 `AEI.esc()` 转义后插入；
- 导出的 JSON 只包含业务数据，不含浏览器指纹。
