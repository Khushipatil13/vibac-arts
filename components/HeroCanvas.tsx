"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import TextOverlays from "@/components/TextOverlays";

const TOTAL_FRAMES = 142;
const SCROLL_HEIGHT = "h-[850vh]";
const HERO_MULTIPLIER = 8.5;

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

const framePath = (index: number) =>
  `/images/prime/ezgif-frame-${String(index + 1).padStart(3, "0")}.jpg`;

async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function loadImageWithTimeout(src: string, timeoutMs: number): Promise<HTMLImageElement> {
  return Promise.race([
    loadImage(src),
    new Promise<HTMLImageElement>((_, reject) => {
      window.setTimeout(() => reject(new Error(`Timeout: ${src}`)), timeoutMs);
    })
  ]);
}

const PRELOAD_CONCURRENCY = 8;
const PER_IMAGE_TIMEOUT_MS = 12_000;
const OVERALL_LOAD_BUDGET_MS = 25_000;

export default function HeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const scrollMonitorRafRef = useRef<number | null>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const isLoadedRef = useRef(false);
  const targetFrameRef = useRef(0);
  const currentFrameRef = useRef(0);
  const lastDrawnFrameRef = useRef(-1);
  const progressRef = useRef(0);
  const frameStepRef = useRef(1);
  const debugTickRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [loadedFramesCount, setLoadedFramesCount] = useState(0);

  const frameSources = useMemo(
    () => Array.from({ length: TOTAL_FRAMES }, (_, index) => framePath(index)),
    []
  );

  const updateTargetFromScroll = useCallback(() => {
    const section = sectionRef.current;
    if (!section) return;

    const viewportRange = window.innerHeight * (HERO_MULTIPLIER - 1);
    const docScrollY =
      window.scrollY ||
      window.pageYOffset ||
      document.documentElement.scrollTop ||
      0;

    if (viewportRange <= 0) {
      progressRef.current = 0;
      targetFrameRef.current = 0;
      return;
    }

    const scrolled = clamp(docScrollY / viewportRange);
    progressRef.current = scrolled;
    setProgress(scrolled);
    const rawFrame = scrolled * (TOTAL_FRAMES - 1);
    const step = frameStepRef.current;
    const nextFrame = Math.round(rawFrame / step) * step;
    targetFrameRef.current = nextFrame;

    // Hard-scrub path: draw immediately from scroll source for reliability.
    if (isLoadedRef.current && nextFrame !== lastDrawnFrameRef.current) {
      currentFrameRef.current = nextFrame;
      drawFrame(nextFrame);
      lastDrawnFrameRef.current = nextFrame;
    }
  }, []);

  const drawFrame = useCallback((frameNumber: number) => {
    const canvas = canvasRef.current;
    const safeFrame = Math.max(0, Math.min(TOTAL_FRAMES - 1, frameNumber));
    const image = imagesRef.current[safeFrame];
    if (!canvas || !image) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const dpr = window.devicePixelRatio || 1;

    const targetWidth = Math.floor(viewportWidth * dpr);
    const targetHeight = Math.floor(viewportHeight * dpr);
    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      canvas.style.width = `${viewportWidth}px`;
      canvas.style.height = `${viewportHeight}px`;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewportWidth, viewportHeight);

    const imgRatio = image.width / image.height;
    const viewportRatio = viewportWidth / viewportHeight;
    let drawWidth = viewportWidth;
    let drawHeight = viewportHeight;
    // Full-bleed on all breakpoints: fill viewport and crop overflow.
    if (imgRatio > viewportRatio) {
      drawWidth = viewportHeight * imgRatio;
      drawHeight = viewportHeight;
    } else {
      drawWidth = viewportWidth;
      drawHeight = viewportWidth / imgRatio;
    }

    const x = (viewportWidth - drawWidth) * 0.5;
    const y = (viewportHeight - drawHeight) * 0.5;
    ctx.drawImage(image, x, y, drawWidth, drawHeight);
  }, []);

  const render = useCallback(() => {
    if (!isLoadedRef.current) return;
    if (document.hidden) {
      rafRef.current = null;
      return;
    }

    currentFrameRef.current +=
      (targetFrameRef.current - currentFrameRef.current) * 0.28;
    if (Math.abs(targetFrameRef.current - currentFrameRef.current) < 0.08) {
      currentFrameRef.current = targetFrameRef.current;
    }
    const frameIndex = Math.round(currentFrameRef.current);

    if (frameIndex !== lastDrawnFrameRef.current) {
      drawFrame(frameIndex);
      lastDrawnFrameRef.current = frameIndex;
    }

    const nextProgress = progressRef.current;
    setProgress((prev) =>
      Math.abs(prev - nextProgress) < 0.002 ? prev : nextProgress
    );

    if (Math.abs(targetFrameRef.current - currentFrameRef.current) > 0.01) {
      rafRef.current = window.requestAnimationFrame(render);
    } else {
      rafRef.current = null;
    }
  }, [drawFrame]);

  useEffect(() => {
    let mounted = true;

    const preloadFrames = async () => {
      const loadedFrames: (HTMLImageElement | undefined)[] = new Array(TOTAL_FRAMES);
      let loadedCount = 0;
      let failedCount = 0;

      console.log(`[HeroCanvas] Starting batched preload for ${TOTAL_FRAMES} frames.`);

      const startedAt = Date.now();
      let nextIndex = 0;

      const loadOne = async (index: number) => {
        try {
          const image = await loadImageWithTimeout(frameSources[index], PER_IMAGE_TIMEOUT_MS);
          if (!mounted) return;
          loadedFrames[index] = image;
          loadedCount += 1;
          setLoadedFramesCount((prev) => Math.max(prev, loadedCount));
        } catch (e) {
          failedCount += 1;
          console.warn("[HeroCanvas] Frame load failed:", frameSources[index], e);
        }
      };

      const worker = async () => {
        while (mounted && nextIndex < TOTAL_FRAMES) {
          if (Date.now() - startedAt > OVERALL_LOAD_BUDGET_MS) {
            console.warn("[HeroCanvas] Preload budget exceeded; finalizing partial load.");
            break;
          }
          const i = nextIndex;
          nextIndex += 1;
          await loadOne(i);
        }
      };

      await Promise.all(
        Array.from({ length: PRELOAD_CONCURRENCY }, () => worker())
      );

      if (!mounted) return;

      console.log(
        `[HeroCanvas] Preload finished. loaded=${loadedCount} failed=${failedCount}`
      );

      if (loadedCount === 0) {
        imagesRef.current = [];
        isLoadedRef.current = false;
        setHasError(true);
        setLoading(false);
        return;
      }

      // Backfill missing frames with nearest loaded frame to keep playback continuous.
      let nearestLoaded = loadedFrames.find((frame) => Boolean(frame));
      for (let i = 0; i < loadedFrames.length; i += 1) {
        if (!loadedFrames[i] && nearestLoaded) loadedFrames[i] = nearestLoaded;
        if (loadedFrames[i]) nearestLoaded = loadedFrames[i];
      }

      imagesRef.current = loadedFrames as HTMLImageElement[];
      isLoadedRef.current = true;
      setHasError(false);
      setLoading(false);
      setLoadedFramesCount(loadedCount);
      currentFrameRef.current = 0;
      targetFrameRef.current = 0;
      lastDrawnFrameRef.current = -1;
      drawFrame(0);

      if (progressRef.current > 0) {
        targetFrameRef.current = clamp(progressRef.current) * (TOTAL_FRAMES - 1);
        if (rafRef.current == null) {
          rafRef.current = window.requestAnimationFrame(render);
        }
      }
    };

    const safetyTimer = window.setTimeout(() => {
      if (!mounted) return;
      setLoading((still) => {
        if (!still) return still;
        console.warn("[HeroCanvas] Safety timeout: dismissing loader so the page can scroll.");
        return false;
      });
    }, 6000);

    preloadFrames().finally(() => {
      window.clearTimeout(safetyTimer);
    });

    return () => {
      mounted = false;
      window.clearTimeout(safetyTimer);
    };
  }, [drawFrame, frameSources]);

  useEffect(() => {
    const updateFrameStep = () => {
      frameStepRef.current = window.innerWidth < 768 ? 2 : 1;
    };

    const handleScroll = () => {
      const section = sectionRef.current;
      if (!section) return;

      updateTargetFromScroll();

      debugTickRef.current += 1;
      if (debugTickRef.current % 24 === 0) {
        console.log(
          `[HeroCanvas] progress=${progressRef.current.toFixed(3)} targetFrame=${Math.round(
            targetFrameRef.current
          )}`
        );
      }

      if (rafRef.current == null) {
        rafRef.current = window.requestAnimationFrame(render);
      }
    };

    const handleResize = () => {
      updateFrameStep();
      if (!isLoadedRef.current) return;
      drawFrame(Math.round(currentFrameRef.current));
      handleScroll();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) return;
      if (isLoadedRef.current) {
        updateTargetFromScroll();
        drawFrame(Math.round(currentFrameRef.current));
        handleScroll();
      }
    };

    const monitorScroll = () => {
      updateTargetFromScroll();
      scrollMonitorRafRef.current = window.requestAnimationFrame(monitorScroll);
    };

    updateFrameStep();
    handleScroll();
    scrollMonitorRafRef.current = window.requestAnimationFrame(monitorScroll);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      if (scrollMonitorRafRef.current !== null) {
        window.cancelAnimationFrame(scrollMonitorRafRef.current);
      }
    };
  }, [drawFrame, render, updateTargetFromScroll]);

  return (
    <section ref={sectionRef} className={`relative w-full ${SCROLL_HEIGHT}`}>
      <div className="pointer-events-none fixed inset-0 z-10 bg-black">
        <canvas ref={canvasRef} className="h-full w-full" />
        {loading && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="pointer-events-none text-center text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">
                Vibac Arts Sequence
              </p>
              <p className="mt-3 text-2xl font-black">
                Loading {loadedFramesCount} / {TOTAL_FRAMES}
              </p>
              <p className="mx-auto mt-4 max-w-xs text-[11px] font-medium uppercase tracking-[0.12em] text-white/55">
                You can scroll past this section anytime — the sequence loads in the background.
              </p>
            </div>
          </div>
        )}
        {!loading && hasError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/80 px-6 text-center text-white">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/75">
                Vibac Arts
              </p>
              <p className="mt-3 text-2xl font-black uppercase tracking-[0.08em]">
                Sequence unavailable
              </p>
              <p className="mt-2 text-sm uppercase tracking-[0.16em] text-white/70">
                Verify frames in /public/images/prime
              </p>
            </div>
          </div>
        )}
      </div>

      {isLoadedRef.current && <TextOverlays progress={progress} />}
    </section>
  );
}
