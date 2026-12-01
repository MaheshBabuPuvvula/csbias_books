/**
 * Large single-book stage used by "Book of the Day" (auto-rotating spotlight)
 * and the product page (drag to rotate, open, turn pages, flip to the back).
 */
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Sparkles, SpotLight } from '@react-three/drei';
import * as THREE from 'three';
import type { Book } from '../../lib/types';
import { Book3D } from './Book3D';
import { LazyCanvas, StudioLights } from './SceneKit';
import { useLowPower } from '../../hooks/media';

interface Controls {
  open: boolean;
  spread: number;
  /** 'front' | 'back' | 'spine' — preset orientations */
  face: 'front' | 'back' | 'spine';
  autoRotate?: boolean;
}

function Stage({ book, controls, onLeafCount }: { book: Book; controls: Controls; onLeafCount?: (n: number) => void }) {
  const ref = useRef<THREE.Group>(null);
  const drag = useRef({ active: false, x: 0, y: 0, ry: 0, rx: 0, vx: 0 });
  const user = useRef({ ry: 0, rx: 0 });
  const { gl, size } = useThree();

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => { drag.current = { ...drag.current, active: true, x: e.clientX, y: e.clientY, ry: user.current.ry, rx: user.current.rx }; };
    const move = (e: PointerEvent) => {
      if (!drag.current.active) return;
      const dx = (e.clientX - drag.current.x) / size.width;
      const dy = (e.clientY - drag.current.y) / size.height;
      user.current.ry = drag.current.ry + dx * Math.PI * 2;
      user.current.rx = THREE.MathUtils.clamp(drag.current.rx + dy * 1.5, -0.6, 0.6);
    };
    const up = () => { drag.current.active = false; };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => { el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, [gl, size]);

  // Reset free rotation when a preset orientation is chosen
  useEffect(() => { user.current = { ry: 0, rx: 0 }; }, [controls.face, controls.open]);

  useFrame(({ clock, pointer }, dt) => {
    if (!ref.current) return;
    const d = Math.min(dt, 0.05);
    const t = clock.elapsedTime;
    const faceY = controls.face === 'back' ? Math.PI : controls.face === 'spine' ? Math.PI / 2 : 0;
    const idle = controls.autoRotate && !controls.open && !drag.current.active ? Math.sin(t * 0.45) * 0.55 : 0;
    const ry = controls.open ? user.current.ry * 0.3 + pointer.x * 0.08 : faceY + user.current.ry + idle + pointer.x * 0.12;
    const rx = controls.open ? -0.12 + user.current.rx * 0.3 : user.current.rx - pointer.y * 0.08;
    ref.current.rotation.y = THREE.MathUtils.damp(ref.current.rotation.y, ry, 3, d);
    ref.current.rotation.x = THREE.MathUtils.damp(ref.current.rotation.x, rx, 3, d);
    ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, Math.sin(t * 0.9) * 0.06, 2, d);
    const s = controls.open ? (size.width < 640 ? 0.95 : 1.12) : 1.25;
    ref.current.scale.setScalar(THREE.MathUtils.damp(ref.current.scale.x, s, 3, d));
  });

  return (
    <group ref={ref}>
      <Book3D book={book} open={controls.open} spread={controls.spread} onLeafCount={onLeafCount} />
    </group>
  );
}

export default function ShowcaseScene({ book, controls, onLeafCount, spotlight = true, className = 'absolute inset-0' }: {
  book: Book; controls: Controls; onLeafCount?: (n: number) => void; spotlight?: boolean; className?: string;
}) {
  const low = useLowPower();
  return (
    <LazyCanvas className={className} camera={{ position: [0, 0.4, 7.4], fov: 32 }}>
      <StudioLights intensity={spotlight ? 0.8 : 1} />
      {spotlight && (
        <SpotLight position={[0, 5.5, 2]} angle={0.42} penumbra={0.6} intensity={60} distance={12} attenuation={6} anglePower={4} color="#ffe3a8" opacity={0.55} />
      )}
      <Stage book={book} controls={controls} onLeafCount={onLeafCount} />
      <ContactShadows position={[0, -1.75, 0]} opacity={0.5} scale={8} blur={2.6} far={3} />
      <Sparkles count={low ? 30 : 70} scale={[6, 5, 4]} size={2.4} speed={0.3} opacity={0.6} color="#f3dc9a" />
    </LazyCanvas>
  );
}
