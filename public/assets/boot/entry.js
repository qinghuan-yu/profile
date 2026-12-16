import { prepareMedia } from './preload.js';
import { BootSequence } from './boot.js';
import { logo, brandHeading } from './brand.js';
const overlay = document.createElement('section');
overlay.id = 'rhine-boot';
overlay.setAttribute('aria-label', 'Rhine Lab / Qing-UU personal homepage loading');
overlay.innerHTML = `<div id="rhine-stage" data-mode="boot">
<div id="boot-background" class="boot-background"><svg viewBox="0 0 1920 1080" preserveAspectRatio="none"><g fill="none" stroke="#fff" stroke-width="3"><path d="M-210 705C-45 705 182 704 247 567C337 377 99 306 4 435S27 680 169 631C309 584 227 314 279 111S568-113 568-113"/><circle cx="1450" cy="648" r="346"/><circle cx="1450" cy="648" r="348"/></g></svg><div class="boot-white"></div></div>
<header class="brand">${brandHeading}</header><section class="boot">
<div class="access-text"></div><div class="boot-logo">${logo}</div><div class="auth-status"><span>▪</span><span id="auth-message"></span><i></i></div>
<div class="scan"><svg viewBox="0 0 1920 1080"><g fill="none" stroke="#080a08" stroke-width="2" stroke-linecap="round"><path/><path stroke="#fff"/><path/><path/><path/><path/><circle class="orbit-dot" r="8" fill="#ed821b" stroke="none"/><circle class="orbit-dot" r="8" fill="#ed821b" stroke="none"/><circle class="scan-core" cx="960" cy="540" r="5" fill="#080a08" stroke="none"/></g></svg><span></span></div>
<div class="welcome"><div class="welcome-panel"></div><div class="welcome-heading"></div><div class="welcome-company"><strong>RHINE LAB.LLC.</strong><strong class="welcome-highlight" aria-hidden="true">RHINE LAB.LLC.</strong></div><div class="welcome-database"></div><div class="welcome-logo">${logo}</div></div></section>
<div class="powered">POWERED BY <b>RHINE LAB</b><i></i></div></div>
<div class="load-status"><span role="status">LOADING RHINE LAB</span><button disabled>PREPARING SCENE</button></div>`;
document.body.append(overlay);
const identity = document.createElement('div');
identity.id = 'qing-identity';
identity.innerHTML = '<strong>Qing-UU</strong><span>Rhine Lab / Personal Node</span>';
document.body.append(identity);
const credits = document.createElement('a');
credits.id = 'photo-credits';
credits.href = '/photo-credits.html';
credits.target = '_blank';
credits.rel = 'noopener';
credits.textContent = 'Photo Credits';
document.body.append(credits);
const stage = overlay.querySelector('#rhine-stage');
const sequence = new BootSequence(stage);
const status = overlay.querySelector('[role="status"]');
const button = overlay.querySelector('button');
function resize() {
  const portrait = innerWidth / innerHeight < .8;
  const width = portrait ? 900 : 1920;
  const scale = portrait ? innerWidth / 900 : Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.classList.toggle('portrait', portrait);
  stage.style.width = width + 'px';
  stage.style.height = (portrait ? innerHeight / scale : 1080) + 'px';
  stage.style.transform = `translate(-50%,-50%) scale(${scale})`;
}
resize(); addEventListener('resize', resize);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const begin = performance.now();
let skip = reduced, settled = 0, released = false, held = 0;
button.addEventListener('click', () => { skip = true; });
function tick(now) {
  const engine = window.rhineBoot;
  if (!engine.media && window.Tests?.noMusic && window.Device) {
    prepareMedia(engine, !window.Tests.noMusic());
  }
  const media = engine.media;
  const scenesReady = !!window.AppState?.get('FXScroll/initialized');
  const ready = engine.loaded && scenesReady && media?.ready;
  // Keep the processing screen until the scene and media are actually ready.
  const elapsed = (now - begin) / 1000 + 1.76;
  if (!ready) held = Math.max(held, elapsed - 13.72);
  const time = skip ? (ready ? 20.9 : 13.72) : Math.min(20.9, elapsed - held);
  sequence.update(time);
  const portion = media ? media.loaded / media.total : 0;
  const percent = Math.min(99, Math.floor(35 * engine.percent + 65 * portion));
  const phase = engine.loaded && scenesReady ? 'LOADING MEDIA' : 'LOADING SCENE';
  const message = ready
    ? (media.failed.length ? 'RHINE LAB / MEDIA FALLBACK' : 'RHINE LAB / QING-UU')
    : phase + ' / ' + String(percent).padStart(2, '0') + '%';
  if (status.textContent !== message) {
    status.textContent = message;
    button.disabled = !ready;
    button.textContent = ready ? 'ENTER RHINE LAB ↗' : engine.loaded ? 'PREPARING MEDIA' : 'PREPARING SCENE';
  }
  if (time === 20.9 && ready) {
    settled ||= now;
    if (now - settled > 850 && !released) {
      released = true;
      installScrollCue();
      engine.release();
      removeEventListener('resize', resize);
      return;
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// The scene owns the scroll container. Put the button inside it so wheel and touch
// gestures still work over the cue. The native text fades too late on short screens.
function installScrollCue() {
  const state = window.AppState;
  const scene = state?.get('ViewController/scroll');
  const pane = scene?.renderManager?.controller?.object?.div;
  const home = scene?.views?.find(view => view.fragName === 'Home');
  const next = scene?.views?.find(view => view.fragName === 'About');
  if (!pane || !home || !next) return;
  const oldHint = home.layers?.scroll;
  if (oldHint) oldHint.out = true;
  if (location.pathname !== '/' || pane.scrollTop > 24) return;

  const cue = document.createElement('button');
  cue.type = 'button';
  cue.id = 'rhine-scroll-cue';
  cue.inert = true;
  cue.setAttribute('aria-label', 'Scroll down');
  cue.innerHTML = `SCROLL<svg viewBox="0 0 51 24" aria-hidden="true" class="cue-direction">
    <path d="M0 1h10l20 18-5 5zM30 10l10-9h11L35 15z"/>
  </svg>`;
  pane.append(cue);
  let done = false;
  const watch = [];
  function dismiss() {
    if (done) return;
    done = true;
    cue.inert = true;
    cue.classList.remove('is-ready');
    pane.removeEventListener('scroll', update);
    queueMicrotask(() => watch.forEach(binding => binding.destroy()));
    setTimeout(() => cue.remove(), 200);
  }
  function update() {
    if (done) return;
    const route = state.get('Router/state');
    if (pane.scrollTop > 24 || (route && route !== 'home')) return dismiss();
    const show = state.get('ViewController/visibleV') > .85 && !state.get('ViewController/contact');
    if (show === cue.inert) {
      cue.inert = !show;
      cue.classList.toggle('is-ready', show);
    }
  }
  cue.addEventListener('click', () => {
    dismiss();
    scene.scrollTo(next.start + (next.end - next.start) * .4, reduced ? 0 : 1000);
  });
  pane.addEventListener('scroll', update, { passive: true });
  for (const key of ['Router/state', 'ViewController/contact', 'ViewController/visibleV']) {
    watch.push(state.bind(key, update));
  }
  update();
}
