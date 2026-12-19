# recursci.com

[网站首页](https://www.recursci.com/) · [AstroWM 项目页](https://www.recursci.com/astrowm/index.html) · [前端 UI 设计规范](docs/ui-design.md) · [提交前验收清单](docs/ui-design.md#提交前验收)

## 如何用 Coding Agent 更新页面

1. 在编辑器中打开仓库根目录，确保 Coding Agent 能读取 [AGENTS.md](AGENTS.md) 和 [设计规范](docs/ui-design.md)。
2. 复制下方提示词，在末尾补充要改的页面、具体需求和需要保留的内容。如果有新文案、图片或链接，一起提供给 Agent。
3. 把整段内容发给 Agent。提交前，对照[验收清单](docs/ui-design.md#提交前验收)查看桌面和手机预览，并核对改动文件。

### 页面更新提示词

```text
请先阅读仓库根目录的 `AGENTS.md` 和 `docs/ui-design.md`，严格遵循 recursci.com 的前端 UI 设计规范。

首页以 `index.html` 为参考，新增项目子页面以 `astrowm/index.html` 为参考。保持全站品牌、导航、字体、配色、页脚和交互风格一致。

完成后请按照规范中的验收清单进行桌面端和移动端测试。
```

也可以将[独立版提示词](docs/ui-prompt.md)直接发给协作者。

### 需求示例

> 只调整 AstroWM 项目页的页脚。让 recursci.com、项目名和年份共用文字基线，保留原来的字号和颜色。窄屏放不下时，让 Back to top ↑ 换到下一行并靠右。请提供 1440px 和 390px 的页脚截图。

## Research Gallery

每个项目占一页，最后留一页 Coming soon。新增项目时请遵循[占位页规则](docs/ui-design.md#research-gallery-占位页)。[粒子动效库](gallery/README.md)包含蓝色星环、金蓝双喷流、引力透镜、双星共舞、星尘螺旋和离线预览生成方法。

## 本地预览

在仓库根目录运行以下命令，无需构建。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

打开[本地首页](http://127.0.0.1:8000/)和[本地 AstroWM](http://127.0.0.1:8000/astrowm/index.html)。项目页左上角的 `recursci.com` 链接会返回正式主站。预览结束后按 `Ctrl+C` 停止服务。
