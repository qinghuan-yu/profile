// All user-facing media except the already-loaded 3D scene. The build fills this
// list from the actual project cards, original images, films and active playlist.
const files = [{"url":"/pv/cards/MCMer.jpg","mime":"image/jpeg","bytes":175590,"revision":"455950c5cb0687c31b53"},{"url":"/pv/cards/Dialograph.jpg","mime":"image/jpeg","bytes":144724,"revision":"807321aa773fb7f77938"},{"url":"/pv/cards/Pianalysis.jpg","mime":"image/jpeg","bytes":121490,"revision":"7bc04c6047fb9c22a81b"},{"url":"/assets/projects/decision-arena-stock.jpg","mime":"image/jpeg","bytes":208575,"revision":"cdc6109621df62638c89"},{"url":"/assets/projects/melody-annotator-stock.jpg","mime":"image/jpeg","bytes":551104,"revision":"7ef965758f00b8b63ab5"},{"url":"/assets/projects/gif-player-stock.jpg","mime":"image/jpeg","bytes":345807,"revision":"6db73bd408665f7e56da"},{"url":"/assets/rhine/07.png","mime":"image/png","bytes":874376,"revision":"30b87d9273c9cd2cba05"},{"url":"/assets/rhine/08.png","mime":"image/png","bytes":2042543,"revision":"1cd238d3dab0dd283ea8"},{"url":"/assets/rhine/09.png","mime":"image/png","bytes":1322665,"revision":"1661e230eecfcd2e0264"},{"url":"/assets/rhine/10.png","mime":"image/png","bytes":1193890,"revision":"b9a5dff3bdac2c74d164"},{"url":"/assets/rhine/11.png","mime":"image/png","bytes":607214,"revision":"0ff6f8af4287ff113a72"},{"url":"/assets/rhine/12.png","mime":"image/png","bytes":806041,"revision":"228788a5628c1a1a4dc4"},{"url":"/assets/rhine/13.png","mime":"image/png","bytes":877329,"revision":"0a15bf8906c55d5743f2"},{"url":"/assets/rhine/14.png","mime":"image/png","bytes":1855382,"revision":"8adbb89748db5dde66ab"},{"url":"/pv/MCMer.png","mime":"image/png","bytes":3801448,"revision":"daba2902bb6374e852b4"},{"url":"/pv/Dialograph.png","mime":"image/png","bytes":3676066,"revision":"3724321afc4dc825e0b2"},{"url":"/pv/Pianalysis.jpg","mime":"image/jpeg","bytes":405019,"revision":"26d2640e3cab4cb8f3a1"},{"url":"/pv/MCMer.mp4","mime":"video/mp4","bytes":23886072,"revision":"9ed6d5441570da531b69"},{"url":"/pv/Dialograph.mp4","mime":"video/mp4","bytes":22024665,"revision":"5f26eac19eb6d1fc710f"},{"url":"/pv/Pianalysis.mp4","mime":"video/mp4","bytes":15892257,"revision":"8e01eeaf78889f2ea86f"},{"url":"/assets/music/Sergey Azbel - Themis.mp3","mime":"audio/mpeg","bytes":2254932,"revision":"ab023830cabe5322fdab"},{"url":"/assets/music/nuer self - Dusk.mp3","mime":"audio/mpeg","bytes":3780901,"revision":"cd134c8749800ee02600"},{"url":"/assets/music/Flint - Fly up High.mp3","mime":"audio/mpeg","bytes":3000990,"revision":"f42bf3773c49096fd7ac"},{"url":"/assets/music/Hotham - To the Stars.mp3","mime":"audio/mpeg","bytes":2846345,"revision":"f4e629a803250003ae6a"},{"url":"/assets/music/Jozeque - Sultans of Streams.mp3","mime":"audio/mpeg","bytes":2178446,"revision":"e72b50a50b9c85deea8d"},{"url":"/assets/music/Downtown Binary - Other Worlds.mp3","mime":"audio/mpeg","bytes":4224774,"revision":"f850497ff6cd5047003b"},{"url":"/assets/music/Magiksolo - Quantum World.mp3","mime":"audio/mpeg","bytes":1592049,"revision":"266985ec4956d9838598"},{"url":"/assets/music/BXRDVJA - Ghost Cities.mp3","mime":"audio/mpeg","bytes":2767768,"revision":"b75ebbf1cab5b945fdda"}];
const normalized = value => {
  if (typeof value !== 'string' || /^(blob:|data:)/.test(value)) return '';
  const url = new URL(value.replace(/^\/{2,}/, '/'), document.baseURI);
  return url.origin === location.origin ? url.pathname.replace(/^\/+/, '/') : '';
};

