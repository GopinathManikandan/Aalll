import { useEffect, useRef, useState } from 'react';
import type { CropSettings, DetailLevel } from '../types';
import { getGridSizeForDetail } from '../types';
import { buildHeartHaloPoints, extractPortraitMosaic, type PortraitMosaic } from '../lib/portraitEngine';

interface MinecraftPortraitRevealProps {
  photoUrl: string;
  crop: CropSettings;
  detailLevel: DetailLevel;
  /** Starts in 'revealing' mode during Scene 3, switches to 'revealed' in Scene 4 */
  isSettledMode: boolean;
  /** Increment to replay the particle flight animation */
  replayToken: number;
  /** Increment to immediately jump to the fully revealed portrait */
  skipToken: number;
  /** Optional subtle progress callback (0..1) */
  onProgress?: (p: number) => void;
  /** Fires once when the particle reconstruction + heart frame completes */
  onRevealComplete: () => void;
}

interface FlightParticle {
  gx: number;
  gy: number;
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  /** Starting simulated depth (negative = behind, positive = close to camera) */
  sz: number;
  swirl: number;
  startRot: number;
  delay: number;
  duration: number;
  fill: string;
  hiFill: string;
  loFill: string;
  r: number;
  g: number;
  b: number;
  settled: boolean;
  sparkFlash: number;
  glowTint: string;
}

interface TouchSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  isHeart: boolean;
}

const MINI_HEART = [
  '.X.X.',
  'XXXXX',
  '.XXX.',
  '..X..',
];

