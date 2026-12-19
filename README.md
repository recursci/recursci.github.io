# recursci.com

[网站首页](https://www.recursci.com/) · [AstroWM 项目页](https://www.recursci.com/astrowm/index.html) · [前端 UI 设计规范](docs/ui-design.md) · [提交前验收清单](docs/ui-design.md#提交前验收)

## 如何用 Coding Agent 更新页面

1. 在编辑器中打开仓库根目录。先看 [AGENTS.md 中的代码边界](AGENTS.md#改动范围)，再查[设计规范](docs/ui-design.md)。
2. 复制下方提示词，补充目标页面、具体需求、需要保留的内容和交付方式。附上新文案、图片或链接。
3. 把整段内容发给 Agent。按[页面预览与适配顺序](AGENTS.md#页面预览与适配顺序)查看桌面、平板和手机效果，提交前核对[验收与发布清单](AGENTS.md#验收与发布)。

### 页面更新提示词

```text
请先读仓库根目录的 `AGENTS.md`，按 `docs/ui-design.md` 复用现有设计。先核对本地已有改动，只修改这次需求涉及的页面和文件，保留其他人的工作。

首页参考 `index.html`，新项目页参考 `astrowm/index.html`。共用设计要跨页检查。按 `AGENTS.md` 的「页面预览与适配顺序」，先在浏览器验证桌面，再适配平板和手机，最后复查桌面。

交付前核对文件差异，确认本次修改未涉及范围外的页面。说明实测页面、屏宽、结果和未验证项。按本次授权决定是否提交和推送。
```

也可以将[独立版提示词](docs/ui-prompt.md)直接发给协作者。

### 需求示例

> 只调整 AstroWM 项目页的页脚。让 recursci.com 和项目名共用文字基线，保留原来的字号和颜色。窄屏放不下时，让 Back to top ↑ 换到下一行并靠右。请提供 1440px 和 390px 的页脚截图。

## Research Gallery

每个项目占一页，最后留一页 Coming soon。新增项目时请遵循[画廊导航与占位页规则](docs/ui-design.md#research-gallery-导航与占位页)。[粒子动效库](gallery/README.md)包含蓝色星环、金蓝双喷流、引力透镜、双星共舞、星尘螺旋和离线预览生成方法。

## 本地预览

在仓库根目录运行以下命令，无需构建。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

打开[本地首页](http://127.0.0.1:8000/)和[本地 AstroWM](http://127.0.0.1:8000/astrowm/index.html)。项目页左上角的 `recursci.com` 链接会返回正式主站。预览结束后按 `Ctrl+C` 停止服务。
