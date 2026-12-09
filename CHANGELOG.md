# Changelog

所有值得注意的变更都记在这里。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号用语义化版本。

## [Unreleased]

### 新增

- **GitHub Pages 落地页** `index.html`：单文件、无外部依赖，介绍十页看板、六步循环、数据口径与三种打开方式，可直接跳转工作台对应页面。
- **Release 文案** `docs/release-v1.0.0.md`：按 GitHub Release 排版的发布说明，含截图、验证结果与安装方式。

### 变更

- README「相关项目」改为分工表，明确「情报定方向、风控守底线」的配合顺序，并补在线版入口。
- PUBLISH 增加 GitHub Pages 启用步骤与 Release 文案引用。

## [1.0.0] - 2026-12-09

### 新增

- **单文件离线工作台** `assets/workbench.html`：十个页面，零依赖，双击即用，数据只存本机浏览器。
  - 态势总览、全球海关、国内政策、出口数据、海外工厂、进口与销量、新闻预警、新车发布、内容分发、运营数据。
  - 全局搜索（⌘K）、详情抽屉、CSV 导入导出、JSON 备份、三平台文案生成、发布队列、周报导出。
- **Agent Skill 入口** `SKILL.md`：触发条件、六步情报循环、数据诚实三原则、置信度与影响分级、边界。
- **方法论参考** 11 篇：情报 SOP、数据源、HS 归类、税费结构、准入认证、物流、八国作战卡、竞争格局、评分模型、报告模板、内容规范。
- **脚本**：`build_workbench.py`、`validate_data.py`、`import_customs.py`、`score_markets.py`、`make_brief.py`，全部只依赖标准库。
- **示例**：周报、市场排序、目的国 CSV 模板。
- **测试**：Node 16 项核心逻辑测试 + Python 14 项数据/脚本测试；GitHub Actions 跑 Python 3.11/3.12 × Node 20/22。

### 数据

- 内置演示快照：30 条政策、27 个海外工厂、18 个市场、14 条新车/展会、90 天运营数据、9 个月出口结构。
- 明确区分演示与实测：`meta.dataMode`、`estimated` 标记、界面常驻「演示快照」提示。

### 工程

- 数据与界面分离：`data/seed.json` 是唯一事实源，`src/` 是源码，`assets/workbench.html` 是构建产物。
- 构建可复现（不含时间戳），`--check` 可在 CI 中校验产物是否最新。
- 市场评分公式在 JS 与 Python 各实现一次，用 `tests/fixtures/market-scores.json` 保证两边一致。

### 已知边界

- 工作台不联网取数；实时情报由 agent 取数后写回 JSON 再构建。
- 内置数据不能对外引用；税率、认证、报关以官方与专业机构为准。
