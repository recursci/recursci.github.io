# recursci.com 协作与代码边界

本文件是整个仓库的工作入口。页面设计查 [UI 设计规范](docs/ui-design.md)，浏览器验收按 [AGENT.md](AGENT.md) 执行。给协作者分配任务时可复制 [README 中的提示词](README.md#页面更新提示词)。

## 开工前

1. 明确要改的页面、要保留的内容和交付方式。用户只要方案或样图时，保留正式页面原样。区分本地修改、提交和推送，按用户授权执行。
2. 在仓库根目录查看 `git status --short --branch`、`git diff` 和 `git diff --cached`，记下已有改动和未跟踪文件。多人同时改同一文件时，先核对相关段落，再做局部修改。
3. 找到实际渲染内容的 HTML、样式和脚本。修改前先读对应的设计规范，优先复用页面已有结构。

## 改动范围

| 需求 | 从哪里改 | 需要保留的边界 |
| --- | --- | --- |
| 首页、研究方向、画廊文案 | 根目录的 `index.html`、`style.css`、`main.js`、`assets/` | 首页的 AstroWM 副标题在 `.astro-tagline`。只改这行文字时，项目页保持原样。 |
| AstroWM 内容或功能 | `astrowm/index.html` 及该目录的 `static/css/`、`static/js/`、`static/media/` | 首屏资源入口在 `.resources`，图标在 `static/media/icons/`。首页的同名 CSS 和 JS 独立维护。 |
| 新项目页 | 新建独立目录，参考 `astrowm/index.html` 的导航、首屏和页脚 | 使用新项目自己的数据、链接和素材。需要在首页展示时，再按[画廊规则](docs/ui-design.md#research-gallery-导航与占位页)接入。 |
| 画廊粒子动效 | 线上用 `gallery/particles.js` 和 `assets/gallery/`，由根目录 `main.js` 控制播放 | `gallery/` 下的 `player.js`、`particles.css`、`preview.html.in`、`build.mjs` 用于[独立预览](gallery/README.md#离线预览)。生成的离线包留在仓库外。 |
| 全站品牌或共用交互 | 对照首页和各受影响项目页的实现，更新 [UI 设计规范](docs/ui-design.md) | 区分主站字标、域名和项目字标，避免全局替换。保留各页独有的导航和研究内容。 |

## 需要保护的内容

- 修改首页文案或布局时，**保留内嵌素材和署名**。避免整页格式化，以免重写 `index.html` 中的 `#body-geometry` 和 `#artwork`。
- **让画廊生成项目导航**。新项目放在唯一的 `.gallery-placeholder` 之前，填好 `h3` 和 `a[data-project-link]`。首页脚本会生成项目列表、页数和进度。保持 `gallery/particles.js` 在 `main.js` 前加载。
- 视觉调整要**保留研究内容**，包括作者、机构、数据、指标、字幕、致谢和引用。改动 AstroWM 演示时，确认 `supernovae.js` 在 `explorer.js` 前加载，`model-panels.js` 在 `architecture.js` 前加载。
- 常规页面改动要**保留域名和统计配置**。检查 `CNAME` 和每页一份 Cloudflare Web Analytics。修改已有 `?v=` 的资源时，只更新引用该资源的版本号，并检查路径大小写。

## 验收与发布

1. **按范围验收**。页面改动按 [AGENT.md](AGENT.md) 验证，共用改动要跨页检查。只改文档时，检查相对链接和标题锚点。修改提示词时，保持 [README](README.md#页面更新提示词) 与[独立版](docs/ui-prompt.md)的提示词代码块一致。
2. **提交前反向核对**。只暂存本次文件或代码片段。运行 `git diff --cached --check`、`git diff --cached --stat` 并审阅 `git diff --cached`。确认新增资源齐全，排除范围外的改动。例如，只改首页时，本次提交的文件列表里不应出现 `astrowm/`。保留他人已暂存和未暂存的工作。
3. **推送前核对两端**。向主分支发布前运行 `git fetch origin main`，用 `git log --left-right --oneline origin/main...HEAD` 检查远端和本地各自的提交。若远端有新提交，先整合再复测。冲突中按用户指定的页面分别保留版本，归属不明时保留双方内容并向用户确认。用 `git diff --name-status origin/main HEAD` 复核最终文件列表，禁止强推覆盖远端。
4. **交付时区分本地、GitHub 和线上状态**。说明改动范围、实测结果和未验证项。推送后核对 GitHub 分支与提交号。涉及网页发布时，再检查 Pages 部署结果和正式网址上的改动。
