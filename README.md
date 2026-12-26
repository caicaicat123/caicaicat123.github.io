# 新世界网络 官方网站

`nwbbs.cn` 的站点源码。Astro 静态构建，部署在 GitHub Pages。

## 技术栈

| 层 | 方案 |
|---|---|
| 框架 | Astro 5 + TypeScript |
| 样式 | Tailwind CSS v4（经 `@tailwindcss/vite` 接入） |
| 站点地图 | `@astrojs/sitemap` 生成 `sitemap-index.xml` |
| 部署 | GitHub Actions → GitHub Pages |

字体全部使用系统字体栈，不引入任何外部 CDN 依赖，保证国内访问速度。

## 本地开发

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # 产物输出到 dist/
npm run preview  # 预览 dist/
```

## 目录结构

```text
├─ .github/workflows/deploy.yml   # 部署流水线
├─ public/
│  ├─ CNAME                       # 自定义域名，内容必须为 nwbbs.cn
│  ├─ favicon.svg
│  ├─ og-default.png              # 社交分享图（由脚本生成）
│  └─ robots.txt
├─ scripts/generate-og.mjs        # 重新生成分享图
└─ src/
   ├─ components/                 # 页面组件（页头、页脚、Hero 轮播、服务器状态…）
   ├─ data/                       # 站点信息、服务器、项目、路线图
   ├─ layouts/                    # 基础布局
   ├─ pages/                      # 路由
   └─ styles/global.css           # 设计令牌与通用样式
```

## 更新内容

### 补全站点信息

所有待确认信息集中在 `src/data/`，搜索「待填写」即可定位：

| 文件 | 内容 |
|---|---|
| `src/data/site.ts` | 站点名、域名、邮箱、服务器地址与版本、社区入口 |
| `src/data/minecraft.ts` | 服务器特点、规则、加入教程、公告 |
| `src/pages/security/index.astro` | NWBBS 安全团队职责与报告方式 |
| `src/pages/docs/index.astro` | 技术文档与安全通报的目录页 |
| `src/data/projects.ts` | 项目卡片 |
| `src/data/roadmap.ts` | 发展路线图 |

服务器地址填入 `src/data/site.ts` 后，「服务器状态」组件会自动查询并显示实时在线状态
（主源 `mcapi.us`，备用 `api.mcsrvstat.us`）；留空则显示「待填写」且不发起请求。

### 重新生成分享图

```bash
node scripts/generate-og.mjs
```

## 部署

推送到 `main` 分支后，GitHub Actions 自动构建并发布到 GitHub Pages。

**注意部署顺序**（详情见交接文档第 6.3 节）：

1. 仓库 Settings → Pages → Source 必须是 **GitHub Actions**（不能是 `Deploy from a branch`）。
2. 自定义域名 `nwbbs.cn` 与 Enforce HTTPS 已在 Pages 设置中启用，无需在本仓库重复配置。
3. 推送后到 Actions 页面确认运行成功，再访问 `https://nwbbs.cn` 验证。

## 验收要点

- `npm run build` 无错误。
- 所有路由可访问：`/`、`/minecraft`、`/security`、`/projects`、`/roadmap`、`/about`、`/contact`、`/404`。
- 移动端 375px 宽度无横向滚动。
- `public/CNAME` 内容为 `nwbbs.cn`，`astro.config.mjs` 的 `site` 为 `https://nwbbs.cn`，`base` 为 `/`。


## 构建与安全维护

- 使用 Node.js 24.24.0（最低 Node 22.23.4）、npm ci；运行 `npm run check`、`npm run build`、`npm run verify:site`、`npm audit`。
- 生产为 GitHub Pages 静态站点。仅代码变更或主动派发触发全量构建，实时服务状态仍直接读取监控 API；不可用时显示有时间标记的快照。
- 目前固定 Astro 7、MDX 8；为修复 SVG 处理器传递依赖、旧 YAML 依赖并兼容当前类型检查，package.json 中暂固定了 CSS 解析依赖、YAML 和 Astro language-server。升级上游后应重新评估这些 overrides，不要强制降级。
- 五语言构建仍对未翻译文本严格失败，仅允许唯一且翻译一致的空白差异匹配。404 不提供不可索引 canonical / hreflang。
