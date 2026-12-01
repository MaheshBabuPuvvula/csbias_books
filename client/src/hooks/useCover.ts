import { useEffect, useState } from 'react';
import type { Book } from '../lib/types';
import { coverDataUrl, fontsReady, spineDataUrl, backDataUrl, loadWrap, wrapImage } from '../lib/cover';

type Kind = 'front' | 'spine' | 'back';

/**
 * Cover art is painted on canvas. Painting dozens of covers at once would block
 * the main thread, so work is queued and done in small idle-time slices
 * (fronts first, then spines, then backs). Finished images are cached.
 */
const done = new Map<string, string>();
const waiting = new Map<string, { run: () => string; priority: number; blocked: boolean; listeners: Set<(u: string) => void> }>();
let scheduled = false;
let ready = false;
fontsReady().then(() => { ready = true; schedule(); });

const keyOf = (b: Book, kind: Kind) => `${kind}:${b.id}:${b.title}:${b.cover.style}:${b.cover.palette.join()}`;

const idle: (cb: (d?: { timeRemaining: () => number }) => void) => void =
  typeof window !== 'undefined' && 'requestIdleCallback' in window
    ? (cb) => (window as unknown as { requestIdleCallback: (cb: (d: { timeRemaining: () => number }) => void, o?: object) => void }).requestIdleCallback(cb, { timeout: 120 })
    : (cb) => setTimeout(() => cb(), 16);

function schedule() {
  if (scheduled || !ready || ![...waiting.values()].some((j) => !j.blocked)) return;
  scheduled = true;
  idle((deadline) => {
    scheduled = false;
    const start = performance.now();
    const budget = () => (deadline ? deadline.timeRemaining() > 3 : performance.now() - start < 10);
    const order = [...waiting.entries()].sort((a, b) => a[1].priority - b[1].priority);
    for (const [key, job] of order) {
      if (job.blocked) continue;
      if (!budget() && performance.now() - start > 2) break;
      waiting.delete(key);
      const url = job.run();
      done.set(key, url);
      job.listeners.forEach((l) => l(url));
    }
    schedule();
  });
}

function request(book: Book, kind: Kind, cb: (u: string) => void) {
  const key = keyOf(book, kind);
  const hit = done.get(key);
  if (hit) { cb(hit); return () => undefined; }
  let job = waiting.get(key);
  if (!job) {
    const run = kind === 'front' ? () => coverDataUrl(book) : kind === 'spine' ? () => spineDataUrl(book) : () => backDataUrl(book);
    // Real scanned covers must finish downloading before they can be cropped.
    const blocked = !!book.cover.wrap && !wrapImage(book);
    job = { run, priority: kind === 'front' ? 0 : kind === 'spine' ? 1 : 2, blocked, listeners: new Set() };
    waiting.set(key, job);
    if (blocked) { const j = job; loadWrap(book).then(() => { j.blocked = false; schedule(); }); }
  }
  job.listeners.add(cb);
  schedule();
  const j = job;
  return () => { j.listeners.delete(cb); };
}

/** Returns a cover image URL (uploaded image, or generated artwork once it has been painted). */
export function useCover(book: Book | null | undefined, kind: Kind = 'front') {
  const initial = () => {
    if (!book) return '';
    if (kind === 'front' && book.cover.image) return book.cover.image;
    return done.get(keyOf(book, kind)) ?? '';
  };
  const [url, setUrl] = useState(initial);
  useEffect(() => {
    if (!book) return setUrl('');
    if (kind === 'front' && book.cover.image) return setUrl(book.cover.image);
    const cached = done.get(keyOf(book, kind));
    if (cached) return setUrl(cached);
    return request(book, kind, setUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.id, book?.cover.image, book?.cover.style, book?.cover.palette.join(), book?.title, kind]);
  return url;
}
