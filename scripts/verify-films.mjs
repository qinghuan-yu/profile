// Run with a browser that supports H.264/AAC. Stock CI Chromium may lack these codecs.
import { chromium, devices } from './browser.mjs';
import assert from 'node:assert/strict';

const base = process.env.PREVIEW_URL || 'http://localhost:4199';
const browser = await chromium.launch({ headless: true });

async function verify(slug, duration, mobile = false, muted = false) {
  const context = await browser.newContext({
    ...(mobile ? devices['Pixel 7'] : {}),
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 850 },
    deviceScaleFactor: 1,
    reducedMotion: muted ? 'reduce' : 'no-preference'
  });
  const page = await context.newPage();
  const errors = [], films = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.url().endsWith('.mp4')) films.push(request.url()); });
  const launch = page.locator('.pv-watch');
  const video = page.locator('.pv-film video');
  try {
    await page.goto(base + '/work/' + slug, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.rhineBoot?.media?.ready, null, { timeout: 90000 });
    await page.evaluate(() => document.querySelector('#rhine-boot button')?.click());
    await page.waitForFunction(() => !document.querySelector('#rhine-boot'), null, { timeout: 60000 });
    await launch.waitFor({ state: 'visible' });
    assert.equal(films.length, 3);
    if (!mobile) {
      await page.mouse.click(95, 255);
      await page.waitForFunction(() => Object.values(SFXController.instance().activeSounds).flat().some(s => s.context.stream?.playbackRate.value));
      await page.waitForTimeout(2100);
      if (muted) {
        await page.locator('a[aria-label="Toggle Audio"]').focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => GlobalAudio3D.muted);
      }
      await page.evaluate(() => {
        window.testSource = Object.values(SFXController.instance().activeSounds).flat()[0].context.stream;
      });
    }
    async function checkMusic(held) {
      if (mobile) return;
      const state = await page.evaluate(() => {
        const sound = Object.values(SFXController.instance().activeSounds).flat()[0];
        return [sound.context.stream === window.testSource, sound.context.stream.playbackRate.value,
          GlobalAudio3D.volume > 0, !!GlobalAudio3D.muted, !!Storage.get('muted')];
      });
      assert.deepEqual(state, [true, held ? 0 : 1, !(held || muted), muted, muted]);
    }
    if (mobile) await launch.tap();
    else await launch.click();
    await page.waitForFunction(() => document.querySelector('.pv-film video')?.currentTime > .4);
    assert.ok(Math.abs((await video.evaluate(v => v.duration)) - duration) < .5);
    assert.equal(await video.evaluate(v => v.muted), muted);
    assert.equal(await video.evaluate(v => v.currentSrc.startsWith('blob:')), true);
    await checkMusic(true);
    await page.keyboard.press('k');
    await page.mouse.wheel(0, 600);
    await page.locator('.pv-seek').focus();
    await page.keyboard.press('ArrowRight');
    await video.evaluate(v => { v.currentTime = 11; });
    await page.waitForFunction(() => document.querySelector('.pv-film video')?.paused);
    assert.equal(new URL(page.url()).pathname, '/work/' + slug);
    await checkMusic(true);
    if (slug === 'mcmer') {
      for (const lang of ['en', 'zh-Hans']) {
        await page.keyboard.press('c');
        await page.waitForFunction(lang => [...document.querySelector('.pv-film video').textTracks]
          .some(t => t.language === lang && t.mode === 'showing' && t.activeCues?.length), lang);
      }
    }
    if (muted) {
      await page.keyboard.press('m');
      assert.equal(await video.evaluate(v => v.muted), false);
    }
    if (slug === 'dialograph') {
      await video.evaluate(v => { v.currentTime = v.duration - .4; });
      await page.keyboard.press('k');
    } else if (mobile) await page.locator('.pv-back').tap();
    else await page.keyboard.press('Escape');
    await launch.waitFor({ state: 'visible', timeout: 6000 });
    if (!mobile) await page.waitForFunction(() => GlobalAudio3D.filmGain === 1);
    assert.equal(await video.count(), 0);
    assert.equal(new URL(page.url()).pathname, '/work/' + slug);
    await checkMusic(false);
    assert.equal(films.length, 3);
    assert.deepEqual(errors, []);
    console.log('PASS', slug, mobile ? 'touch' : muted ? 'muted' : 'desktop');
  } finally { await context.close(); }
}
try {
  await verify('mcmer', 88);
  await verify('dialograph', 77);
  await verify('pianalysis', 57, false, true);
  await verify('mcmer', 88, true);
} finally { await browser.close(); }
