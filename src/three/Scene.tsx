import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { P, asset, isPoster, openCard } from "../lib/state";
import { CARDS, CARD_ASPECT, backTexture, frontTexture } from "./cards";

const { lerp, clamp, damp } = THREE.MathUtils;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const backOut = (x: number) => {
  const c1 = 1.4;
  return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

const POSTER = isPoster();
const SKILL_GROUPS = [0, 1, 2].map((g) => CARDS.map((c, i) => (c.group === g ? i : -1)).filter((i) => i >= 0));

/** Values the frame loop shares between objects. */
const F = { visible: 1, start: -1 };

function useLayout() {
  const { size, viewport, camera } = useThree();
  const vp = viewport.getCurrentViewport(camera, [0, 0, 0]);
  // Phones and portrait tablets use the stacked layout: 3D on top, text below
  const mobile = size.width < 768 || size.width / size.height < 0.9;
  return { w: vp.width, h: vp.height, mobile, px: vp.width / size.width, sw: size.width };
}

function anchorOf(w: number, h: number, mobile: boolean) {
  return mobile ? new THREE.Vector3(0, h * 0.27, 0) : new THREE.Vector3(Math.min(w * 0.24, 3.6), -0.15, 0);
}

const tilt = new THREE.Euler();
const tmp = new THREE.Vector3();
const proj = new THREE.Vector3();

function Portrait({ onReady }: { onReady: () => void }) {
  const ref = useRef<THREE.Mesh>(null!);
  const group = useRef<THREE.Group>(null!);
  const { w, h, mobile } = useLayout();
  const [maps, setMaps] = useState<{ photo: THREE.Texture } | null>(null);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.loadAsync(asset("relief/portrait-bw.webp")).then(
      (photo) => {
        photo.colorSpace = THREE.SRGBColorSpace;
        photo.anisotropy = 4;
        setMaps({ photo });
      },
      () => {} // without the photo the flat poster simply stays in place
    );
  }, []);

  useEffect(() => {
    if (!maps) return;
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(onReady)));
    return () => cancelAnimationFrame(id);
  }, [maps, onReady]);

  const geo = useMemo(() => new THREE.PlaneGeometry(2.4, 3), []);

  useFrame((_, dt) => {
    if (!ref.current) return;
    const hp = smooth(0, 1, P.hero);
    const cp = smooth(0, 1, P.contact);
    let o = lerp(1, 0.4, hp) * (1 - smooth(0, 0.4, P.skills)) * (1 - smooth(0, 0.6, P.skillsOut));
    o = Math.max(o, cp);
    const mat = ref.current.material as THREE.MeshStandardMaterial;
    mat.opacity = o;
    ref.current.visible = o > 0.01;
    const a = anchorOf(w, h, mobile);
    group.current.position.copy(a);
    group.current.scale.setScalar(mobile ? Math.min(0.85, w / 5.5) : Math.min(1.45, h / 4.4));
    const tw = POSTER ? 0 : clamp(1 - hp + cp, 0, 1);
    const ry = -0.35 * hp * (1 - cp) + P.pointerX * 0.25 * tw;
    const rx = -P.pointerY * 0.16 * tw;
    group.current.rotation.y = damp(group.current.rotation.y, ry, 4, dt);
    group.current.rotation.x = damp(group.current.rotation.x, rx, 4, dt);
    F.visible = Math.max(F.visible, o);
  });

  if (!maps) return null;
  return (
    <group ref={group}>
      <mesh ref={ref} geometry={geo} position={[0, 0, -0.2]}>
        <meshStandardMaterial
          map={maps.photo}
          emissive="#ffffff"
          emissiveMap={maps.photo}
          emissiveIntensity={0.8}
          roughness={1}
          metalness={0}
          transparent
          alphaTest={0.02}
        />
      </mesh>
    </group>
  );
}

