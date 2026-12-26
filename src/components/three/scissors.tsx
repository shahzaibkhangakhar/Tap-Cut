"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

/** A dark room with a few light panels: polished steel needs contrast to reflect. */
function buildRoom() {
  const room = new THREE.Scene();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const panel = (colour: string, power: number, at: [number, number, number], size: [number, number, number], side: THREE.Side) => {
    const material = new THREE.MeshBasicMaterial({ side });
    material.color.set(colour).multiplyScalar(power);
    const mesh = new THREE.Mesh(box, material);
    mesh.position.set(...at);
    mesh.scale.set(...size);
    room.add(mesh);
  };
  panel("#a9bfc7", 1.1, [0, 0, 0], [20, 20, 20], THREE.BackSide);
  panel("#ffffff", 9, [0, 9, 2], [14, 0.3, 4], THREE.FrontSide);
  panel("#ffffff", 6, [-9, 2, 4], [0.3, 10, 3], THREE.FrontSide);
  panel("#dff2f8", 5, [2, 3, 9.5], [7, 1.6, 0.3], THREE.FrontSide);
  panel("#0a2027", 0.4, [0, -5, 9], [18, 7, 0.3], THREE.FrontSide);
  panel("#e2662a", 2.2, [9, -3, 2], [0.3, 7, 6], THREE.FrontSide);
  const dispose = () => {
    box.dispose();
    room.traverse((o) => o instanceof THREE.Mesh && (o.material as THREE.Material).dispose());
  };
  return { room, dispose };
}

/** Reflections for the steel, generated in the browser instead of downloaded. */
export function StudioLight() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl);
    const { room, dispose } = buildRoom();
    const target = generator.fromScene(room, 0.01);
    dispose();
    scene.environment = target.texture;
    return () => {
      scene.environment = null;
      target.dispose();
      generator.dispose();
    };
  }, [gl, scene]);
  return <directionalLight position={[-4, 6, 6]} intensity={2.2} />;
}

/** One half: blade towards -x, handle towards +x, pivot at the origin. */
function useHalf() {
  return useMemo(() => {
    const blade = new THREE.Shape();
    blade.moveTo(-2.5, 0.0);
    blade.quadraticCurveTo(-1.3, 0.21, 0.05, 0.19);
    blade.bezierCurveTo(0.45, 0.17, 0.7, 0.02, 1.12, -0.13);
    blade.lineTo(1.12, -0.29);
    blade.bezierCurveTo(0.7, -0.2, 0.4, -0.1, 0.05, -0.1);
    blade.lineTo(-2.5, -0.02);
    const steel = new THREE.ExtrudeGeometry(blade, {
      depth: 0.035,
      bevelEnabled: true,
      bevelSize: 0.045,
      bevelThickness: 0.05,
      bevelSegments: 8,
      curveSegments: 32,
    });
    const ring = new THREE.TorusGeometry(0.34, 0.068, 20, 64);
    ring.scale(1.22, 1, 1);
    ring.translate(1.47, -0.33, 0.02);
    return { steel, ring };
  }, []);
}

type Props = {
  /** Where the blades should meet, in world units. */
  target: RefObject<THREE.Vector3>;
  /** Set to true to close the blades once. */
  snap: RefObject<boolean>;
  size: number;
  motion: boolean;
};

export function Scissors({ target, snap, size, motion }: Props) {
  const { steel, ring } = useHalf();
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#e6edf0", metalness: 1, roughness: 0.14 }),
    [],
  );
  const group = useRef<THREE.Group>(null);
  const upper = useRef<THREE.Group>(null);
  const lower = useRef<THREE.Group>(null);
  const since = useRef(9);
  const time = useRef(0);

  useEffect(
    () => () => {
      steel.dispose();
      ring.dispose();
      material.dispose();
    },
    [steel, ring, material],
  );

  useFrame((_, rawDelta) => {
    const g = group.current;
    if (!g || !upper.current || !lower.current) return;
    const delta = Math.min(rawDelta, 0.05);
    time.current += delta;
    since.current += delta;
    if (snap.current) {
      snap.current = false;
      since.current = 0;
    }
    const t = time.current;
    const float = motion ? 1 : 0;
    const follow = 1 - Math.exp(-delta * 11);
    const goalX = target.current.x + 1.25 * size;
    const goalY = target.current.y + Math.sin(t * 1.1) * 0.05 * float;
    const speed = goalX - g.position.x;
    g.position.x += speed * follow;
    g.position.y += (goalY - g.position.y) * follow;
    g.position.z = target.current.z;
    g.rotation.set(
      -0.42 + Math.sin(t * 0.7) * 0.05 * float,
      0.3 + THREE.MathUtils.clamp(speed * 0.12, -0.35, 0.35),
      0.1 + Math.sin(t * 0.9) * 0.025 * float,
    );
    // Shut fast, open slowly.
    const s = since.current;
    const shut = s < 0.09 ? s / 0.09 : Math.max(0, 1 - (s - 0.09) / 0.45);
    const angle = 0.3 * (1 - shut) + 0.015;
    upper.current.rotation.z = -angle;
    lower.current.rotation.z = angle;
  });

  return (
    <group ref={group} scale={size}>
      <group ref={upper} position-z={0.07}>
        <mesh geometry={steel} material={material} />
        <mesh geometry={ring} material={material} />
      </group>
      <group ref={lower} position-z={-0.07}>
        <group scale-y={-1}>
          <mesh geometry={steel} material={material} />
          <mesh geometry={ring} material={material} />
        </group>
      </group>
      <mesh position={[0, 0.03, 0.17]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.085, 0.085, 0.09, 32]} />
        <meshStandardMaterial color="#c4571f" metalness={0.9} roughness={0.3} />
      </mesh>
    </group>
  );
}
