import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SlidersHorizontal, RotateCcw, Volume2, VolumeX, FastForward, RefreshCw } from 'lucide-react';
import type { CropSettings, DetailLevel, SceneId } from './types';
import {
  DEFAULT_PHOTO_CROP,
  DEFAULT_PHOTO_URL,
  TAMIL_LYRIC,
  UPLOADED_PHOTO_DEFAULT_CROP,
} from './types';
import {
  playHeartBurstChime,
  playRevealChord,
  playSoftPop,
  startChimeMelody,
  stopChimeMelody,
} from './lib/audioEngine';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { MinecraftPortraitReveal } from './components/MinecraftPortraitReveal';
import { HeartExplosionCanvas } from './components/HeartExplosionCanvas';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import {
  PixelAllium,
  PixelCherryBlossom,
  PixelChocolate,
  PixelDaisy,
  PixelDiamond,
  PixelHeart,
  PixelPinkTulip,
  PixelPoppy,
} from './components/PixelArtIcons';

/** Split Tamil Unicode text into visual grapheme clusters so vowel signs never tear apart mid-typewriter */
function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new Intl.Segmenter('ta', { granularity: 'grapheme' });
    return Array.from(seg.segment(text), (part) => part.segment);
  }
  return Array.from(text);
}

const UNINSTALL_PRANK_LINES = [
  'Uninstall failed: Thangamey is locked to this world forever.',
  'Error 404: No uninstall file exists for my favourite person.',
  'Nice try! Even Minecraft admin permissions cannot remove you.',
  'Permission denied: Heart storage is permanently full.',
  'Okay stop clicking — you are literally staying forever!',
];

