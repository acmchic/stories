// Generates a placeholder 1200x675 WebP cover from the story title.
// Replace with real AI images later: put `cover: "covers/my-image.jpg"` in the seed file.
import sharp from 'sharp';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function wrap(text, max) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > max) { lines.push(line.trim()); line = w; }
    else line += ' ' + w;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

export async function makeCover({ title, genre = 'Drama', palette = ['#3d2c5e', '#e76f51'], out }) {
  const [a, b] = palette;
  const lines = wrap(title, 20).slice(0, 4);
  const size = lines.length > 2 ? 78 : 92;
  const startY = 360 - ((lines.length - 1) * size * 1.1) / 2;
  const text = lines
    .map((l, i) => `<text x="80" y="${startY + i * size * 1.1}" font-size="${size}">${esc(l)}</text>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.85" cy="0.2" r="0.6">
      <stop offset="0" stop-color="#fff" stop-opacity="0.35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.4" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#g)"/>
  <rect width="1200" height="675" fill="url(#glow)"/>
  <circle cx="1010" cy="520" r="260" fill="#fff" fill-opacity="0.07"/>
  <circle cx="1100" cy="140" r="120" fill="#fff" fill-opacity="0.08"/>
  <path d="M0 560 Q 300 500 600 560 T 1200 540 V 675 H 0 Z" fill="#000" fill-opacity="0.18"/>
  <rect width="1200" height="675" fill="url(#shade)"/>
  <g font-family="Georgia, 'Times New Roman', serif" font-weight="700" fill="#fff">${text}</g>
  <text x="80" y="120" font-family="Helvetica, Arial, sans-serif" font-size="30" letter-spacing="6" fill="#fff" fill-opacity="0.85">${esc(genre.toUpperCase())}</text>
  <rect x="80" y="140" width="90" height="5" fill="#fff" fill-opacity="0.85"/>
</svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(out);
}
