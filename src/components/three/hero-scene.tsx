"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Shade } from "@/config/shades";
import { Hair, random, type Snip, type Strand } from "./hair";
import { Scissors, StudioLight } from "./scissors";
import { useStage } from "./use-stage";

const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return k * k * (3 - 2 * k);
};

/** The haircut: a short fringe on the left that sweeps down to full length. */
function haircut(x: number, tall: boolean) {
  return tall ? 0.2 + 0.27 * smooth(0.05, 0.95, x) : 0.12 + 0.76 * smooth(0.26, 0.78, x);
}

function buildStrands(count: number, tall: boolean): Strand[] {
  const rand = random(7);
  const locks = tall ? 34 : 84;
  return Array.from({ length: count }, () => {
    const x = rand();
    const lock = (Math.floor(x * locks + (rand() - 0.5) * 0.7) + 0.5) / locks;
    const layer = rand();
    return {
      x: (x - 0.5) * 1.06,
      clump: (lock - 0.5) * 1.06,
      z: (layer - 0.5) * 0.9,
      // A few shorter strands keep the edge from looking stamped out.
      length: haircut(lock, tall) * (1 - 0.035 * rand() - (rand() > 0.93 ? 0.1 * rand() : 0)),
    };
  });
}

function Scene({ shade, motion }: { shade: Shade; motion: boolean }) {
  const viewport = useThree((s) => s.viewport);
  const size = useThree((s) => s.size);
  const canvas = useThree((s) => s.gl.domElement);
  const { width, height } = viewport;
  const tall = size.width < 768;

  const strands = useMemo(() => buildStrands(tall ? 3000 : 8500, tall), [tall]);
  const pointer = useRef(new THREE.Vector3(0, 0, 0));
  const blades = useRef(new THREE.Vector3(0, 0, 1.4));
  const snips = useRef<Snip[]>([]);
  const snap = useRef(false);

  useEffect(() => {
    const rest = () => {
      blades.current.set(tall ? width * 0.02 : width * 0.13, tall ? height * 0.06 : -height * 0.2, 1.4);
      pointer.current.z = 0;
    };
    rest();
    const toWorld = (e: MouseEvent) => {
      const box = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - box.left) / box.width - 0.5) * width,
        y: (0.5 - (e.clientY - box.top) / box.height) * height,
      };
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const p = toWorld(e);
      pointer.current.set(p.x, p.y, 1);
      blades.current.set(p.x * 0.86, p.y * 0.86, 1.4);
    };
    const tap = (e: MouseEvent) => {
      const p = toWorld(e);
      // The blades float nearer the camera, so bring them in to line up with the tap.
      blades.current.set(p.x * 0.86, p.y * 0.86, 1.4);
      snips.current.push(p);
      snap.current = true;
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", rest);
    canvas.addEventListener("click", tap);
    return () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", rest);
      canvas.removeEventListener("click", tap);
    };
  }, [canvas, width, height, tall]);

  return (
    <>
      <StudioLight />
      <Hair
        strands={strands}
        segments={tall ? 30 : 44}
        shade={shade}
        span={width}
        drop={height}
        top={height / 2 + 0.05}
        depth={0.45}
        width={tall ? 0.0085 : 0.0068}
        wave={0.05}
        freq={1.9}
        reach={tall ? 0.5 : 0.8}
        motion={motion}
        pointer={pointer}
        snips={snips}
      />
      <Scissors target={blades} snap={snap} size={tall ? 0.3 : 0.52} motion={motion} />
    </>
  );
}

export default function HeroScene({ shade }: { shade: Shade }) {
  const ref = useRef<HTMLDivElement>(null);
  const { visible, motion } = useStage(ref);
  return (
    <div ref={ref} className="scene absolute inset-0">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 32, position: [0, 0, 11] }}
        frameloop={visible ? "always" : "never"}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        style={{ touchAction: "pan-y" }}
      >
        <Scene shade={shade} motion={motion} />
      </Canvas>
    </div>
  );
}
