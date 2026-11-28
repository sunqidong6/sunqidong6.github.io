# Engineering Atlas · 个人站与交互式专题学习馆

一个面向 **GitHub Pages** 设计的静态个人主页 + 交互式专题学习工作台汇总仓库：
- **门户零框架依赖**：`portal/` 为纯静态 HTML/CSS/ESM + JSON 数据驱动，改名片和上架新专题只需改 JSON。
- **专题完全解耦**：`topics/<slug>/` 支持任意独立前端项目（Vite/React/Vue/Astro）或纯静态 HTML 页面，构建时自动汇总到 `dist/topics/<slug>/`。
- **相对路径 + Hash 路由**：同时兼容 `<username>.github.io` 根路径与 `<username>.github.io/<repo>/` 子路径部署。
- **公开脱敏门禁**：`npm run build` 前自动执行 `npm run check:privacy`，拦截本机绝对路径、私有盘点措辞与疑似密钥。

---

## 目录结构

```text
.
├── .github/workflows/deploy-pages.yml  # 推送 main 自动构建并部署 GitHub Pages
├── portal/                             # 个人主页与专题索引（纯静态）
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── data/
│       ├── profile.json                # 个人名片、关注方向、外链与构建原则
│       └── topics.json                 # 已上架专题清单
├── scripts/
│   ├── check-privacy.mjs               # 公开脱敏检查门禁
│   ├── build-site.mjs                  # 一键汇总构建 portal + topics/* -> dist/
│   └── preview-site.mjs                # 本地静态预览服务器
└── topics/
    └── pstack-mattpocock/              # 01 号专题：Agent 技能工程双仓解剖工作台
```

---

## 本地使用

```bash
# 1. 运行脱敏扫描 + 全量构建（输出到 dist/）
npm run build

# 2. 本地预览整个站点（默认 http://127.0.0.1:4180/）
npm run preview
```

---

## 快速个性化与本地身份隔离

1. 个人名片位于 `portal/data/profile.json`（当前已配置为 **七冻 / `@sunqidong6`**），可随时补充外链或更新简介。
2. （推荐）在仓库根目录新建 `.privacy-blocklist.local.txt`（已加入 `.gitignore`，不会提交到 GitHub），每行写一个不想出现在公开仓里的公司词/内部代号/工作邮箱域名。以后每次 `npm run build` 都会自动拦截。
3. 本仓库已配置独立的仓库级 Git 提交身份（使用 GitHub noreply 邮箱，不污染全局配置，也不带入工作邮箱）：
   ```bash
   git config user.name "七冻"
   git config user.email "sunqidong6@users.noreply.github.com"
   ```

---

## 如何新增一个专题（3 步）

1. 把新专题放进 `topics/<slug>/`：
   - 如果是 Vite 项目，确保 `vite.config.ts` 中配置了 `base: './'`，且路由使用 Hash 路由（`#/...`）；
   - 如果是纯静态 HTML，直接放 `topics/<slug>/index.html` 及资源即可。
2. （可选）在专题顶栏加一个 `<a href="../../">← 专题馆</a>` 返回门户。
3. 在 `portal/data/topics.json` 追加一条卡片记录，`entryPath` 指向 `./topics/<slug>/`，执行 `npm run build` 验证通过后提交推送即可自动上线。

---

## 部署到 GitHub Pages

1. 在 GitHub（`@sunqidong6`）创建公开仓库：
   - 推荐命名为 `sunqidong6.github.io` → 上线地址为 `https://sunqidong6.github.io/`
   - 或命名为 `learning-hub` 等任意名称 → 上线地址为 `https://sunqidong6.github.io/<repo>/`（已全量使用相对路径，两种均直接兼容）
2. 推送 `main` 分支后，打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. 等待 `Deploy to GitHub Pages` 工作流跑完，即可访问线上站点。
