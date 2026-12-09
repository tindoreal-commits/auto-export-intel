---
name: auto-export-intel
description: 汽车出口情报工作台。Use when the task involves Chinese automotive export intelligence — market access, tariffs and trade remedies, customs export volumes and destination mix, overseas plants, launch timing, market-entry or opportunity scoring, competitor moves, or producing an export brief / country playbook / market scorecard. Ships a 10-page offline workbench, a source hierarchy, HS/tariff/regulatory/logistics references, and scripts for data validation, customs CSV import, market scoring and weekly briefs. Loading it does not authorize publishing, emailing, or sending anything externally.
---

# 汽车出口情报工作台（Auto Export Intelligence）

把「政策 → 数据 → 工厂 → 市场 → 内容」这条情报链，做成每天能跑一遍的工作台。

**核心口径**：情报不是新闻搬运。一条情报必须能回答四件事——影响哪个市场、影响哪票货、影响多少、什么时候生效。答不上来的，是线索，不是结论。

## 什么时候用

- 目的国关税、认证、二手车规则发生变化，要判断对在手订单和报价的影响
- 要进入或加仓一个市场，需要一份能拍板的国别判断，而不是一堆新闻
- 要解释出口数据的结构变化：去了哪、什么动力、哪个省、二手车占多少
- 要跟踪中国车企海外工厂、新车发布节奏、竞品渠道动作
- 要把一条情报变成 X / 公众号 / 小红书三套内容，或生成周报、市场排序
- 要给老板/客户一份 10 分钟能看完的简报，每条结论都有出处

**不适用**：单票业务的红线审查（用 `car-export-risk-control`）、合同与法律意见、税务筹划、投资估值。这些交专业角色。

## 六步情报循环

### 0. 定题：先写决策，再找资料

开工前写一句话：**这周要决定什么**（进不进 / 加不加 / 报多少 / 备不备 / 换不换渠道）。没有决策的情报需求，直接退回。

### 1. 取数：来源分级，两个来源交叉

| 级别 | 来源 | 用法 |
|---|---|---|
| A 一手 | 海关总署、商务部、各国税则/公报、认证主管机构、UN Comtrade | 可直接引用，必须记生效日与文号 |
| B 官方解读 | 贸法通、使领馆经商处、协会月度数据 | 可引用，标注「解读」 |
| C 行业 | 中汽协/乘联分会、各国汽车协会、船公司/港口、咨询机构 | 只作结构与趋势，数字要复核 |
| D 媒体 | 财经媒体、垂直媒体 | 只作线索，必须回到 A/B 核实 |

规则：每个数字带**期间、单位、口径**；单一来源标「待核实」；A 级来源也要看生效日，别把提案当生效。

### 2. 入库：唯一事实源是 `data/seed.json`

- 新增/修改条目后跑 `python scripts/validate_data.py`，错误必须清零
- 演示数据与实测数据用 `estimated` 区分，不许混着对外
- 海关 CSV 用 `python scripts/import_customs.py --file x.csv --in-place` 导入
- 界面与数据分离：改数据后 `python scripts/build_workbench.py` 重新生成单文件工作台

### 3. 分析：只问三个问题

1. **变化量**：税率/价格/门槛具体变了多少？对单车成本、整单毛利的影响是多少？
2. **影响面**：影响哪些车型、哪些 HS 编码、哪些在手订单、哪些经销商？
3. **时效**：什么时候生效、过渡期多久、什么时候必须做完动作？

市场评分只用于**排序**，不替代尽调；分数变了先看是数据变了还是权重变了。

### 4. 出件：四种交付物，各有模板

| 交付物 | 用途 | 模板 |
|---|---|---|
| 情报简报（周报/日报） | 10 分钟看完，先看高影响 | `references/report-templates.md#简报` |
| 国别进入手册 | 能不能进、怎么进、要多少钱 | `references/report-templates.md#国别手册` |
| 市场评分表 | 资源往哪投 | `python scripts/score_markets.py --explain` |
| 三平台内容 | 对外传播，不等于对外承诺 | `references/content-playbook.md` |

### 5. 复盘：记录「当时怎么判断的」

每月回看一次：哪些判断对了、哪些错了、错在数据、假设还是时机。把修正写回 `references/` 或 `data/`，不要只留在聊天记录里。

## 工作台怎么用

双击 `assets/workbench.html`，离线可用，数据只存在本机浏览器。十个页面：

