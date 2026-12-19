# Research Gallery · Coming soon

![从左到右为蓝色星环、金蓝双喷流、引力透镜、双星共舞和星尘螺旋](compare.png)

每个已发布项目占一页，最后只留一页 Coming soon。一个项目时占位在第 2 页，两个项目时占位在第 3 页。首次进入首页，从五套动效中等概率抽一套。同一标签页刷新时从其余四套随机选择，浏览器禁用会话存储时仍可从全部五套随机选择。翻页、暂停、调整窗口和在同一页面来回滚动都保留这次选择。

| 离线预览文件 | 效果 | 底图 | data-palette | soon 颜色 |
| --- | --- | --- | --- | --- |
| 01-Blue-Orbit.html | 蓝色星环，星尘沿倾斜的轨道流动 | 01.jpg | cool | `#a3e5fa` |
| 02-Golden-Jets.html | 金蓝双喷流，螺旋光束穿过脉动亮核 | 02.jpg | warm | `#ffc58a` |
| 03-Gravity-Lens.html | 引力透镜，薄荷绿的前景光带、背面弯弧与内圈光斑 | 03.jpg | lens | `#83f5d5` |
| 04-Binary-Stars.html | 双星共舞，玫红色星尘在两颗亮星间流动 | 04.jpg | binary | `#ff9eaa` |
| 05-Stardust-Helix.html | 星尘螺旋，冰蓝双螺旋之间有横向光脉冲 | 05.jpg | helix | `#b8e6ff` |

## 画廊接入

把新项目作为 `article.gallery-slide` 插入 `index.html` 的 `.gallery-track`，放在唯一的 `.gallery-placeholder` 前面。页码、进度条和滚动距离根据项目数生成。实际选择由 `main.js` 完成，单页只渲染选中的效果。接入页面时一起发布 `gallery/particles.js` 和 `assets/gallery/` 底图。

首页导航自动使用每张项目页的 `h3` 标题和项目入口地址，顺序与画廊一致。给入口的 `a` 元素加上 `data-project-link`，尤其是同时提供论文或代码链接时。更新画廊后无需单独修改导航。Coming soon 不出现在项目列表中。

五套共用一层全屏星尘。漂浮、向外扩散和从四周回流的粒子各占约三分之一。单程耗时 46–96 秒。鼠标轻微改变前后景的偏移，触摸操作留给画廊翻页。主体速度系数在 `particles.js` 的 `paint` 中，外围周期在 `atmosphere` 中。

## 离线预览

在官网仓库根目录运行 `node gallery/build.mjs ../RecurSci-Particles`。输出目录包含五个可单独打开的 HTML、源码及重建脚本。无需安装其他依赖。离线包内编辑 `src/` 后运行 `node build.mjs` 即可重新生成五个 HTML。重建会覆盖同名文件，定制页面请另外保存。

双击任一 HTML 即可播放，右下角按钮可暂停或继续。在地址末尾添加 `#clean`，例如 `03-Gravity-Lens.html#clean`，可隐藏标题和按钮并居中显示动效。系统开启减少动态效果时默认暂停。

## 复用

五张 2160 × 1360 底图位于官网的 `assets/gallery/` 或离线包的 `src/`。渲染器 `particles.js` 为每条轨迹预采样 320 段，独立控制粒子、拖尾与光晕。引力透镜是艺术化的投影。它的内圈比外圈转得快。

在其他静态页面复用时，把离线包里的 `src/` 放到页面旁。下面的示例使用蓝色星环，换效果时按表同时修改图片和调色板。移除 `art-only` 可在桌面左侧留出标题位置。

```html
<link rel="stylesheet" href="./src/particles.css">
<script defer src="./src/particles.js"></script>
<div class="rs-particles art-only" style="height: 100dvh">
  <img src="./src/01.jpg" width="2160" height="1360" alt="">
  <canvas data-palette="cool" width="27" height="17" aria-hidden="true"></canvas>
</div>
```

离线包的脚本已合并渲染器和播放控制器。网页如需播放按钮可复用 `src/preview.html` 的按钮和样式。脚本每页加载一次，离开视口或切到其他标签页时停止绘制。

官网集成时只加载 `gallery/particles.js`，将画布集合传入 `createGalleryDust(canvases)`。使用首页的动画时钟、可见性检测和暂停按钮，避免再加载独立预览用的 `player.js`。每张底图必须紧挨在对应 canvas 前面。
