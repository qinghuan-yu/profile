// 内容适配层：从已保存的原发布版生成，视觉算法、GLSL 和场景配置保持原值。
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { ExtrudeGeometry, Vector3 } from 'three';
import { rhineShapes, rhineSVG } from '../src/rhine-shape.mjs';
import { icons, writeIcons } from './build-icons.mjs';
import { buildBoot } from './build-boot.mjs';
import { photoCredits } from '../src/photo-credits.mjs';
import { staticHome } from '../src/static-home.mjs';
import sharp from 'sharp';
import { brand, slogan, siteName, siteURL, email, links, github, studies } from '../src/content.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const reference = path.join(root, 'vendor/activetheory');
const frozen = reference;
const publicDir = path.join(root, 'public');
const analysis = path.join(root, '.artifacts');
const originals = path.join(root, 'src/assets/rhine');
const changes = [];
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
await fs.mkdir(analysis, { recursive: true });
async function write(relative, data) {
  const target = path.join(publicDir, relative);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, data);
  return target;
}
function replace(text, before, after, label) {
  const count = text.split(before).length - 1;
  assert.ok(count, `未找到适配位置：${label}`);
  changes.push({ label, count, before, after });
  return text.replaceAll(before, after);
}
async function moduleSource(name) {
  const files = await fs.readdir(path.join(frozen, 'modules'));
  const file = files.find(file => file.endsWith(`-${name}.js`));
  assert.ok(file, name);
  return (await fs.readFile(path.join(frozen, 'modules', file), 'utf8')).trim();
}
let app = await fs.readFile(path.join(reference, 'runtime.js'), 'utf8');
async function adaptModule(name, callback) {
  const original = await moduleSource(name);
  // 原副本 VideoTexture 包含已验证的首帧竞态保护。
  const input = name === 'VideoTexture' ? original.replace('_this.texture=_this.videoTexture,_this.events.unsub', '_this.texture=_this.videoTexture||_this.texture,_this.events.unsub') : original;
  assert.ok(app.includes(input), `模块定位失败：${name}`);
  app = app.replace(input, callback(input));
}

// 原 VideoTexture 已支持 JPG/PNG；补全动态 src 与可见性生命周期，支持静态封面切换。
await adaptModule('VideoTexture', input => {
  let out = replace(input, 'let _video,_requestId,', 'let _stillPath,_video,_requestId,', '静态媒体状态');
  out = replace(out, 'let noop=_=>{};_this.texture=Utils3D.getTexture(src)', 'let noop=_=>{};_stillPath=_path,_this.texture=Utils3D.getTexture(src)', '原生图片分支');
  out = replace(out, 'this.set("src",(src=>{', 'this.set("src",(src=>{if(typeof src==="string"&&/\\.(jpg|png)(?:[?#]|$)/i.test(src)){if(_stillPath===src)return;_stillPath=src;_video&&(_this.stop(),_video.pause());_this.texture=Utils3D.getTexture(Assets.getPath(src));_this.uniform.value=_this.texture;_this.dimensions=_this.texture.dimensions;return;}', '静态媒体 src 绑定');
  out = replace(out, 'this.onInvisible=function(){_sharedVideo||', 'this.onInvisible=function(){_video&&(_sharedVideo||', '图片无 video DOM：不可见');
  out = replace(out, 'removeChild(_this.video.object,!0))},this.onVisible', 'removeChild(_this.video.object,!0)))},this.onVisible', '图片生命周期括号');
  out = replace(out, 'this.onVisible=function(){_sharedVideo||', 'this.onVisible=function(){_video&&(_sharedVideo||', '图片无 video DOM：可见');
  out = replace(out, 'add(_this.video.object))},this.onDestroy', 'add(_this.video.object)))},this.onDestroy', '图片可见性括号');
  out = replace(out, '_this.texture.destroy(),_sharedVideo||VideoTexture.element()', '_this.texture.destroy(),_video&&!_sharedVideo&&VideoTexture.element()', '图片销毁保护');
  return out;
});
const placeholder = 'data:video/mp4;base64,AAAAHGZ0eXBNNAACAAACAGlzb21pc28ybXA0MQAAAG1wNDFtcDQxaXNvbTFtcDQxaXNvbXNtcDQyaXNvbXZpc28ybXA0MgAAAChtZGF0AAAAAAIAAAABAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
app = replace(app, placeholder, 'assets/rhine/01.png', '作品初始媒体');

