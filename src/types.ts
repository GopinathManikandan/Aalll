export type SceneId = 1 | 2 | 3 | 4 | 5 | 6;

export type DetailLevel = 'chunky' | 'classic' | 'detailed';

export interface CropSettings {
  /** Normalized horizontal center of the square crop (0..1) */
  cx: number;
  /** Normalized vertical center of the square crop (0..1) */
  cy: number;
  /** Fraction of the shorter image dimension to include (0.28..1.0) */
  size: number;
}

export const DEFAULT_PHOTO_URL = '/assets/aistudio/IMG_6949_d604c4a5.jpeg';

/**
 * Tuned specifically for the attached photo so her smiling face, eyes,
 * flowing hair, and hand-on-cheek pose sit right at the center of the
 * Minecraft pixel-art portrait.
 */
export const DEFAULT_PHOTO_CROP: CropSettings = {
  cx: 0.545,
  cy: 0.305,
  size: 0.44,
};

export const UPLOADED_PHOTO_DEFAULT_CROP: CropSettings = {
  cx: 0.5,
  cy: 0.42,
  size: 0.78,
};

export const TAMIL_LYRIC = 'தங்கமே உன்னைத்தான் தேடி வந்தேன் நானே…';

export function getGridSizeForDetail(detail: DetailLevel, isMobile: boolean): number {
  if (isMobile) {
    if (detail === 'chunky') return 32;
    if (detail === 'classic') return 42;
    return 50;
  }
  if (detail === 'chunky') return 38;
  if (detail === 'classic') return 52;
  return 62;
}
