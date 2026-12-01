/**
 * Procedural book artwork. Every cover, spine, back cover and preview page is
 * painted on a <canvas>, so the same art powers 2D cards (as data URLs) and the
 * Three.js books (as CanvasTextures) — no image downloads, instant loading.
 */
import type { Book, SamplePage } from './types';
import { CATEGORY_NAMES } from './format';

export const COVER_W = 512;
export const COVER_H = 768;

let fontsReadyPromise: Promise<void> | null = null;
export function fontsReady() {
  if (!fontsReadyPromise) {
    fontsReadyPromise = typeof document === 'undefined' || !document.fonts
      ? Promise.resolve()
      : Promise.race([
          Promise.all([
            document.fonts.load('400 40px "Source Serif 4"'),
            document.fonts.load('italic 400 40px "Source Serif 4"'),
            document.fonts.load('700 40px "Libre Caslon Text"'),
            document.fonts.load('600 20px "Source Sans 3"'),
          ]).then(() => undefined),
          new Promise<void>((r) => setTimeout(r, 1600)),
        ]);
  }
  return fontsReadyPromise;
}

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed: number) {
  let s = seed || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

/** Paper/board texture: one cached noise tile, stamped with a per-book offset (cheap). */
let noiseTile: HTMLCanvasElement | null = null;
function getNoiseTile() {
  if (noiseTile) return noiseTile;
  noiseTile = makeCanvas(256, 256);
  const ctx = noiseTile.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  const r = rng(7);
  for (let i = 0; i < img.data.length; i += 4) {
    const light = r() > 0.5;
    const v = light ? 255 : 0;
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v;
    img.data[i + 3] = r() < 0.6 ? Math.round(r() * (light ? 22 : 30)) : 0;
  }
  ctx.putImageData(img, 0, 0);
  return noiseTile;
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, amount = 0.06) {
  const pattern = ctx.createPattern(getNoiseTile(), 'repeat');
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, amount / 0.06);
  ctx.translate(-(seed % 256), -((seed >> 8) % 256));
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w + 256, h + 256);
  ctx.restore();
}