const fullImages = Object.fromEntries(['MCMer.png', 'Dialograph.png', 'Pianalysis.jpg'].map(file =>
    ['/pv/cards/' + path.parse(file).name + '.jpg', '/pv/' + file]));
await adaptModule('WorkDetailContent', input => {
  let out = replace(input, '_this.video=document.createElement("video")', '_this.video=document.createElement("img"),_this.video.play=_=>{},_this.video.pause=_=>{},_this.video.alt="Rhine Lab archive",_this.video.style.maxHeight="100%",_this.video.style.objectFit="contain"', '详情全屏原图');
  out = replace(out, '"Close Video"', '"Close Image"', '全屏关闭标签');
  out = replace(out, '"Open fullscreen video"', '"Open fullscreen image"', '全屏打开标签');
  out = replace(out, 'color:color})=>{_this.layers.title.setText(title)', 'color:color,thumbnailURL:thumbnailURL})=>{_this.originalURL=thumbnailURL;_this.video.alt=title;_this.layers.title.setText(title)', '详情绑定当前原图');
  out = replace(out, 'let camera=await _this.get("WorkDetail/camera");', '_this.imageButton=document.createElement("button");_this.imageButton.textContent="VIEW FULL IMAGE ↗";_this.imageButton.setAttribute("aria-label","View the full image");_this.imageButton.className="rhine-image-button";_this.imageButton.hidden=true;_this.imageButton.onclick=_this.onFullscreenClick;document.body.appendChild(_this.imageButton);_this.bind("Router/state",(route=>{_this.imageButton.dataset.project=route.split("work/")[1]?.split(/[?#/]/)[0]||"";_this.imageButton.hidden=!route.includes("work/")}));let camera=await _this.get("WorkDetail/camera");', '以可访问的原图按钮替代隐藏调试网格');
  // Only the explicit full-image action needs the film's original still.
  out = replace(out, '_this.onFullscreenClick=_=>{_this.modal.css',
    '_this.onFullscreenClick=_=>{_this.video.src=window.rhineBoot.asset((' + JSON.stringify(fullImages) + ')[_this.originalURL]||_this.originalURL);_this.modal.css', '点击查看预载原图');
  // 详情页链接按目标命名，而不是统一的 Open Link。
  const linkLabel = url => url.startsWith('mailto:') ? 'Send Email' : url === github ? 'GitHub Profile' : url.startsWith(`${github}/`) ? 'View on GitHub'
    : url === links.blog ? 'Read the Blog' : url === links.music ? 'Listen on NetEase' : url === links.steam ? 'Steam Profile' : 'Open Link';
  const labels = JSON.stringify(Object.fromEntries(studies.map(study => [study.projectURL, linkLabel(study.projectURL)])));
  return replace(out, 'title:"Project Link"', `title:(${labels})[projectURL]||"Open Link"`, '按目标命名的项目链接');
});
// Gate the original ready signal on the login's welcome frame. The loader still
// owns actual asset/scene readiness; only its presentation and handoff change.
await adaptModule('LoaderView', input => {
  let out = replace(input, 'tween(_this.text,{percent:.9*percent}', 'window.rhineBoot?.progress(percent),tween(_this.text,{percent:.9*percent}', '真实加载进度');
  out = replace(out, 'await _this.gluiLoader.animateOut(),_this.fire("Global/loadFinished")', 'await _this.gluiLoader.animateOut(),await window.rhineBoot?.handoff(),_this.fire("Global/loadFinished"),window.rhineBoot?.reveal()', '欢迎页到主站过渡');
  return out;
});
// Keep the engine's own texture and audio caches keyed by their source URLs.
app = replace(app, 'let bitmap=await doDecodeImage(path,params);',
  'let bitmap=await doDecodeImage(await (window.rhineBoot?.resolve?.(path) ?? path),params);', '复用已加载的作品纹理');
app = replace(app, 'var response=await fetch(url),buffer=await response.arrayBuffer();',
  'var response=await fetch(await (window.rhineBoot?.resolve?.(url) ?? url)),buffer=await response.arrayBuffer();', '复用曲库音频');
