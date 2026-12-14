"use client";

import { useEffect, useRef, useState } from "react";
import type * as ThreeNS from "three";
import type { BuildScene } from "./build-sequence-scene";
import { useInView, useReducedMotion } from "./motion";

/* A 3 x 2 bay concrete frame goes up the way a site actually builds it: set out,
   column cages, formwork, pour, beam cages and slab mesh on props, pour — and the
   top floor is left as open reinforcement so the steel stays visible. The crane
   lifts the skip once during the pour. Drag to orbit, scroll or pinch to zoom,
   replay the sequence. Nothing above this figure depends on the render
   succeeding, so the section still reads if WebGL is unavailable. */

type Step = { label: string; title: string };

const STEPS: Step[] = [
  { label: "Set out", title: "Foundation, starters, scaffold" },
  { label: "Floor 1 · steel", title: "12 column cages, 8 bars each" },
  { label: "Floor 1 · formwork", title: "Column forms and walers" },
  { label: "Floor 1 · pour", title: "Columns cast" },
  { label: "Floor 1 · deck", title: "Beam cages, slab mesh, props" },
  { label: "Floor 1 · pour", title: "Beam and slab cast" },
  { label: "Floor 2 · frame", title: "Cages, columns and beams" },
  { label: "Floor 3 · steel", title: "Top floor left open: cages, mesh, caps" },
];

const STAGE_SECONDS = 1.1;
const FADE_SECONDS = 0.3;
const POUR_STAGE = 5;

