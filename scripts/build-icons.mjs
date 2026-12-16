import sharp from 'sharp';

// A square mark with enough stroke weight for the browser's smallest icon slot.
const glyph = '<circle cx="15" cy="15" r="9" fill="none" stroke="#f6f5ed" stroke-width="5"/><path d="M14 17h7l8 10h-7z" fill="#ff8a45"/>';
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#10191d"/>' + glyph + '</svg>';
const mask = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' + glyph.replaceAll(/#[0-9a-f]{6}/g,'#000000') + '</svg>';
const version = 'q2';
export const icons = `<link rel="icon" type="image/svg+xml" sizes="any" href="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/meta/apple-touch-icon.png?v=${version}">
<link rel="manifest" href="/assets/meta/manifest.json?v=${version}">
<link rel="mask-icon" href="/assets/meta/safari-pinned-tab.svg?v=${version}" color="#10191d">`;

export async function writeIcons(write, brand) {
  const frames = [], pngs = [];
  for (const size of [16, 32, 48, 180, 192, 512]) {
    const png = await sharp(Buffer.from(svg), { density: 1152 }).resize(size, size).png().toBuffer();
    const file = size === 180 ? 'apple-touch-icon.png' : `favicon-${size}x${size}.png`;
    await write('assets/meta/' + file, png);
    if (size <= 48) frames.push({ size, png });
    if (size >= 192) pngs.push({src: file + '?v=' + version, sizes: size+'x'+size, type: 'image/png'});
  }
  // ICO directory with three embedded, alpha-preserving PNGs.
  const header = Buffer.alloc(6 + 16 * frames.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);
  let offset = header.length;
  frames.forEach(({size,png}, i) => {
    const p = 6 + 16 * i;
    header[p] = header[p+1] = size;
    header.writeUInt16LE(1,p+4);
    header.writeUInt16LE(32,p+6);
    header.writeUInt32LE(png.length,p+8);
    header.writeUInt32LE(offset,p+12);
    offset += png.length;
  });
  await write('favicon.ico', Buffer.concat([header, ...frames.map(f=>f.png)]));
  await write('assets/meta/qing.svg',svg);
  await write('assets/meta/safari-pinned-tab.svg',mask);
  await write('assets/meta/manifest.json', JSON.stringify({name:brand,short_name:brand,start_url:'/',display:'standalone',theme_color:'#10191d',icons:pngs}));
}
