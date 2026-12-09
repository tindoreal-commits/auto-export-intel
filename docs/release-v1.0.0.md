# v1.0.0 · 汽车出口情报工作台

**把「政策 → 数据 → 工厂 → 市场 → 内容」这条情报链，做成每天能跑一遍的工作台。**

一个 233 KB 的单文件离线看板 + 一套可被 AI agent 加载的情报方法论。没有服务器、没有数据库、没有第三方依赖。

![态势总览](https://raw.githubusercontent.com/tindoreal-commits/auto-export-intel-/main/assets/preview-overview.png)

## 这一版包含

| 部分 | 内容 |
|---|---|
| **工作台** | 十个页面：态势总览、全球海关、国内政策、出口数据、海外工厂、进口与销量、新闻预警、新车发布、内容分发、运营数据 |
| **技能** | `SKILL.md`：六步情报循环、来源分级、置信度与影响分级、六条边界 |
| **方法** | 11 篇参考：情报 SOP、数据源、HS 归类、税费结构、准入认证、物流、八国作战卡、竞争格局、评分模型、报告模板、内容规范 |
| **脚本** | 数据校验、海关 CSV 导入、市场评分、周报生成；全部只用标准库 |
| **示例** | 周报、市场排序、目的国 CSV 模板 |
| **测试** | 16 项前端逻辑 + 14 项数据/脚本；CI 跑 Python 3.11/3.12 × Node 20/22 |

## 打开就能用

```bash
git clone https://github.com/tindoreal-commits/auto-export-intel-.git
open auto-export-intel-/assets/workbench.html      # macOS
start auto-export-intel-\assets\workbench.html     # Windows
```

没有构建、没有登录、不联网。数据存在浏览器 `localStorage`，可在「设置 → 导出 JSON」备份。

作为 Agent Skill：把目录放到 `~/.claude/skills/auto-export-intel/` 或 `~/.dsh/skills/auto-export-intel/`，保持目录名与 `SKILL.md` 的 `name` 一致。

## 为什么不是又一个资讯站

- **四件事**：每条情报必须回答哪个市场、哪票货、影响多少、何时生效；答不上来的是线索。
- **数据诚实**：演示数据常驻标识，月度数据逐行标 `estimated`，同步失败不伪造成成功。
- **可复算**：评分公式、权重、人工准入评级全部写在 `data/weights.json`，脚本与界面共用一份。
- **可审阅**：数据是 JSON，可 diff、可回滚；单文件产物由构建脚本生成，CI 校验是否最新。

## 数据口径

内置数据是**演示快照**：30 条政策、27 个海外工厂、18 个市场、14 条新车、90 天运营数据。用于跑通流程与界面，**不能对外引用**。对外前请用 `import_customs.py` 导入真实海关数据，并逐条补官方来源与生效日。

## 验证

- `python scripts/validate_data.py --strict` → 10 通过 / 0 警告 / 0 错误
- `node --test tests/core.test.mjs` → 16 项通过
- `python -m unittest discover -s tests` → 14 项通过
- `python scripts/build_workbench.py --check` → 产物与源码一致
- 从干净 `git clone` 重跑以上命令全部通过

## 已知边界

- 工作台不联网取数；实时情报由 agent 取数后写回 JSON 再构建。
- 不构成法律、税务或报关意见；税率、认证、报关以官方与专业机构为准。
- 数据在本机浏览器，没有账号与同步；内容发布只生成文案，由人确认后发送。

## License

[MIT](https://github.com/tindoreal-commits/auto-export-intel-/blob/main/LICENSE) © 2026 tindoreal