export default function App() {
  const [scene, setScene] = useState<SceneId>(1);

  // Photo & portrait settings
  const [photoUrl, setPhotoUrl] = useState<string>(DEFAULT_PHOTO_URL);
  const [isDefaultPhoto, setIsDefaultPhoto] = useState(true);
  const [crop, setCrop] = useState<CropSettings>(DEFAULT_PHOTO_CROP);
  const [detailLevel, setDetailLevel] = useState<DetailLevel>('classic');
  const uploadedPhotoObjectUrlRef = useRef<string | null>(null);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioFileName, setAudioFileName] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isChimeMode, setIsChimeMode] = useState(false);

  // Drawer & animation tokens
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [replayToken, setReplayToken] = useState(0);
  const [skipToken, setSkipToken] = useState(0);
  const [revealProgress, setRevealProgress] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);

  // Scene 2 silky romantic lyric reveal state
  const lyricWords = useMemo(() => {
    let elapsedMs = 350;
    return TAMIL_LYRIC.split(' ').map((word) => {
      const clusters = splitGraphemes(word).map((char) => {
        const delayMs = elapsedMs;
        elapsedMs += 145;
        return { char, delayMs };
      });
      // Soft poetic breath between words
      elapsedMs += 300;
      return clusters;
    });
  }, []);
  const lyricTotalRevealMs = useMemo(() => {
    const lastWord = lyricWords[lyricWords.length - 1];
    const lastChar = lastWord?.[lastWord.length - 1];
    return (lastChar?.delayMs ?? 0) + 900;
  }, [lyricWords]);
  const [typewriterSeed, setTypewriterSeed] = useState(0);

  // Scene 5 playful prank state
  const [prankClicks, setPrankClicks] = useState(0);
  const [prankShakeKey, setPrankShakeKey] = useState(0);

  // Scene 6 dark chocolate question state
  const [chocolateAccepted, setChocolateAccepted] = useState(false);
  const [noOffset, setNoOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [noDodgeCount, setNoDodgeCount] = useState(0);

  const audioUrlRef = useRef<string | null>(null);
  audioUrlRef.current = audioUrl;

  // Clean up object URLs and chime timer strictly on unmount
  useEffect(() => {
    return () => {
      stopChimeMelody();
      if (uploadedPhotoObjectUrlRef.current) {
        URL.revokeObjectURL(uploadedPhotoObjectUrlRef.current);
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  const pauseAllAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    stopChimeMelody();
    setIsPlaying(false);
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (audioUrl && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        stopChimeMelody();
        setIsChimeMode(false);
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
      return;
    }

    // No uploaded file: toggle gentle original music-box chime preview
    if (isPlaying && isChimeMode) {
      stopChimeMelody();
      setIsPlaying(false);
    } else {
      setIsChimeMode(true);
      startChimeMelody();
      setIsPlaying(true);
    }
  }, [audioUrl, isPlaying, isChimeMode]);

  const handleUploadAudio = useCallback(
    (file: File) => {
      stopChimeMelody();
      setIsChimeMode(false);
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      setAudioUrl(nextUrl);
      setAudioFileName(file.name);
      setIsPlaying(false);

      // Gently auto-start the uploaded track if the user is already in Scene 2+
      window.setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.load();
          if (scene >= 2) {
            audioRef.current
              .play()
              .then(() => setIsPlaying(true))
              .catch(() => setIsPlaying(false));
          }
        }
      }, 60);
    },
    [audioUrl, scene]
  );

  const handleClearAudio = useCallback(() => {
    pauseAllAudio();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setAudioFileName(null);
    setIsChimeMode(false);
  }, [audioUrl, pauseAllAudio]);

  const handleUploadPhoto = useCallback((file: File) => {
    if (uploadedPhotoObjectUrlRef.current) {
      URL.revokeObjectURL(uploadedPhotoObjectUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    uploadedPhotoObjectUrlRef.current = nextUrl;
    setPhotoUrl(nextUrl);
    setIsDefaultPhoto(false);
    setCrop(UPLOADED_PHOTO_DEFAULT_CROP);
    setReplayToken((n) => n + 1);
  }, []);

  const handleResetPhoto = useCallback(() => {
    if (uploadedPhotoObjectUrlRef.current) {
      URL.revokeObjectURL(uploadedPhotoObjectUrlRef.current);
      uploadedPhotoObjectUrlRef.current = null;
    }
    setPhotoUrl(DEFAULT_PHOTO_URL);
    setIsDefaultPhoto(true);
    setCrop(DEFAULT_PHOTO_CROP);
    setReplayToken((n) => n + 1);
  }, []);

  const goToScene = useCallback(
    (next: SceneId) => {
      playSoftPop(next === 5 ? 740 : 580 + next * 35);
      if (next === 3) {
        setRevealProgress(0);
        setReplayToken((n) => n + 1);
      }
      if (next === 5) {
        setPrankClicks(0);
        playHeartBurstChime();
        setBurstTrigger((n) => n + 1);
      }
      if (next === 6) {
        setChocolateAccepted(false);
        setNoOffset({ x: 0, y: 0 });
        setNoDodgeCount(0);
      }
      setScene(next);
    },
    []
  );

  const handleRevealComplete = useCallback(() => {
    setRevealProgress(1);
    setScene((prev) => {
      if (prev === 3) {
        playRevealChord();
        return 4;
      }
      return prev;
    });
  }, []);

  const showPortraitCanvas = scene === 3 || scene === 4;

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden flex flex-col">
      {/* Hidden real HTML5 audio element for uploaded Tamil song */}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          loop
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
      )}

      {/* Ambient dark purple + floating pixel hearts + cherry blossom canvas */}
      <AmbientBackdrop scene={scene} />

      {/* Full-screen heart explosion layer for Scene 5 and accepted Scene 6 */}
      {(scene === 5 || (scene === 6 && chocolateAccepted)) && (
        <HeartExplosionCanvas burstTrigger={burstTrigger} />
      )}

      {/* Minimal, uncluttered floating top bar */}
      <header className="relative z-30 w-full flex items-center justify-between gap-4 px-4 sm:px-7 py-3.5 sm:py-4">
        <button
          type="button"
          onClick={() => goToScene(1)}
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold tracking-wide text-pink-100 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <PixelHeart size={18} />
          <span className="font-pixel text-[12px] sm:text-[13px] tracking-wider">THANGAMEY</span>
        </button>

        {/* Quiet interactive chapter dots when journey is active */}
        {scene > 1 && (
          <nav aria-label="Surprise scenes" className="hidden sm:flex items-center gap-2">
            {([1, 2, 3, 4, 5, 6] as SceneId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => goToScene(id)}
                aria-label={`Go to scene ${id}`}
                className={`h-2 rounded-sm transition-all cursor-pointer ${
                  scene === id
                    ? 'w-7 bg-pink-400 shadow-[0_0_12px_rgba(244,114,182,0.85)]'
                    : 'w-2 bg-white/22 hover:bg-pink-300/60'
                }`}
              />
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2 shrink-0">
          {(audioUrl || isChimeMode) && (
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause music' : 'Play music'}
              className="w-10 h-10 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-pink-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              {isPlaying ? <Volume2 className="w-4 h-4 text-pink-300" /> : <VolumeX className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 h-10 px-3 sm:px-3.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-pink-100 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4 text-pink-300" />
            <span className="hidden sm:inline">Photo & song</span>
          </button>
        </div>
      </header>

      {/* Main interactive stage */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center px-5 pb-10 pt-2 sm:pb-14">
        {/* ================= SCENE 1 – FIRST ENTRY ================= */}
        {scene === 1 && (
          <section
            key="scene-1"
            className="w-full max-w-xl mx-auto text-center flex flex-col items-center animate-scene-enter"
          >
            <div className="relative mb-8 sm:mb-10 flex items-center justify-center">
              {/* Soft rose/amethyst ambient halo */}
              <div
                className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full bg-pink-500/25 blur-3xl animate-glow-pulse pointer-events-none"
                aria-hidden="true"
              />
              <div className="absolute -top-3 -right-5 animate-petal-sway pointer-events-none">
                <PixelCherryBlossom size={26} />
              </div>
              <div
                className="absolute -bottom-2 -left-6 animate-heartbeat-pixel pointer-events-none"
                style={{ animationDelay: '0.4s' }}
              >
                <PixelHeart size={24} />
              </div>
              <div
                className="text-[84px] sm:text-[108px] leading-none select-none animate-float-bounce drop-shadow-[0_0_32px_rgba(255,110,168,0.68)]"
                role="img"
                aria-label="Smiling face"
              >
                😊
              </div>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-pink-50 text-balance leading-[1.15]">
              Heyyy Thangamey! ❤️
            </h1>

            <p className="mt-4 text-base sm:text-lg text-pink-200/85 max-w-md text-balance leading-relaxed">
              Someone has a little surprise for you…
            </p>

            <button
              type="button"
              onClick={() => goToScene(2)}
              className="mt-9 inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-gradient-to-r from-pink-500 via-rose-400 to-fuchsia-500 text-white text-base sm:text-lg font-semibold cursor-pointer mc-button focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-200 whitespace-nowrap"
            >
              <span>Open your surprise 💗</span>
            </button>
          </section>
        )}

        {/* ================= SCENE 2 – ROMANTIC TAMIL LYRICS ================= */}
        {scene === 2 && (
          <section
            key="scene-2"
            className="w-full max-w-3xl mx-auto text-center flex flex-col items-center animate-scene-enter"
          >
            <div className="mb-8 flex items-center justify-center gap-3.5">
              <PixelCherryBlossom size={24} className="animate-petal-sway" />
              <PixelHeart size={30} className="animate-heartbeat-pixel" />
              <PixelCherryBlossom size={24} className="animate-petal-sway" />
            </div>

            {/* Silky zero-jitter romantic Tamil lyric bloom */}
            <div className="relative min-h-[120px] sm:min-h-[156px] flex flex-col items-center justify-center px-3">
              <div
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-32 sm:h-40 rounded-full bg-pink-500/20 blur-3xl animate-glow-pulse pointer-events-none"
                aria-hidden="true"
              />
              <h2
                key={typewriterSeed}
                aria-label={TAMIL_LYRIC}
                className="relative font-tamil text-3xl sm:text-5xl font-semibold text-pink-50 leading-[1.68] tracking-normal text-center drop-shadow-[0_0_26px_rgba(244,114,182,0.52)]"
              >
                {lyricWords.map((word, wIdx) => (
                  <span key={wIdx} className="inline-block whitespace-nowrap mx-[0.18em]">
                    {word.map((item, cIdx) => (
                      <span
                        key={cIdx}
                        aria-hidden="true"
                        className="inline-block animate-lyric-bloom"
                        style={{ animationDelay: `${item.delayMs}ms` }}
                      >
                        {item.char}
                      </span>
                    ))}
                  </span>
                ))}
              </h2>

              <div
                key={`line-${typewriterSeed}`}
                className="relative mt-6 h-[1.5px] w-36 sm:w-52 rounded-full bg-gradient-to-r from-transparent via-pink-300/80 to-transparent shadow-[0_0_16px_rgba(244,114,182,0.75)] animate-hairline-bloom"
                style={{ animationDelay: `${lyricTotalRevealMs - 650}ms` }}
                aria-hidden="true"
              />
            </div>

            <button
              type="button"
              onClick={() => setTypewriterSeed((n) => n + 1)}
              className="mt-5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-pink-200/70 hover:text-pink-100 hover:bg-white/8 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay lyrics</span>
            </button>

            <button
              type="button"
              onClick={() => goToScene(3)}
              className="mt-9 inline-flex items-center justify-center gap-2 px-7 py-3.5 sm:px-8 sm:py-4 rounded-xl bg-gradient-to-r from-pink-500 via-rose-400 to-fuchsia-500 text-white text-base sm:text-lg font-semibold cursor-pointer mc-button focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-200 whitespace-nowrap"
            >
              <span>Something special awaits you ✨</span>
            </button>
          </section>
        )}

        {/* ========== SCENE 3 & SCENE 4 – PERSISTENT MINECRAFT PORTRAIT CANVAS ========== */}
        {showPortraitCanvas && (
          <section className="w-full max-w-3xl mx-auto text-center flex flex-col items-center">
            {/* Top message transitions smoothly from suspense (Scene 3) to celebration (Scene 4) */}
            {scene === 3 ? (
              <div key="s3-header" className="animate-fade-up-soft mb-2 sm:mb-3 px-2">
                <h2 className="text-2xl sm:text-4xl font-bold text-pink-50 text-balance drop-shadow-[0_0_24px_rgba(244,114,182,0.4)]">
                  Waittt… Someone special is coming! 👀
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-pink-200/75 tabular-nums">
                  {revealProgress < 0.99
                    ? `Placing pixel blocks… ${Math.round(revealProgress * 100)}%`
                    : 'Lighting up the heart…'}
                </p>
              </div>
            ) : (
              <div key="s4-header" className="animate-fade-up-soft mb-1 sm:mb-2 flex items-center justify-center gap-2.5">
                <PixelDiamond size={20} className="animate-float-bounce" />
                <span className="font-pixel text-[11px] sm:text-xs tracking-[0.16em] text-pink-300">
                  THANGAMEY
                </span>
                <PixelDiamond size={20} className="animate-float-bounce" />
              </div>
            )}

            {/* Shared live Minecraft particle reconstruction canvas */}
            <div className="relative w-full flex flex-col items-center">
              <MinecraftPortraitReveal
                photoUrl={photoUrl}
                crop={crop}
                detailLevel={detailLevel}
                isSettledMode={scene === 4}
                replayToken={replayToken}
                skipToken={skipToken}
                onProgress={setRevealProgress}
                onRevealComplete={handleRevealComplete}
              />

              {/* Subtle Minecraft flowers blooming beside the portrait in Scene 4 */}
              {scene === 4 && (
                <>
                  <div
                    className="hidden sm:flex flex-col gap-3 items-center absolute left-4 md:left-10 bottom-10 pointer-events-none animate-fade-up-soft"
                    aria-hidden="true"
                  >
                    <PixelAllium size={44} className="animate-petal-sway" />
                    <PixelPinkTulip size={36} className="animate-petal-sway" />
                  </div>
                  <div
                    className="hidden sm:flex flex-col gap-3 items-center absolute right-4 md:right-10 bottom-10 pointer-events-none animate-fade-up-soft"
                    aria-hidden="true"
                  >
                    <PixelPoppy size={42} className="animate-petal-sway" />
                    <PixelDaisy size={34} className="animate-petal-sway" />
                  </div>
                </>
              )}
            </div>

            {/* Scene 3 discreet helper controls */}
            {scene === 3 && (
              <div className="mt-2 flex items-center gap-4 text-xs text-pink-200/70">
                <button
                  type="button"
                  onClick={() => setSkipToken((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-white/10 hover:text-pink-100 transition-colors cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>Skip to reveal</span>
                </button>
              </div>
            )}

            {/* Scene 4 – Final Romantic Surprise content */}
            {scene === 4 && (
              <div className="w-full max-w-xl mx-auto mt-1 sm:mt-2 flex flex-col items-center animate-scene-enter">
                {/* Tiny controls right below portrait to replay or tune detail */}
                <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-pink-200/75 mb-5">
                  <button
                    type="button"
                    onClick={() => {
                      setRevealProgress(0);
                      setReplayToken((n) => n + 1);
                      setScene(3);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/6 hover:bg-white/12 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-pink-300" />
                    <span>Replay animation</span>
                  </button>
                  <span aria-hidden="true" className="text-white/25">·</span>
                  <span>Tap the portrait for heart sparkles</span>
                </div>

                {/* Cute Minecraft beating heart row */}
                <div className="flex items-center justify-center gap-2 mb-4" aria-hidden="true">
                  <PixelHeart size={20} className="animate-heartbeat-pixel opacity-80" />
                  <PixelHeart size={28} className="animate-heartbeat-pixel" />
                  <PixelHeart size={20} className="animate-heartbeat-pixel opacity-80" />
                </div>

                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-pink-50 text-balance leading-tight">
                  Finally found you, my Thangamey! ❤️
                </h2>

                <p className="mt-4 text-base sm:text-lg text-pink-100/90 max-w-lg text-balance leading-relaxed">
                  En world-la evlo blocks irundhaalum, en favourite block nee dhaan! 😂❤️
                </p>

                <p className="mt-3 inline-flex items-center gap-2 text-base sm:text-lg font-medium text-cyan-200">
                  <span>You’re my rarest treasure. 💎</span>
                </p>

                <button
                  type="button"
                  onClick={() => goToScene(5)}
                  className="mt-7 inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-pink-500 via-rose-400 to-fuchsia-500 text-white text-base sm:text-lg font-semibold cursor-pointer mc-button focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-200 whitespace-nowrap"
                >
                  <span>One more surprise? 🥹</span>
                </button>

                {/* Mobile-friendly Minecraft flower meadow accent row */}
                <div
                  className="mt-7 flex items-end justify-center gap-4 sm:gap-7 opacity-95 pointer-events-none"
                  aria-hidden="true"
                >
                  <PixelPoppy size={30} className="animate-petal-sway" />
                  <PixelCherryBlossom size={22} />
                  <PixelPinkTulip size={34} className="animate-petal-sway" />
                  <PixelAllium size={36} className="animate-petal-sway" />
                  <PixelDaisy size={28} className="animate-petal-sway" />
                  <PixelCherryBlossom size={22} />
                  <PixelPinkTulip size={30} className="animate-petal-sway" />
                </div>
              </div>
            )}
          </section>
        )}

        {/* ================= SCENE 5 – FUNNY ENDING ================= */}
        {scene === 5 && (
          <section
            key="scene-5"
            className="w-full max-w-lg mx-auto text-center flex flex-col items-center animate-scene-enter"
          >
            <div className="mb-5 flex items-center justify-center gap-3">
              <PixelHeart size={28} className="animate-heartbeat-pixel" />
              <PixelDiamond size={26} className="animate-float-bounce" />
              <PixelHeart size={28} className="animate-heartbeat-pixel" />
            </div>

            <div
              key={prankShakeKey}
              className={`w-full rounded-2xl bg-[#1a0b2c]/85 backdrop-blur-md border border-pink-300/25 p-7 sm:p-9 mc-frame ${
                prankShakeKey > 0 ? 'animate-shake-soft' : ''
              }`}
            >
              <p className="font-pixel text-lg sm:text-2xl font-bold tracking-wider text-amber-300 drop-shadow-[0_0_16px_rgba(252,211,77,0.45)]">
                WARNING ⚠️
              </p>

              <p className="mt-5 text-xl sm:text-2xl font-semibold text-pink-50 text-balance leading-snug">
                You have been permanently added to my world.
              </p>

              <p className="mt-3 text-base sm:text-lg text-pink-200/90 text-balance">
                No uninstall option available. 😂❤️
              </p>

              {prankClicks > 0 && (
                <p className="mt-5 pt-4 border-t border-white/10 text-sm font-medium text-pink-300 animate-fade-up-soft">
                  {UNINSTALL_PRANK_LINES[(prankClicks - 1) % UNINSTALL_PRANK_LINES.length]}
                </p>
              )}

              <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    playHeartBurstChime();
                    setBurstTrigger((n) => n + 1);
                  }}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-400 to-fuchsia-500 text-white text-sm sm:text-base font-semibold cursor-pointer mc-button whitespace-nowrap"
                >
                  More hearts ❤️
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSoftPop(280);
                    setPrankClicks((c) => c + 1);
                    setPrankShakeKey((k) => k + 1);
                    setBurstTrigger((n) => n + 1);
                  }}
                  className="w-full sm:w-auto px-5 py-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-pink-200/20 text-pink-100 text-sm sm:text-base font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  Try to uninstall
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => goToScene(6)}
              className="mt-6 inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-400 to-fuchsia-500 text-white text-sm sm:text-base font-semibold cursor-pointer mc-button whitespace-nowrap"
            >
              <span>One last thing… 🍫</span>
            </button>

            <p className="mt-4 text-xs text-pink-200/65">
              Tap anywhere on the screen for extra heart explosions
            </p>
          </section>
        )}

        {/* ================= SCENE 6 – DARK CHOCOLATE SURPRISE ================= */}
        {scene === 6 && (
          <section
            key="scene-6"
            className="w-full max-w-lg mx-auto text-center flex flex-col items-center animate-scene-enter"
          >
            <div className="relative mb-6 flex items-center justify-center">
              <div
                className="absolute w-36 h-36 rounded-full bg-pink-500/22 blur-3xl animate-glow-pulse pointer-events-none"
                aria-hidden="true"
              />
              <div className="relative flex items-center gap-4">
                <PixelHeart size={26} className="animate-heartbeat-pixel" />
                <PixelChocolate size={62} className="animate-float-bounce drop-shadow-[0_0_24px_rgba(244,114,182,0.45)]" />
                <PixelHeart size={26} className="animate-heartbeat-pixel" />
              </div>
            </div>

            {!chocolateAccepted ? (
              <div
                key="choc-ask"
                className="w-full rounded-2xl bg-[#1a0b2c]/85 backdrop-blur-md border border-pink-300/25 p-7 sm:p-9 mc-frame"
              >
                <h2 className="text-xl sm:text-3xl font-semibold text-pink-50 text-balance leading-relaxed">
                  Periods pain la iruntha sollu dark chocolate order potu vidra 😁
                </h2>

                <div className="mt-8 flex items-center justify-center gap-4 min-h-[64px]">
                  <button
                    type="button"
                    onClick={() => {
                      setChocolateAccepted(true);
                      playHeartBurstChime();
                      setBurstTrigger((n) => n + 1);
                    }}
                    className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-400 to-fuchsia-500 text-white text-base font-semibold cursor-pointer mc-button whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-200"
                  >
                    OK
                  </button>

                  <button
                    type="button"
                    aria-disabled="true"
                    tabIndex={-1}
                    onMouseEnter={() => {
                      const dir = noOffset.x >= 0 ? -1 : 1;
                      const rx = dir * (28 + Math.random() * 28);
                      const ry = (Math.random() - 0.5) * 44;
                      setNoOffset({ x: rx, y: ry });
                      setNoDodgeCount((n) => n + 1);
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      const dir = noOffset.x >= 0 ? -1 : 1;
                      const rx = dir * (28 + Math.random() * 28);
                      const ry = (Math.random() - 0.5) * 44;
                      setNoOffset({ x: rx, y: ry });
                      setNoDodgeCount((n) => n + 1);
                    }}
                    style={{
                      transform: `translate(${noOffset.x}px, ${noOffset.y}px)`,
                      transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    className="px-8 py-3.5 rounded-xl bg-white/8 border border-pink-200/20 text-pink-200/60 text-base font-medium cursor-not-allowed select-none whitespace-nowrap"
                  >
                    No
                  </button>
                </div>

                {noDodgeCount > 0 && (
                  <p className="mt-5 text-xs text-pink-300/80 animate-fade-up-soft">
                    No button doesn’t work here… tap OK!
                  </p>
                )}
              </div>
            ) : (
              <div
                key="choc-yes"
                className="w-full rounded-2xl bg-[#1a0b2c]/85 backdrop-blur-md border border-pink-300/30 p-7 sm:p-9 mc-frame animate-scene-enter"
              >
                <div className="flex items-center justify-center gap-2 mb-4">
                  <PixelCherryBlossom size={22} className="animate-petal-sway" />
                  <PixelHeart size={24} className="animate-heartbeat-pixel" />
                  <PixelCherryBlossom size={22} className="animate-petal-sway" />
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold text-pink-50 text-balance leading-snug">
                  Get ready to receive a chocolate with love 🍫❤️
                </h2>

                <button
                  type="button"
                  onClick={() => {
                    playHeartBurstChime();
                    setBurstTrigger((n) => n + 1);
                  }}
                  className="mt-7 inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-400 to-fuchsia-500 text-white text-sm sm:text-base font-semibold cursor-pointer mc-button whitespace-nowrap"
                >
                  More hearts ❤️
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => goToScene(1)}
              className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-pink-200/80 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Watch again from the start</span>
            </button>
          </section>
        )}
      </main>

      {/* Mobile bottom scene dots (compact, zero clutter, ≤ 8% viewport) */}
      {scene > 1 && (
        <div className="sm:hidden relative z-30 flex items-center justify-center gap-2 pb-4">
          {([1, 2, 3, 4, 5, 6] as SceneId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => goToScene(id)}
              aria-label={`Go to scene ${id}`}
              className={`h-2 rounded-sm transition-all cursor-pointer ${
                scene === id
                  ? 'w-7 bg-pink-400 shadow-[0_0_10px_rgba(244,114,182,0.85)]'
                  : 'w-2 bg-white/25'
              }`}
            />
          ))}
        </div>
      )}

      {/* Photo & Song customization modal */}
      <CustomizeDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        photoUrl={photoUrl}
        isDefaultPhoto={isDefaultPhoto}
        crop={crop}
        detailLevel={detailLevel}
        audioFileName={audioFileName}
        onUploadPhoto={handleUploadPhoto}
        onResetPhoto={handleResetPhoto}
        onCropChange={setCrop}
        onDetailChange={setDetailLevel}
        onUploadAudio={handleUploadAudio}
        onClearAudio={handleClearAudio}
      />
    </div>
  );
}