function Cards() {
  const { w, h, mobile, px, sw } = useLayout();
  const groups = useRef<(THREE.Group | null)[]>([]);
  const hovered = useRef(-1);
  const lift = useRef<number[]>(CARDS.map(() => 0));
  const rects = useRef<{ x: number; y: number; r: number; z: number; on: boolean }[]>(CARDS.map(() => ({ x: 0, y: 0, r: 0, z: 0, on: false })));

  // Screen-space picking: the canvas sits under the HTML, so hit-test the cards ourselves.
  useEffect(() => {
    const pick = (cx: number, cy: number) => {
      let best = -1;
      let bz = -Infinity;
      rects.current.forEach((r, i) => {
        if (r.on && Math.abs(cx - r.x) < r.r && Math.abs(cy - r.y) < r.r * CARD_ASPECT && r.z > bz) {
          best = i;
          bz = r.z;
        }
      });
      return best;
    };
    const blocked = (t: EventTarget | null) => t instanceof Element && !!t.closest("a, button, input, [role=dialog], header, nav");
    const canPick = () => P.hero < 0.3 || P.contact > 0.7;
    const onMove = (e: PointerEvent) => {
      const i = !blocked(e.target) && canPick() ? pick(e.clientX, e.clientY) : -1;
      if (i !== hovered.current) {
        hovered.current = i;
        document.body.style.cursor = i >= 0 ? "pointer" : "";
      }
    };
    const onClick = (e: MouseEvent) => {
      if (blocked(e.target) || !canPick()) return;
      const i = pick(e.clientX, e.clientY);
      if (i >= 0) openCard(P.open === i ? -1 : i);
      else if (P.open >= 0) openCard(-1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
    };
  }, []);
  const [tex, setTex] = useState<{ front: THREE.Texture[]; back: (THREE.Texture | null)[] } | null>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(1.1, 1.1 * CARD_ASPECT), []);

  useEffect(() => {
    let live = true;
    Promise.all([
      document.fonts.load('500 50px "Geist"'),
      document.fonts.load('600 150px "Bricolage Grotesque"'),
    ])
      .catch(() => null)
      .then(() => {
        if (!live) return;
        setTex({
          front: CARDS.map((c) => frontTexture(c.word)),
          back: CARDS.map((c) => (c.back ? backTexture(c.back.big, c.back.small) : null)),
        });
      });
    return () => {
      live = false;
    };
  }, []);

  useFrame((state, dt) => {
    if (!tex) return;
    if (F.start < 0) F.start = state.clock.elapsedTime;
    const t = POSTER ? 8 : state.clock.elapsedTime;
    const since = POSTER ? 10 : t - F.start;
    const n = mobile ? 6 : 8;
    const hp = smooth(0, 1, P.hero);
    const cp = smooth(0, 1, P.contact);
    const anchor = anchorOf(w, h, mobile);
    const drift = mobile ? new THREE.Vector3(0, -h * 0.02, 0) : new THREE.Vector3(Math.min(w * 0.24, 3.6), -0.35, 0);
    const c = anchor.clone().lerp(drift, hp * (1 - cp));
    const R = (mobile ? Math.min(1.6, w * 0.36) : 2.4) * (1 + 0.2 * hp * (1 - cp));
    const tw = POSTER ? 0 : clamp(1 - hp + cp, 0, 1);
    tilt.set(0.32 - P.pointerY * 0.16 * tw, P.pointerX * 0.25 * tw, -0.1);

    const s = P.about * 4;
    const k = Math.min(3, Math.floor(s));
    const f = s - k;
    const inAbout = P.about > 0 && P.about < 1;
    const flat = mobile || P.skillsFlat > 0;
    const g = flat ? 0 : backOut(smooth(0.05, 0.55, P.skills)) * (1 - cp);
    const colW = Math.min(sw - 112, 1128) / 3;
    const ringA = t * ((Math.PI * 2) / 40) + 0.6;
    const out = smooth(0, 0.6, P.skillsOut);
    const flatSkillsFade = flat ? smooth(0, 0.4, P.skills) * (1 - cp) : 0;

    let any = 0;
    for (let i = 0; i < CARDS.length; i++) {
      const gr = groups.current[i];
      if (!gr) continue;
      if (i >= n) {
        gr.visible = false;
        continue;
      }
      const a = ringA + (i * Math.PI * 2) / n;
      tmp.set(Math.cos(a) * R, Math.sin(t * 0.8 + i * 1.7) * 0.07, Math.sin(a) * R).applyEuler(tilt);
      const pos = tmp.add(c);
      // About: one card comes forward and flips
      const wA = inAbout && i === k ? smooth(0, 0.22, f) * (1 - smooth(0.8, 1, f)) : 0;
      if (wA > 0) {
        const front = mobile ? new THREE.Vector3(0, h * 0.24, 3) : new THREE.Vector3(Math.min(w * 0.2, 3), 0.1, 3.2);
        pos.lerp(front, wA);
      }
      // Skills: cards land on top of the three columns
      let scale = mobile ? 0.7 : 1;
      if (g > 0.001) {
        const members = SKILL_GROUPS[CARDS[i].group];
        const j = members.indexOf(i);
        const m = members.length;
        const gx = (CARDS[i].group - 1) * colW * px + (j - (m - 1) / 2) * 0.62;
        const gy = h * (0.5 - 0.37);
        pos.lerp(new THREE.Vector3(gx, gy, 0.1 + j * 0.02), g);
        scale = lerp(scale, 0.6, Math.min(1, g));
      }
      scale = lerp(scale, mobile ? 1.2 : 1.9, wA);
      // Clicked card lifts forward in front of the portrait
      const wO = (lift.current[i] = damp(lift.current[i], P.open === i ? 1 : 0, 6, dt));
      if (wO > 0.001) {
        const front = mobile ? new THREE.Vector3(0, h * 0.22, 4) : new THREE.Vector3(anchor.x - 1.9, -0.1, 3.4);
        pos.lerp(front, wO);
        scale = lerp(scale, mobile ? 1.1 : 1.3, wO);
      }
      const intro = smooth(0.15 + i * 0.08, 0.75 + i * 0.08, since);
      const dimAbout = inAbout && wA === 0 ? (mobile ? 0.75 : 0.35) * smooth(0, 0.08, P.about) * (1 - smooth(0.92, 1, P.about)) : 0;
      const vis = Math.max(intro * (1 - out) * (1 - flatSkillsFade) * (1 - dimAbout), cp);
      const others = P.open >= 0 && P.open !== i ? 0.3 : 1;
      gr.position.copy(pos);
      gr.scale.setScalar(scale * lerp(0.4, 1, intro) * lerp(0.85, 1, vis));
      gr.rotation.set(0, (Math.PI * smooth(0.12, 0.55, wA) - (pos.x - c.x) * 0.05 * (1 - g)) * (1 - wO), Math.sin(t * 0.6 + i) * 0.03 * (1 - g) * (1 - wO));
      gr.renderOrder = wO > 0.01 ? 10 : 0;
      gr.visible = vis > 0.01;
      const rc = rects.current[i];
      proj.copy(gr.position).project(state.camera);
      rc.x = (proj.x * 0.5 + 0.5) * sw;
      rc.y = (-proj.y * 0.5 + 0.5) * state.size.height;
      rc.r = ((gr.scale.x * 1.1) / 2) * (sw / w) * (10 / (10 - gr.position.z));
      rc.z = gr.position.z;
      rc.on = vis > 0.5 && n > i;
      const hot = hovered.current === i || P.open === i;
      gr.children.forEach((ch) => {
        const mat = (ch as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.opacity = vis * damp(mat.userData.o ?? 1, others, 6, dt);
        mat.userData.o = mat.opacity / Math.max(vis, 0.0001);
        mat.color.setRGB(damp(mat.color.r, hot ? 0.8 : 1, 8, dt), damp(mat.color.g, hot ? 1.15 : 1, 8, dt), damp(mat.color.b, hot ? 1.6 : 1, 8, dt));
      });
      any = Math.max(any, vis);
    }
    F.visible = Math.max(F.visible, any);
  });

  if (!tex) return null;
  return (
    <>
      {CARDS.map((card, i) => (
        <group
          key={card.word}
          ref={(el) => {
            groups.current[i] = el;
          }}
        >
          <mesh geometry={geo}>
            <meshBasicMaterial map={tex.front[i]} transparent depthWrite={false} toneMapped={false} />
          </mesh>
          {tex.back[i] && (
            <mesh geometry={geo} rotation={[0, Math.PI, 0]}>
              <meshBasicMaterial map={tex.back[i]!} transparent depthWrite={false} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
    </>
  );
}

function Particles() {
  const ref = useRef<THREE.Points>(null!);
  const geo = useMemo(() => {
    const n = 280;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 16;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 9;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);
  useFrame((state) => {
    const o = Math.sin(Math.PI * clamp(P.exp, 0, 1));
    const m = ref.current.material as THREE.PointsMaterial;
    m.opacity = o * 0.4;
    ref.current.visible = o > 0.01;
    ref.current.rotation.y = state.clock.elapsedTime * 0.02;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.1) * 0.3;
    F.visible = Math.max(F.visible, o);
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#7A9CC6" size={0.035} transparent depthWrite={false} sizeAttenuation />
    </points>
  );
}

/** Renders on demand: keeps drawing while something is visible, pauses otherwise. */
function Driver() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let id = 0;
    const tick = () => {
      const needed = F.visible > 0.01 || P.contact > 0 || P.skillsOut < 1 || P.exp > 0;
      if (needed && !document.hidden) {
        F.visible = 0;
        invalidate();
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [invalidate]);
  return null;
}

export default function Scene({ onReady }: { onReady: () => void }) {
  const mobile = window.innerWidth < 768;
  return (
    <Canvas
      eventSource={document.getElementById("root")!}
      eventPrefix="client"
      frameloop="demand"
      dpr={[1, mobile ? 1.5 : 2]}
      camera={{ fov: 35, position: [0, 0, 10], near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: POSTER }}
      style={{ position: "absolute", inset: 0 }}
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[-4, 5, 6]} intensity={2.2} color="#f4f8ff" />
      <directionalLight position={[6, 1, -1]} intensity={3.2} color="#7A9CC6" />
      <pointLight position={[-3, -3, 3]} intensity={6} distance={12} color="#7A9CC6" />
      <Portrait onReady={onReady} />
      <Cards />
      <Particles />
      <Driver />
    </Canvas>
  );
}
