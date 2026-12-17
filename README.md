# Qing-UU // Rhine Lab 个人主页

**当前版本：Rhine Lab 三维交互版 · 维护分支：`main` · 正式网站：[info.reliarc.com](https://info.reliarc.com)**

基于 [rhine-lab-art](https://github.com/reverieach/rhine-lab-art) 的个人主页版本。保留 Rhine Lab 字样、登录开场、六个三维场景、折射材质和粒子交互，填入 Qing-UU 的资料。前三个项目使用各自宣传片中的画面，接下来三个项目使用 Wikimedia Commons 的摄影作品，其余内容使用原场景插画。

## 内容

前六项为 MCMer、Dialograph、Pianalysis、Decision Arena、旋律标注工具、ESP32 GIF Player。其后为个人简介、教育经历、音乐、博客、GitHub、Steam 和邮件联系。

页面沿用英文排版。资料来自原个人主页和公开 GitHub 项目。开场后可以滚动或点击底部的 SCROLL 箭头进入下一幕。

## 项目影片与加载

MCMer《一条约束》V2、Dialograph《暂停之后 Ⅱ》和 Pianalysis《纸鸢》均可在详情页点击整张封面或 **Play Film** 播放。画面从当前封面展开，保留影片原始比例。点击左上方返回、按 Esc 或播放结束都会回到原项目。**View Full Image** 仍可打开高清剧照。

播放和暂停期间，主页音乐停在原处。退片时按原有静音设置淡入同一首歌。浏览器切到后台会暂停影片，回来后手动继续。桌面按 K 播放或暂停，M 控制影片静音，F 切换全屏。MCMer 可用 CC 或 C 依次切换英文、中文和关闭字幕。触摸屏轻点影片显示或隐藏控件。《纸鸢》的音乐署名见影片内 Music Credits 链接。

可用支持 H.264 和 AAC 的本机 Chrome 单独检查影片。在预览服务启动后，PowerShell 中设置 `$env:PLAYWRIGHT_CHANNEL='chrome'` 和 `$env:PREVIEW_URL='http://localhost:4199'`（替换为实际预览地址），再执行 `node scripts/verify-films.mjs`。

主脚本和播放器脚本、样式、字幕共用内容版本号，确保浏览器同步更新播放界面与音乐控制。视频保留独立的媒体缓存。

三维主页在开场期间载入六个场景、十四张卡片图、三张高清剧照和三支影片。桌面端同时加载八首背景音乐。三支影片合计约 61.8 MB，即使访客没有播放也会在冷启动时下载。浏览器可按资源内容版本复用媒体缓存。单项媒体下载失败后会重试，仍失败则保留原链接。

网页播放文件直接存放在 `public/pv/`，每个 MP4 须小于 25 MiB。构建脚本从站内文件生成资源清单与版本标识，无需访问其他项目目录。原始母版和选图对照页独立保存。

## 本地运行

Windows 下可双击本文件夹内的 `启动.cmd`。源码、依赖与运行素材均位于本文件夹内。

需要 Node.js 24 或更新版本。

```sh
npm ci
npm run build
npm run dev
```

打开 http://localhost:4199/ 。修改源码后重新构建并刷新。项目搜索直接在浏览器内完成，支持中文关键词和英文项目名。深链接可直接打开项目详情。WebGL 检测未通过的设备会进入简洁版作品列表。

## Cloudflare Pages

生产站点为 [info.reliarc.com](https://info.reliarc.com)，对应 Pages 项目 `profile-git` 和 GitHub 仓库 `qinghuan-yu/profile` 的 `main` 分支。Pages 默认域名为 [profile-git-brh.pages.dev](https://profile-git-brh.pages.dev)。后续正式更新提交到 `main`，由 Git 集成自动构建部署。

构建命令为 `npm run build:cloudflare`，输出目录为 `out`，Node.js 版本为 24。构建时对超过 Pages 单文件上限的模型做 gzip 传输压缩，并核验解压后字节一致。Pages 函数仅处理该模型路径，使用手动编码流式返回压缩资源。搜索、详情、图片查看和光带交互运行在浏览器内。

## 编辑

- `src/content.mjs`：名称、个人链接、十四项内容与插画来源。
- `scripts/build.mjs`：文字、导航、联系方式及 CMS 数据的适配。
- `scripts/build-boot.mjs`：开场名称的适配，保留上游动画代码。
- `src/boot/entry.js`、`boot.css` 和 `preload.js` 管理开场进度、滚动提示和媒体缓存。
- `src/pv/` 提供项目卡片、高清剧照、播放器和字幕。
- `scripts/build-icons.mjs` 生成标签页图标及不同尺寸的应用图标。
- `src/project-search.mjs`：浏览器和本地服务共用的项目检索规则。
- `src/static-home.mjs`：低配置设备的作品与链接入口。
- `scripts/build-cloudflare.mjs`：Pages 发布目录和传输压缩配置。

启动服务后，`npm run check` 检查原动效模块、原版参数、插画哈希、深链接和本地搜索。`npm test` 为上游完整浏览器检查。

## 来源

前三张项目封面取自各自影片，影片与音乐署名见 [第三方来源](THIRD_PARTY_NOTICES.md)。其后三张项目封面来自 Wikimedia Commons，使用公共领域、CC0 或 Creative Commons 许可。作者、许可、原图指纹及裁切记录保存在 `src/assets/projects/sources.json`，页面右下角的 Photo Credits 可查看署名。仓库内的摄影封面位于 `src/assets/projects/`。其余插画用于场景视觉，来源保存在 `src/assets/rhine/sources.json` 及各条目的 `artworkSource`。详情页链接按目标命名（View on GitHub、Send Email 等）；“View Full Image” 全屏查看当前图片。原始视觉说明见 [模板说明](docs/template-guide.md)，许可证及资源归属见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 分支说明

| 分支 | 内容 | 状态 |
| --- | --- | --- |
| [main](https://github.com/qinghuan-yu/profile/tree/main) | Rhine Lab 三维个人主页 | 正式维护；Cloudflare Pages 生产分支 |
| [codex/homepage-migration](https://github.com/qinghuan-yu/profile/tree/codex/homepage-migration) | Vite 交互图录作品集 | 历史归档；不再更新功能 |
| [codex/homepage-before-20261031](https://github.com/qinghuan-yu/profile/tree/codex/homepage-before-20261031) | Next.js 科幻 HUD 主页 | 历史归档；不再更新功能 |
| [codex/rhine-homepage](https://github.com/qinghuan-yu/profile/tree/codex/rhine-homepage) | Rhine 版转入 main 前的版本 | 历史归档；后续维护转到 main |

## 版本整理

2026-11-14 将 Rhine 版纳入 `main`，Cloudflare Pages 的生产分支同步改为 `main`。合并提交保留原 `main` 与 Rhine 分支的历史；旧 `main` 的最后版本 `5507c28667d550329ce10a407c92948d9ece2e0c` 已保存在图录归档分支的提交历史中。各归档分支保留独立实现，不再用于正式站维护。