function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function easeOutBack(t: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function MinecraftPortraitReveal({
  photoUrl,
  crop,
  detailLevel,
  isSettledMode,
  replayToken,
  skipToken,
  onProgress,
  onRevealComplete,
}: MinecraftPortraitRevealProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mosaic, setMosaic] = useState<PortraitMosaic | null>(null);

  const onProgressRef = useRef(onProgress);
  const onRevealCompleteRef = useRef(onRevealComplete);
  onProgressRef.current = onProgress;
  onRevealCompleteRef.current = onRevealComplete;

  const isSettledModeRef = useRef(isSettledMode);
  isSettledModeRef.current = isSettledMode;

  const skipRef = useRef(skipToken);
  const lastReplayTokenRef = useRef(replayToken);
  const touchSparksRef = useRef<TouchSpark[]>([]);
  const lastSparkSpawnRef = useRef(0);

  // Extract pixel-art mosaic whenever photo, crop, or detail changes
  useEffect(() => {
    let active = true;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
    const gridSize = getGridSizeForDetail(detailLevel, isMobile);

    setLoading(true);
    setErrorMsg(null);

    extractPortraitMosaic(photoUrl, crop, gridSize)
      .then((result) => {
        if (!active) return;
        setMosaic(result);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setErrorMsg('Could not load this photo. Please try uploading another image.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [photoUrl, crop, detailLevel]);

  // Main 60 FPS Canvas particle reconstruction & living aura animation
  useEffect(() => {
    if (!mosaic || !canvasRef.current || !containerRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const replayTriggered = replayToken !== lastReplayTokenRef.current;
    lastReplayTokenRef.current = replayToken;
    const alreadySettled = isSettledModeRef.current && !replayTriggered;
    const forceSkip = prefersReduced || skipToken !== skipRef.current || alreadySettled;
    skipRef.current = skipToken;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let viewW = 0;
    let viewH = 0;

    // Offscreen settled canvas keeps frame rate silky-smooth on mobile devices
    const settledCanvas = document.createElement('canvas');
    const settledCtx = settledCanvas.getContext('2d');

    let portraitSize = 300;
    let offsetX = 0;
    let offsetY = 0;
    let cell = 6;
    let gap = 0.5;
    let particles: FlightParticle[] = [];

    const heartHalo = buildHeartHaloPoints(68);
    const glowPalette = ['#ff6ea8', '#f472b6', '#e879f9', '#fbcfe8', '#67e8f9'];

    const stampBlock = (p: FlightParticle) => {
      if (!settledCtx) return;
      const x = p.tx - cell / 2;
      const y = p.ty - cell / 2;
      const s = Math.max(1.2, cell - gap);
      settledCtx.fillStyle = p.fill;
      settledCtx.fillRect(x, y, s, s);
      // Subtle crafted Minecraft block bevel highlight/shadow
      if (cell >= 4.2) {
        const edge = Math.max(0.8, s * 0.16);
        settledCtx.fillStyle = p.hiFill;
        settledCtx.fillRect(x, y, s, edge);
        settledCtx.fillRect(x, y, edge, s);
        settledCtx.fillStyle = p.loFill;
        settledCtx.fillRect(x, y + s - edge, s, edge);
        settledCtx.fillRect(x + s - edge, y, edge, s);
      }
    };

    const layoutAndBuildParticles = (stampImmediately: boolean) => {
      const rect = containerRef.current?.getBoundingClientRect();
      viewW = Math.max(280, rect?.width || 420);
      viewH = Math.max(280, rect?.height || 420);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      settledCanvas.width = Math.floor(viewW * dpr);
      settledCanvas.height = Math.floor(viewH * dpr);
      if (settledCtx) {
        settledCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        settledCtx.clearRect(0, 0, viewW, viewH);
      }

      // Leave generous breathing margin around the portrait so the glowing pixel heart fits inside!
      portraitSize = Math.min(viewW, viewH) * 0.67;
      offsetX = (viewW - portraitSize) / 2;
      offsetY = (viewH - portraitSize) / 2 + viewH * 0.02;
      cell = portraitSize / mosaic.gridSize;
      gap = cell >= 7 ? 0.8 : cell >= 4.5 ? 0.45 : 0.2;

      const cx = viewW / 2;
      const cy = viewH / 2;

      particles = mosaic.pixels.map((mp, idx) => {
        const tx = offsetX + (mp.gx + 0.5) * cell;
        const ty = offsetY + (mp.gy + 0.5) * cell;

        // Deterministic yet organic spawn direction from top, bottom, left, right, corners, & deep z-space
        const seed = Math.sin(idx * 12.9898 + mp.gx * 4.141 + mp.gy * 9.317) * 43758.5453;
        const rand1 = seed - Math.floor(seed);
        const seed2 = Math.sin(idx * 78.233 + mp.gy * 6.73) * 29831.123;
        const rand2 = seed2 - Math.floor(seed2);

        const mode = idx % 5;
        let sx = cx;
        let sy = cy;
        let sz = 0;

        const spreadX = viewW * (0.68 + rand1 * 0.55);
        const spreadY = viewH * (0.68 + rand2 * 0.55);

        if (mode === 0) {
          // From top edge
          sx = cx + (rand1 - 0.5) * viewW * 1.45;
          sy = -40 - rand2 * viewH * 0.45;
          sz = -0.3 + rand1 * 1.1;
        } else if (mode === 1) {
          // From bottom edge
          sx = cx + (rand1 - 0.5) * viewW * 1.45;
          sy = viewH + 40 + rand2 * viewH * 0.45;
          sz = -0.4 + rand2 * 1.2;
        } else if (mode === 2) {
          // From left edge
          sx = -50 - rand1 * viewW * 0.42;
          sy = cy + (rand2 - 0.5) * viewH * 1.3;
          sz = -0.5 + rand1 * 1.3;
        } else if (mode === 3) {
          // From right edge
          sx = viewW + 50 + rand1 * viewW * 0.42;
          sy = cy + (rand2 - 0.5) * viewH * 1.3;
          sz = -0.5 + rand2 * 1.3;
        } else {
          // Radial galaxy burst from deep Z behind / in front
          const a = rand1 * Math.PI * 2;
          sx = cx + Math.cos(a) * spreadX;
          sy = cy + Math.sin(a) * spreadY;
          sz = rand2 < 0.5 ? -0.9 : 1.35;
        }

        // Dramatic choreography: outer silhouette lands first, face/eyes/smile bloom right after!
        const invertedDist = Math.max(0, 1.05 - mp.dist);
        const delay = 0.15 + invertedDist * 1.95 + rand1 * 1.15;
        const duration = 1.65 + rand2 * 1.05;

        const p: FlightParticle = {
          gx: mp.gx,
          gy: mp.gy,
          tx,
          ty,
          sx,
          sy,
          sz,
          swirl: (rand2 - 0.5) * 140,
          startRot: (rand1 - 0.5) * Math.PI * 4.5,
          delay,
          duration,
          fill: mp.fill,
          hiFill: mp.hiFill,
          loFill: mp.loFill,
          r: mp.r,
          g: mp.g,
          b: mp.b,
          settled: false,
          sparkFlash: 0,
          glowTint: glowPalette[idx % glowPalette.length],
        };

        if (stampImmediately) {
          p.settled = true;
          stampBlock(p);
        }
        return p;
      });
    };

    layoutAndBuildParticles(forceSkip);

    const TOTAL_ASSEMBLY_SEC = 5.1;
    const HEART_BLOOM_START = 4.65;
    const REVEAL_DONE_SEC = 6.2;

    let elapsed = forceSkip ? REVEAL_DONE_SEC + 0.5 : 0;
    let completionFired = forceSkip;
    if (forceSkip) {
      onProgressRef.current?.(1);
      onRevealCompleteRef.current?.();
    }

    // Small background sparkles while flying
    const dustCount = viewW < 420 ? 18 : 30;
    const dust = Array.from({ length: dustCount }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + (i % 5) * 0.25,
      size: 2 + (i % 2),
      color: glowPalette[i % glowPalette.length],
    }));

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      const t = now / 1000;

      ctx.clearRect(0, 0, viewW, viewH);

      const cx = viewW / 2;
      const cy = viewH / 2 + viewH * 0.02;

      // Soft pulsing amethyst & rose aura behind the portrait
      const revealGlow = Math.min(1, elapsed / 2.2);
      const breath = 0.94 + Math.sin(t * 2.1) * 0.06;
      const haloGrad = ctx.createRadialGradient(
        cx,
        cy,
        portraitSize * 0.12,
        cx,
        cy,
        portraitSize * 0.78 * breath
      );
      haloGrad.addColorStop(0, `rgba(244, 114, 182, ${(0.28 * revealGlow).toFixed(3)})`);
      haloGrad.addColorStop(0.55, `rgba(168, 85, 247, ${(0.16 * revealGlow).toFixed(3)})`);
      haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = haloGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      // Draw already-settled Minecraft blocks in a single blazingly fast canvas blit
      ctx.drawImage(settledCanvas, 0, 0, viewW, viewH);

      // Animate flying / settling pixel blocks
      let settledCount = 0;
      const totalParticles = particles.length;

      for (let i = 0; i < totalParticles; i++) {
        const p = particles[i];
        if (p.settled) {
          settledCount++;
          if (p.sparkFlash > 0) {
            p.sparkFlash -= dt * 3.8;
            if (p.sparkFlash > 0) {
              ctx.globalAlpha = p.sparkFlash * 0.65;
              ctx.fillStyle = '#fff1f2';
              const extra = (1 - p.sparkFlash) * 4;
              ctx.fillRect(p.tx - cell / 2 - extra / 2, p.ty - cell / 2 - extra / 2, cell + extra, cell + extra);
              ctx.globalAlpha = 1;
            }
          }
          continue;
        }

        const localT = (elapsed - p.delay) / p.duration;
        if (localT <= 0) {
          // Draw faint swirling speck before its main inward dash
          if (elapsed > 0.05 && i % 4 === 0) {
            const floatA = Math.min(0.45, elapsed * 0.45);
            ctx.globalAlpha = floatA;
            ctx.fillStyle = p.glowTint;
            ctx.fillRect(p.sx + Math.sin(t * 2 + i) * 14, p.sy + Math.cos(t * 2 + i) * 14, 3, 3);
            ctx.globalAlpha = 1;
          }
          continue;
        }

        if (localT >= 1) {
          p.settled = true;
          p.sparkFlash = 1;
          settledCount++;
          stampBlock(p);
          continue;
        }

        const eased = easeOutCubic(localT);
        const popScale = localT > 0.8 ? easeOutBack((localT - 0.8) / 0.2) : 1;
        // Curved inward swirl arc so movement feels magical instead of linear
        const arc = Math.sin(localT * Math.PI);
        const perpX = -(p.ty - p.sy);
        const perpY = p.tx - p.sx;
        const perpLen = Math.hypot(perpX, perpY) || 1;

        const curX = p.sx + (p.tx - p.sx) * eased + (perpX / perpLen) * p.swirl * arc * 0.42;
        const curY = p.sy + (p.ty - p.sy) * eased + (perpY / perpLen) * p.swirl * arc * 0.42;

        // Simulated depth scale: shrinks/grows naturally as blocks fly into plane
        const depth = p.sz * (1 - eased);
        const scale = Math.max(0.35, 1 + depth * 1.15) * (localT > 0.82 ? 0.92 + popScale * 0.08 : 1);
        const size = Math.max(2, (cell - gap) * scale);
        const rot = p.startRot * (1 - eased);

        ctx.save();
        ctx.translate(curX, curY);
        if (Math.abs(rot) > 0.015) ctx.rotate(rot);

        // Blend from magical pink/lavender glow early in flight into true portrait color
        const colorBlend = Math.min(1, Math.max(0, (localT - 0.1) / 0.65));
        ctx.globalAlpha = Math.min(1, 0.28 + localT * 0.88);

        if (colorBlend < 0.72) {
          ctx.fillStyle = p.glowTint;
          ctx.globalAlpha = (1 - colorBlend) * 0.36;
          ctx.fillRect(-size * 0.8, -size * 0.8, size * 1.6, size * 1.6);
          ctx.globalAlpha = Math.min(1, 0.4 + localT * 0.75);
        }

        ctx.fillStyle = colorBlend < 0.3 ? p.glowTint : p.fill;
        ctx.fillRect(-size / 2, -size / 2, size, size);

        // Crisp highlight face during flight
        if (size >= 4) {
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.fillRect(-size / 2, -size / 2, size, Math.max(1, size * 0.22));
        }

        ctx.restore();
      }

      if (totalParticles > 0 && !completionFired) {
        onProgressRef.current?.(Math.min(1, settledCount / totalParticles));
      }

      // Soft diagonal shimmer wave sweeping across the freshly locked portrait
      const glintStart = TOTAL_ASSEMBLY_SEC - 0.55;
      const glintProgress = (elapsed - glintStart) / 1.1;
      if (glintProgress > 0 && glintProgress < 1) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(offsetX, offsetY, portraitSize, portraitSize);
        ctx.clip();
        const gx = offsetX - portraitSize * 0.4 + glintProgress * portraitSize * 1.85;
        const shine = ctx.createLinearGradient(gx - 38, offsetY, gx + 38, offsetY + portraitSize * 0.35);
        shine.addColorStop(0, 'rgba(255,255,255,0)');
        shine.addColorStop(0.5, 'rgba(255, 228, 240, 0.24)');
        shine.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = shine;
        ctx.fillRect(offsetX, offsetY, portraitSize, portraitSize);
        ctx.restore();
      }

      // Glowing Minecraft pixel heart halo blooming block-by-block around the final portrait!
      const haloProgress = Math.min(1, Math.max(0, (elapsed - HEART_BLOOM_START) / 1.35));
      if (haloProgress > 0) {
        const visibleCount = Math.floor(haloProgress * heartHalo.length);
        const pulseScale = 1 + Math.sin(t * 2.4) * 0.024;
        const blockSize = Math.max(5.5, portraitSize * 0.028);

        for (let i = 0; i < visibleCount; i++) {
          const hp = heartHalo[i];
          const hx = cx + hp.x * portraitSize * 1.06 * pulseScale;
          const hy = cy + hp.y * portraitSize * 1.06 * pulseScale;
          const twinkle = 0.72 + 0.28 * Math.sin(t * 3.8 + i * 0.42);
          const localPop = Math.min(1, (haloProgress * heartHalo.length - i) / 3.5);
          const bSize = blockSize * (0.45 + 0.55 * easeOutCubic(localPop));

          // Soft outer bloom block
          ctx.globalAlpha = 0.22 * twinkle;
          ctx.fillStyle = hp.color;
          ctx.fillRect(hx - bSize, hy - bSize, bSize * 2, bSize * 2);

          // Crisp Minecraft glowing heart pixel block
          ctx.globalAlpha = 0.92 * twinkle;
          ctx.fillStyle = hp.color;
          ctx.fillRect(hx - bSize / 2, hy - bSize / 2, bSize, bSize);

          // Highlight pixel core
          ctx.fillStyle = 'rgba(255,245,250,0.68)';
          ctx.fillRect(hx - bSize / 2, hy - bSize / 2, Math.max(1.5, bSize * 0.38), Math.max(1.5, bSize * 0.38));
        }
        ctx.globalAlpha = 1;
      }

      // Gentle twinkling magic dust around the portrait
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        const dx = d.x * viewW;
        const dy = d.y * viewH + Math.sin(t * d.speed + d.phase) * 9;
        const da = 0.2 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.2 + d.phase));
        ctx.globalAlpha = da * (haloProgress > 0 ? 0.95 : 0.65);
        ctx.fillStyle = d.color;
        ctx.fillRect(Math.round(dx), Math.round(dy), d.size, d.size);
      }
      ctx.globalAlpha = 1;

      // Interactive tap/hover sparks rippling out from the user's touch/cursor!
      const sparks = touchSparksRef.current;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 24 * dt;
        const a = 1 - sp.life / sp.maxLife;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = sp.color;
        if (sp.isHeart) {
          const ps = sp.size * 0.45;
          for (let r = 0; r < MINI_HEART.length; r++) {
            for (let c = 0; c < MINI_HEART[r].length; c++) {
              if (MINI_HEART[r][c] === 'X') {
                ctx.fillRect(sp.x + (c - 2.5) * ps, sp.y + (r - 2) * ps, Math.ceil(ps), Math.ceil(ps));
              }
            }
          }
        } else {
          ctx.fillRect(sp.x - sp.size / 2, sp.y - sp.size / 2, sp.size, sp.size);
        }
        ctx.restore();
      }

      if (!completionFired && elapsed >= REVEAL_DONE_SEC) {
        completionFired = true;
        onProgressRef.current?.(1);
        onRevealCompleteRef.current?.();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    const handleResize = () => {
      const done = completionFired || elapsed >= TOTAL_ASSEMBLY_SEC;
      layoutAndBuildParticles(done);
    };

    window.addEventListener('resize', handleResize);
    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [mosaic, replayToken, skipToken]);

  const spawnInteractiveSpark = (clientX: number, clientY: number, burst = false) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const now = performance.now();
    if (!burst && now - lastSparkSpawnRef.current < 45) return;
    lastSparkSpawnRef.current = now;

    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const colors = ['#ff6ea8', '#f9a8d4', '#fdf2f8', '#e879f9', '#67e8f9'];
    const count = burst ? 10 : 2;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = burst ? 40 + Math.random() * 90 : 18 + Math.random() * 44;
      touchSparksRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (burst ? 38 : 20),
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45,
        size: burst ? 5 + Math.random() * 4 : 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        isHeart: burst ? i % 2 === 0 : Math.random() < 0.35,
      });
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-[460px] sm:max-w-[500px] aspect-square mx-auto select-none touch-manipulation"
    >
      <canvas
        ref={canvasRef}
        onClick={(e) => spawnInteractiveSpark(e.clientX, e.clientY, true)}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' || e.buttons > 0) {
            spawnInteractiveSpark(e.clientX, e.clientY, false);
          }
        }}
        className="w-full h-full block cursor-pointer"
        aria-label="Minecraft pixel-art portrait reveal of Thangamey"
      />

      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-pink-200/80">
          <div className="w-8 h-8 border-2 border-pink-400/30 border-t-pink-300 rounded-md animate-spin" />
          <p className="text-xs tracking-wide">Preparing pixel blocks…</p>
        </div>
      )}

      {errorMsg && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
          <p className="text-sm text-pink-200 bg-plum/90 border border-pink-400/30 rounded-xl px-4 py-3">
            {errorMsg}
          </p>
        </div>
      )}
    </div>
  );
}