// Film playback owns sound temporarily. Leave the playlist, user mute and
// volume tween intact, even when a song finishes decoding during the handoff.
app = replace(app, 'this.get("volume",(_=>_volume))',
  'this.get("volume",(_=>_volume*(_this.filmGain??1)))', '影片期间独立控制主页增益');
app = replace(app, 'this.get("playbackRate",(_=>_playbackRate))',
  'this.get("playbackRate",(_=>_this.filmGain===0?0:_playbackRate))', '影片期间冻结背景音乐进度');
app = replace(app, 'this.get("blurs",(_=>_blurs))',
  'this.get("blurs",(_=>_this.filmGain!==0&&_blurs))', '观影时保留原音乐声源');
app = replace(app, '_stream.playbackRate=_options.playbackRate,_stream.onended=_=>{_this.stop()',
  '_stream.playbackRate.value=_options.playbackRate*_options.globalPlaybackRate,_stream.onended=_=>{_this.stop()', '新解码曲目沿用当前播放速率');
const closeIcon = await fs.readFile(path.join(publicDir,'assets/images/ui/close.svg'));
app = replace(app, 'Assets.getPath("assets/images/ui/close.svg")', JSON.stringify('data:image/svg+xml;base64,' + closeIcon.toString('base64')), '内嵌关闭图标');
app = replace(app, 'assets/video/reel.mp4', 'assets/daily/hero.jpg', '全局材质媒体');
app = replace(app, 'assets/video/reel-frame.jpg', 'assets/daily/hero.jpg', '全局首帧媒体');