function withAlpha(hex: string, a: number) {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function drawPattern(ctx: CanvasRenderingContext2D, book: Book, w: number, h: number) {
  const [, , accent] = book.cover.palette;
  const r = rng(hash(book.id));
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 2;
  const cx = w / 2;
  switch (book.cover.style) {
    case 'frame': {
      ctx.globalAlpha = 0.9;
      ctx.strokeRect(34, 34, w - 68, h - 68);
      ctx.lineWidth = 1;
      ctx.strokeRect(46, 46, w - 92, h - 92);
      for (const [x, y] of [[46, 46], [w - 46, 46], [46, h - 46], [w - 46, h - 46]]) {
        ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 0.18;
      ctx.beginPath(); ctx.arc(cx, h * 0.62, 120, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'arcs': {
      for (let i = 0; i < 9; i++) {
        ctx.globalAlpha = 0.12 + i * 0.07;
        ctx.beginPath(); ctx.arc(cx, h * 0.95, 60 + i * 34, Math.PI, 0); ctx.stroke();
      }
      break;
    }
    case 'sun': {
      const g = ctx.createRadialGradient(cx, h * 0.66, 10, cx, h * 0.66, 170);
      g.addColorStop(0, withAlpha(accent, 0.95)); g.addColorStop(0.45, withAlpha(accent, 0.55)); g.addColorStop(1, withAlpha(accent, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 90, h * 0.66 + Math.sin(a) * 90);
        ctx.lineTo(cx + Math.cos(a) * 200, h * 0.66 + Math.sin(a) * 200); ctx.stroke();
      }
      break;
    }
    case 'stripes': {
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < 5; i++) ctx.fillRect(0, h * 0.56 + i * 22, w, 6 + (i % 2) * 4);
      ctx.globalAlpha = 0.25;
      ctx.fillRect(0, h * 0.5, w, 3);
      break;
    }
    case 'diamonds': {
      ctx.globalAlpha = 0.22;
      const s = 46;
      for (let y = h * 0.5; y < h + s; y += s) for (let x = 0; x < w + s; x += s) {
        ctx.beginPath(); ctx.moveTo(x, y - s / 2); ctx.lineTo(x + s / 2, y); ctx.lineTo(x, y + s / 2); ctx.lineTo(x - s / 2, y); ctx.closePath(); ctx.stroke();
      }
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.moveTo(cx, h * 0.6); ctx.lineTo(cx + 40, h * 0.66); ctx.lineTo(cx, h * 0.72); ctx.lineTo(cx - 40, h * 0.66); ctx.closePath(); ctx.fill();
      break;
    }
    case 'waves': {
      for (let i = 0; i < 12; i++) {
        ctx.globalAlpha = 0.15 + (i / 12) * 0.6;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const y = h * 0.55 + i * 22 + Math.sin(x / 38 + i * 0.7) * 10;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }
    case 'stars': {
      for (let i = 0; i < 140; i++) {
        ctx.globalAlpha = 0.2 + r() * 0.8;
        const size = r() * 2.4;
        ctx.beginPath(); ctx.arc(r() * w, r() * h, size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(cx, h * 0.66, 64, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(cx + 26, h * 0.64, 58, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'botanical': {
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 2;
      const stem = (x: number, y: number, len: number, lean: number) => {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean, y - len / 2, x + lean * 0.4, y - len); ctx.stroke();
        for (let k = 1; k < 7; k++) {
          const t = k / 7; const px = x + lean * t * (1 - t) * 2 + lean * 0.4 * t * t; const py = y - len * t;
          for (const side of [-1, 1]) {
            ctx.beginPath(); ctx.ellipse(px + side * 16, py, 18, 6, side * 0.6, 0, Math.PI * 2); ctx.fill();
          }
        }
      };
      stem(cx - 70, h - 40, 300, 30); stem(cx + 10, h - 30, 340, -20); stem(cx + 90, h - 50, 260, -40);
      break;
    }
    case 'deco': {
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < 14; i++) {
        const a = Math.PI + (i / 13) * Math.PI;
        ctx.beginPath(); ctx.moveTo(cx, h * 0.78); ctx.lineTo(cx + Math.cos(a) * 260, h * 0.78 + Math.sin(a) * 260); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx, h * 0.78, 70, Math.PI, 0); ctx.fill();
      ctx.strokeRect(28, 28, w - 56, h - 56);
      break;
    }
    case 'minimal': {
      ctx.globalAlpha = 1;
      ctx.fillRect(cx - 1, h * 0.52, 2, 150);
      ctx.beginPath(); ctx.arc(cx, h * 0.52 + 170, 8, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'orbit': {
      for (let i = 0; i < 5; i++) {
        ctx.globalAlpha = 0.25 + i * 0.12;
        ctx.beginPath(); ctx.ellipse(cx, h * 0.65, 70 + i * 40, 22 + i * 14, -0.35, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(cx, h * 0.65, 34, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 190, h * 0.58, 7, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'mountains': {
      const layers = 4;
      for (let i = 0; i < layers; i++) {
        ctx.globalAlpha = 0.25 + i * 0.2;
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 32) ctx.lineTo(x, h * (0.62 + i * 0.07) - Math.abs(Math.sin(x / (70 + i * 25) + i)) * (90 - i * 15) - r() * 10);
        ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(w * 0.72, h * 0.5, 30, 0, Math.PI * 2); ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function paintCover(ctx: CanvasRenderingContext2D, book: Book, w: number, h: number) {
  const [bg, bg2, accent, text] = book.cover.palette;
  const g = ctx.createLinearGradient(0, 0, w * 0.4, h);
  g.addColorStop(0, bg2); g.addColorStop(1, bg);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const v = ctx.createRadialGradient(w * 0.5, h * 0.35, h * 0.1, w * 0.5, h * 0.5, h * 0.75);
  v.addColorStop(0, 'rgba(255,255,255,0.06)'); v.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);

  drawPattern(ctx, book, w, h);

  // Category kicker
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.font = '600 15px "Source Sans 3", sans-serif';
  ctx.globalAlpha = 0.9;
  const kicker = (CATEGORY_NAMES[book.categoryId] ?? 'UPSC Study Material').toUpperCase();
  ctx.fillText(kicker.split('').join(String.fromCharCode(8202)), w / 2, 92);
  ctx.globalAlpha = 1;

  // Title
  ctx.fillStyle = text;
  const title = book.title || 'Untitled';
  let size = title.length > 26 ? 50 : title.length > 16 ? 58 : 66;
  ctx.font = `700 ${size}px "Libre Caslon Text", Georgia, serif`;
  let lines = wrap(ctx, title, w - 110);
  while (lines.length > 4 && size > 34) { size -= 4; ctx.font = `700 ${size}px "Libre Caslon Text", Georgia, serif`; lines = wrap(ctx, title, w - 110); }
  const lh = size * 1.08;
  const top = 150;
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3;
  lines.forEach((l, i) => ctx.fillText(l, w / 2, top + size + i * lh));
  ctx.shadowColor = 'transparent';

  // Ornament
  const oy = top + size + lines.length * lh - lh * 0.35 + 22;
  ctx.strokeStyle = accent; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(w / 2 - 60, oy); ctx.lineTo(w / 2 - 10, oy); ctx.moveTo(w / 2 + 10, oy); ctx.lineTo(w / 2 + 60, oy); ctx.stroke();
  ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(w / 2, oy - 5); ctx.lineTo(w / 2 + 5, oy); ctx.lineTo(w / 2, oy + 5); ctx.lineTo(w / 2 - 5, oy); ctx.fill();

  // Author
  ctx.fillStyle = text;
  ctx.font = 'italic 500 30px "Source Serif 4", Georgia, serif';
  ctx.fillText(book.author || '', w / 2, h - 72);
  ctx.globalAlpha = 0.6;
  ctx.font = '600 11px "Source Sans 3", sans-serif';
  ctx.fillText('C S B   I A S   A C A D E M Y', w / 2, h - 40);
  ctx.globalAlpha = 1;

  grain(ctx, w, h, hash(book.id));

  // Hinge shading + soft gloss
  const hinge = ctx.createLinearGradient(0, 0, 40, 0);
  hinge.addColorStop(0, 'rgba(0,0,0,0.45)'); hinge.addColorStop(0.35, 'rgba(255,255,255,0.12)'); hinge.addColorStop(0.5, 'rgba(0,0,0,0.18)'); hinge.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hinge; ctx.fillRect(0, 0, 40, h);
}

const canvasCache = new Map<string, HTMLCanvasElement>();
const urlCache = new Map<string, string>();

/* ---------- Real wrap-around cover scans (back | spine | front in one image) ---------- */

const wrapImages = new Map<string, HTMLImageElement>();
const wrapLoads = new Map<string, Promise<HTMLImageElement | null>>();

/** The loaded wrap-around scan for a book, if it has one and it has finished loading. */
export const wrapImage = (book: Book) => (book.cover.wrap ? wrapImages.get(book.cover.wrap.src) : undefined);

/** Starts (or reuses) loading a book's wrap-around scan. Resolves null if it has none or it fails. */
export function loadWrap(book: Book): Promise<HTMLImageElement | null> {
  const src = book.cover.wrap?.src;
  if (!src) return Promise.resolve(null);
  let p = wrapLoads.get(src);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { wrapImages.set(src, img); resolve(img); };
      img.onerror = () => resolve(null);
      img.src = src;
    });
    wrapLoads.set(src, p);
  }
  return p;
}

function cropWrap(book: Book, band: 'front' | 'spine' | 'back', w: number, h: number) {
  const img = wrapImage(book);
  const wrap = book.cover.wrap;
  if (!img || !wrap) return null;
  const key = `wrap-${band}:${wrap.src}`;
  let c = canvasCache.get(key);
  if (c) return c;
  const [a, b] = wrap[band];
  c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, img.naturalWidth * a, 0, img.naturalWidth * (b - a), img.naturalHeight, 0, 0, w, h);
  if (band === 'front') {
    // soft hinge shading, as on the generated covers
    const hinge = ctx.createLinearGradient(0, 0, 36, 0);
    hinge.addColorStop(0, 'rgba(0,0,0,0.35)'); hinge.addColorStop(0.4, 'rgba(255,255,255,0.08)'); hinge.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hinge; ctx.fillRect(0, 0, 36, h);
  }
  canvasCache.set(key, c);
  return c;
}

const keyOf = (book: Book, kind: string): string =>
  `${kind}:${book.id}:${book.title}:${book.author}:${book.cover.style}:${book.cover.palette.join('')}:${wrapImage(book) ? 'w' : ''}`;

export function coverCanvas(book: Book) {
  const wrapped = cropWrap(book, 'front', 640, 960);
  if (wrapped) return wrapped;
  const key = keyOf(book, 'front');
  let c = canvasCache.get(key);
  if (!c) {
    c = makeCanvas(COVER_W, COVER_H);
    paintCover(c.getContext('2d')!, book, COVER_W, COVER_H);
    canvasCache.set(key, c);
  }
  return c;
}

export function coverDataUrl(book: Book) {
  if (book.cover.image) return book.cover.image;
  const key = keyOf(book, 'front');
  let u = urlCache.get(key);
  if (!u) { u = coverCanvas(book).toDataURL('image/jpeg', 0.86); urlCache.set(key, u); }
  return u;
}

export function spineCanvas(book: Book) {
  const wrapped = cropWrap(book, 'spine', 128, 960);
  if (wrapped) return wrapped;
  const key = keyOf(book, 'spine');
  let c = canvasCache.get(key);
  if (c) return c;
  const [bg, bg2, accent, text] = book.cover.palette;
  const w = 128, h = COVER_H;
  c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, bg); g.addColorStop(0.45, bg2); g.addColorStop(1, bg);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 36, w, 3); ctx.fillRect(0, 46, w, 1.5); ctx.fillRect(0, h - 40, w, 3); ctx.fillRect(0, h - 50, w, 1.5);
  ctx.save();
  ctx.translate(w / 2, 80);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = text;
  let size = 34;
  ctx.font = `700 ${size}px "Libre Caslon Text", serif`;
  while (ctx.measureText(book.title).width > h - 300 && size > 16) { size -= 2; ctx.font = `700 ${size}px "Libre Caslon Text", serif`; }
  ctx.textBaseline = 'middle';
  ctx.fillText(book.title, 0, 0);
  ctx.globalAlpha = 0.75;
  ctx.font = 'italic 500 24px "Source Serif 4", serif';
  ctx.textAlign = 'right';
  ctx.fillText(book.author, h - 170, 0);
  ctx.restore();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.arc(w / 2, h - 80, 7, 0, Math.PI * 2); ctx.fill();
  grain(ctx, w, h, hash(book.id) + 7);
  canvasCache.set(key, c);
  return c;
}

export function spineDataUrl(book: Book) {
  const key = keyOf(book, 'spine');
  let u = urlCache.get(key);
  if (!u) { u = spineCanvas(book).toDataURL('image/jpeg', 0.85); urlCache.set(key, u); }
  return u;
}

export function backCanvas(book: Book) {
  const wrapped = cropWrap(book, 'back', 640, 960);
  if (wrapped) return wrapped;
  const key = keyOf(book, 'back');
  let c = canvasCache.get(key);
  if (c) return c;
  const [bg, bg2, accent, text] = book.cover.palette;
  c = makeCanvas(COVER_W, COVER_H);
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(COVER_W, 0, 0, COVER_H);
  g.addColorStop(0, bg2); g.addColorStop(1, bg);
  ctx.fillStyle = g; ctx.fillRect(0, 0, COVER_W, COVER_H);
  ctx.strokeStyle = accent; ctx.globalAlpha = 0.6; ctx.strokeRect(34, 34, COVER_W - 68, COVER_H - 68); ctx.globalAlpha = 1;
  ctx.fillStyle = accent; ctx.textAlign = 'center';
  ctx.font = '600 13px "Source Sans 3", sans-serif';
  ctx.fillText('A B O U T   T H I S   B O O K', COVER_W / 2, 96);
  ctx.fillStyle = text;
  ctx.font = 'italic 500 30px "Source Serif 4", serif';
  wrap(ctx, `“${book.description || book.title}”`, COVER_W - 130).slice(0, 7).forEach((l, i) => ctx.fillText(l, COVER_W / 2, 160 + i * 38));
  ctx.font = '500 18px "Source Sans 3", sans-serif';
  ctx.globalAlpha = 0.7;
  ctx.fillText('UPSC CIVIL SERVICES · PRELIMS & MAINS', COVER_W / 2, 480);
  ctx.globalAlpha = 1;
  // Barcode
  const bx = COVER_W - 220, by = COVER_H - 170;
  ctx.fillStyle = '#f7f2e6'; ctx.fillRect(bx, by, 170, 110);
  ctx.fillStyle = '#111';
  const r = rng(hash(book.isbn || book.id));
  for (let x = bx + 12; x < bx + 158; x += 2 + Math.floor(r() * 3)) ctx.fillRect(x, by + 12, r() > 0.5 ? 2 : 1, 70);
  ctx.font = '600 11px "Source Sans 3", sans-serif';
  ctx.fillText(book.isbn || '978-0-00-000000-0', bx + 85, by + 100);
  ctx.textAlign = 'left'; ctx.fillStyle = text;
  ctx.font = '700 26px "Libre Caslon Text", serif';
  ctx.fillText(`₹${book.price}`, 60, COVER_H - 90);
  ctx.globalAlpha = 0.6; ctx.font = '600 11px "Source Sans 3", sans-serif';
  ctx.fillText((book.publisher || '').toUpperCase(), 60, COVER_H - 64);
  grain(ctx, COVER_W, COVER_H, hash(book.id) + 3);
  canvasCache.set(key, c);
  return c;
}

export function backDataUrl(book: Book) {
  const key = keyOf(book, 'back');
  let u = urlCache.get(key);
  if (!u) { u = backCanvas(book).toDataURL('image/jpeg', 0.85); urlCache.set(key, u); }
  return u;
}

/** A single book page (for the WebGL book). `side` controls the gutter shadow. */
export function pageCanvas(book: Book, page: SamplePage | null, index: number, side: 'left' | 'right') {
  const key = `${keyOf(book, 'page')}:${index}:${side}`;
  let c = canvasCache.get(key);
  if (c) return c;
  const w = 512, h = 768;
  c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5edda'; ctx.fillRect(0, 0, w, h);
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.75);
  vg.addColorStop(0, 'rgba(255,255,255,0.25)'); vg.addColorStop(1, 'rgba(120,90,40,0.12)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, index * 31 + 5, 0.035);
  const gx = side === 'right' ? 0 : w - 60;
  const gutter = ctx.createLinearGradient(gx, 0, gx + 60, 0);
  if (side === 'right') { gutter.addColorStop(0, 'rgba(70,50,20,0.28)'); gutter.addColorStop(1, 'rgba(70,50,20,0)'); }
  else { gutter.addColorStop(0, 'rgba(70,50,20,0)'); gutter.addColorStop(1, 'rgba(70,50,20,0.28)'); }
  ctx.fillStyle = gutter; ctx.fillRect(gx, 0, 60, h);

  ctx.fillStyle = '#2c241a';
  ctx.textAlign = 'center';
  if (page) {
    const [, , accent] = book.cover.palette;
    if (page.type === 'title') {
      ctx.font = '700 44px "Libre Caslon Text", serif';
      wrap(ctx, page.heading, w - 120).forEach((l, i) => ctx.fillText(l, w / 2, 280 + i * 52));
      ctx.font = 'italic 500 30px "Source Serif 4", serif';
      ctx.fillText(page.text, w / 2, 480);
      ctx.font = '600 11px "Source Sans 3", sans-serif'; ctx.globalAlpha = 0.6;
      ctx.fillText('C S B   I A S   A C A D E M Y', w / 2, h - 80); ctx.globalAlpha = 1;
    } else if (page.type === 'dedication' || page.type === 'end') {
      if (page.heading) { ctx.font = '700 30px "Libre Caslon Text", serif'; ctx.fillText(page.heading, w / 2, 300); }
      ctx.font = 'italic 400 28px "Source Serif 4", serif';
      wrap(ctx, page.text, w - 150).forEach((l, i) => ctx.fillText(l, w / 2, 360 + i * 36));
    } else {
      let y = 110;
      ctx.textAlign = 'left';
      if (page.heading) {
        ctx.textAlign = 'center';
        ctx.fillStyle = accent && page.type === 'chapter' ? '#7a2335' : '#2c241a';
        ctx.font = '600 13px "Source Sans 3", sans-serif';
        ctx.fillText(page.heading.toUpperCase().split('').join(' '), w / 2, y);
        ctx.fillStyle = '#2c241a';
        y += 70;
        ctx.textAlign = 'left';
      }
      ctx.font = '500 25px "Source Serif 4", serif';
      const lines = wrap(ctx, page.text, w - 120);
      lines.forEach((l, i) => ctx.fillText(l, 60, y + i * 34));
    }
    ctx.textAlign = 'center';
    ctx.font = '500 14px "Source Serif 4", serif'; ctx.globalAlpha = 0.55;
    ctx.fillText(String(index + 1), w / 2, h - 36); ctx.globalAlpha = 1;
  }
  canvasCache.set(key, c);
  return c;
}

export function endpaperCanvas(book: Book) {
  const key = keyOf(book, 'endpaper');
  let c = canvasCache.get(key);
  if (c) return c;
  const [bg, , accent] = book.cover.palette;
  c = makeCanvas(256, 384);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 384);
  ctx.globalAlpha = 0.25; ctx.strokeStyle = accent;
  for (let y = 0; y < 384; y += 24) for (let x = (y / 24) % 2 ? 12 : 0; x < 256; x += 24) {
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.stroke();
  }
  canvasCache.set(key, c);
  return c;
}

export function pageEdgeCanvas() {
  const key = 'edge';
  let c = canvasCache.get(key);
  if (c) return c;
  c = makeCanvas(64, 256);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#efe6d0'; ctx.fillRect(0, 0, 64, 256);
  for (let x = 0; x < 64; x += 2) { ctx.fillStyle = x % 4 ? 'rgba(150,120,70,0.18)' : 'rgba(255,255,255,0.4)'; ctx.fillRect(x, 0, 1, 256); }
  canvasCache.set(key, c);
  return c;
}
