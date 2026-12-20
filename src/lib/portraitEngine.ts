import type { CropSettings } from '../types';

export interface MosaicPixel {
  gx: number;
  gy: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  /** True if pixel lies in the core face/hair subject region */
  isCore: boolean;
  /** Color CSS string ready for fast fillStyle reuse */
  fill: string;
  /** Subtle top-left bevel highlight */
  hiFill: string;
  /** Subtle bottom-right bevel shadow */
  loFill: string;
  /** Distance from portrait center (0..~1.4) */
  dist: number;
  /** Angle around center (-PI..PI) */
  angle: number;
}

export interface PortraitMosaic {
  gridSize: number;
  pixels: MosaicPixel[];
  /** Average warm accent color for subtle halo harmony */
  accentHex: string;
}

const imageCache = new Map<string, HTMLImageElement>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function computeCropRect(img: HTMLImageElement, crop: CropSettings) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const minDim = Math.min(iw, ih);
  const side = clamp(crop.size, 0.25, 1) * minDim;
  const half = side / 2;

  const cx = clamp(crop.cx * iw, half, iw - half);
  const cy = clamp(crop.cy * ih, half, ih - half);

  return {
    sx: Math.round(cx - half),
    sy: Math.round(cy - half),
    sw: Math.round(side),
    sh: Math.round(side),
  };
}

/** Light Minecraft-style color block enhancement while preserving exact likeness */
function enhanceAndQuantize(r: number, g: number, b: number) {
  // Subtle brightness lift for dark hair & twilight background legibility
  let nr = r * 1.04 + 4;
  let ng = g * 1.02 + 2;
  let nb = b * 1.03 + 5;

  // Gentle contrast curve around midtone
  const contrast = 1.1;
  nr = (nr - 128) * contrast + 128;
  ng = (ng - 128) * contrast + 128;
  nb = (nb - 128) * contrast + 128;

  // Slight saturation boost so smile, warm skin, and highlights pop beautifully
  const avg = 0.299 * nr + 0.587 * ng + 0.114 * nb;
  const sat = 1.14;
  nr = avg + (nr - avg) * sat;
  ng = avg + (ng - avg) * sat;
  nb = avg + (nb - avg) * sat;

  // Blend 78% smooth true color with 22% stepped block-palette feel
  const step = 20;
  const qr = Math.round(nr / step) * step;
  const qg = Math.round(ng / step) * step;
  const qb = Math.round(nb / step) * step;

  return {
    r: clamp(Math.round(nr * 0.78 + qr * 0.22), 0, 255),
    g: clamp(Math.round(ng * 0.78 + qg * 0.22), 0, 255),
    b: clamp(Math.round(nb * 0.78 + qb * 0.22), 0, 255),
  };
}

/**
 * Generates the Minecraft pixel-art mosaic data from a source photo.
 * Uses a soft rounded-portrait vignette so the face feels magically framed
 * inside the twilight pixel heart instead of a harsh rectangular cutout.
 */
