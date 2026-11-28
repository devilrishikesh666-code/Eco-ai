import React, { useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useFrame } from "@react-three/fiber";

const h = React.createElement;
const colors = ["#ff6fae", "#38bdf8", "#ffb020", "#7c4dff"];

function AnimeKnot() {
  const ref = useRef(null);
  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.x += delta * 0.28;
    ref.current.rotation.y += delta * 0.42;
    ref.current.position.y = 0.72 + Math.sin(state.clock.elapsedTime * 1.2) * 0.08;
  });
  return h(
    "mesh",
    { ref, position: [-1.25, 0.72, -0.2], scale: 1.18 },
    h("torusKnotGeometry", { args: [1.18, 0.32, 180, 24] }),
    h("meshStandardMaterial", { color: "#7c4dff", roughness: 0.22, metalness: 0.35, emissive: "#7c4dff", emissiveIntensity: 0.16 })
  );
}

function Rings() {
  const a = useRef(null);
  const b = useRef(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (a.current) a.current.rotation.z = t * 0.22;
    if (b.current) b.current.rotation.z = -t * 0.16;
  });
  return h(
    React.Fragment,
    null,
    h(
      "mesh",
      { ref: a, rotation: [Math.PI / 2.35, 0, 0] },
      h("torusGeometry", { args: [2.35, 0.022, 12, 180] }),
      h("meshBasicMaterial", { color: "#ff6fae", transparent: true, opacity: 0.72 })
    ),
    h(
      "mesh",
      { ref: b, rotation: [Math.PI / 4, Math.PI / 3, 0] },
      h("torusGeometry", { args: [2.65, 0.018, 12, 180] }),
      h("meshBasicMaterial", { color: "#38bdf8", transparent: true, opacity: 0.55 })
    )
  );
}

function Orb({ index }) {
  const ref = useRef(null);
  const angle = (index / 18) * Math.PI * 2;
  const radius = 1.65 + (index % 4) * 0.16;
  const speed = 0.35 + (index % 5) * 0.06;
  const lift = Math.sin(angle * 2) * 0.35;
  const color = colors[index % colors.length];
  useFrame((state) => {
    if (!ref.current) return;
    const a = angle + state.clock.elapsedTime * speed;
    ref.current.position.set(Math.cos(a) * radius, Math.sin(a * 1.4) * 0.55 + lift, Math.sin(a) * 0.75);
  });
  return h(
    "mesh",
    { ref },
    h("sphereGeometry", { args: [0.09, 20, 20] }),
    h("meshStandardMaterial", { color, roughness: 0.18, metalness: 0.25, emissive: color, emissiveIntensity: 0.35 })
  );
}

function Stars() {
  const ref = useRef(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i += 1) {
      arr[i * 3] = (Math.random() - 0.5) * 6.4;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 4.6;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 3.2;
    }
    return arr;
  }, []);
  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.035;
  });
  return h(
    "points",
    { ref },
    h(
      "bufferGeometry",
      null,
      h("bufferAttribute", { attach: "attributes-position", args: [positions, 3] })
    ),
    h("pointsMaterial", { color: "#ffffff", size: 0.035, transparent: true, opacity: 0.82 })
  );
}

function Scene() {
  const group = useRef(null);
  useFrame((state) => {
    if (!group.current) return;
    group.current.rotation.y += (state.pointer.x * 0.35 - group.current.rotation.y) * 0.045;
    group.current.rotation.x += (-state.pointer.y * 0.22 - group.current.rotation.x) * 0.045;
  });
  return h(
    React.Fragment,
    null,
    h("ambientLight", { intensity: 1.7 }),
    h("pointLight", { position: [-2.4, 2.2, 3.5], intensity: 18, color: "#ff6fae" }),
    h("pointLight", { position: [2.6, -1.4, 3.2], intensity: 14, color: "#38bdf8" }),
    h(
      "group",
      { ref: group },
      h(AnimeKnot),
      h(Rings),
      Array.from({ length: 18 }, (_, i) => h(Orb, { key: i, index: i }))
    ),
    h(Stars)
  );
}

const rootElement = document.getElementById("r3fRoot");
if (rootElement) {
  createRoot(rootElement).render(
    h(
      Canvas,
      {
        dpr: [1, 1.8],
        camera: { position: [0, 0.15, 7.2], fov: 42 },
        gl: { alpha: true, antialias: true },
        style: { width: "100%", height: "100%" }
      },
      h(Scene)
    )
  );
}
