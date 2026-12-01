/**
 * A physically-styled WebGL book: hard covers with thickness, a page block with
 * striped edges, a printed spine, and bendable leaves that curl as they turn.
 * All motion is critically-damped (spring-like) so it feels like a real object.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import type { Book } from '../../lib/types';
import { backCanvas, coverCanvas, endpaperCanvas, loadWrap, pageCanvas, pageEdgeCanvas, spineCanvas, wrapImage } from '../../lib/cover';

export const BOOK_W = 1.4;
export const BOOK_H = 2.1;
const COVER_T = 0.028;
const SEGMENTS = 24;
const MAX_LEAVES = 6;

const textureCache = new Map<string, THREE.Texture>();
function canvasTexture(key: string, make: () => HTMLCanvasElement, mirror = false) {
  const k = key + (mirror ? ':m' : '');
  let t = textureCache.get(k);
  if (!t) {
    t = new THREE.CanvasTexture(make());
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (mirror) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; }
    textureCache.set(k, t);
  }
  return t;
}

const loader = new THREE.TextureLoader();
function coverTexture(book: Book) {
  if (book.cover.image) {
    const key = `img:${book.cover.image}`;
    let t = textureCache.get(key);
    if (!t) {
      t = loader.load(book.cover.image);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      textureCache.set(key, t);
    }
    return t;
  }
  return canvasTexture(`front:${book.id}:${book.cover.style}:${book.cover.palette.join()}:${book.title}:${wrapImage(book) ? 'w' : ''}`, () => coverCanvas(book));
}

/** Leaf geometry that can bend along its width. Pivot is at x = 0 (the spine). */
function useLeafGeometry(width: number, height: number) {
  return useMemo(() => {
    const g = new THREE.PlaneGeometry(width, height, SEGMENTS, 1);
    g.translate(width / 2, 0, 0);
    return g;
  }, [width, height]);
}

