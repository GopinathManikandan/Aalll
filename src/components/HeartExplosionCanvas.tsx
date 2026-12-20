import { useEffect, useRef } from 'react';

interface HeartExplosionCanvasProps {
  /** Increment to trigger a big fresh heart explosion from center */
  burstTrigger: number;
}

interface BurstPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  rotSpeed: number;
  scale: number;
  life: number;
  maxLife: number;
  color: string;
  shade: string;
  kind: 'heart' | 'diamond' | 'block';
}

const HEART_SPRITE = [
  '.XX.XX.',
  'XXXXXXX',
  'XXXXXXX',
  '.XXXXX.',
  '..XXX..',
  '...X...',
];

const DIAMOND_SPRITE = [
  '..X..',
  '.XXX.',
  'XXXXX',
  '.XXX.',
  '..X..',
];

const PALETTE = [
  { color: '#fb4b8b', shade: '#be185d' },
  { color: '#f472b6', shade: '#db2777' },
  { color: '#fda4af', shade: '#e11d48' },
  { color: '#e879f9', shade: '#a21caf' },
  { color: '#fbcfe8', shade: '#f472b6' },
  { color: '#67e8f9', shade: '#0891b2' },
];

export function HeartExplosionCanvas({ burstTrigger }: HeartExplosionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spawnBurstRef = useRef<((x: number, y: number, count: number) => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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

    const pieces: BurstPiece[] = [];
    const isMobile = width < 640;

    const spawnBurst = (cx: number, cy: number, count: number) => {
      const cap = isMobile ? 160 : 260;
      if (pieces.length > cap) {
        pieces.splice(0, pieces.length - cap + count);
      }
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const power = 140 + Math.random() * (isMobile ? 310 : 450);
        const swatch = PALETTE[Math.floor(Math.random() * PALETTE.length)];
        const kindRand = Math.random();
        const kind: BurstPiece['kind'] =
          kindRand < 0.64 ? 'heart' : kindRand < 0.82 ? 'block' : 'diamond';

        pieces.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * power,
          vy: Math.sin(angle) * power - 140 - Math.random() * 140,
          rot: (Math.random() - 0.5) * 0.8,
          rotSpeed: (Math.random() - 0.5) * 5.2,
          scale: kind === 'heart' ? 2.4 + Math.random() * 2.8 : 2.8 + Math.random() * 2.6,
          life: 0,
          maxLife: 1.7 + Math.random() * 1.4,
          color: swatch.color,
          shade: swatch.shade,
          kind,
        });
      }
    };

    spawnBurstRef.current = spawnBurst;

    // Initial celebratory twin explosion on arrival!
    spawnBurst(width * 0.5, height * 0.44, isMobile ? 55 : 85);
    const secondTimer = window.setTimeout(() => {
      spawnBurst(width * 0.28, height * 0.48, isMobile ? 28 : 42);
      spawnBurst(width * 0.72, height * 0.48, isMobile ? 28 : 42);
    }, 380);

    // Gentle recurring mini pops so the screen stays joyful
    const ambientTimer = window.setInterval(() => {
      spawnBurst(
        width * (0.2 + Math.random() * 0.6),
        height * (0.2 + Math.random() * 0.55),
        isMobile ? 12 : 20
      );
    }, 2600);

    // Allow clicking/tapping anywhere on the window to trigger heart bursts
    const handlePointer = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, input, label, [data-modal="true"]')) return;
      spawnBurst(e.clientX, e.clientY, isMobile ? 18 : 28);
    };
    window.addEventListener('pointerdown', handlePointer);

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          pieces.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 420 * dt;
        p.vx *= 0.985;
        p.rot += p.rotSpeed * dt;

        const progress = p.life / p.maxLife;
        const alpha = progress < 0.72 ? 1 : 1 - (progress - 0.72) / 0.28;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, alpha);

        if (p.kind === 'heart') {
          const ps = p.scale;
          const ox = -3.5 * ps;
          const oy = -3 * ps;
          for (let r = 0; r < HEART_SPRITE.length; r++) {
            for (let c = 0; c < HEART_SPRITE[r].length; c++) {
              if (HEART_SPRITE[r][c] === 'X') {
                ctx.fillStyle = r >= 4 ? p.shade : p.color;
                ctx.fillRect(ox + c * ps, oy + r * ps, Math.ceil(ps), Math.ceil(ps));
              }
            }
          }
          // Tiny highlight square
          ctx.fillStyle = '#fdf2f8';
          ctx.fillRect(ox + 1.1 * ps, oy + 1.1 * ps, ps * 0.95, ps * 0.95);
        } else if (p.kind === 'diamond') {
          const ps = p.scale;
          const ox = -2.5 * ps;
          const oy = -2.5 * ps;
          for (let r = 0; r < DIAMOND_SPRITE.length; r++) {
            for (let c = 0; c < DIAMOND_SPRITE[r].length; c++) {
              if (DIAMOND_SPRITE[r][c] === 'X') {
                ctx.fillStyle = r === 1 ? '#cffafe' : p.color;
                ctx.fillRect(ox + c * ps, oy + r * ps, Math.ceil(ps), Math.ceil(ps));
              }
            }
          }
        } else {
          const s = p.scale * 2.8;
          ctx.fillStyle = p.color;
          ctx.fillRect(-s / 2, -s / 2, s, s);
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(-s / 2, -s / 2, s, s * 0.25);
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    window.addEventListener('resize', resize);
    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', handlePointer);
      window.clearTimeout(secondTimer);
      window.clearInterval(ambientTimer);
    };
  }, []);

  useEffect(() => {
    if (burstTrigger > 0 && spawnBurstRef.current) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      spawnBurstRef.current(w * 0.5, h * 0.45, w < 640 ? 55 : 90);
    }
  }, [burstTrigger]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-10"
      aria-hidden="true"
    />
  );
}
