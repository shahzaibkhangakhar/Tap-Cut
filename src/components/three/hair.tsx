"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import type { Shade } from "@/config/shades";

/** One strand's resting place. x is -0.5..0.5 of the span, length is 0..1 of the drop. */
export type Strand = { x: number; z: number; clump: number; length: number };

export type Snip = { x: number; y: number };

const vertex = /* glsl */ `
  attribute vec4 aRoot;   // x, z, clump centre, seed
  attribute float aLen;
  attribute vec3 aFall;   // from, to, time of cut

  uniform float uTime, uTop, uSpan, uWave, uFreq, uGather, uMotion, uWidth, uFalling;
  uniform vec3 uPointer;  // x, y, strength

  varying vec3 vTangent, vView;
  varying float vAcross, vSeed, vDepth, vAlong;

  vec3 strand(float s) {
    float seed = aRoot.w;
    // In a gathered lock, neighbours curl out of step with each other.
    float phase = aRoot.z * 37.0 + uGather * 5.0 * sin(aRoot.z * 53.0);
    float loose = smoothstep(0.0, 2.6, s);
    // Strands drift towards the middle of their lock as they fall.
    float x = mix(aRoot.x, aRoot.z, loose * mix(0.72, 0.86, uGather)) * uSpan;
    float z = aRoot.y * mix(1.0, 0.7, loose);
    float open = mix(1.0, smoothstep(-0.5, 1.5, s) * 0.85 + 0.15, uGather);
    x *= open; z *= open;

    float w = uWave * smoothstep(0.0, 1.6, s);
    float a = uFreq * s + phase + (seed - 0.5) * mix(0.9, 0.5, uGather);
    x += sin(a) * w;
    z += cos(a) * w * 0.8;
    x += sin(s * 1.3 + seed * 40.0) * 0.022 * loose;

    float sway = uMotion * s * s * 0.0055;
    x += (sin(uTime * 0.8 + aRoot.z * uSpan * 0.7) + 0.5 * sin(uTime * 1.7 + phase)) * sway;
    z += cos(uTime * 0.6 + phase) * sway;

    vec3 p = vec3(x, uTop - s, z);
    vec2 d = p.xy - uPointer.xy;
    float push = exp(-dot(d, d) * 1.6) * uPointer.z * min(s, 1.0);
    p.x += (d.x > 0.0 ? 1.0 : -1.0) * push * 0.2;
    p.z += push * 0.35;
    return p;
  }

  void main() {
    float t = position.y;
    float s = t * aLen;
    float dt = 0.0;
    if (uFalling > 0.5) {
      s = mix(aFall.x, aFall.y, t);
      dt = uTime - aFall.z;
      if (aFall.y - aFall.x < 0.01 || dt > 3.2 || dt < 0.0) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
    }

    vec3 p = strand(s);
    vec3 tangent = normalize(strand(s + 0.03) - p);

    if (uFalling > 0.5) {
      // Fall with air drag, tumbling about the middle of the cut piece.
      vec3 mid = strand(0.5 * (aFall.x + aFall.y));
      float seed = aRoot.w;
      float turn = (fract(aRoot.z * 91.7) - 0.5) * 1.9 * dt + (seed - 0.5) * 0.7 * dt;
      mat2 r = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
      p.xy = mid.xy + r * (p.xy - mid.xy);
      tangent.xy = r * tangent.xy;
      float k = 1.5 + seed;
      p.y -= 9.0 / k * (dt - (1.0 - exp(-k * dt)) / k);
      p.x += (seed - 0.5) * 0.7 * dt + sin(dt * 4.0 + aRoot.z * 30.0) * 0.06 * dt;
      p.z += (seed - 0.3) * 0.5 * dt;
    }

    vec3 view = normalize(cameraPosition - p);
    vec3 side = normalize(cross(tangent, view));
    float taper = uFalling > 0.5 ? 1.0 : smoothstep(1.02, 0.9, t) * 0.75 + 0.25;
    p += side * position.x * uWidth * (0.65 + aRoot.w * 0.7) * taper;

    vTangent = tangent;
    vView = view;
    vAcross = position.x;
    vSeed = aRoot.w;
    vDepth = aRoot.y;
    vAlong = s;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uDark, uLight;
  uniform float uDepth;
  varying vec3 vTangent, vView;
  varying float vAcross, vSeed, vDepth, vAlong;

  float lobe(vec3 t, vec3 h, float power) {
    float d = dot(t, h);
    return pow(sqrt(max(0.0, 1.0 - d * d)), power);
  }

  void main() {
    vec3 t = normalize(vTangent);
    vec3 v = normalize(vView);
    vec3 side = normalize(cross(t, v));
    vec3 l = normalize(vec3(-0.45, 0.75, 0.75));
    vec3 h = normalize(l + v);

    float td = dot(t, l);
    float diffuse = sqrt(max(0.0, 1.0 - td * td)) * (0.72 + 0.28 * dot(side * vAcross, vec3(-0.8, 0.2, 0.4)));
    float shift = (vSeed - 0.5) * 0.16;
    float gloss = lobe(normalize(t + v * (shift + 0.12)), h, 160.0);
    float glow = lobe(normalize(t + v * (shift - 0.14)), h, 30.0);

    // Hair further back sits in the shadow of the hair in front.
    float shade = smoothstep(-uDepth, uDepth, vDepth);
    float root = smoothstep(-0.2, 1.4, vAlong);
    vec3 base = mix(uDark, uLight, clamp(0.12 + vSeed * 0.36 + shade * 0.34, 0.0, 1.0));
    vec3 c = base * diffuse * (0.3 + 0.7 * shade) * (0.5 + 0.5 * root);
    c += uLight * glow * (0.12 + 0.3 * vSeed) * shade;
    c += mix(uLight, vec3(1.0, 0.95, 0.88), 0.3) * gloss * 0.3 * vSeed * shade;
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

type Props = {
  strands: Strand[];
  segments: number;
  shade: Shade;
  /** World size of the hair: full width and longest drop. */
  span: number;
  drop: number;
  top: number;
  depth: number;
  width: number;
  wave?: number;
  freq?: number;
  gather?: number;
  reach?: number;
  motion: boolean;
  /** World position of the pointer, strength in z. */
  pointer: RefObject<THREE.Vector3>;
  /** Cuts waiting to be applied. */
  snips: RefObject<Snip[]>;
};

export function Hair(props: Props) {
  const { strands, segments, shade, span, drop, top, depth, width, motion, pointer, snips } = props;
  const { wave = 0.05, freq = 2, gather = 0, reach = 0.75 } = props;
  const fallen = useRef<THREE.Mesh>(null);

  const model = useMemo(() => {
    const n = strands.length;
    const strip: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= segments; i++) {
      strip.push(-1, i / segments, 0, 1, i / segments, 0);
      if (i < segments) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const root = new Float32Array(n * 4);
    strands.forEach((s, i) => root.set([s.x, s.z, s.clump, (i * 0.6180339887) % 1], i * 4));

    const geometry = new THREE.InstancedBufferGeometry();
    geometry.instanceCount = n;
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(strip, 3));
    geometry.setIndex(index);
    geometry.setAttribute("aRoot", new THREE.InstancedBufferAttribute(root, 4));
    const len = new THREE.InstancedBufferAttribute(Float32Array.from(strands, (s) => s.length * drop * 0.7), 1).setUsage(THREE.DynamicDrawUsage);
    const fall = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("aLen", len);
    geometry.setAttribute("aFall", fall);

    const shared = {
      uTime: { value: 0 },
      uTop: { value: 0 },
      uSpan: { value: 1 },
      uWave: { value: wave },
      uFreq: { value: freq },
      uGather: { value: 0 },
      uMotion: { value: 1 },
      uWidth: { value: 0.01 },
      uDepth: { value: 1 },
      uPointer: { value: new THREE.Vector3() },
      uDark: { value: new THREE.Color(shade.dark) },
      uLight: { value: new THREE.Color(shade.light) },
    };
    const material = (falling: number) =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: { ...shared, uFalling: { value: falling } },
        side: THREE.DoubleSide,
      });
    return { geometry, len, fall, shared, hanging: material(0), falling: material(1), lastCut: -99 };
    // Look and size changes are eased in useFrame, so only the strands rebuild the model.
    // The hair starts at most of its length and grows the rest of the way in.
  }, [strands, segments]);

  useEffect(
    () => () => {
      model.geometry.dispose();
      model.hanging.dispose();
      model.falling.dispose();
    },
    [model],
  );

  const colours = useMemo(
    () => ({ dark: new THREE.Color(shade.dark), light: new THREE.Color(shade.light) }),
    [shade],
  );

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const { shared: u, len, fall } = model;
    u.uTime.value += delta;
    const now = u.uTime.value;
    const ease = 1 - Math.exp(-delta * 5);

    u.uTop.value = top;
    u.uSpan.value = span;
    u.uGather.value = gather;
    u.uWidth.value = width;
    u.uDepth.value = depth;
    u.uMotion.value = motion ? 1 : 0;
    u.uWave.value += (wave - u.uWave.value) * ease;
    u.uFreq.value += (freq - u.uFreq.value) * ease;
    u.uDark.value.lerp(colours.dark, ease);
    u.uLight.value.lerp(colours.light, ease);
    u.uPointer.value.lerp(pointer.current, 1 - Math.exp(-delta * 9));

    const lengths = len.array as Float32Array;
    const falls = fall.array as Float32Array;

    for (const snip of snips.current.splice(0)) {
      const at = top - snip.y;
      strands.forEach((s, i) => {
        const seed = (i * 0.6180339887) % 1;
        const dx = Math.abs(mixX(s, at) * span - snip.x);
        const cut = at + (seed - 0.5) * 0.09;
        if (dx > reach * (0.92 + seed * 0.16) || cut < 0.12 || cut >= lengths[i]) return;
        falls.set([cut, lengths[i], now], i * 3);
        lengths[i] = cut;
      });
      fall.needsUpdate = true;
      model.lastCut = now;
    }

    // Nothing to draw once the last piece has dropped out of view.
    if (fallen.current) fallen.current.visible = now - model.lastCut < 3.3;

    // Leave the cut alone for a moment, then let it grow back.
    const growing = now - model.lastCut > 4.5;
    let changed = false;
    for (let i = 0; i < strands.length; i++) {
      const goal = strands[i].length * drop;
      const gap = goal - lengths[i];
      if (Math.abs(gap) < 0.002) continue;
      if (gap > 0 && !growing) continue;
      lengths[i] += gap * (1 - Math.exp(-delta * 1.6));
      changed = true;
    }
    if (changed || model.lastCut === now) len.needsUpdate = true;
  });

  return (
    <>
      <mesh geometry={model.geometry} material={model.hanging} frustumCulled={false} />
      <mesh ref={fallen} geometry={model.geometry} material={model.falling} frustumCulled={false} />
    </>
  );
}

function mixX(s: Strand, at: number) {
  const k = Math.min(Math.max(at / 2.6, 0), 1);
  return s.x + (s.clump - s.x) * k * k * (3 - 2 * k) * 0.72;
}

/** Small repeatable random generator, so every visit gets the same hair. */
export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