export async function extractPortraitMosaic(
  src: string,
  crop: CropSettings,
  gridSize: number
): Promise<PortraitMosaic> {
  const img = await loadImage(src);
  const { sx, sy, sw, sh } = computeCropRect(img, crop);

  // Use a slightly oversampled canvas first, then downsample cleanly for razor-sharp facial features
  const midCanvas = document.createElement('canvas');
  midCanvas.width = gridSize * 2;
  midCanvas.height = gridSize * 2;
  const midCtx = midCanvas.getContext('2d', { willReadFrequently: true });
  if (!midCtx) {
    throw new Error('Could not initialize portrait canvas context');
  }
  midCtx.imageSmoothingEnabled = true;
  midCtx.imageSmoothingQuality = 'high';
  midCtx.drawImage(img, sx, sy, sw, sh, 0, 0, midCanvas.width, midCanvas.height);

  const canvas = document.createElement('canvas');
  canvas.width = gridSize;
  canvas.height = gridSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Could not initialize mosaic canvas context');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(midCanvas, 0, 0, gridSize, gridSize);

  const { data } = ctx.getImageData(0, 0, gridSize, gridSize);
  const pixels: MosaicPixel[] = [];

  for (let gy = 0; gy < gridSize; gy++) {
    for (let gx = 0; gx < gridSize; gx++) {
      const idx = (gy * gridSize + gx) * 4;
      const rawR = data[idx];
      const rawG = data[idx + 1];
      const rawB = data[idx + 2];
      const rawA = data[idx + 3] / 255;

      // Normalized coords centered slightly upward for natural bust portrait framing
      const nx = (gx + 0.5) / gridSize - 0.5;
      const ny = (gy + 0.5) / gridSize - 0.52;

      // Superellipse / soft rounded portrait shape keeps ears, hair, and hand fully intact
      const distEllip = Math.sqrt((nx / 0.49) ** 2 + (ny / 0.53) ** 2);
      const angle = Math.atan2(ny, nx);

      // Feather outer corners softly into dark magical negative space
      let maskAlpha = 1;
      if (distEllip > 0.92) {
        const t = clamp((distEllip - 0.92) / 0.24, 0, 1);
        // Subtle deterministic pixel dither along the frame edge for authentic Minecraft charm
        const hash = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
        const dither = (hash - Math.floor(hash)) * 0.22;
        maskAlpha = clamp(1 - t * 1.15 - dither * t, 0, 1);
      }

      const finalAlpha = rawA * maskAlpha;
      if (finalAlpha < 0.08) continue;

      const { r, g, b } = enhanceAndQuantize(rawR, rawG, rawB);

      // Very subtly tint fading edge blocks toward twilight plum for seamless integration
      const edgeTint = clamp((distEllip - 0.8) / 0.36, 0, 0.48);
      const fr = Math.round(r * (1 - edgeTint) + 38 * edgeTint);
      const fg = Math.round(g * (1 - edgeTint) + 16 * edgeTint);
      const fb = Math.round(b * (1 - edgeTint) + 58 * edgeTint);

      const hiR = Math.min(255, fr + 24);
      const hiG = Math.min(255, fg + 20);
      const hiB = Math.min(255, fb + 26);

      const loR = Math.max(0, fr - 26);
      const loG = Math.max(0, fg - 24);
      const loB = Math.max(0, fb - 22);

      pixels.push({
        gx,
        gy,
        r: fr,
        g: fg,
        b: fb,
        alpha: finalAlpha,
        isCore: distEllip < 0.62,
        fill: `rgba(${fr},${fg},${fb},${finalAlpha.toFixed(2)})`,
        hiFill: `rgba(${hiR},${hiG},${hiB},${(finalAlpha * 0.28).toFixed(2)})`,
        loFill: `rgba(${loR},${loG},${loB},${(finalAlpha * 0.32).toFixed(2)})`,
        dist: distEllip,
        angle,
      });
    }
  }

  return {
    gridSize,
    pixels,
    accentHex: '#f472b6',
  };
}

/**
 * Generates coordinates along a glowing parametric heart ring surrounding the portrait.
 * Returns normalized offsets (-0.65..0.65 relative to portrait span) sorted gracefully from bottom tip up.
 */
export function buildHeartHaloPoints(count = 72): Array<{ x: number; y: number; color: string }> {
  const pts: Array<{ x: number; y: number; color: string }> = [];
  const palette = ['#ff6ea8', '#f472b6', '#fb7185', '#f9a8d4', '#e879f9', '#fda4af'];
  for (let i = 0; i < count; i++) {
    // t from -PI to PI, shifted so animation can bloom symmetrically from both sides or sweep around
    const t = (i / count) * Math.PI * 2;
    const rawX = 16 * Math.sin(t) ** 3;
    const rawY = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    // Scale slightly larger than the rounded portrait square so it cradles her face warmly
    pts.push({
      x: rawX / 24.5,
      y: rawY / 24.5 - 0.04,
      color: palette[i % palette.length],
    });
  }
  return pts;
}

/** Draws a quick crisp Minecraft mosaic preview inside the Customize drawer */
export function drawPreviewMosaic(
  canvas: HTMLCanvasElement,
  mosaic: PortraitMosaic
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const size = canvas.width;
  ctx.clearRect(0, 0, size, size);

  const bg = ctx.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size * 0.65);
  bg.addColorStop(0, '#27103c');
  bg.addColorStop(1, '#0b0512');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  const cell = size / mosaic.gridSize;
  const gap = cell > 4 ? 0.5 : 0;

  for (let i = 0; i < mosaic.pixels.length; i++) {
    const p = mosaic.pixels[i];
    const x = p.gx * cell;
    const y = p.gy * cell;
    const s = Math.max(1, cell - gap);
    ctx.fillStyle = p.fill;
    ctx.fillRect(x, y, s, s);
    if (cell >= 4) {
      ctx.fillStyle = p.hiFill;
      ctx.fillRect(x, y, s, Math.max(1, s * 0.18));
      ctx.fillStyle = p.loFill;
      ctx.fillRect(x, y + s * 0.82, s, Math.max(1, s * 0.18));
    }
  }
}