export function prepareMedia(engine, withMusic) {
  const selected = files.filter(f => withMusic || !f.url.endsWith('.mp3'));
  const entries = new Map();
  const progress = engine.media = {
    total: selected.reduce((sum, f) => sum + f.bytes, 0), loaded: 0,
    ready: false, failed: [], cached: 0
  };
  const cache = (async () => {
    try { return await caches.open('qing-uu-rhine-media-v1'); } catch { return null; }
  })();

  // Keep compressed bytes as blobs. Image and audio decoding stays in the engine.
  for (const f of selected) {
    const row = { ...f, loaded: 0 };
    row.promise = new Promise(resolve => { row.finish = resolve; });
    entries.set(normalized(f.url), row);
  }
  engine.asset = url => entries.get(normalized(url))?.objectURL || url;
  engine.resolve = url => entries.get(normalized(url))?.promise ?? url;

  async function fetchBlob(row) {
    const ctrl = new AbortController();
    let timer;
    const heartbeat = () => {
      clearTimeout(timer);
      timer = setTimeout(() => ctrl.abort(), 30000);
    };
    heartbeat();
    try {
      const response = await fetch(row.url, { signal: ctrl.signal, cache: 'no-cache' });
      if (response.status !== 200) throw Error('HTTP ' + response.status);
      const counted = response.body && typeof TransformStream !== 'undefined'
        ? new Response(response.body.pipeThrough(new TransformStream({
            transform(chunk, writer) {
              heartbeat();
              row.loaded += chunk.byteLength;
              progress.loaded += chunk.byteLength;
              writer.enqueue(chunk);
            }
          })), {headers:{'Content-Type':row.mime}})
        : response;
      const blob = await counted.blob();
      if (blob.size !== row.bytes) throw Error('Incomplete media file');
      return blob.type === row.mime ? blob : blob.slice(0, blob.size, row.mime);
    } finally { clearTimeout(timer); }
  }

  async function acquire(row) {
    const store = await cache;
    const key = new URL(row.url, document.baseURI).href;
    let blob;
    if (store) {
      try {
        const saved = await store.match(key);
        if (saved?.headers.get('x-rhine-revision') === row.revision) {
          const data = await saved.blob();
          if (data.size === row.bytes) { blob = data; progress.cached++; }
        }
      } catch { /* A missing browser cache must not block the homepage. */ }
    }
    if (!blob) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try { blob = await fetchBlob(row); break; }
        catch (error) {
          progress.loaded -= row.loaded;
          row.loaded = 0;
          if (attempt) throw error;
        }
      }
      if (store) {
        const headers = {'Content-Type':row.mime, 'x-rhine-revision':row.revision};
        store.put(key, new Response(blob, {headers})).catch(() => {});
      }
    }
    progress.loaded += row.bytes - row.loaded;
    row.objectURL = URL.createObjectURL(blob);
    row.finish(row.objectURL);
  }
  const queue = [...entries.values()];
  async function worker() {
    while (queue.length) {
      const row = queue.shift();
      try { await acquire(row); }
      catch (error) {
        progress.failed.push(row.url);
        console.warn('Preload failed, retaining the direct link', row.url, error);
        row.finish(row.url);
      }
    }
  }
  // Leave room for shaders, meshes and fonts on HTTP/1.1 connections.
  Promise.all([worker(), worker(), worker()]).then(() => { progress.ready = true; });
  window.addEventListener('pagehide', e => {
    if (!e.persisted) for (const row of entries.values()) {
      if (row.objectURL) URL.revokeObjectURL(row.objectURL);
    }
  });
}