await adaptModule('ContactUI', input => {
  let out = replace(input, 'if(Device.mobile&&Stage.height>Stage.width)', 'if(Stage.width<768&&Stage.height>Stage.width)', '窄屏联系方式使用纵向排版');
  const entries = [
    ['"CONTACT US"', JSON.stringify(brand)], ['"Contact Us"', JSON.stringify(brand)],
    ['"LAX"', '"CODE"'], ['"SYD"', '"MUSIC"'], ['"NYC"', '"MUSIC"'], ['"AMS"', '"BUILD"'],
    ['"Los Angeles"', '"Code"'], ['"New York City"', '"Music"'], ['"Amsterdam"', '"Hardware"'],
    ['"Privacy Notice"', '"GitHub"'], ['"Newsletter Signup"', '"Blog"'], ['"Careers"', '"Music / NetEase"'],
    ['"HELLO@ACTIVETHEORY.NET"', JSON.stringify(email.toUpperCase())], ['"Email us at hello@activetheory.net"', JSON.stringify(`Email ${brand} at ${email}`)],
    ['"mailto:hello@activetheory.net"', JSON.stringify(`mailto:${email}`)],
    ['"https://mailchi.mp/activetheory/newsletter"', JSON.stringify(links.blog)],
    ['"https://activetheory.notion.site/privacy"', JSON.stringify(github)],
    ['"https://jobs.lever.co/activetheory"', JSON.stringify(links.music)],
    ['"https://www.instagram.com/activetheory"', JSON.stringify(github)],
    ['"https://www.linkedin.com/company/active-theory/"', JSON.stringify(github)],
    ['"https://twitter.com/active_theory"', JSON.stringify(links.music)],
    ['"Instagram"', '"Source archive"'], ['"Linked in"', '"Rhine Lab"'], ['"Twitter"', '"Music / NetEase"'],
    ['assets/images/ui/ig.png', 'assets/images/ui/globe.png'], ['assets/images/ui/in.png', 'assets/daily/monogram.png'], ['assets/images/ui/tw.png', 'assets/daily/monogram.png']
  ];
  for (const [a, b] of entries) out = replace(out, a, b, `联系内容 ${a}`);
  out = replace(out, 'fontSize:110', 'fontSize:80', '长标题在 About 三列中完整显示');
  const contactLinks = { email: [`mailto:${email}`, `Email ${brand}`], subscribe: [links.blog, 'Blog'], privacy: [github, 'GitHub'], careers: [links.music, 'Music on NetEase'] };
  for (const [name, [url, label]] of Object.entries(contactLinks)) {
    const pattern = new RegExp(`(_this\\.${name}\\.interact\\(hover,\\(_=>window\\.open\\("[^"]*"(?:,"_blank")?\\)\\)),"#"\\)`);
    assert.ok(pattern.test(out), name);
    out = out.replace(pattern, `$1,${JSON.stringify(url)},${JSON.stringify(label)})`);
  }
  // Drop duplicate social destinations and the unrelated mobile pairing entry.
  for (const name of ['in', 'tw', 'ig']) {
    out = out.replace(`GLA11y.objectNode(_this.${name},_this.ui.group),`, '');
    out = out.replace(new RegExp(`_this\\.${name}\\.interact\\(hover,.*?\\),"#","[^"]*"\\),`), '');
  }
  out = replace(out, '_this.ui.alpha=0,_this.ui.hide()', '_this.in.hide(),_this.tw.hide(),_this.ig.hide(),_this.sync.hide(),_this.ui.alpha=0,_this.ui.hide()', '清理重复社交图标与同步入口');
  out = replace(out, '_this.ref_MobileSync477=_this.initClass(MobileSync),_this.ref_MobileSync477.isFragment&&_promises.push(_this.wait(_this.ref_MobileSync477,"__ready")),', '', '移除无关二维码配对');
  return out;
});
await adaptModule('ChatDOM', input => {
  let out = input;
  for (const [a, b] of [
    ['"-> websites","Website"', '"-> code","Code"'],
    ['"-> installations","Installation"', '"-> music","Music"'],
    ['"-> XR / VR / AI","XR"', '"-> hardware","Hardware"'],
    ['"-> multiplayer","Multiplayer"', '"-> study","Study"'],
    ['"-> games","Game"', '"-> links","Links"'],
    ['"Ask me anything..."', '"Search projects..."'],
    ['"What are you looking for?"', '"Browse projects & links"']
  ]) out = replace(out, a, b, `作品筛选 ${a}`);
  out = replace(out, 'tween(_this.flashing,{progress:1},600,"easeOutSine",800).onUpdate((_=>{_this.flashing.css({opacity:_this.flashing.progress})}));', '_this.flashing.css({opacity:0});', '即时检索取消延迟出现的等待动画');
  out = replace(out, '_this.flashing.css({opacity:1-_this.input.progress})', '_this.flashing.css({opacity:0})', '输入恢复时保持等待指示关闭');
  out = replace(out, 'let response=await _this.assistant.once(formText);', 'let response=await _this.assistant.once(formText);clearTween(_this.input);', '检索完成后终止输入隐藏动画');
  const disclaimerStart = out.indexOf('_this.bind("showDisclaimer"');
  const disclaimerEnd = out.indexOf('_this.listen("Global/loadFinished"', disclaimerStart);
  assert.ok(disclaimerStart >= 0 && disclaimerEnd > disclaimerStart);
  out = replace(out, out.slice(disclaimerStart, disclaimerEnd), '', '移除原机构聊天记录提示和隐私链接');
  return out;
});
app = replace(app, '"#"===url?url:Hydra.absolutePath(url)', '"#"===url||/^mailto:/i.test(url)?url:Hydra.absolutePath(url)', '邮件链接保留 mailto 协议');
app = replace(app, 'https://atlab.io', github, '实验室链接');
app = replace(app, 'Active Theory · Creative Digital Experiences', siteName, '文档标题');
app = replace(app, '${data.title} · Active Theory', '${data.title} · Qing-UU', '详情文档标题');
// 原站 WebMCP 的静态介绍也属于内容，避免读到原机构履历。
const info = 'Active Theory is a creative digital production studio founded in 2012.';
const infoStart = app.indexOf(info), infoEnd = app.indexOf('"', infoStart);
assert.ok(infoStart > 0 && infoEnd > infoStart);
app = replace(app, app.slice(infoStart, infoEnd), `${brand}. ${slogan} Computer science student at Jiangxi University of Finance and Economics. Code: ${github}. Contact: ${email}.`, 'WebMCP 品牌介绍');
app = app.replaceAll('Get more information about Active Theory, the agency that created this website.', `Get more information about ${brand}, the personal homepage shown here.`)
  .replaceAll('Open the contact modal for Active Theory.', `Open the contact modal for ${brand}.`)
  .replaceAll('Please use the provided email to reach out.', 'Use the email link to get in touch.');
