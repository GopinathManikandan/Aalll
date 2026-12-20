import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Music, RotateCcw, X } from 'lucide-react';
import type { CropSettings, DetailLevel } from '../types';
import { DEFAULT_PHOTO_CROP, DEFAULT_PHOTO_URL } from '../types';
import { drawPreviewMosaic, extractPortraitMosaic } from '../lib/portraitEngine';

interface CustomizeDrawerProps {
  open: boolean;
  onClose: () => void;
  photoUrl: string;
  isDefaultPhoto: boolean;
  crop: CropSettings;
  detailLevel: DetailLevel;
  audioFileName: string | null;
  onUploadPhoto: (file: File) => void;
  onResetPhoto: () => void;
  onCropChange: (crop: CropSettings) => void;
  onDetailChange: (detail: DetailLevel) => void;
  onUploadAudio: (file: File) => void;
  onClearAudio: () => void;
}

export function CustomizeDrawer({
  open,
  onClose,
  photoUrl,
  isDefaultPhoto,
  crop,
  detailLevel,
  audioFileName,
  onUploadPhoto,
  onResetPhoto,
  onCropChange,
  onDetailChange,
  onUploadAudio,
  onClearAudio,
}: CustomizeDrawerProps) {
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const grid = detailLevel === 'chunky' ? 32 : detailLevel === 'classic' ? 44 : 56;
    setPreviewError(false);

    extractPortraitMosaic(photoUrl, crop, grid)
      .then((mosaic) => {
        if (!active || !previewRef.current) return;
        drawPreviewMosaic(previewRef.current, mosaic);
      })
      .catch(() => {
        if (!active) return;
        setPreviewError(true);
      });

    return () => {
      active = false;
    };
  }, [open, photoUrl, crop, detailLevel]);

  if (!open) return null;

  const details: Array<{ id: DetailLevel; label: string }> = [
    { id: 'chunky', label: 'Chunky' },
    { id: 'classic', label: 'Classic' },
    { id: 'detailed', label: 'Detailed' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-up-soft"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-title"
      data-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#160a24] border border-pink-300/20 p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2 id="customize-title" className="text-lg font-semibold text-pink-50">
              Customize photo & song
            </h2>
            <p className="text-xs text-pink-200/70 mt-0.5">
              Changes stay private inside your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-lg bg-white/6 hover:bg-white/14 text-pink-100 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Photo section */}
        <div className="mt-5 flex flex-col sm:flex-row gap-5 items-center sm:items-start">
          <div className="shrink-0 flex flex-col items-center gap-2">
            <div className="w-40 h-40 rounded-xl overflow-hidden bg-[#0c0514] border border-pink-300/20 flex items-center justify-center">
              {previewError ? (
                <p className="text-xs text-pink-200/70 text-center px-3">Could not preview image</p>
              ) : (
                <canvas
                  ref={previewRef}
                  width={220}
                  height={220}
                  className="w-full h-full pixel-render"
                />
              )}
            </div>
            <p className="text-[11px] text-pink-200/65">Live pixel portrait preview</p>
          </div>

          <div className="flex-1 w-full space-y-4">
            <div className="flex flex-wrap gap-2">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadPhoto(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-pink-500/20 hover:bg-pink-500/30 text-pink-100 border border-pink-300/30 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ImagePlus className="w-4 h-4" />
                <span>Upload photo</span>
              </button>

              {!isDefaultPhoto && (
                <button
                  type="button"
                  onClick={onResetPhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-pink-200/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Crop framing controls */}
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs text-pink-100/80 mb-1">
                  <span>Zoom</span>
                  <span className="tabular-nums">{Math.round((1 / crop.size) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={1}
                  step={0.01}
                  value={crop.size}
                  onChange={(e) => onCropChange({ ...crop, size: Number(e.target.value) })}
                  className="w-full plum-slider cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-pink-100/80 mb-1">
                  <span>Left / Right</span>
                  <span className="tabular-nums">{Math.round(crop.cx * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.9}
                  step={0.01}
                  value={crop.cx}
                  onChange={(e) => onCropChange({ ...crop, cx: Number(e.target.value) })}
                  className="w-full plum-slider cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-pink-100/80 mb-1">
                  <span>Up / Down</span>
                  <span className="tabular-nums">{Math.round(crop.cy * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.9}
                  step={0.01}
                  value={crop.cy}
                  onChange={(e) => onCropChange({ ...crop, cy: Number(e.target.value) })}
                  className="w-full plum-slider cursor-pointer"
                />
              </div>
            </div>

            {photoUrl === DEFAULT_PHOTO_URL && (
              <button
                type="button"
                onClick={() => onCropChange(DEFAULT_PHOTO_CROP)}
                className="text-xs text-pink-300 hover:text-pink-200 underline underline-offset-4 cursor-pointer"
              >
                Re-center face framing
              </button>
            )}
          </div>
        </div>

        {/* Pixel detail selector */}
        <div className="mt-5 pt-4 border-t border-white/10">
          <p className="text-xs font-medium text-pink-100/85 mb-2.5">Minecraft block detail</p>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/30">
            {details.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onDetailChange(d.id)}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  detailLevel === d.id
                    ? 'bg-pink-500 text-white shadow-sm'
                    : 'text-pink-200/75 hover:text-white hover:bg-white/5'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Audio section */}
        <div className="mt-5 pt-4 border-t border-white/10">
          <p className="text-xs font-medium text-pink-100/85 mb-2.5">Tamil song audio</p>
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadAudio(file);
              e.target.value = '';
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm text-pink-50 truncate">
                {audioFileName || 'No song uploaded yet'}
              </p>
              <p className="text-xs text-pink-200/60 mt-0.5">
                Supports MP3, M4A, WAV, OGG
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium bg-white/8 hover:bg-white/14 text-pink-100 border border-pink-200/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Music className="w-4 h-4 text-pink-300" />
                <span>{audioFileName ? 'Change song' : 'Upload song'}</span>
              </button>
              {audioFileName && (
                <button
                  type="button"
                  onClick={onClearAudio}
                  className="px-2.5 py-2 rounded-lg text-xs text-pink-200/70 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white text-sm font-semibold cursor-pointer mc-button"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
