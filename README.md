# 星河玫瑰 · Stellar Rose V3

夜色落在湖面，一枝玻璃玫瑰从星光里盛开。转动花朵，调出属于你的颜色。

这是星河玫瑰的第三代版本。**源码可读、零框架**：所有效果都用 JavaScript 与 GLSL 直接写成，改一个数值就能看到变化；对外发布的是构建产物（压缩、合并、带内容哈希），源码本身不直接上线。

在线看：<https://scsunchen.github.io/stellar-rose-v3/>

## 这一版做了什么

- **花瓣**：30 余片薄瓣层层包裹，按参数化的叶序排列，花瓣有厚度、透光与金边
- **场景**：银河星云、远山剪影、宽阔湖面倒影与同心水波、环绕星轨、镜头光斑与星尘
- **开屏生长**：一进页面先是一点落水的星光，茎叶抽生、花苞成形再缓缓打开，约 7.6 秒（低配或开启"减少动效"时压缩到 2.4 秒，底部按钮可随时跳过）
- **长按蓄光**：按住花心约 1.6 秒，花苞平滑收拢、整朵由内向外亮起，松手绽放
- **绽放后常开**：播放结束停在盛开状态，不会自己缩回花苞
- **调色**：8 套预设 + 三色取色板（花瓣主色 / 折射光色 / 边缘光色）可拖拽取色，另有 7 档明暗参数
- **分享**：保存 PNG、系统分享图片、复制配色链接（`?look=`，打开即还原你那套颜色）
- **低配兜底**：没有 WebGL 2 或显卡吃力时自动走 `engine/portable.js`
- **界面**：自动旋转、隐藏界面、重置视角、全屏、音乐开关，手机端优先布局

## 源码预览（开发模式）

```
python3 -m http.server 8000
# 打开 http://127.0.0.1:8000/
```

源码目录不需要安装任何依赖就能直接跑，方便改数值看效果。

## 构建与发布

```
npm install      # 只装一个 devDependency：esbuild
npm run build    # 源码 → dist/
npm run preview  # 构建后起 8000 端口预览 dist/
```

`npm run build` 做的事：

1. 按 `index.html` 里 `<script>` 的顺序读取源码，`engine/three.js` 单独一格（内容稳定，改业务代码时它的哈希不变，浏览器可继续用缓存）
2. 其余脚本合并成一个 bundle，用 esbuild 压缩（保留 MIT 许可注释）
3. `style.css` 压缩，CSS 里指向 `art/` 的相对路径自动改写到 `../art/`
4. 生成带内容哈希的文件名，并改写 `index.html` 的引用，构建脚本会断言产物里不再出现任何源码文件名
5. 复制 `art/` 静态资源，写出 `dist/`

构建产物结构：

```
dist/
├── index.html                    只引用下面三个产物，没有源码引用
├── assets/three.<hash>.js        556 KB → gzip 135 KB
├── assets/app.<hash>.js          93 KB → gzip 29 KB
├── assets/style.<hash>.css       16 KB → gzip 5 KB
└── art/                          湖面贴图、字体、音乐、图标（原样）
```

首屏传输约 373 KB（其中湖面贴图 158 KB、标题字体 44 KB、音乐为流式不阻塞）。全部文本资源由 Pages 自动 gzip。

发布：`dist/` 的内容推到 `gh-pages` 分支，Pages 的源设为 `gh-pages /`。仓库同时保留 `main` 分支的源码与构建脚本，两者互不覆盖。

一条命令搞定（构建 + 强制推 gh-pages）：

```
GH_TOKEN=<有 repo 权限的 token> ./deploy.sh
```

## 性能取舍

- **真实加载进度**：开屏显示星尘、进度条、百分比与当前阶段；资源就绪、星空绘制、渲染检测、花瓣构建、着色器首帧逐一推进，真正画完第一帧才到 100%，再淡出进入生长
- **自适应分辨率**：渲染质量按实测帧成本在 0.6–1.0 之间自动调，初始 0.82
- **关掉 MSAA、关掉 `preserveDrawingBuffer`**：截图时改为同帧高质量重绘再取像素（移动端这两项开销最大）
- **折射用次级缓冲**：id / back 两个 offscreen pass 用主画布 0.56 分辨率
- **星空画布 DPR 上限 1.55**：星云与星尘都是柔光，肉眼几乎无差，CPU 绘制成本降四成
- **兜底更克制**：只有降到最低档仍极端卡顿时才退回 `engine/portable.js`，避免真机被误降级后画面变糊

## 文件分工

```
index.html          页面结构与按钮
style.css           字体、布局、调色面板、手机适配
app.js              配色、交互、镜头控制、开屏生长与绽放时间线、音乐与导出
atmosphere.js       星光、涟漪与倒影
engine/model.js     花瓣、枝叶与生长形变
engine/glass.js     玻璃材质与光照着色器
engine/view.js      WebGL 相机、灯光与渲染
engine/portable.js  无 WebGL 2 或性能不足时的渲染
engine/three.js     已打包的 Three.js
build.mjs           构建脚本（压缩、合并、哈希、改写 HTML）
art/                背景、图标、字体与音乐
offline-single.html 单文件离线版（早期快照，不参与构建）
```

## 配色链接格式

`?look=` 后面是一段紧凑编码：前 18 位是三个颜色的 RGB 十六进制，后面每两位是一档明暗参数。旧版分享出去的 base64 JSON 链接也能识别。

## 许可与致谢

- Three.js 见 `engine/three-LICENSE.txt`
- 字体见 `art/font-LICENSE.txt`
- 项目延续 Stellar Rose 系列（V1 / V2）的视觉与交互设定