export function BuildSequence({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const { ref } = useInView<HTMLDivElement>("-8% 0px -8% 0px");
  const reduced = useReducedMotion();
  const replay = useRef<() => void>(() => {});
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (reduced) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const lib = await import("three");
      const { buildBuildScene } = await import("./build-sequence-scene");
      if (disposed || !host.current) return;

      const hostEl = host.current;
      let renderer: ThreeNS.WebGLRenderer;
      try {
        renderer = new lib.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        setFailed(true);
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = lib.PCFSoftShadowMap;
      renderer.toneMapping = lib.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.domElement.style.display = "block";
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      hostEl.appendChild(renderer.domElement);

      const built: BuildScene = buildBuildScene();
      const scene = built.scene;

      // A dusk sky drives both the background and the reflections: enough for
      // steel to read as steel, low enough that the frame models in the sun.
      const skyCanvas = document.createElement("canvas");
      skyCanvas.width = 32;
      skyCanvas.height = 256;
      const skyCtx = skyCanvas.getContext("2d");
      if (skyCtx) {
        const g = skyCtx.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, "#3a5474");
        g.addColorStop(0.34, "#64788c");
        g.addColorStop(0.5, "#b39274");
        g.addColorStop(0.56, "#7a6852");
        g.addColorStop(1, "#2a241d");
        skyCtx.fillStyle = g;
        skyCtx.fillRect(0, 0, 32, 256);
      }
      const skyTex = new lib.CanvasTexture(skyCanvas);
      skyTex.mapping = lib.EquirectangularReflectionMapping;
      skyTex.colorSpace = lib.SRGBColorSpace;
      const pmrem = new lib.PMREMGenerator(renderer);
      const envMap = pmrem.fromEquirectangular(skyTex).texture;
      pmrem.dispose();
      skyTex.dispose();
      scene.environment = envMap;
      scene.background = envMap;
      scene.backgroundIntensity = 1;

      const camera = new lib.PerspectiveCamera(38, 1, 0.1, 220);

      const center = built.bounds.getCenter(new lib.Vector3());
      const size = built.bounds.getSize(new lib.Vector3());
      const siteRadius = size.length() * 0.5;

      let yaw = 0.72;
      let pitch = 0.3;
      let radius = 40;
      let dragX = 0;
      let dragY = 0;
      let pointerId: number | null = null;
      let autoSpin = 0.045;
      let zoomed = false;
      let spinT = 0;
      let baseYaw = yaw;

      const fitRadius = () => {
        const vFov = (camera.fov * Math.PI) / 180;
        const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
        return (siteRadius / Math.sin(Math.min(vFov, hFov) / 2)) * 0.68;
      };

      const applyCamera = () => {
        const cy = center.y * 0.82;
        const cp = Math.cos(pitch);
        camera.position.set(
          center.x + radius * Math.sin(yaw) * cp,
          cy + radius * Math.sin(pitch),
          center.z + radius * Math.cos(yaw) * cp
        );
        camera.lookAt(center.x, cy, center.z);
      };

      const onPointerDown = (e: PointerEvent) => {
        pointerId = e.pointerId;
        dragX = e.clientX;
        dragY = e.clientY;
        autoSpin = 0;
        renderer.domElement.setPointerCapture(e.pointerId);
      };
      const onPointerMove = (e: PointerEvent) => {
        if (pointerId !== e.pointerId) return;
        const dx = e.clientX - dragX;
        const dy = e.clientY - dragY;
        dragX = e.clientX;
        dragY = e.clientY;
        yaw -= dx * 0.006;
        pitch = Math.max(-0.02, Math.min(1.05, pitch + dy * 0.004));
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pointerId === e.pointerId) pointerId = null;
      };
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        zoomed = true;
        const fit = fitRadius();
        radius = Math.max(fit * 0.45, Math.min(fit * 1.9, radius + e.deltaY * 0.02));
      };

      renderer.domElement.addEventListener("pointerdown", onPointerDown);
      renderer.domElement.addEventListener("pointermove", onPointerMove);
      renderer.domElement.addEventListener("pointerup", onPointerUp);
      renderer.domElement.addEventListener("pointercancel", onPointerUp);
      renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

      const resize = () => {
        const w = hostEl.clientWidth;
        const h = hostEl.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (!zoomed) radius = fitRadius();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(hostEl);
      resize();

      const ease = (k: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
      const total = STEPS.length * STAGE_SECONDS;

      let elapsed = 0;
      let playing = true;
      let frame = 0;
      let last = performance.now();
      let logged = false;

      const paint = () => {
        built.stages.forEach((stage, i) => {
          const k = Math.min(1, Math.max(0, (elapsed - i * STAGE_SECONDS) / FADE_SECONDS));
          stage.group.visible = k > 0;
          if (k <= 0) return;
          for (const mat of stage.materials) {
            const target = (mat.userData.baseOpacity as number | undefined) ?? 1;
            mat.opacity = k * target;
          }
        });

        // One crane lift per pour: the skip settles onto the deck.
        const pourK = ease((elapsed - POUR_STAGE * STAGE_SECONDS) / 0.9);
        built.hook.position.y = built.hookBaseY - 1.5 * (1 - pourK);

        // Copper glow on the fresh pour, gone within a second and a half.
        const glowK = Math.max(0, 1 - (elapsed - POUR_STAGE * STAGE_SECONDS) / 1.6);
        const glowMat = built.glow.material as ThreeNS.MeshStandardMaterial;
        glowMat.opacity = glowK * 0.5;
        built.glow.visible = glowK > 0.01;

        const active = Math.min(STEPS.length - 1, Math.floor(elapsed / STAGE_SECONDS));
        setStep((prev) => (prev === active ? prev : active));
      };

      const tick = () => {
        frame = requestAnimationFrame(tick);
        const now = performance.now();
        // Time-based, not frame-based: on a slow device the reveal still takes
        // its nine seconds, it just draws fewer frames on the way.
        const dt = Math.min(0.25, (now - last) / 1000);
        last = now;
        if (playing) {
          elapsed = Math.min(total, elapsed + dt);
          if (elapsed >= total) playing = false;
        }
        if (autoSpin) {
          spinT += dt;
          yaw = baseYaw + Math.sin(spinT * 0.16) * 0.085;
        }
        applyCamera();
        paint();
        renderer.render(scene, camera);
        if (!logged && elapsed >= total) {
          logged = true;
          console.info(
            `[build-sequence] final frame: ${renderer.info.render.calls} draw calls · ${renderer.info.render.triangles} triangles`
          );
        }
      };

      replay.current = () => {
        elapsed = 0;
        playing = true;
        baseYaw = yaw;
        spinT = 0;
        autoSpin = 0.045;
        setStep(0);
      };

      tick();

      let visible = true;
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) visible = entry.isIntersecting;
        },
        { threshold: 0 }
      );
      io.observe(hostEl);

      const guard = window.setInterval(() => {
        if (!visible && frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        } else if (visible && !frame) {
          last = performance.now();
          tick();
        }
      }, 700);

      cleanup = () => {
        window.clearInterval(guard);
        io.disconnect();
        ro.disconnect();
        cancelAnimationFrame(frame);
        renderer.domElement.removeEventListener("pointerdown", onPointerDown);
        renderer.domElement.removeEventListener("pointermove", onPointerMove);
        renderer.domElement.removeEventListener("pointerup", onPointerUp);
        renderer.domElement.removeEventListener("pointercancel", onPointerUp);
        renderer.domElement.removeEventListener("wheel", onWheel);
        scene.traverse((obj) => {
          const mesh = obj as ThreeNS.Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
          const mat = mesh.material as ThreeNS.Material | ThreeNS.Material[] | undefined;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        });
        built.dispose();
        renderer.dispose();
        envMap.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => setFailed(true));

    return () => {
      disposed = true;
      cleanup();
    };
  }, [reduced]);

  const active = reduced ? STEPS[STEPS.length - 1] : (STEPS[step] ?? STEPS[0]);
  const progress = reduced ? 1 : (step + 0.35) / STEPS.length;

  return (
    <figure className={`relative ${className}`}>
      <div
        ref={ref}
        className="relative overflow-hidden border border-line bg-[radial-gradient(120%_90%_at_50%_0%,#3a342b_0%,#1c1915_46%,#0b0a09_100%)]"
      >
        <div ref={host} className="aspect-[4/3] w-full sm:aspect-[16/11]" aria-hidden />

        {!failed && (
          <div className="pointer-events-none absolute left-3 top-3 w-[min(16rem,72%)]">
            <div className="rounded-md border border-white/10 bg-[#0d1219]/85 px-3 py-2 shadow-lg backdrop-blur-sm">
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                <span className="inline-block size-1.5 rounded-full bg-accent" aria-hidden />
                {active.label}
              </p>
              <p className="mt-1 text-[13px] font-medium leading-tight text-white/90">{active.title}</p>
              <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/12">
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-500"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {failed ? (
          <div className="absolute inset-0 grid place-items-center px-6 text-center">
            <p className="max-w-[34ch] text-base leading-[1.6] text-muted">
              The staged model needs WebGL. The drawings on this page do not.
            </p>
          </div>
        ) : (
          <>
            <p className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-md bg-[#0d1219]/80 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/55">
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden>
                <path d="M8 2v4m0 0 3-2m-3 2L5 4M3 12h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              <span className="sm:hidden">Drag to orbit</span>
              <span className="hidden sm:inline">Drag to orbit · Scroll to zoom</span>
            </p>
            <button
              type="button"
              onClick={() => replay.current()}
              className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-md border border-accent/50 bg-[#0d1219] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-accent transition-colors duration-200 hover:border-accent hover:bg-[#1a222c] active:bg-[#0d1219] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1219]"
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden>
                <path d="M13.5 8a5.5 5.5 0 1 1-1.7-3.99M13.5 2v3.2h-3.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Replay
            </button>
            <p aria-live="polite" className="sr-only">
              {active.label}: {active.title}
            </p>
          </>
        )}
      </div>

      <figcaption className="mt-3">
        <span className="t-label text-faint">
          Illustrative construction sequence — not a project, not for construction.
        </span>
      </figcaption>
    </figure>
  );
}