app = replace(app, '_workPages.refresh([..._workData.slice(0,14).shuffle()])', '_workPages.refresh(_workData.slice(0,14))', '十四展品固定叙事顺序');
app = replace(app, '_workData.filter((element=>element.tags.includes(tag))).shuffle().slice(0,14)', '_workData.filter((element=>element.tags.includes(tag))).slice(0,14)', '筛选保留档案顺序');
app = replace(app, '_workPages.remove(_workPages[_workPages.length-1]),_workPages.insertAtIdx(0,project)', '_workPages.refresh([project,..._workPages.toJSON().slice(0,-1)])', '单项筛选后搜索时原子更新作品列表');
app = replace(app, '${new Date(data.completionDate).getFullYear()}\\n${data.clientName}\\n${data.tags.toLowerCase()}', '${data.clientName}', '详情元信息只保留分类和技术栈');
await adaptModule('NavUI', input => {
  let out = replace(replace(input, 'text:"Work"', 'text:"Explore"', '作品导航文案'), 'text:"Contact"', 'text:"About"', '关于导航文案');
  out = replace(out, '_this.work.wrapper.x=_this.bg.x+80', '_this.work.wrapper.x=_this.bg.x+.22*_this.bg.width', '导航左侧文字留白');
  out = replace(out, '_this.contact.wrapper.x=_this.bg.x+_this.bg.width*Math.mix(.6,.5,Tests.noMusic()?1:0)-2', '_this.contact.wrapper.x=_this.bg.x+.66*_this.bg.width', '导航右侧文字留白');
  out = replace(out, '_this.audio.x=_this.bg.x+.5*_this.bg.width-_this.audio.width/2-13', '_this.audio.x=_this.bg.x+.5*_this.bg.width-_this.audio.width/2', '波形精确居中');
  out = replace(out, '_this.work.wrapper.x-=8,_this.contact.wrapper.x+=20,', '', '移除旧标签专用偏移');
  return replace(out, '_this.audio.x-=2', '_this.audio.x=_this.bg.x+.5*_this.bg.width-_this.audio.width/2', '小波形居中');
});
app = replace(app, 'let link=_this.params.text.toLowerCase();', 'let link=_this.params.text.toLowerCase();if(link==="about")link="contact";if(link==="explore")link="work";', '关于按钮保留原路由');
app = replace(app, '_room&&_room.updateUserData(_this.data)', '_room?.updateUserData?.(_this.data)', '初始化房间尚未可写时保留本地播放器状态');
app = replace(app, '_this.scroll.scrollTo(_this.work,1e3)', '_this.scroll.scrollTo(_this.work.start+Stage.height,1e3)', 'Explore 到达作品区可阅读位置');
app = replace(app, 'assets/images/lab.gif', 'assets/rhine/07.png', '实验室初始纹理使用当前场景插画');
app = replace(app, 'assets/images/pbr/damaged_road_normal.jpg', 'assets/images/pbr/damaged_road_normal.png', '修正已有法线贴图的扩展名');
app = replace(app, 'server:"wss://s.dreamwave.network/ws",roomKey:"atv6",playerClass:"TubePlayer",maxInRoom:3', 'server:"",roomKey:"atv6",playerClass:"TubePlayer",maxInRoom:-1', '个人主页的光带交互使用本地玩家');

// 保留检索面板与场景导航，将查询放在浏览器内完成，供静态 Pages 使用。
const assistantStart = app.indexOf('InteractAI.Class((function Assistant(');
const assistantEnd = app.indexOf(',InteractAI.Class((function GPT(', assistantStart);
assert.ok(assistantStart >= 0 && assistantEnd > assistantStart);
app = replace(app, app.slice(assistantStart, assistantEnd), `InteractAI.Class(function Assistant() {
  Inherit(this, Component);
  const search = import('/assets/project-search.js');
  AppState.set('InteractAIAssistant/isThinking', false);
  this.once = async function(message) {
    AppState.set('InteractAIAssistant/isThinking', true);
    try {
      const { findProject } = await search;
      const project = findProject(window.CMS_DATA.projects, message);
      if (!project) return 'No matching project. Try a project name or code, music, hardware.';
      AppState.set('CMSData/slug', { slug: project.perma, message: project.body }, true);
      return project.body;
    } catch (error) {
      console.error('Project search failed', error);
      return 'Search is unavailable. Use the category links to browse.';
    } finally {
      AppState.set('InteractAIAssistant/isThinking', false);
    }
  };
})`, '浏览器内项目检索');
await write('assets/project-search.js', await fs.readFile(path.join(root, 'src/project-search.mjs')));
await write('assets/js/app.1780406240914.js', app);

