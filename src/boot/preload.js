// All user-facing media except the already-loaded 3D scene. The build fills this
// list from the actual project cards, original images, films and active playlist.
const files = __MEDIA_MANIFEST__;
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
