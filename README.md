# 汽车出口情报工作台 · Auto Export Intelligence

> 把「政策 → 数据 → 工厂 → 市场 → 内容」这条情报链，做成每天能跑一遍的工作台。
> 一个可以直接双击打开的单文件看板 + 一套可被 AI agent 加载的情报方法论。

[![CI](https://github.com/tindoreal-commits/auto-export-intel-/actions/workflows/ci.yml/badge.svg)](https://github.com/tindoreal-commits/auto-export-intel-/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Python 3.10+](https://img.shields.io/badge/python-3.10%2B-3776ab.svg)](#环境)
[![Node 20+](https://img.shields.io/badge/node-20%2B-339933.svg)](#环境)
[![deps: none](https://img.shields.io/badge/runtime%20deps-none-brightgreen.svg)](#环境)

![态势总览](assets/preview-overview.png)

---

## 这是什么

出口业务里最难的不是「查一条政策」，而是每天判断：**哪几条变化会影响手上这票货，影响多少，什么时候生效，下一步做什么。**

这个仓库把这件事拆成三样东西：

1. **一个离线工作台**（`assets/workbench.html`）：十个页面、一套数据、双击即用，不需要服务器、不需要联网、不上传任何数据。
2. **一套情报方法**（`references/`）：来源分级、HS 归类、税费结构、准入认证、物流、八国作战卡、评分模型、报告模板。
3. **一组可跑的脚本**（`scripts/`）：数据校验、海关 CSV 导入、市场评分、周报生成；全部只用标准库。

它同时是一个 **Agent Skill**：`SKILL.md` 在仓库根目录，Claude Code / DSH / Codex 等支持 Agent Skills 的环境可以直接加载。

---

## 十个页面

| 页面 | 回答什么 | 关键交互 |
|---|---|---|
| **态势总览** | 今天先看什么 | 高影响变化、出口脉搏、区域风险、发布倒计时、今日待办 |
| **全球海关** | 各国关税/准入/二手车规则怎么变 | 区域与类型筛选、卡片/时间线、详情抽屉、来源与置信度 |
| **国内政策** | 这票货能不能出、要补什么 | 四类卡点、政策时间线、目的国合规清单（勾选进度本机保存） |
| **出口数据** | 出口了多少、去了哪、什么结构 | 月度/目的国/动力/省份/二手车，CSV 导入与导出 |
| **海外工厂** | 谁在哪儿建厂、走到哪一步 | 按集团与状态筛选，产能、SOP、进度 |
| **进口与销量** | 市场多大、谁在赢 | 进口结构、品牌份额、机会评分与六维拆解 |
| **新闻预警** | 今天必须知道的 | 影响等级筛选、一键生成简报（Markdown 可下载） |
| **新车发布** | 未来十周发什么 | 周视图、D-day 倒计时、一键写前瞻 |
| **内容分发** | 一条情报怎么变成三平台内容 | X/公众号/小红书三套可编辑文案、发布队列 |
| **运营数据** | 发出去之后怎么样 | 7/30/90 天、曝光/互动/点击/线索、趋势与内容榜 |

<p align="center">
  <img src="assets/preview-customs.png" width="49%" alt="全球海关" />
  <img src="assets/preview-markets.png" width="49%" alt="进口与销量" />
</p>
<p align="center">
  <img src="assets/preview-content.png" width="72%" alt="内容分发" />
</p>

---

## 快速开始

### 方式一：直接打开（30 秒）

下载仓库，双击 `assets/workbench.html`。没有构建、没有依赖、没有登录。

> 数据存在浏览器 `localStorage`，换浏览器或清缓存会丢；重要内容用「设置 → 导出 JSON」备份。

> 在线版：<https://tindoreal-commits.github.io/auto-export-intel-/>（在仓库 **Settings → Pages** 选择 `main` / root 启用后生效）。

### 方式二：作为 Agent Skill

```bash
git clone https://github.com/tindoreal-commits/auto-export-intel-.git
```

| 环境 | 放置位置 |
|---|---|
| Claude Code | `~/.claude/skills/auto-export-intel/`（或项目内 `.claude/skills/`） |
| DeepSeek Harness | `~/.dsh/skills/auto-export-intel/` |
| Codex / 其他 | 支持 `SKILL.md` 的 skills 目录，保持目录名与 `name` 一致 |

加载后，agent 会按 `SKILL.md` 的六步循环工作：定题 → 取数 → 入库 → 分析 → 出件 → 复盘。

### 方式三：命令行

```bash
python scripts/validate_data.py                  # 数据体检
python scripts/build_workbench.py                # 重新生成单文件工作台
python scripts/import_customs.py --file my.csv --in-place
python scripts/score_markets.py --explain        # 市场排序
python scripts/make_brief.py --days 7 --out reports/brief.md
```

环境：Python 3.10+、Node 20+（只跑前端测试时需要）。**运行时零第三方依赖。**

---

## 为什么不是又一个资讯站

| 常见做法 | 这里怎么做 |
|---|---|
| 抓一堆新闻，按时间排列 | 每条情报必须落到「影响哪个市场、哪票货、多少、何时生效」 |
| 数据来源不明 | 每条记录带来源、置信度、生效日；演示数据与实测数据分开 |
| 看板联网才有数据 | 离线优先；数据是仓库里的 JSON，可审阅、可 diff、可回滚 |
| 分数拍脑袋 | 评分公式、权重、人工评级全部写在 `data/weights.json`，可复算 |
| 报告靠模板拼 | 简报/国别手册/复盘三种模板 + 生成脚本，结论必须带出处 |

---

## 六步情报循环

```
0 定题 → 1 取数 → 2 入库 → 3 分析 → 4 出件 → 5 复盘
```

1. **定题**：先写「这周要决定什么」，没有决策的情报需求直接退回。
2. **取数**：一手官方 > 官方解读 > 行业协会 > 媒体；两个来源交叉，单一来源标「待核实」。
3. **入库**：落到 `data/seed.json`，跑校验；演示与实测用 `estimated` 区分。
4. **分析**：只问三件事——变化量、影响面、时效；评分只做排序。
5. **出件**：简报 / 国别手册 / 评分表 / 三平台内容。
6. **复盘**：每月回看判断准确率，偏差归因到「数据、假设、时机」三类。

完整 SOP 见 [`references/workflow.md`](references/workflow.md)。

---

## 数据口径

内置数据是**演示快照**，用于跑通流程与界面：

| 数据 | 条数 | 口径 |
|---|---|---|
| 全球海关 / 准入 | 20 条 | 内置快照，标来源与置信度 |
| 国内出口政策 | 10 条 | 内置快照，含执行节点 |
| 海外工厂 | 27 个 | 内置快照，含状态/产能/SOP |
| 市场进口与销量 | 18 个 | 估算中值，仅作结构参考 |
| 新车 / 展会 | 14 条 | 内置示例，含未来十周节奏 |
| 月度出口 / 目的国 | 9 个月 / 10 国 | **结构化示例**，导入 CSV 后替换 |
| 社媒运营 | 90 天 | 演示数据 |

三条原则写死在工作台里：

1. **不冒充官方单月数据**：月度拆分明确标「示例」，界面常驻「演示快照」标识。
2. **同步失败不伪造**：拿不到就写「未获取」并保留原因。
3. **每条政策带来源与置信度**：官方原文 / 官方解读 / 行业信源 / 权威媒体 / 快照。

对外引用前，务必替换成当月的官方一手数据。**这不是投资、法律或报关建议。**

---

## 项目结构

```
auto-export-intel/
├─ SKILL.md                    # Agent Skill 入口：触发条件 + 六步循环 + 边界
├─ README.md / README.en.md
├─ PUBLISH.md                  # 发布到 GitHub 的两种方式
├─ assets/
│  ├─ workbench.html           # 单文件离线工作台（构建产物）
│  └─ preview-*.png
├─ data/
│  ├─ seed.json                # 唯一事实源
│  ├─ weights.json             # 评分权重与准入评级
│  └─ README.md                # 数据结构说明
├─ scripts/
│  ├─ build_workbench.py       # src/ + data/ → 单文件 HTML
│  ├─ validate_data.py         # 结构与诚实性校验
│  ├─ import_customs.py        # 海关 CSV → seed.json
│  ├─ score_markets.py         # 市场评分与排序
│  ├─ make_brief.py            # 周报生成
│  └─ aei_common.py
├─ src/                        # 工作台源码（CSS + core + 10 个页面）
├─ references/                 # 方法论与国别参考（11 篇）
├─ examples/                   # 示例简报、评分表、CSV
├─ docs/architecture.md        # 数据流、构建管线、评分一致性
├─ tests/                      # Node 逻辑测试 + Python 数据测试
└─ .github/workflows/ci.yml
```

更多设计说明见 [docs/architecture.md](docs/architecture.md)。

### 为什么有 `src/` 又有 `assets/workbench.html`

`src/` 是可维护的源码，`assets/workbench.html` 是把 CSS、JS、数据内联后的**单文件产物**——为了「双击就能用」。

改源码或数据后必须重新构建，CI 会检查产物是否最新：

```bash
python scripts/build_workbench.py          # 构建
python scripts/build_workbench.py --check  # 校验（CI 同款）
```

---

## 测试

```bash
node --test tests/core.test.mjs          # 前端逻辑：评分、文案、CSV、状态、日期
python -m unittest discover -s tests -v  # 数据校验、评分一致性、导入、周报
python scripts/validate_data.py --strict # 数据体检
python scripts/build_workbench.py --check
```

CI 在 Ubuntu 上跑 Python 3.11/3.12 与 Node 20/22，不需要浏览器。

---

## 可以怎么改

| 想做的事 | 改哪里 |
|---|---|
| 换成自己的市场与政策 | `data/seed.json` → 校验 → 重新构建 |
| 调整机会评分 | `data/weights.json`（含准入评级）→ 重跑 `score_markets.py` → 更新 fixture |
| 加一个页面 | `src/ui/pages-*.js` + `src/ui/shell.js` 的 NAV |
| 改视觉 | `src/styles.css`（CSS 变量在 `:root`） |
| 加一种数据导入 | `scripts/import_customs.py` + `src/core.js` 的解析函数 |
| 换报告模板 | `references/report-templates.md` + `scripts/make_brief.py` |

---

## 已知边界

- **不联网取数**：工作台不抓网页、不调外部 API；实时情报由 agent 取数后写回 JSON。
- **不替代专业判断**：税率、认证、报关以官方与报关行书面确认为准。
- **不做多用户协作**：数据在本机浏览器，没有账号、没有同步。
- **演示数据非事实**：内置条目仅用于展示流程，不能直接对外引用。
- **内容发布靠人工**：只生成文案，不内置任何平台密钥、不自动发送。

---

## 相关项目

两个技能解决两个问题，可以一起装：

| 项目 | 回答的问题 | 管什么 | 不做什么 |
|---|---|---|---|
| **auto-export-intel**（本项目） | 这个市场**值不值得做** | 政策变化、出口结构、海外工厂、机会评分、内容分发 | 不替代单票风控、合同与法律审查 |
| [car-export-risk-control](https://github.com/tindoreal-commits/car-export-risk-control) | 这一票**能不能做** | 62 条红线规则、发运前三闸（单证 / 税费 / 认证）、单票查核 | 不判断市场机会与资源配置 |

**配合顺序**：先用情报排除不值得的市场与车型，再用风控过每一票的具体条款。

> 一句话分工：**情报定方向，风控守底线。**

---

## License

[MIT](LICENSE) © 2026 tindoreal

> 关税、准入、认证等情报仅供参考，不构成法律、税务或报关建议；以官方最新公告为准。
