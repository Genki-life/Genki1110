import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
import type { MovementDetailEntry } from '../utils/movementLibrary';
import { MovementStudioDiagram } from './MovementStudioDiagram';

interface MovementDetailSheetProps {
  movement: MovementDetailEntry;
  shouldReduceMotion: boolean;
  onClose: () => void;
  zIndexClass?: string;
}

export const MovementDetailSheet: React.FC<MovementDetailSheetProps> = ({
  movement,
  shouldReduceMotion,
  onClose,
  zIndexClass = 'z-[70]',
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(Boolean(movement.videoUrl));
  const [videoLoadError, setVideoLoadError] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);

  // Reset local media flags when switching movementId
  useEffect(() => {
    setVideoLoadError(false);
    setImageLoadError(false);
    setIsPlaying(Boolean(movement.videoUrl));
  }, [movement.movementId, movement.videoUrl]);

  // Lazy-load video only while sheet is open; pause & unload cleanly on close
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!movement.videoUrl || !videoEl) return;

    videoEl.muted = true;
    videoEl.loop = true;
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }

    return () => {
      try {
        videoEl.pause();
        videoEl.currentTime = 0;
        videoEl.removeAttribute('src');
        videoEl.load();
      } catch {
        // Ignore teardown errors on unmounted media element
      }
    };
  }, [movement.movementId, movement.videoUrl]);

  // Escape key closes sheet cleanly
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  const handleTogglePlay = useCallback(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (videoEl.paused || videoEl.ended) {
      const p = videoEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      } else {
        setIsPlaying(true);
      }
    } else {
      videoEl.pause();
      setIsPlaying(false);
    }
  }, []);

  const handleReplay = useCallback(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    try {
      videoEl.currentTime = 0;
    } catch {
      // Ignore seek error if metadata not ready
    }
    const p = videoEl.play();
    if (p && typeof p.then === 'function') {
      p.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(true);
    }
  }, []);

  const hasPlayableVideo = Boolean(movement.videoUrl && !videoLoadError);
  const hasPhotoIllustration = Boolean(!hasPlayableVideo && movement.imageUrl && !imageLoadError);

  const steps = movement.steps.filter((line) => line.trim().length > 0);
  const tips = (movement.tips ?? []).filter((line) => line.trim().length > 0);
  const makeItEasier = (movement.makeItEasier ?? []).filter((line) => line.trim().length > 0);
  const whatItWorks = (movement.whatItWorks ?? []).filter((line) => line.trim().length > 0);
  const cautions = (movement.cautions ?? []).filter((line) => line.trim().length > 0);

  return (
    <div
      id="movement-detail-overlay"
      data-movement-detail-id={movement.movementId}
      role="dialog"
      aria-modal="true"
      aria-labelledby="movement-detail-title"
      className={`absolute inset-0 ${zIndexClass} flex flex-col justify-end overflow-hidden pointer-events-auto`}
    >
      {/* Subtle dimmed backdrop exposing the rounded 28px top corners */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={shouldReduceMotion ? { duration: 0.06 } : { duration: 0.24, ease: 'easeOut' }}
        onClick={onClose}
        className="absolute inset-0 bg-black/32 backdrop-blur-[2px]"
      />

      {/* Nearly full-screen white panel with 28px top corners */}
      <motion.div
        id="movement-detail-sheet"
        initial={shouldReduceMotion ? { opacity: 0 } : { y: '100%' }}
        animate={shouldReduceMotion ? { opacity: 1 } : { y: 0 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { y: '100%' }}
        transition={
          shouldReduceMotion
            ? { duration: 0.08 }
            : { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
        }
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full h-[93%] max-h-[calc(100%-40px)] bg-white rounded-t-[28px] shadow-[0_-16px_48px_rgba(24,24,42,0.18)] overflow-hidden flex flex-col text-[#1C1C1E]"
      >
        {/* Fixed circular close button — pinned top-right at 12px inset, >= 44x44 touch target, always visible while scrolling */}
        <button
          type="button"
          id="movement-detail-close-btn"
          data-movement-detail-action="close"
          onClick={onClose}
          aria-label="Close movement details"
          className="absolute top-[12px] right-[12px] z-30 w-[44px] h-[44px] rounded-full bg-white/88 hover:bg-white active:scale-95 backdrop-blur-md border border-black/[0.07] shadow-[0_2px_10px_rgba(24,24,42,0.12)] flex items-center justify-center text-[#1C1C1E] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
        >
          <X className="w-[18px] h-[18px] stroke-[2.2]" aria-hidden="true" />
        </button>

        {/* Scrollable Sheet Body */}
        <div
          id="movement-detail-scroll-body"
          data-movement-detail-scroll="true"
          style={{ WebkitOverflowScrolling: 'touch' }}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar"
        >
          {/* 1. Flush Top 1:1 Demonstration Video / Illustration */}
          <div
            data-movement-media-frame="true"
            className="relative w-full aspect-square bg-[#F4F3F8] overflow-hidden shrink-0"
          >
            {hasPlayableVideo ? (
              <>
                <video
                  ref={videoRef}
                  src={movement.videoUrl}
                  muted
                  loop
                  playsInline
                  autoPlay
                  preload="auto"
                  data-movement-video="true"
                  data-video-playing={isPlaying ? 'true' : 'false'}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onError={() => setVideoLoadError(true)}
                  onClick={handleTogglePlay}
                  aria-label={`${movement.name} demonstration video`}
                  className="w-full h-full object-contain bg-[#F4F3F8] cursor-pointer block"
                />

                {/* Centered subtle play cue when paused */}
                {!isPlaying && (
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label="Resume demonstration video"
                    className="absolute inset-0 m-auto w-[56px] h-[56px] rounded-full bg-[#1C1C1E]/72 text-white flex items-center justify-center shadow-[0_6px_20px_rgba(0,0,0,0.2)] backdrop-blur-sm cursor-pointer active:scale-95 transition-transform"
                  >
                    <Play className="w-[22px] h-[22px] fill-current ml-0.5" aria-hidden="true" />
                  </button>
                )}

                {/* Bottom-right Pause/Play & Replay controls (each >= 44x44 touch hitbox) */}
                <div className="absolute bottom-[12px] right-[12px] z-20 flex items-center gap-[8px]">
                  <button
                    type="button"
                    data-movement-video-action="toggle-play"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
                    className="w-[44px] h-[44px] rounded-full bg-white/88 hover:bg-white active:scale-95 backdrop-blur-md border border-black/[0.07] shadow-[0_2px_10px_rgba(24,24,42,0.12)] flex items-center justify-center text-[#1C1C1E] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
                  >
                    {isPlaying ? (
                      <Pause className="w-[17px] h-[17px] stroke-[2.2]" aria-hidden="true" />
                    ) : (
                      <Play className="w-[17px] h-[17px] fill-current ml-0.5" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    data-movement-video-action="replay"
                    onClick={handleReplay}
                    aria-label="Replay video"
                    className="w-[44px] h-[44px] rounded-full bg-white/88 hover:bg-white active:scale-95 backdrop-blur-md border border-black/[0.07] shadow-[0_2px_10px_rgba(24,24,42,0.12)] flex items-center justify-center text-[#1C1C1E] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
                  >
                    <RotateCcw className="w-[17px] h-[17px] stroke-[2.2]" aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : hasPhotoIllustration ? (
              <img
                src={movement.imageUrl}
                alt={`${movement.name} demonstration`}
                referrerPolicy="no-referrer"
                data-movement-image="true"
                onError={() => setImageLoadError(true)}
                className="w-full h-full object-contain bg-[#F4F3F8] block"
              />
            ) : (
              <MovementStudioDiagram
                kind={movement.diagramKind ?? 'chest_opener'}
                title={movement.name}
              />
            )}
          </div>

          {/* 2. Structured Content Body (24px horizontal padding, 24px section rhythm) */}
          <div className="px-[24px] pt-[24px] pb-[48px]">
            {/* Movement Name: 24px / 30px, weight 650 */}
            <h2
              id="movement-detail-title"
              data-movement-detail-title="true"
              className="text-[24px] leading-[30px] font-[650] tracking-[-0.02em] text-[#1C1C1E] break-words m-0"
            >
              {movement.name}
            </h2>

            <div className="mt-[24px] space-y-[24px]">
              {/* Section 1: How to do it (ordered steps with left gray dot + vertical line) */}
              {steps.length > 0 && (
                <section
                  data-movement-section="how-to-do-it"
                  aria-labelledby="movement-section-how"
                >
                  <h3
                    id="movement-section-how"
                    className="text-[14px] leading-[20px] font-semibold text-[#6E6A7C] mb-[14px] m-0"
                  >
                    How to do it
                  </h3>
                  <ol className="m-0 p-0 list-none">
                    {steps.map((stepText, idx) => {
                      const isLast = idx === steps.length - 1;
                      return (
                        <li
                          key={idx}
                          className={`relative flex items-stretch gap-[14px] ${
                            isLast ? '' : 'pb-[16px]'
                          }`}
                        >
                          {/* Left dot & continuous thin vertical rail */}
                          <div
                            aria-hidden="true"
                            className="relative w-[10px] shrink-0 flex flex-col items-center"
                          >
                            <span className="mt-[7px] w-[8px] h-[8px] rounded-full bg-[#C7C5D3] shrink-0 relative z-10" />
                            {!isLast && (
                              <span className="absolute top-[11px] bottom-[-11px] left-1/2 -translate-x-1/2 w-[1.5px] bg-[#E5E3EE]" />
                            )}
                          </div>
                          <p className="flex-1 min-w-0 text-[15px] leading-[22px] font-normal text-[#1C1C1E] break-words m-0">
                            {stepText}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              )}

              {/* Section 2: Tips */}
              {tips.length > 0 && (
                <section
                  data-movement-section="tips"
                  aria-labelledby="movement-section-tips"
                >
                  <h3
                    id="movement-section-tips"
                    className="text-[14px] leading-[20px] font-semibold text-[#6E6A7C] mb-[10px] m-0"
                  >
                    Tips
                  </h3>
                  <div className="space-y-[10px]">
                    {tips.map((tip, idx) => (
                      <p
                        key={idx}
                        className="text-[15px] leading-[22px] font-normal text-[#1C1C1E] break-words m-0"
                      >
                        {tip}
                      </p>
                    ))}
                  </div>
                </section>
              )}

              {/* Section 3: Make it easier */}
              {makeItEasier.length > 0 && (
                <section
                  data-movement-section="make-it-easier"
                  aria-labelledby="movement-section-easier"
                >
                  <h3
                    id="movement-section-easier"
                    className="text-[14px] leading-[20px] font-semibold text-[#6E6A7C] mb-[10px] m-0"
                  >
                    Make it easier
                  </h3>
                  <div className="space-y-[10px]">
                    {makeItEasier.map((option, idx) => (
                      <p
                        key={idx}
                        className="text-[15px] leading-[22px] font-normal text-[#1C1C1E] break-words m-0"
                      >
                        {option}
                      </p>
                    ))}
                  </div>
                </section>
              )}

              {/* Section 4: What it works */}
              {whatItWorks.length > 0 && (
                <section
                  data-movement-section="what-it-works"
                  aria-labelledby="movement-section-works"
                >
                  <h3
                    id="movement-section-works"
                    className="text-[14px] leading-[20px] font-semibold text-[#6E6A7C] mb-[10px] m-0"
                  >
                    What it works
                  </h3>
                  <p className="text-[15px] leading-[22px] font-normal text-[#1C1C1E] break-words m-0">
                    {whatItWorks.join(' · ')}
                  </p>
                </section>
              )}

              {/* Section 5: Cautions */}
              {cautions.length > 0 && (
                <section
                  data-movement-section="cautions"
                  aria-labelledby="movement-section-cautions"
                >
                  <h3
                    id="movement-section-cautions"
                    className="text-[14px] leading-[20px] font-semibold text-[#6E6A7C] mb-[10px] m-0"
                  >
                    Cautions
                  </h3>
                  <div className="space-y-[10px]">
                    {cautions.map((caution, idx) => (
                      <p
                        key={idx}
                        className="text-[15px] leading-[22px] font-normal text-[#1C1C1E] break-words m-0"
                      >
                        {caution}
                      </p>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