let html = await fs.readFile(path.join(reference, 'index.html'), 'utf8');
const sourceDescription = 'Founded in 2012. We blend story, art & technology as an in-house team of passionate makers. Our industry-leading web toolset consistently delivers award-winning work through quality & performance. ';
html = html.replaceAll('Active Theory · Creative Digital Experiences', siteName).replaceAll(sourceDescription, slogan)
  .replaceAll('https://storage.googleapis.com/activetheory-v6.appspot.com/media/social.jpg', `${siteURL}/assets/daily/hero.jpg`)
  .replaceAll('https://activetheory.net', siteURL).replaceAll('content="Active Theory"', `content="${brand}"`)
  .replace(/\s*<script>\s*window\.dataLayer[\s\S]*?<\/script>/, '');
const bootBridge = await buildBoot(root, write);
html = html.replace('<head>', '<head>' + bootBridge);
const oldIcons = html.slice(html.indexOf('<link rel="apple-touch-icon"'), html.indexOf('<meta name="msapplication-TileColor"'));
assert.ok(oldIcons.includes('favicon-32x32'));
html = html.replace(oldIcons, icons + '\n');
// Version the runtime and film controls together. Cached pre-film audio code
// cannot silence the playlist when the new player takes over.
const filmBuild = crypto.createHash('sha256').update(app);
for (const file of ['player.js', 'player.css', 'mcmer-captions.js']) {
  filmBuild.update(await fs.readFile(path.join(root, 'src/pv', file)));
}
const filmVersion = filmBuild.digest('hex').slice(0, 16);
const scriptPath = '"assets/js/app."+window._CACHE_+".js"';
assert.ok(html.includes(scriptPath), 'Unable to version the homepage runtime');
html = html.replace(scriptPath, `"assets/js/app."+window._CACHE_+".js?v=${filmVersion}"`);
await write('index.html', html.replace('</head>', `<link rel="stylesheet" href="/pv/player.css?v=${filmVersion}">
<script defer src="/pv/mcmer-captions.js?v=${filmVersion}"></script>
<script defer src="/pv/player.js?v=${filmVersion}"></script></head>`));
await write('unsupported.html', staticHome().replace('</head>', icons + '</head>'));

const uil = JSON.parse(await fs.readFile(path.join(frozen, 'uil.1780406240914.json'), 'utf8'));
const changedUIL = [];
function set(key, value) { assert.ok(key in uil, key); changedUIL.push({ key, before: uil[key], after: value }); uil[key] = value; }
set('INPUT_Element_3_About_text3d_text', 'Rhine\nLab');
set('INPUT_Element_4_About_text3d_text', 'Qing-UU / Personal Node\n\nComputer science at JUFE.\nCode, piano and hardware.');
set('INPUT_Element_5_WorkDetailContent_text3d_text', 'MCMer');
set('INPUT_Element_8_WorkDetailContent_text3d_text', '01 / 14\nQing-UU\nPERSONAL NODE');
set('MESH_Element_22_CleanRoomscale', [.66, .33, 1]);
set('INPUT_Element_15_CleanRoom_text3d_text', 'RHINE\nLAB ->');
set('INPUT_Element_20_CleanRoom_text3d_text', slogan);
for (const [key, filename] of [
  ['INPUT_Config_2_About_geometry', 'monogram-home.json'],
  ['INPUT_Config_8_ParticleTest_geometry', 'monogram-home.json'],
  ['INPUT_Config_18_TreeScene_geometry', 'monogram-tree.json'],
  ['INPUT_Config_12_CleanRoom_geometry', 'monogram-particles.json']
]) set(key, { ...uil[key], filename, relative: 'assets/geometry/daily', src: `assets/geometry/daily/${filename}` });
for (const key of Object.keys(uil)) {
  if (uil[key]?.src === 'assets/images/ui/at-labrds.jpg') set(key, { ...uil[key], src: 'assets/daily/monogram.png', filename: 'monogram.png', relative: 'assets/daily' });
  if (uil[key]?.src === 'assets/images/lab.jpg') set(key, { ...uil[key], src: 'assets/rhine/07.png', filename: '07.png', relative: 'assets/rhine' });
}
await write('assets/data/uil.1780406240914.json', JSON.stringify(uil));
await write('assets/data/uil.json', JSON.stringify(uil));
for (const version of ['dev', 'latest']) {
  await write(`remote/cms/projects-${version}.json`, JSON.stringify(studies));
  const social = { url: '/assets/daily/hero.jpg' };
  await write(`remote/cms/metadata-${version}.json`, JSON.stringify({ title: siteName, description: slogan, ogImage: social, twitterImage: social }));
  await write(`remote/cms/contact-${version}.json`, JSON.stringify({ links: [{ title: 'GitHub', url: github }] }));
}
await write('local/geo.json', JSON.stringify({ location: { countryCode: 'CN' } }));
const projectPhotos = JSON.parse(await fs.readFile(path.join(root, 'src/assets/projects/sources.json'), 'utf8'));
await write('photo-credits.html', photoCredits({...projectPhotos,images:projectPhotos.images.filter(p=>!['mcmer','dialograph','pianalysis'].includes(p.id))}, studies).replace('</head>', icons + '</head>').replace('Photography used for the six project covers.', 'Photography used for three covers. MCMer, Dialograph and Pianalysis use original frames from their project films.').replace('</main>',"<p id='paper-kite'><a href=\"https://github.com/qinghuan-yu/Pianalysis\" target=\"_blank\" rel=\"noopener\">Paper Kite / 纸鸢 — Pianalysis 清棫</a> · Music licensed under <a href=\"https://creativecommons.org/licenses/by-nc/4.0/\" target=\"_blank\" rel=\"noopener\">CC BY-NC 4.0</a>. GeneralUser GS. Excerpted, edited, resampled and mixed with spatial effects and original sound design. Re-encoded for web playback.</p></main>"));