function bendLeaf(geo: THREE.PlaneGeometry, width: number, angle: number, lift: number) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const curl = Math.sin(angle) * 0.55; // the trailing edge lags, curling the paper
  const step = width / SEGMENTS;
  const xs: number[] = [0];
  const zs: number[] = [0];
  let x = 0, z = 0;
  for (let j = 1; j <= SEGMENTS; j++) {
    const s = j / SEGMENTS;
    const a = angle - curl * s * s;
    x += Math.cos(a) * step;
    z += Math.sin(a) * step;
    xs.push(x); zs.push(z + lift * Math.sin(Math.PI * s) * Math.sin(angle));
  }
  for (let row = 0; row < 2; row++) for (let j = 0; j <= SEGMENTS; j++) {
    const i = row * (SEGMENTS + 1) + j;
    pos.setX(i, xs[j]);
    pos.setZ(i, zs[j]);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

interface LeafProps { book: Book; index: number; width: number; height: number; target: number; z: number }

function Leaf({ book, index, width, height, target, z }: LeafProps) {
  const geo = useLeafGeometry(width, height);
  const angle = useRef(0);
  const last = useRef(-1);
  const pages = book.sample ?? [];
  const front = useMemo(
    () => canvasTexture(`page:${book.id}:${index * 2}`, () => pageCanvas(book, pages[index * 2] ?? null, index * 2, 'right')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [book.id, index],
  );
  const back = useMemo(
    () => canvasTexture(`page:${book.id}:${index * 2 + 1}`, () => pageCanvas(book, pages[index * 2 + 1] ?? null, index * 2 + 1, 'left'), true),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [book.id, index],
  );
  useEffect(() => {
    last.current = -1; // force a re-bend for freshly created geometry
    return () => geo.dispose();
  }, [geo]);

  useFrame((_, dt) => {
    angle.current = THREE.MathUtils.damp(angle.current, target, 5.5 - index * 0.25, Math.min(dt, 0.05));
    if (Math.abs(angle.current - last.current) > 1e-4) {
      bendLeaf(geo, width, angle.current, 0.08);
      last.current = angle.current;
    }
  });

  return (
    <group position={[0.012, 0, z]}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial map={front} roughness={0.92} side={THREE.FrontSide} />
      </mesh>
      <mesh geometry={geo}>
        <meshStandardMaterial map={back} roughness={0.92} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

export type Book3DProps = ThreeElements['group'] & {
  book: Book;
  open?: boolean;
  /** number of leaves turned (0..leafCount) */
  spread?: number;
  /** centre the open spread instead of the closed book */
  centerWhenOpen?: boolean;
  onLeafCount?: (n: number) => void;
};

export function Book3D({ book, open = false, spread = 0, centerWhenOpen = true, onLeafCount, ...group }: Book3DProps) {
  const T = Math.min(Math.max(book.dimensions?.thickness ?? 0.26, 0.14), 0.42);
  const coverPivot = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const coverAngle = useRef(0);
  const [everOpened, setEverOpened] = useState(open);
  useEffect(() => { if (open) setEverOpened(true); }, [open]);

  const [wrapReady, setWrapReady] = useState(() => !book.cover.wrap || !!wrapImage(book));
  useEffect(() => {
    if (wrapReady) return;
    let alive = true;
    loadWrap(book).then(() => alive && setWrapReady(true));
    return () => { alive = false; };
  }, [book, wrapReady]);

  const leafCount = Math.min(MAX_LEAVES, Math.ceil((book.sample?.length ?? 0) / 2));
  useEffect(() => onLeafCount?.(leafCount), [leafCount, onLeafCount]);

  const mats = useMemo(() => {
    const [bg, bg2] = book.cover.palette;
    const coverColor = new THREE.Color(bg);
    const edgeColor = new THREE.Color(bg2).lerp(new THREE.Color(bg), 0.5);
    const front = coverTexture(book);
    const w = wrapImage(book) ? ':w' : '';
    const back = canvasTexture(`back:${book.id}:${book.cover.palette.join()}${w}`, () => backCanvas(book));
    const spine = canvasTexture(`spine:${book.id}:${book.cover.palette.join()}:${book.title}${w}`, () => spineCanvas(book));
    const endpaper = canvasTexture(`end:${book.id}:${book.cover.palette.join()}`, () => endpaperCanvas(book));
    const edgeV = canvasTexture('edge', pageEdgeCanvas);
    const edgeH = canvasTexture('edge-h', () => {
      const src = pageEdgeCanvas();
      const c = document.createElement('canvas'); c.width = src.height; c.height = src.width;
      const ctx = c.getContext('2d')!; ctx.translate(c.width / 2, c.height / 2); ctx.rotate(Math.PI / 2); ctx.drawImage(src, -src.width / 2, -src.height / 2);
      return c;
    });
    const board = (map?: THREE.Texture) => new THREE.MeshPhysicalMaterial({
      color: map ? 0xffffff : coverColor, map: map ?? null, roughness: 0.42, metalness: 0.02, clearcoat: 0.7, clearcoatRoughness: 0.28,
    });
    const edge = new THREE.MeshStandardMaterial({ color: edgeColor, roughness: 0.6 });
    const paper = new THREE.MeshStandardMaterial({ color: '#f3ead6', roughness: 0.95 });
    const inside = new THREE.MeshStandardMaterial({ map: endpaper, roughness: 0.8 });
    return {
      // Box face order: +x, -x, +y, -y, +z, -z
      front: [edge, edge, edge, edge, board(front), inside],
      back: [edge, edge, edge, edge, inside, board(back)],
      spine: [edge, board(spine), edge, edge, edge, edge],
      block: [
        new THREE.MeshStandardMaterial({ map: edgeV, roughness: 0.9 }),
        paper,
        new THREE.MeshStandardMaterial({ map: edgeH, roughness: 0.9 }),
        new THREE.MeshStandardMaterial({ map: edgeH, roughness: 0.9 }),
        paper, paper,
      ],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id, book.cover.image, book.cover.style, book.cover.palette.join(), book.title, wrapReady]);

  useEffect(() => () => {
    for (const list of Object.values(mats)) for (const m of list) m.dispose();
  }, [mats]);

  const turned = Math.max(0, Math.min(spread, leafCount));
  const blockW = BOOK_W - 0.05;
  const blockH = BOOK_H - 0.07;
  const blockT = T - COVER_T * 2;
  const pageTop = blockT / 2;

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    const target = open ? Math.PI + 0.01 : 0;
    coverAngle.current = THREE.MathUtils.damp(coverAngle.current, target, open ? 3.2 : 4.2, d);
    if (coverPivot.current) {
      coverPivot.current.rotation.y = -coverAngle.current;
      // As the board swings past vertical, the hinge settles to table level so the
      // open cover lies flat beneath the turned pages (like a real hardback).
      const k = THREE.MathUtils.clamp((coverAngle.current - Math.PI / 2) / (Math.PI / 2), 0, 1);
      const eased = k * k * (3 - 2 * k);
      coverPivot.current.position.z = THREE.MathUtils.lerp(T / 2 - COVER_T / 2, -T / 2 + COVER_T / 2, eased);
      coverPivot.current.position.x = THREE.MathUtils.lerp(0, -COVER_T, eased);
    }
    if (root.current && centerWhenOpen) {
      const k = Math.min(1, coverAngle.current / Math.PI);
      root.current.position.x = THREE.MathUtils.lerp(-BOOK_W / 2, 0, k);
    }
  });

  return (
    <group {...group}>
      <group ref={root} position={[-BOOK_W / 2, 0, 0]}>
        {/* back board */}
        <mesh material={mats.back} position={[BOOK_W / 2, 0, -T / 2 + COVER_T / 2]} castShadow receiveShadow>
          <boxGeometry args={[BOOK_W, BOOK_H, COVER_T]} />
        </mesh>
        {/* spine */}
        <mesh material={mats.spine} position={[-COVER_T / 2 + 0.002, 0, 0]} castShadow>
          <boxGeometry args={[COVER_T, BOOK_H, T]} />
        </mesh>
        {/* page block */}
        <mesh material={mats.block} position={[blockW / 2 + 0.01, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[blockW, blockH, blockT]} />
        </mesh>
        {/* turning leaves (only built once the book has been opened) */}
        {everOpened && Array.from({ length: leafCount }, (_, i) => {
          const isTurned = i < turned && open;
          const target = isTurned ? Math.PI - 0.012 - i * 0.006 : 0;
          const z = pageTop + 0.0015 * (leafCount - i) + (isTurned ? 0.001 * i : 0);
          return <Leaf key={i} book={book} index={i} width={blockW - 0.01} height={blockH - 0.01} target={target} z={z} />;
        })}
        {/* front board, hinged at the spine */}
        <group ref={coverPivot} position={[0, 0, T / 2 - COVER_T / 2]}>
          <mesh material={mats.front} position={[BOOK_W / 2, 0, 0]} castShadow>
            <boxGeometry args={[BOOK_W, BOOK_H, COVER_T]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
