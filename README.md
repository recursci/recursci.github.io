# [recursci.com](https://www.recursci.com/)

首页入口是 [index.html](index.html)，项目页放在 [projects/](projects/) 下。

## 页面更新提示词

在仓库根目录打开 Coding Agent，替换方括号里的内容后发送。

```text
请先阅读 AGENTS.md 和 docs/ui-design.md。
在 [目标页面] 修改 [具体内容]，保留 [需要保留的内容]。
按规范验证桌面、平板和手机布局，并说明检查结果。
```

## 本地预览

在仓库根目录运行以下命令，无需构建。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

打开[本地首页](http://127.0.0.1:8000/)或 [AstroWM 项目页](http://127.0.0.1:8000/projects/astrowm/index.html)，按 `Ctrl+C` 停止服务。