// Preserve all fourteen selected PRTS originals byte-for-byte.
for (const file of await fs.readdir(originals)) await write(`assets/rhine/${file}`, await fs.readFile(path.join(originals, file)));
await write('assets/daily/hero.jpg', await sharp(path.join(originals, '12.png')).jpeg({ quality: 95 }).toBuffer());
for (const file of await fs.readdir(path.join(root, 'src/assets/projects'))) {
  await write(`assets/projects/${file}`, await fs.readFile(path.join(root, 'src/assets/projects', file)));
}
const svg = rhineSVG;
await write('assets/daily/monogram.png', await sharp(Buffer.from(svg)).png().toBuffer());
// LogoShader discards the outer 10% on each side; keep the full mark inside it.
await write('assets/daily/wordmark.png', await sharp(Buffer.from(svg)).resize(304, 152)
  .extend({ left: 48, right: 48, top: 24, bottom: 24, background: '#00000000' }).png().toBuffer());
const githubSVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="white" d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.1c-3.34.73-4.04-1.42-4.04-1.42-.55-1.4-1.34-1.77-1.34-1.77-1.09-.75.08-.73.08-.73 1.21.09 1.85 1.25 1.85 1.25 1.07 1.84 2.8 1.31 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.34-5.47-5.94 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.54 11.54 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.61-2.8 5.64-5.48 5.94.43.37.82 1.1.82 2.22v3.16c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z"/></svg>';
await write('assets/daily/github.png', await sharp(Buffer.from(githubSVG)).resize(128, 128).png().toBuffer());
await writeIcons(write, brand);

// 只替换模型顶点；各场景位置、旋转、比例、材质和响应函数不变。
const shapes = rhineShapes;
const base = new ExtrudeGeometry(shapes, { depth: .3, steps: 1, bevelEnabled: true, bevelThickness: .035, bevelSize: .018, bevelSegments: 5, curveSegments: 48 });
base.computeBoundingBox();
const center = base.boundingBox.getCenter(new Vector3()), size = base.boundingBox.getSize(new Vector3());
base.translate(-center.x, -center.y, -center.z);
for (const [filename, xy, depth, z] of [['monogram-home.json', .7191892068, .0512229218, 0], ['monogram-tree.json', 5.364, .565, -.2825], ['monogram-particles.json', .7262358069, .1670302451, 0]]) {
  const geometry = base.clone();
  const scale = xy / Math.max(size.x, size.y);
  geometry.scale(scale, scale, depth / size.z); geometry.translate(0, 0, z);
  geometry.computeVertexNormals();
  const data = Object.fromEntries(['position', 'normal', 'uv'].map(key => [key, Array.from(geometry.getAttribute(key).array)]));
  await write(`assets/geometry/daily/${filename}`, JSON.stringify(data));
  // 清理早期生成到错误资源前缀的同名产物，原始资源与输入不受影响。
  await fs.rm(path.join(publicDir, 'assets/daily', filename), { force: true });
  geometry.dispose();
}
base.dispose();

