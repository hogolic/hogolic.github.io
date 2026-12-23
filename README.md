# 诚汆黎予·黎睿宸

个人主页，包含折腾记录、图集、环形画廊和自我介绍。静态文件可直接由 GitHub Pages 托管，页面不依赖第三方 CDN。

## 本地查看

在仓库目录运行 `npm run dev`，打开 [本地主页](http://127.0.0.1:4286/)。需要本机有 Python 3。也可以直接打开 `index.html`，这时使用 CSS 转场。自行启动的预览可以用 Ctrl+C 结束。

运行 `npm test` 检查脚本语法、资源路径、封面引用和图集数据。以上两条命令都不需要安装 npm 依赖。

## 更新折腾记录

打开 [works.js](./works.js)，在最上面的 `entries` 数组开头加一条。时间顺序由你排列，第一条显示在最上方。类型和标题可以自己起名。

```js
{
  type: '随笔',
  title: '写下标题',
  text: '写下今天想记住的事。',
},
```

想让整行能点开，就加一行 `link`，填公开的 HTTPS 地址或站内相对路径。可以指向项目、视频、文章或文件。省略 `link` 就是纯文字近况。多行正文用 `\n` 换行。

## 更新图集

- 日常图片放在 `tupian/optimized/`，在 `collection` 里按已有的 `daily` 示例填写文件名（去掉 .jpg）、标题、画面描述、宽和高。
- AI 图片放在 `assets/works/`，按 `artwork` 示例填写文件名（去掉 .webp）、标题、画面描述、风格、宽和高。发布前导出不含提示词与工作流的副本。
- 两类图片都在 `assets/preview/` 放一张同名 WebP 预览。网格和环形画廊共用这些预览，大图按原始宽高比展示。
- 首页六张背景由 `showcase` 控制，对应缩略图在 `assets/strip/`。替换第一张时同步修改 `index.html` 里的封面、预加载和分享图，以及 `style.css` 中首张图的焦点。

## 文件分工

- `index.html` 和 `style.css` 管理页面内容、版式和响应式布局。
- `site.js` 管理切换背景、内容列表、分类、导航和大图查看。
- `motion.js` 管理 WebGL 折射转场、CSS 回退和前景粒子。
- `orbit.js` 和 `orbit.css` 管理环形画廊、拖动与键盘操作。

标题使用 Noto Serif SC 子集，英文签名使用 WindSong。字体授权文件在 `assets/fonts/`，新汉字会自动使用系统字体。
