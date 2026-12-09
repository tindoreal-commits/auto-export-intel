# 发布到 GitHub

当前目录已经是一个可直接推送的仓库内容（不含 `.git`）。两种方式二选一。

---

## 方式 A：命令行（推荐）

```bash
cd auto-export-intel

git init
git add .
git commit -m "feat: 汽车出口情报工作台 v1.0"

# 在 GitHub 新建空仓库 auto-export-intel，不要勾 README / LICENSE / .gitignore
git branch -M main
git remote add origin https://github.com/tindoreal-commits/auto-export-intel-.git
git push -u origin main
```

> 本机如果 `git --version` 报错，说明没装 git：<https://git-scm.com/download/win>；或直接用方式 B。
> 装了 Git 但没进 PATH 时，Windows 上通常在 `C:\Program Files\Git\cmd\git.exe`。

---

## 方式 B：网页上传（不装 git）

1. GitHub → **New repository** → 名称 `auto-export-intel` → Public → **不勾任何初始化文件** → Create。
2. 进入空仓库 → **uploading an existing file**。
3. 把本目录**里面的所有内容**（不是外层文件夹）拖进去 → Commit。
4. `.github/workflows/ci.yml` 会随之上传，Actions 自动跑一次校验。

> `assets/workbench.html` 约 235 KB，网页上传没有问题。

---

## 仓库设置

**Description**（直接复制）：

```
汽车出口情报工作台：政策 / 海关数据 / 海外工厂 / 市场评分 / 内容分发，十页一屏，离线可用，可作 Agent Skill
```

**Topics**：

```
automotive  export  market-intelligence  china  tariffs  trade-compliance  agent-skill  claude-skill  offline  dashboard  python
```

**About** 里建议勾选：Releases。

---

## 发一个 Release

1. 仓库右侧 **Releases** → **Create a new release**
2. Tag：`v1.0.0`，Title：`v1.0.0 汽车出口情报工作台`
3. 描述粘贴 `CHANGELOG.md` 里 1.0.0 那一段
4. 附件上传打包好的 `auto-export-intel.zip`（方便不用 git 的人下载）
5. Publish

---

## 发布后自检

- [ ] 首页 README 渲染正常，四张截图都能显示
- [ ] Actions 里 `CI` 是绿色（Python + Node 两个矩阵）
- [ ] 点 `assets/workbench.html` → **Raw** → 另存为 → 双击能打开
- [ ] `SKILL.md` 在根目录，frontmatter 的 `name` 与仓库名、目录名一致
- [ ] `data/seed.json` 可以正常预览（GitHub 会按 JSON 渲染）
- [ ] Release 里的 zip 能下载并解压

---

## 后续维护

| 场景 | 做什么 |
|---|---|
| 加一条政策 | 改 `data/seed.json` → `validate_data.py` → `build_workbench.py` → 提交 |
| 换一批海关数据 | `import_customs.py --file x.csv --in-place` → 构建 → 提交 |
| 调评分权重 | 改 `data/weights.json` → `score_markets.py --json` → 更新 fixture → 测试 |
| 发新版 | 更新 `CHANGELOG.md` → 打 tag → Release |

> 写 Release 说明时，放一句真实场景比列功能有用，例如「一条 50% 关税的草案，让三个在手订单提前两周改报关口径」。
