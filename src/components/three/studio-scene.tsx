"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Shade } from "@/config/shades";
import { Hair, random, type Snip, type Strand } from "./hair";
import { StudioLight } from "./scissors";
import { useStage } from "./use-stage";

export type Look = { length: number; wave: number; freq: number; shade: Shade };

function buildLock(): Strand[] {
  const rand = random(21);
  return Array.from({ length: 9000 }, () => {
    const angle = rand() * Math.PI * 2;
    const r = Math.sqrt(rand());
    const x = Math.cos(angle) * r * 0.5;
    const z = Math.sin(angle) * r * 0.42;
    // Locks in front are offset from the ones behind, so no gaps line up.
    const row = Math.round(z * 5);
    const clump = (Math.round(x * 11 + row * 0.37) - row * 0.37 + (rand() - 0.5) * 0.04) / 11;
    return { x, clump, z, length: 1 - 0.07 * rand() - 0.07 * r * r };
  });
}

function Scene({ look, motion }: { look: Look; motion: boolean }) {
  const { width, height } = useThree((s) => s.viewport);
  const canvas = useThree((s) => s.gl.domElement);
  const strands = useMemo(buildLock, []);
  const pointer = useRef(new THREE.Vector3());
  const snips = useRef<Snip[]>([]);
  const top = height / 2 - 0.95;

  useEffect(() => {
    const toWorld = (e: MouseEvent) => {
      const box = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - box.left) / box.width - 0.5) * width,
        y: (0.5 - (e.clientY - box.top) / box.height) * height,
      };
    };
    const move = (e: PointerEvent) => {
      const p = toWorld(e);
      if (e.pointerType !== "touch") pointer.current.set(p.x, p.y, 0.8);
    };
    const leave = () => void (pointer.current.z = 0);
    const tap = (e: MouseEvent) => void snips.current.push(toWorld(e));
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("click", tap);
    return () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("click", tap);
    };
  }, [canvas, width, height]);

  return (
    <>
      <StudioLight />
      <Hair
        strands={strands}
        segments={64}
        shade={look.shade}
        span={2}
        drop={(height - 1.35) * look.length}
        top={top}
        depth={0.42}
        width={0.0075}
        wave={look.wave}
        freq={look.freq}
        gather={1}
        reach={1.6}
        motion={motion}
        pointer={pointer}
        snips={snips}
      />
      {/* Steel clip and ring, like a salon's colour swatch */}
      <mesh position={[0, top + 0.06, 0]} scale={[1, 1, 0.62]}>
        <cylinderGeometry args={[0.3, 0.36, 0.44, 64]} />
        <meshStandardMaterial color="#dfe7ea" metalness={1} roughness={0.24} />
      </mesh>
      <mesh position={[0, top + 0.5, 0]}>
        <torusGeometry args={[0.24, 0.035, 20, 64]} />
        <meshStandardMaterial color="#dfe7ea" metalness={1} roughness={0.2} />
      </mesh>
    </>
  );
}

export default function StudioScene({ look }: { look: Look }) {
  const ref = useRef<HTMLDivElement>(null);
  const { visible, motion } = useStage(ref);
  return (
    <div ref={ref} className="scene absolute inset-0">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 32, position: [0, 0, 11] }}
        frameloop={visible ? "always" : "never"}
        style={{ touchAction: "pan-y" }}
      >
        <Scene look={look} motion={motion} />
      </Canvas>
    </div>
  );
}