| 页面 | 回答什么 |
|---|---|
| 态势总览 | 今天先看什么：高影响变化、出口脉搏、区域风险、待办 |
| 全球海关 | 各国关税/准入/二手车规则怎么变：筛选、时间线、来源与置信度 |
| 国内政策 | 这票货能不能出、要补什么：四类卡点 + 目的国合规清单 |
| 出口数据 | 出口了多少、去了哪、什么结构：月度/目的国/动力/省份/二手车，支持 CSV 导入导出 |
| 海外工厂 | 谁在哪儿建厂、进度如何 |
| 进口与销量 | 市场多大、谁在赢、机会评分与拆解 |
| 新闻预警 | 今天必须知道的：按影响等级过滤、生成简报 |
| 新车发布 | 未来十周发什么、D-day 倒计时、写前瞻 |
| 内容分发 | 一条情报变三平台文案，发布队列 |
| 运营数据 | 曝光/互动/点击/线索，7/30/90 天 |

工作台是**离线演示与日常看板**；需要实时信号时，由 agent 用检索工具取数后写回 `data/seed.json` 再重新构建。

## 数据诚实三原则

1. **不把演示当事实**：内置数据是快照，界面常驻「演示快照」标识；对外前必须替换。
2. **同步失败不伪造**：取不到就写「未获取」并保留失败原因，不编一条看起来像真的。
3. **每个数字有出处**：来源名 + 链接 + 生效日 + 置信度，四件套缺一不可。

## 置信度与影响分级

| 置信度 | 含义 | 能不能对外 |
|---|---|---|
| `official` | 官方原文/公报 | 可以，注明生效日 |
| `official-analysis` | 官方或半官方解读 | 可以，注明「解读」 |
| `industry` | 协会/行业数据库 | 谨慎，需交叉 |
| `media` | 媒体报道 | 不可，先核实 |
| `snapshot` | 内置演示 | 不可 |

| 影响 | 判定标准 | 动作 |
|---|---|---|
| 高 | 改变成本结构、准入资格或交付可行性 | 24 小时内出结论，通知业务 |
| 中 | 影响毛利、节奏、渠道政策 | 本周内评估 |
| 低 | 不影响近期决策 | 记录，月度回看 |

## 常用命令

```bash
python scripts/validate_data.py                 # 数据体检（CI 同款）
python scripts/build_workbench.py               # 重新生成单文件工作台
python scripts/import_customs.py --file x.csv --in-place
python scripts/score_markets.py --explain       # 市场排序
python scripts/make_brief.py --days 7 --out reports/brief.md
node --test tests/core.test.mjs                 # 前端逻辑测试
python -m unittest discover -s tests            # 数据与脚本测试
```

## 文件地图

| 文件 | 用途 |
|---|---|
| `assets/workbench.html` | 单文件离线工作台（构建产物，勿手改） |
| `data/seed.json` | 唯一事实源：政策、出口、工厂、市场、预警、运营 |
| `data/weights.json` | 市场评分权重与准入评级（人工输入） |
| `references/workflow.md` | 情报循环 SOP 与质检清单 |
| `references/sources.md` | 数据源清单、抓取优先级、常见坑 |
| `references/hs-codes.md` | HS 归类与申报口径 |
| `references/tariffs.md` | 税费结构与贸易救济 |
| `references/regulatory.md` | 目的国准入与认证 |
| `references/logistics.md` | 滚装、航线、成本与单证 |
| `references/markets.md` | 八张国别作战卡 |
| `references/competitors.md` | 中国车企出海格局与观察指标 |
| `references/scoring.md` | 评分模型与校准方法 |
| `references/report-templates.md` | 简报/国别手册/复盘模板 |
| `references/content-playbook.md` | 三平台文案规范 |

## 边界（写死）

1. **不编税率、文号、生效日**。没查到就写「待核实」，并说明去哪里查。
2. **不构成法律、税务、报关意见**。涉诉、涉税、涉制裁，转专业机构。
3. **不替代报关行与货代**。HS 归类、原产地、危包以他们的书面确认为准。
4. **不自动对外发布**。文案可以生成，发送必须由人确认。
5. **不碰付费数据库与客户隐私**。不绕过授权，不在对外材料里出现客户名与真实成交价。
6. **不把评分当结论**。分数只排序，拍板要回到事实与假设。
