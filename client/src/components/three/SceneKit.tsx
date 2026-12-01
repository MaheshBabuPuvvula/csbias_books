import { useEffect, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useInView, useLowPower } from '../../hooks/media';

/** Studio lighting built from Lightformers — no HDR download required. */
export function StudioLights({ warm = '#ffd9a0', rim = '#9b2f45', intensity = 1 }: { warm?: string; rim?: string; intensity?: number }) {
  return (
    <>
      <ambientLight intensity={0.35 * intensity} />
      <directionalLight position={[3, 5, 6]} intensity={1.6 * intensity} color={warm} castShadow={false} />
      <pointLight position={[-5, 1, 2]} intensity={14 * intensity} color={rim} distance={14} />
      <pointLight position={[5, -2, 3]} intensity={8 * intensity} color="#d4af37" distance={12} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.4} color="#fff1d6" position={[0, 4, 4]} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#d4af37" position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="ring" intensity={1.5} color="#9b2f45" position={[5, 1, -2]} scale={3} />
      </Environment>
    </>
  );
}

/** Eases the camera toward the pointer for a subtle parallax "handheld" feel. */
export function PointerRig({ strength = 0.5, base = [0, 0, 9] as [number, number, number], scrollRef }: {
  strength?: number; base?: [number, number, number]; scrollRef?: React.RefObject<number>;
}) {
  const { camera, pointer } = useThree();
  const look = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    const s = scrollRef?.current ?? 0;
    const d = Math.min(dt, 0.05);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, base[0] + pointer.x * strength, 2.5, d);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, base[1] + pointer.y * strength * 0.6 - s * 2.2, 2.5, d);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, base[2] + s * 3.5, 2.5, d);
    look.current.set(0, -s * 1.2, 0);
    camera.lookAt(look.current);
  });
  return null;
}

/** A Canvas that pauses rendering when scrolled out of view and scales down on low-power devices. */
export function LazyCanvas({ children, className, camera = { position: [0, 0, 9], fov: 35 }, onReady }: {
  children: ReactNode; className?: string; camera?: { position: [number, number, number]; fov: number }; onReady?: () => void;
}) {
  const [ref, inView] = useInView<HTMLDivElement>('100px', true);
  const low = useLowPower();
  useEffect(() => { onReady?.(); }, [onReady]);
  return (
    <div ref={ref} className={className}>
      <Canvas
        frameloop={inView ? 'always' : 'never'}
        dpr={low ? [1, 1.25] : [1, 1.8]}
        camera={camera}
        gl={{ antialias: !low, alpha: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping }}
        style={{ touchAction: 'pan-y' }}
      >
        {children}
      </Canvas>
    </div>
  );
}
