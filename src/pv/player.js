(() => {
  const films = {
    mcmer: ['MCMer', 'One Constraint II', '01:28'],
    dialograph: ['Dialograph', 'After the Pause II', '01:17'],
    pianalysis: ['Pianalysis', 'Paper Kite', '00:57']
  };
  const watch = document.createElement('button');
  watch.type = 'button';
  // Keep the same click from also selecting a different 3D card behind the cover.
  watch.className = 'pv-watch prevent_interaction3d';
  watch.hidden = true;
  watch.innerHTML = '<span>PLAY FILM <time></time></span>';
  document.body.append(watch);
  let trigger, key, current, layoutFrame, fadeFrame;
  const work = () => window.AppState?.get('ViewController/scroll')?.views.find(v => v.fragName === 'Work');

  // The WebGL plane moves with the detail camera, including on portrait screens.
  function cover() {
    const detail = work()?.detail;
    const mesh = detail?.content?.layers?.video, camera = detail?.nuke?.camera;
    if (!mesh || !camera) return null;
    const points = [];
    for (const x of [-.5, .5]) for (const y of [-.5, .5]) {
      const p = mesh.localToWorld(mesh.position.clone().set(x, y, 0)).project(camera);
      points.push([(1 + p.x) * innerWidth / 2, (1 - p.y) * innerHeight / 2]);
    }
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const left = Math.min(...xs), top = Math.min(...ys);
    return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
  }

  function layout() {
    cancelAnimationFrame(layoutFrame);
    if (!films[key] || current || trigger.hidden) return;
    const box = cover();
    if (!box || work().uniforms.uTransition.value < .999) {
      layoutFrame = requestAnimationFrame(layout);
      return;
    }
    for (const [property, value] of Object.entries(box)) watch.style[property] = value + 'px';
    watch.hidden = false;
  }

  function sync() {
    const next = trigger.hidden || AppState.get('ViewController/contact') ? '' : trigger.dataset.project;
    if (key === next) return;
    key = next;
    if (current) current.close(true);
    watch.hidden = true;
    if (!films[key]) return;
    const [title, film, duration] = films[key];
    watch.querySelector('time').textContent = duration;
    watch.setAttribute('aria-label', 'Play film: ' + title + ' / ' + film + ', ' + duration);
    layout();
  }

  // WorkDetail creates its accessible still-image button when the scene mounts.
  const mount = new MutationObserver(() => {
    trigger = document.querySelector('.rhine-image-button');
    if (!trigger) return;
    mount.disconnect();
    new MutationObserver(sync).observe(trigger, { attributes: true, attributeFilter: ['hidden', 'data-project'] });
    AppState.bind('ViewController/contact', sync);
    sync();
  });
  mount.observe(document.body, { childList: true });
  window.addEventListener('resize', () => {
    cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(layout);
  });

  // Keep audio settings and source identity untouched. A paused film still
  // owns the soundtrack. Start the site's fade only after the film is silent.
  function mix(gain) {
    const audio = window.GlobalAudio3D;
    if (!audio || window.Tests.noMusic()) return;
    audio.filmGain = gain;
    audio.events.fire(window.Events.UPDATE, {});
  }
  function restoreMusic() {
    cancelAnimationFrame(fadeFrame);
    if (current || document.hidden || window.GlobalAudio3D?.filmGain !== 0) return;
    const start = performance.now();
    function fade(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 360));
      mix(t * (2 - t));
      if (t < 1) fadeFrame = requestAnimationFrame(fade);
    }
    fadeFrame = requestAnimationFrame(fade);
  }

  const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
  const back = icon('M21 12H3m7-7-7 7 7 7');
  const play = icon('M6 4L19 12 6 20Z');
  const pause = icon('M8 5V19M16 5V19');
  const sound = icon('M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19');
  const mute = icon('M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15');
  const expand = icon('M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14');
  const shrink = icon('M4 10H10V4M14 4V10H20M20 14H14V20M10 20V14H4');
  const clock = seconds => [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map(n => String(n).padStart(2, '0')).join(':');

  function start() {
    if (!films[key] || current || watch.hidden) return;
    const [title, film, duration] = films[key];
    watch.querySelector('time').textContent = duration;
    const screen = document.createElement('section');
    screen.className = 'pv-film prevent_interactionScroll prevent_interaction3d';
    screen.setAttribute('aria-label', title + ' / ' + film);
    screen.innerHTML = `
      <div class="pv-matte"></div>
      <div class="pv-frame"><video playsinline></video><img alt=""></div>
      <header>
        <button type="button" class="pv-back" aria-label="Back to ${title}">${back}${title}</button>
        <span>${film}</span>
        ${key === 'pianalysis' ? '<a href="/photo-credits.html#paper-kite" target="_blank" rel="noopener">MUSIC CREDITS ↗</a>' : ''}
      </header>
      <div class="pv-bar" role="group" aria-label="Playback controls">
        <button type="button" class="pv-toggle" aria-label="Play">${play}</button>
        <time>00:00</time>
        <input class="pv-seek" type="range" aria-label="Seek" min="0" max="1" value="0" step="0.1">
        <time class="pv-total">${duration}</time>
        <button type="button" class="pv-cc" aria-label="Subtitles: Off" hidden>CC</button>
        <button type="button" class="pv-sound" aria-label="Mute">${sound}</button>
        <input class="pv-volume" type="range" aria-label="Volume" min="0" max="1" step="0.05" value="1">
        <button type="button" class="pv-full" aria-label="Full screen">${expand}</button>
      </div>
      <span class="pv-status" role="status"></span>`;
    const $ = selector => screen.querySelector(selector);
    const video = $('video'), frame = $('.pv-frame'), poster = $('img');
    const toggle = $('.pv-toggle'), cc = $('.pv-cc'), audio = $('.pv-sound'), full = $('.pv-full');
    const seek = $('.pv-seek'), volume = $('.pv-volume'), status = $('.pv-status');
    const scroll = window.Scroll.getUnlimited(), scrolling = scroll.enabled;
    const held = [...document.body.children].filter(el => el instanceof HTMLElement && !el.inert);
    const events = new AbortController();
    const listen = (el, type, handler, capture = false) =>
      el.addEventListener(type, handler, { signal: events.signal, capture });
    let closing = false, idleTimer, exitTimer, dragging = false;
    const session = current = { close, video };
    const originallyMuted = !Tests.noMusic() && (GlobalAudio3D.initialized ? GlobalAudio3D.muted : Storage.get('muted') === true);
    cancelAnimationFrame(fadeFrame);
    mix(0);
    scroll.reset();
    scroll.enabled = false;
    for (const el of held) el.inert = true;
    document.body.append(screen);
    watch.hidden = true;

    // One surface: match the original still, project it to the viewport, and
    // remove the corner cuts only as it becomes the uncropped 16:9 film.
    function place() {
      const rect = cover() || watch.getBoundingClientRect();
      const w = frame.offsetWidth, h = frame.offsetHeight;
      if (!w || !h || !rect.width) return;
      const dx = rect.left + rect.width / 2 - innerWidth / 2;
      const dy = rect.top + rect.height / 2 - innerHeight / 2;
      frame.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + rect.width / w + ',' + rect.height / h + ')';
    }
    function dispose() {
      if (current !== session) return;
      clearTimeout(exitTimer);
      events.abort();
      video.pause();
      window.setMCMerTracks(video, false);
      video.removeAttribute('src');
      video.load();
      screen.remove();
      for (const el of held) el.inert = false;
      scroll.blockUntilNewScroll();
      scroll.enabled = scrolling;
      current = null;
      restoreMusic();
      layout();
      if (!watch.hidden) watch.focus({ preventScroll: true });
    }
    function close(immediate = false) {
      if (current !== session) return;
      if (closing) { if (immediate) dispose(); return; }
      closing = true;
      clearTimeout(idleTimer);
      video.pause();
      if (document.fullscreenElement === screen) document.exitFullscreen().catch(() => {});
      if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen?.();
      if (immediate || document.hidden) return dispose();
      screen.classList.remove('pv-open', 'pv-playing');
      place();
      exitTimer = setTimeout(dispose, matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : 460);
    }

    function reveal() {
      screen.classList.remove('pv-idle');
      clearTimeout(idleTimer);
      if (!video.paused && !dragging) idleTimer = setTimeout(() => {
        if (!screen.querySelector('button:focus-visible, a:focus-visible, input:focus-visible')) screen.classList.add('pv-idle');
      }, 2400);
    }
    function playFilm() {
      if (closing) return;
      status.textContent = '';
      video.play().catch(error => {
        if (closing || error.name === 'AbortError') return;
        status.textContent = video.error ? 'FILM UNAVAILABLE' : 'PRESS PLAY TO START';
        reveal();
      });
    }
    function togglePlay() { if (video.paused) playFilm(); else video.pause(); }
    function updateTime() {
      const t = video.currentTime;
      $('time').textContent = clock(t);
      if (!(video.duration > 0)) return;
      seek.max = video.duration;
      seek.value = t;
      seek.setAttribute('aria-valuetext', clock(t) + ' of ' + clock(video.duration));
      seek.style.setProperty('--fill', (100 * t / video.duration) + '%');
    }
    function updateSound() {
      const quiet = video.muted || !video.volume;
      audio.innerHTML = quiet ? mute : sound;
      audio.setAttribute('aria-label', quiet ? 'Unmute' : 'Mute');
      volume.value = quiet ? 0 : video.volume;
      volume.style.setProperty('--fill', (volume.value * 100) + '%');
    }
    function toggleSound() {
      video.muted = !video.muted && video.volume > 0;
      if (!video.volume) video.volume = 1;
    }
    function captions() {
      const tracks = [...video.textTracks];
      const index = tracks.findIndex(t => t.mode === 'showing');
      cc.textContent = ['CC', 'EN', '中'][index + 1];
      cc.setAttribute('aria-label', 'Subtitles: ' + (tracks[index]?.label || 'Off') + '. Change subtitles');
      cc.classList.toggle('active', index >= 0);
    }
    function cycleCaptions() {
      const tracks = [...video.textTracks];
      const next = tracks.findIndex(t => t.mode === 'showing') + 1;
      tracks.forEach((t, i) => { t.mode = i === next ? 'showing' : 'disabled'; });
      captions();
    }
    function fullscreen() {
      if (document.fullscreenElement === screen) document.exitFullscreen().catch(() => {});
      else if (document.fullscreenEnabled) screen.requestFullscreen().catch(() => { status.textContent = 'FULL SCREEN UNAVAILABLE'; });
      else video.webkitEnterFullscreen?.();
    }
    listen($('.pv-back'), 'click', () => close());
    listen(toggle, 'click', togglePlay);
    listen(audio, 'click', toggleSound);
    listen(volume, 'input', () => { video.volume = +volume.value; video.muted = !video.volume; });
    listen(seek, 'input', () => { if (video.duration) video.currentTime = +seek.value; });
    listen(cc, 'click', cycleCaptions);
    listen(full, 'click', fullscreen);
    listen(document, 'fullscreenchange', () => {
      full.innerHTML = document.fullscreenElement ? shrink : expand;
      full.setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Full screen');
    });
    full.hidden = !document.fullscreenEnabled && !video.webkitEnterFullscreen;
    listen(video, 'volumechange', updateSound);
    listen(video, 'timeupdate', updateTime);
    listen(video, 'loadedmetadata', updateTime);
    listen(video, 'loadeddata', () => { if (!closing) screen.classList.add('pv-playing'); });
    listen(video, 'playing', () => {
      status.textContent = '';
      toggle.innerHTML = pause;
      toggle.setAttribute('aria-label', 'Pause');
      reveal();
    });
    listen(video, 'pause', () => {
      toggle.innerHTML = play;
      toggle.setAttribute('aria-label', 'Play');
      reveal();
    });
    listen(video, 'ended', () => close());
    listen(video, 'error', () => {
      if (closing) return;
      close();
      watch.querySelector('time').textContent = 'UNAVAILABLE';
    });
    listen(screen, 'click', e => {
      if (!e.target.closest('video, .pv-matte, .pv-frame')) return;
      if (e.pointerType === 'touch' && !video.paused) {
        if (screen.classList.contains('pv-idle')) reveal();
        else screen.classList.add('pv-idle');
      } else togglePlay();
    });
    listen(screen, 'pointermove', e => { if (e.pointerType !== 'touch') reveal(); });
    listen(screen, 'pointerdown', e => { if (e.target.closest('input, button, a')) { dragging = true; reveal(); } });
    for (const type of ['pointerup', 'pointercancel']) listen(window, type, () => {
      if (dragging) { dragging = false; reveal(); }
    });
    listen(screen, 'focusin', reveal);
    listen(window, 'keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      e.stopImmediatePropagation();
      reveal();
      if (closing || e.key === 'Tab') return;
      if (e.key === 'Escape' && !document.fullscreenElement) close();
      else if (e.key === ' ' && !e.target.closest('button, a')) togglePlay();
      else if (e.key.toLowerCase() === 'k') togglePlay();
      else if (e.key.toLowerCase() === 'm') toggleSound();
      else if (e.key.toLowerCase() === 'f') fullscreen();
      else if (e.key.toLowerCase() === 'c' && !cc.hidden) cycleCaptions();
      else if (e.key.startsWith('Arrow') && !e.target.matches('input') && video.duration) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
          video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + (e.key === 'ArrowLeft' ? -5 : 5)));
      } else return;
      e.preventDefault();
    }, true);
    listen(window, 'keyup', e => e.stopImmediatePropagation(), true);
    listen(window, 'wheel', e => { if (!e.ctrlKey) e.stopImmediatePropagation(); }, true);

    video.setAttribute('aria-label', film);
    video.disablePictureInPicture = true;
    video.muted = originallyMuted;
    updateSound();
    cc.hidden = key !== 'mcmer';
    if (!cc.hidden) {
      window.setMCMerTracks(video, true);
      // Leave the controls clear without taking native subtitle rendering away
      // from the browser (including on the native iOS full-screen player).
      function placeCaptions() {
        const h = frame.offsetHeight;
        const margin = Math.max(0, (innerHeight - h) / 2);
        const reserve = innerWidth < innerHeight ? .05 : Math.max(.055, (Math.max(14, innerHeight * .026) + 61 - margin) / h);
        for (const track of video.textTracks) {
          for (const cue of track.cues || []) {
            cue.snapToLines = false;
            // Percentage lines locate the top edge of each cue in Chromium.
            cue.lineAlign = 'start';
            const lineHeight = Math.max(14, Math.min(38, .017 * innerWidth)) * 1.55;
            const lines = cue.text.split('\n').length;
            cue.line = Math.max(36, Math.floor(100 * (1 - reserve - lines * lineHeight / h)));
          }
        }
      }
      for (const track of video.querySelectorAll('track')) listen(track, 'load', placeCaptions);
      listen(window, 'resize', placeCaptions);
      listen(video.textTracks, 'change', () => { captions(); placeCaptions(); });
    }
    poster.src = rhineBoot.asset('/pv/cards/' + title + '.jpg');
    video.src = rhineBoot.asset('/pv/' + title + '.mp4');
    place();
    screen.tabIndex = -1;
    screen.focus({ preventScroll: true });
    screen.getBoundingClientRect();
    screen.classList.add('pv-ready', 'pv-open');
    frame.style.transform = '';
    playFilm();
  }
  watch.addEventListener('click', start);
  window.addEventListener('pagehide', () => current?.close(true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) current?.video.pause();
    else if (!current) restoreMusic();
  });
})();