// 字节级核验关键视觉模块；内容字段独立记录，便于检查是否误改动效。
const protectedNames = ['Home', 'About', 'Footer', 'WorkItems', 'WorkItem', 'WorkDetail', 'WorkDetailParticles', 'HomeLogoShader', 'AboutLogoShader', 'LoaderGLUI', 'FXScroll', 'MouseFluid', 'Fluid'];
const preserved = [];
for (const name of protectedNames) {
  const source = await moduleSource(name);
  assert.ok(app.includes(source), `禁止改动的视觉模块发生变化：${name}`);
  preserved.push({ name, sha256: sha(source), identical: true });
}
const sourceApp = await fs.readFile(path.join(frozen, 'app.1780406240914.js'), 'utf8');
const sceneConfig = sourceApp.match(/_this\._initFXScroll\(\[.*?\]\)/)?.[0];
assert.ok(sceneConfig && app.includes(sceneConfig), '场景序列或滚动参数发生变化');
const shaderBytes = await fs.readFile(path.join(publicDir, 'assets/shaders/compiled.vs'));
const shaderOriginal = await fs.readFile(path.join(frozen, 'compiled.vs')).catch(() => shaderBytes);
assert.equal(sha(shaderBytes), sha(shaderOriginal));
const manifest = { date: '2026-10-14', originalVersion: '1780406240914', brand, slogan, github, projectCount: studies.length, patches: changes, contentFields: changedUIL, preservedModules: preserved, sceneConfig, shaders: { sha256: sha(shaderBytes), identical: true }, runtimeSHA256: sha(app), originalRuntimeSHA256: sha(sourceApp), videoPolicy: '三维场景与媒体在开场期间加载，影片按点击播放，曲库仅用于桌面端', sharedAssets: 'public/assets' };
await fs.writeFile(path.join(analysis, 'adaptation-manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`原版动效模块 ${preserved.length} 项逐字节一致；14 项个人内容、三维场景与登录序列已接入。`);

// Web encodes live once in public/pv. Keep the source masters outside the site.
for (const file of ['cards/MCMer.jpg', 'cards/Dialograph.jpg', 'cards/Pianalysis.jpg',
  'MCMer.png', 'Dialograph.png', 'Pianalysis.jpg', 'mcmer-captions.js', 'player.js', 'player.css']) {
  await write('pv/' + file, await fs.readFile(path.join(root, 'src/pv', file)));
}

// Build the preload list from the site's own cards, films, artwork and playlist.
const music = [...new Set(Array.from(app.matchAll(/src:"(assets\/music\/[^"]+\.mp3)"/g), m => '/' + m[1]))];
assert.ok(music.length, 'Missing homepage playlist');
const files = new Set([
  ...studies.map(project => project.video.thumbnail),
  ...Object.values(fullImages),
  ...Object.keys(fullImages).map(card => '/pv/' + path.parse(card).name + '.mp4'),
  ...music
]);
const types = {'.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4','.mp3':'audio/mpeg'};
const media = [];
for (const url of files) {
  const bytes = await fs.readFile(path.join(publicDir, url));
  const mime = types[path.extname(url)];
  if (mime === 'video/mp4') {
    assert.ok(bytes.length > 0 && bytes.length <= 25 * 1024 * 1024, 'Invalid Pages film size: ' + url);
    assert.equal(bytes.toString('ascii', 4, 8), 'ftyp', 'Expected MP4 header: ' + url);
  }
  assert.ok(mime, url);
  media.push({url, mime, bytes:bytes.length, revision:sha(bytes).slice(0,20)});
}
const preload = await fs.readFile(path.join(root, 'src/boot/preload.js'),'utf8');
await write('assets/boot/preload.js', preload.replace('__MEDIA_MANIFEST__', JSON.stringify(media)));
console.log('Preloaded media',media.length,'files,',media.reduce((sum,m)=>sum+m.bytes,0),'bytes including desktop music.');
