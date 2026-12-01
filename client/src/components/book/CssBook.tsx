/**
 * Lightweight CSS-3D book (front, spine, back, page edges, top/bottom).
 * Used in grids, carousels and the shelf where dozens of WebGL books would be too heavy.
 */
import type { CSSProperties } from 'react';
import { motion, type MotionStyle } from 'framer-motion';
import type { Book } from '../../lib/types';
import { useCover } from '../../hooks/useCover';
import { cx } from '../../lib/format';

export function CoverImage({ book, className, style }: { book: Book; className?: string; style?: CSSProperties }) {
  const url = useCover(book);
  return url
    ? <img src={url} alt={`${book.title} by ${book.author}`} className={cx('h-full w-full object-cover', className)} style={style} draggable={false} loading="lazy" />
    : <div className={cx('skeleton h-full w-full', className)} style={{ ...style, backgroundColor: book.cover.palette[0] }} />;
}

export function CssBook({ book, width = 180, depth, rotateY = -28, rotateX = 0, className, style, shine = true, children }: {
  book: Book; width?: number; depth?: number; rotateY?: number | MotionStyle['rotateY']; rotateX?: number | MotionStyle['rotateX'];
  className?: string; style?: MotionStyle; shine?: boolean; children?: React.ReactNode;
}) {
  const h = width * 1.5;
  const d = depth ?? Math.max(18, Math.min(52, width * (book.dimensions?.thickness ?? 0.26) * 0.78));
  const spine = useCover(book, 'spine');
  const back = useCover(book, 'back');
  const [bg] = book.cover.palette;
  const face: CSSProperties = { position: 'absolute', backfaceVisibility: 'hidden' };
  return (
    <motion.div className={cx('preserve-3d relative', className)} style={{ width, height: h, rotateY, rotateX, ...style }}>
      {/* front */}
      <div style={{ ...face, inset: 0, transform: `translateZ(${d / 2}px)` }} className="overflow-hidden rounded-r-[3px] rounded-l-[1px] shadow-[inset_4px_0_8px_rgba(0,0,0,.35)]">
        <CoverImage book={book} />
        {shine && <div className="cover-shine pointer-events-none absolute inset-0 opacity-70 transition-[background-position] duration-[1.2s] ease-out group-hover:[background-position:0%_0]" style={{ backgroundPosition: '100% 0' }} />}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/40 via-white/10 to-transparent" />
        {children}
      </div>
      {/* back */}
      <div style={{ ...face, inset: 0, transform: `rotateY(180deg) translateZ(${d / 2}px)`, background: bg }} className="overflow-hidden rounded-l-[3px]">
        {back && <img src={back} alt="" className="h-full w-full object-cover" draggable={false} />}
      </div>
      {/* spine */}
      <div style={{ ...face, width: d, height: h, left: (width - d) / 2, transform: `rotateY(-90deg) translateZ(${width / 2}px)`, background: bg }} className="overflow-hidden">
        {spine && <img src={spine} alt="" className="h-full w-full object-cover" draggable={false} />}
        <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-white/5 to-black/40" />
      </div>
      {/* fore-edge (pages) */}
      <div style={{ ...face, width: d - 4, height: h - 6, top: 3, left: (width - d + 4) / 2, transform: `rotateY(90deg) translateZ(${width / 2 - 3}px)` }} className="page-edges" />
      {/* top & bottom */}
      <div style={{ ...face, width: width - 4, height: d - 4, top: (h - d + 4) / 2, left: 0, transform: `rotateX(90deg) translateZ(${h / 2 - 3}px)` }} className="page-edges-v" />
      <div style={{ ...face, width: width - 4, height: d - 4, top: (h - d + 4) / 2, left: 0, transform: `rotateX(-90deg) translateZ(${h / 2 - 3}px)` }} className="page-edges-v" />
    </motion.div>
  );
}
