# 数据结构

`data/seed.json` 是唯一事实源。工作台、脚本、测试都读它；`assets/workbench.html` 只是把它内联进界面。

## 顶层

| 字段 | 说明 |
|---|---|
| `meta` | 名称、版本、基准日、数据模式、免责声明、单位、计数 |
| `policies` | 政策与准入条目（`scope: global / china`） |
| `signals` | 实时信号快照（人工/agent 写入） |
| `trade` | 出口数据：月度、目的国、动力结构、省份、二手车 |
| `launches` | 新车与展会节奏 |
| `factories` | 海外工厂与本地化项目 |
| `marketStats` | 分国进口、销量、品牌份额 |
| `newsAlerts` | 预警条目 |
| `social` | 三平台运营数据、内容榜、发布队列 |
| `settings` | 主题、关键词等本机偏好 |

## 关键约束

1. **id 唯一**：`policies` / `launches` / `factories` / `newsAlerts`。
2. **日期格式**：`YYYY-MM-DD`；时间戳用 ISO 8601。
3. **枚举**：
   - `scope`: `global` / `china`
   - `risk`: `high` / `medium` / `low`
   - `confidence`: `official` / `official-analysis` / `industry` / `media` / `snapshot`
   - `status`（工厂）: `production` / `trial` / `construction` / `planned` / `paused`
4. **演示可识别**：月度条目必须有布尔 `estimated`；`meta.dataMode` 必须是 `demo-snapshot` / `imported` / `live` 之一。
5. **来源四件套**：`source.name`、`source.url`、`effective`、`confidence`。

## 加一条政策的最小示例

```json
{
  "id": "mx-tariff-2026",
  "scope": "global",
  "country": "墨西哥",
  "flag": "🇲🇽",
  "region": "拉美",
  "title": "墨西哥上调非自贸伙伴整车关税",
  "type": "关税/贸易救济",
  "risk": "high",
  "status": "implementing",
  "published": "2025-12-10",
  "effective": "2026-01-01",
  "summary": "……",
  "impact": "……",
  "actions": ["……"],
  "tags": ["关税"],
  "source": { "name": "墨西哥经济部", "url": "https://www.gob.mx/se" },
  "confidence": "official",
  "updatedAt": "2026-12-09T10:00:00+08:00",
  "pinned": false
}
```

## 版本与迁移

`meta.version` 是**数据结构版本**，不是仓库版本。工作台在浏览器里发现版本变化时，会回退到内置快照并提示（避免旧数据把界面撑坏）。

改结构的流程：

1. 升 `meta.version`。
2. 改 `scripts/validate_data.py` 的约束与 `src/core.js` 的 `normalizeState`。
3. 重新构建，跑全部测试。
4. 在 `CHANGELOG.md` 写清迁移方式。

## 换成自己的数据

```bash
python scripts/import_customs.py --file 我的海关数据.csv --in-place
python scripts/validate_data.py
python scripts/build_workbench.py
```

政策与工厂目前手工维护（数据量小、需要判断）。批量导入可以先转成 CSV，再写一个一次性脚本映射到上面的字段。
