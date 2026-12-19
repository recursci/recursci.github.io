# Research Gallery · Coming soon

![从左到右为蓝色星环、金蓝双喷流和引力透镜](compare.png)

每个已发布项目占一页，最后只留一页 Coming soon。一个项目时占位在第 2 页，两个项目时占位在第 3 页。每次载入首页，从下表等概率抽一套。翻页、暂停、调整窗口和在同一页面来回滚动都保留这次选择。

| 离线预览文件 | 效果 | 底图 | data-palette | soon 颜色 |
| --- | --- | --- | --- | --- |
| 01-Blue-Orbit.html | 蓝色星环，星尘沿倾斜的轨道流动 | 01.jpg | cool | `#a3e5fa` |
| 02-Golden-Jets.html | 金蓝双喷流，螺旋光束穿过脉动亮核 | 02.jpg | warm | `#ffc58a` |
| 03-Gravity-Lens.html | 引力透镜，薄荷绿的前景光带、背面弯弧与内圈光斑 | 03.jpg | lens | `#83f5d5` |

## 离线预览

在官网仓库根目录运行 `node gallery/build.mjs ../RecurSci-Particles`。输出目录包含三个可单独打开的 HTML、源码及重建脚本。无需安装其他依赖。离线包内编辑 `src/` 后运行 `node build.mjs` 即可重新生成三个 HTML。重建会覆盖同名文件，定制页面请另外保存。

双击任一 HTML 即可播放，右下角按钮可暂停或继续。在地址末尾添加 `#clean`，例如 `03-Gravity-Lens.html#clean`，可隐藏标题和按钮并居中显示动效。系统开启减少动态效果时默认暂停。

## 复用

三张 2160 × 1360 底图位于官网的 `assets/gallery/` 或离线包的 `src/`。渲染器 `particles.js` 为每条轨迹预采样 320 段，独立控制粒子、拖尾与光晕。引力透镜是艺术化的投影。它的内圈比外圈转得快。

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
