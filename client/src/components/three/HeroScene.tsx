/**
 * Hero stage: a single book that keeps telling its own story — it rests,
 * opens, turns its pages one by one, turns them back and closes, then repeats.
 */
import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { Book } from '../../lib/types';
import { Book3D } from './Book3D';
import { LazyCanvas, StudioLights } from './SceneKit';
import { useLowPower } from '../../hooks/media';

export type HeroPhase = 'closed' | 'opening' | 'reading' | 'closing';

/** Drives the open → turn pages → close loop. */
function useReadingLoop(leaves: number, paused: boolean, onPhase?: (p: HeroPhase, spread: number) => void) {
  const [open, setOpen] = useState(false);
  const [spread, setSpread] = useState(0);
  useEffect(() => {
    if (paused || leaves === 0) return;
    const timers: number[] = [];
    let t = 0;
    const at = (ms: number, fn: () => void) => { t += ms; timers.push(window.setTimeout(fn, t)); };
    const cycle = () => {
      t = 0;
      at(1800, () => { setOpen(true); setSpread(0); onPhase?.('opening', 0); });
      for (let i = 1; i <= leaves; i++) at(i === 1 ? 2000 : 2300, () => { setSpread(i); onPhase?.('reading', i); });
      at(2600, () => { setSpread(0); onPhase?.('closing', 0); });
      at(1600, () => { setOpen(false); onPhase?.('closed', 0); });
      at(1800, cycle);
    };
    cycle();
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaves, paused]);
  return { open, spread };
}

function ReadingBook({ book, scrollRef, onPhase, onClick, paused }: {
  book: Book; scrollRef: React.RefObject<number>; onPhase?: (p: HeroPhase, spread: number) => void; onClick?: () => void; paused: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const { size, viewport } = useThree();
  const [leaves, setLeaves] = useState(0);
  const [hover, setHover] = useState(false);
  const { open, spread } = useReadingLoop(leaves, paused, onPhase);

  const wide = size.width >= 1024;
  // Desktop: the book lives in the right half. Phones/tablets: centred below the copy.
  const layout = wide
    ? { x: Math.min(viewport.width * 0.24, 2.6), y: 0.1, s: Math.min(1.45, viewport.height / 4.2) }
    : (() => {
        // anchor the book to the bottom of the hero, below the copy and buttons
        const s = Math.min(0.9, viewport.width / 3.6, viewport.height / 7);
        return { x: 0, y: -viewport.height / 2 + 1.25 * s + 0.35, s };
      })();

  useFrame(({ clock, pointer }, dt) => {
    const g = ref.current;
    if (!g) return;
    const d = Math.min(dt, 0.05);
    const t = clock.elapsedTime;
    const s = scrollRef.current ?? 0;
    // closed: a gentle three-quarter turn so the spine and page edges show; open: face the reader
    const ry = open ? pointer.x * 0.08 : -0.42 + Math.sin(t * 0.5) * 0.12 + pointer.x * 0.25;
    const rx = open ? -0.32 - pointer.y * 0.05 : 0.04 - pointer.y * 0.12;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, ry, 2.2, d);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, rx, 2.2, d);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, open ? 0 : 0.05, 2, d);
    g.position.x = THREE.MathUtils.damp(g.position.x, layout.x + (open && wide ? -0.15 : 0), 2.5, d);
    g.position.y = THREE.MathUtils.damp(g.position.y, layout.y + Math.sin(t * 0.8) * 0.06 + s * 1.6, 2.5, d);
    const target = layout.s * (hover ? 1.03 : 1) * (open ? (wide ? 0.95 : 0.85) : 1);
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, target, 3, d));
  });

  return (
    <group
      ref={ref}
      position={[layout.x, layout.y, 0]}
      scale={layout.s}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
    >
      <Book3D book={book} open={open} spread={spread} onLeafCount={setLeaves} />
    </group>
  );
}

/** Slow camera drift + scroll pull-back (no pointer-chasing; the book itself reacts to the cursor). */
function CameraDrift({ scrollRef }: { scrollRef: React.RefObject<number> }) {
  const { camera } = useThree();
  useFrame(({ clock }, dt) => {
    const s = scrollRef.current ?? 0;
    const d = Math.min(dt, 0.05);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, Math.sin(clock.elapsedTime * 0.15) * 0.25, 1.5, d);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, 9 + s * 2.5, 2.5, d);
    camera.lookAt(0, s * 0.8, 0);
  });
  return null;
}

export default function HeroScene({ book, scrollRef, onPhase, onSelect, paused = false }: {
  book: Book; scrollRef: React.RefObject<number>; onPhase?: (p: HeroPhase, spread: number) => void; onSelect?: (b: Book) => void; paused?: boolean;
}) {
  const low = useLowPower();
  return (
    <LazyCanvas className="absolute inset-0" camera={{ position: [0, 0, 9], fov: 35 }}>
      <StudioLights warm="#ffd7a0" rim="#7a2335" intensity={0.95} />
      {/* warm reading-lamp key light from the upper right */}
      <spotLight position={[4, 6, 6]} angle={0.5} penumbra={0.8} intensity={70} distance={20} color="#ffcf8a" />
      <CameraDrift scrollRef={scrollRef} />
      <ReadingBook book={book} scrollRef={scrollRef} onPhase={onPhase} onClick={() => onSelect?.(book)} paused={paused} />
      {!low && <ContactShadows position={[0, -2.3, 0]} opacity={0.55} scale={14} blur={2.8} far={5} color="#000000" />}
      <Sparkles count={low ? 30 : 70} scale={[12, 7, 5]} size={low ? 2 : 2.6} speed={0.2} opacity={0.55} color="#e8c27a" />
    </LazyCanvas>
  );
}
