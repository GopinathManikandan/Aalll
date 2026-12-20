import { useEffect, useRef } from 'react';
import type { SceneId } from '../types';

interface AmbientBackdropProps {
  scene: SceneId;
}

interface Star {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
  color: string;
}

interface FloatingHeart {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftX: number;
  phase: number;
  alpha: number;
  color: string;
}

interface CherryPetal {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  rot: number;
  rotSpeed: number;
  alpha: number;
  color: string;
}

const HEART_MAP = [
  '.XX.XX.',
  'XXXXXXX',
  'XXXXXXX',
  '.XXXXX.',
  '..XXX..',
  '...X...',
];

function drawMiniPixelHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pixelSize: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  const ox = x - pixelSize * 3.5;
  const oy = y - pixelSize * 3;
  for (let r = 0; r < HEART_MAP.length; r++) {
    const row = HEART_MAP[r];
    for (let c = 0; c < row.length; c++) {
      if (row[c] === 'X') {
        ctx.fillRect(Math.round(ox + c * pixelSize), Math.round(oy + r * pixelSize), Math.ceil(pixelSize), Math.ceil(pixelSize));
      }
    }
  }
  ctx.restore();
}

export function AmbientBackdrop({ scene }: AmbientBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<SceneId>(scene);

  useEffect(() => {
    sceneRef.current = scene;
  }, [scene]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const isMobile = width < 640;
    const starCount = isMobile ? 45 : 90;
    const heartCount = isMobile ? 16 : 26;
    const petalCount = isMobile ? 18 : 34;

    const starColors = ['#fdf2f8', '#f9a8d4', '#e9d5ff', '#c4b5fd', '#a5f3fc'];
    const heartColors = ['#f472b6', '#ff6ea8', '#fb7185', '#e879f9', '#f9a8d4'];
    const petalColors = ['#fbcfe8', '#f9a8d4', '#f472b6', '#ffe4e6'];

    const stars: Star[] = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() < 0.72 ? 2 : 3,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 1.4,
      color: starColors[Math.floor(Math.random() * starColors.length)],
    }));

    const hearts: FloatingHeart[] = Array.from({ length: heartCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: isMobile ? 1.8 + Math.random() * 1.6 : 2 + Math.random() * 2.2,
      speedY: 16 + Math.random() * 24,
      driftX: 10 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.16 + Math.random() * 0.34,
      color: heartColors[Math.floor(Math.random() * heartColors.length)],
    }));

    const petals: CherryPetal[] = Array.from({ length: petalCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 4 + Math.random() * 5,
      speedX: 12 + Math.random() * 22,
      speedY: 18 + Math.random() * 28,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.6,
      alpha: 0.35 + Math.random() * 0.45,
      color: petalColors[Math.floor(Math.random() * petalColors.length)],
    }));

    let rafId = 0;
    let lastTime = performance.now();

    const drawMinecraftHorizon = (t: number, intensity: number) => {
      if (intensity <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = intensity;
      const blockW = isMobile ? 20 : 28;
      const cols = Math.ceil(width / blockW) + 1;
      const baseY = height;

      // Distant twilight pixel ridge
      ctx.fillStyle = '#140822';
      for (let i = 0; i < cols; i++) {
        const wave =
          Math.sin(i * 0.35) * 18 +
          Math.cos(i * 0.17) * 26 +
          Math.sin(i * 0.72) * 8;
        const h = Math.round((78 + wave) / 10) * 10;
        ctx.fillRect(i * blockW, baseY - h, blockW + 1, h);
      }

      // Closer darker obsidian-plum voxel meadow edge
      ctx.fillStyle = '#0d0417';
      for (let i = 0; i < cols; i++) {
        const wave = Math.sin(i * 0.28 + 1.4) * 10 + Math.cos(i * 0.55) * 6;
        const h = Math.round((36 + wave) / 8) * 8;
        ctx.fillRect(i * blockW, baseY - h, blockW + 1, h);
        // Subtle cherry/amethyst top grass cap
        ctx.fillStyle = i % 3 === 0 ? '#4a1d5e' : '#2e1042';
        ctx.fillRect(i * blockW, baseY - h, blockW + 1, 5);
        ctx.fillStyle = '#0d0417';
      }

      // Subtle glowing pixel fireflies near the meadow
      const fireflyCount = isMobile ? 6 : 12;
      for (let f = 0; f < fireflyCount; f++) {
        const fx = ((f * 137.5 + t * 8) % (width + 40)) - 20;
        const fy = baseY - 48 - Math.sin(t * 0.9 + f * 1.7) * 22 - (f % 3) * 18;
        const pulse = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.5 + f));
        ctx.fillStyle = f % 2 === 0 ? `rgba(249, 168, 212, ${pulse})` : `rgba(103, 232, 249, ${pulse * 0.8})`;
        ctx.fillRect(Math.round(fx), Math.round(fy), 4, 4);
      }
      ctx.restore();
    };

    let horizonBlend = 0;

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const t = now / 1000;
      const activeScene = sceneRef.current;

      // Soft dark purple & obsidian atmospheric background
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * (activeScene === 3 || activeScene === 4 ? 0.38 : 0.45),
        Math.min(width, height) * 0.04,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.82
      );

      if (activeScene === 1) {
        grad.addColorStop(0, '#2a103f');
        grad.addColorStop(0.45, '#150822');
        grad.addColorStop(1, '#07030b');
      } else if (activeScene === 2) {
        grad.addColorStop(0, '#331242');
        grad.addColorStop(0.48, '#170824');
        grad.addColorStop(1, '#07020c');
      } else if (activeScene === 3 || activeScene === 4) {
        grad.addColorStop(0, '#2f144d');
        grad.addColorStop(0.45, '#160928');
        grad.addColorStop(1, '#06020b');
      } else {
        grad.addColorStop(0, '#3b1045');
        grad.addColorStop(0.48, '#190726');
        grad.addColorStop(1, '#07020b');
      }

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Soft ambient rose nebula glow behind center
      const auraGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        10,
        width * 0.5,
        height * 0.42,
        Math.min(width, height) * 0.48
      );
      auraGrad.addColorStop(0, activeScene === 4 ? 'rgba(244, 114, 182, 0.14)' : 'rgba(232, 121, 249, 0.09)');
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = auraGrad;
      ctx.fillRect(0, 0, width, height);

      // Twinkling pixel stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.globalAlpha = alpha * (activeScene >= 3 ? 0.95 : 0.72);
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
      }
      ctx.globalAlpha = 1;

      // Floating pixel hearts (all scenes, brightest in Scenes 1, 2, 4, 5)
      const heartVisibility = activeScene === 3 ? 0.55 : 1;
      for (let i = 0; i < hearts.length; i++) {
        const h = hearts[i];
        if (!prefersReduced) {
          h.y -= h.speedY * dt;
          h.x += Math.sin(t * 0.8 + h.phase) * h.driftX * dt;
          if (h.y < -30) {
            h.y = height + 24;
            h.x = Math.random() * width;
          }
          if (h.x < -30) h.x = width + 20;
          if (h.x > width + 30) h.x = -20;
        }
        drawMiniPixelHeart(ctx, h.x, h.y, h.size, h.color, h.alpha * heartVisibility);
      }

      // Smooth Minecraft cherry-blossom petals (gently active in Scene 2, lush in Scenes 3, 4, 5)
      const showPetals = activeScene >= 2;
      if (showPetals) {
        const petalMult = activeScene === 4 ? 1 : activeScene === 5 ? 0.85 : activeScene === 3 ? 0.65 : 0.3;
        for (let i = 0; i < petals.length; i++) {
          const p = petals[i];
          if (!prefersReduced) {
            p.x += (p.speedX + Math.sin(t * 0.9 + i) * 14) * dt;
            p.y += p.speedY * dt;
            p.rot += p.rotSpeed * dt;
            if (p.y > height + 20 || p.x > width + 20) {
              if (Math.random() < 0.6) {
                p.x = Math.random() * width;
                p.y = -12;
              } else {
                p.x = -12;
                p.y = Math.random() * height * 0.8;
              }
            }
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha * petalMult;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.68);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size * 0.45, p.size * 0.32);
          ctx.restore();
        }
      }

      // Subtle Minecraft twilight pixel terrain in Scenes 3 & 4
      const targetHorizon = activeScene === 3 || activeScene === 4 ? 0.92 : activeScene === 5 ? 0.45 : 0;
      horizonBlend += (targetHorizon - horizonBlend) * Math.min(dt * 2.5, 1);
      drawMinecraftHorizon(t, horizonBlend);

      rafId = window.requestAnimationFrame(frame);
    };

    window.addEventListener('resize', resize);
    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
      aria-hidden="true"
    />
  );
}
