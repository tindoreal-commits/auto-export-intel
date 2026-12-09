# 贡献指南

## 环境

- Python 3.10+（脚本与数据校验）
- Node 20+（前端逻辑测试）
- 不需要安装任何第三方包

```bash
python scripts/validate_data.py
python scripts/build_workbench.py
node --test tests/core.test.mjs
python -m unittest discover -s tests -v
```

## 最常见的三类改动

### 1. 加/改一条政策

1. 编辑 `data/seed.json` 的 `policies`，补齐必填字段：

```json
{
  "id": "unique-kebab-id",
  "scope": "global | china",
  "country": "墨西哥",
  "flag": "🇲🇽",
  "region": "拉美",
  "title": "一句话结论",
  "type": "关税/贸易救济 | 认证/合规 | 二手车 | 补贴/产业 | 海关/准入 | 运输/单证",
  "risk": "high | medium | low",
  "status": "implementing | review | effective",
  "published": "YYYY-MM-DD",
  "effective": "YYYY-MM-DD",
  "summary": "发生了什么",
  "impact": "对出口业务的影响",
  "actions": ["下一步动作"],
  "tags": ["BEV"],
  "source": { "name": "机构名", "url": "https://…" },
  "confidence": "official | official-analysis | industry | media | snapshot",
  "updatedAt": "YYYY-MM-DDTHH:MM:SS+08:00",
  "pinned": false
}
```

2. `python scripts/validate_data.py`：错误必须清零。
3. `python scripts/build_workbench.py`：重新生成单文件工作台。
4. 在 PR 描述里贴出来源链接与生效日。

### 2. 导入一批海关数据

```bash
python scripts/import_customs.py --template monthly > my.csv
# 填好后
python scripts/import_customs.py --file my.csv --in-place
python scripts/build_workbench.py
```

CSV 表头支持中英文列名；缺占比时按出口量自动重算。

### 3. 调整市场评分

1. 改 `data/weights.json`：权重合计必须 100，准入评级要写理由。
2. 重新生成 fixture：

```bash
python scripts/score_markets.py --json > /tmp/scores.json
# 用 [[code, total, grade], …] 形式更新 tests/fixtures/market-scores.json
```

3. `python -m unittest discover -s tests` 必须通过（JS 与 Python 的评分要一致）。

## 代码风格

- **Python**：标准库优先；函数短；脚本都能单独 `python scripts/xxx.py` 运行。
- **JS**：ES5 语法友好，不引入框架；所有 HTML 拼接必须经过 `AEI.esc()`。
- **文案**：中文简体，术语保留英文缩写；不要营销腔；数字必须带单位。

## PR 检查清单

- [ ] `python scripts/validate_data.py --strict` 通过
- [ ] `python scripts/build_workbench.py --check` 通过（产物已更新）
- [ ] `node --test tests/core.test.mjs` 通过
- [ ] `python -m unittest discover -s tests` 通过
- [ ] 新增数据都有来源与置信度
- [ ] 没有提交密钥、客户信息或付费数据库内容

## 数据诚实

新增内容如果只是演示或推测：

- `confidence` 用 `snapshot` 或 `media`
- 月度数据加 `"estimated": true`
- 在 `meta.disclaimer` 或条目 `summary` 里写明「示例」

不要为了让界面好看而编造精确数字。
