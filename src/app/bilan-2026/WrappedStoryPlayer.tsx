'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Pause, Play, RotateCcw, Download, Maximize2, Search } from 'lucide-react';
import styles from './WrappedStoryPlayer.module.css';

interface RaceEntry {
  rn: string;
  en: string;
  ro: number | string;
  t: string;
  d: string;
  slug: string;
}

interface WrappedStoryPlayerProps {
  isOpen?: boolean;
  inline?: boolean;
  isDemo?: boolean;
  onClose?: () => void;
  onExpand?: () => void;
  onFocusSearch?: () => void;
  onDownloadPng?: () => void;
  runnerName: string;
  runnerSlug: string;
  club?: string;
  totalRaces: number;
  totalKm: number;
  totalDuration: string;
  bestRank: string;
  rank84: number;
  pct: number;
  podiums: number;
  totalRunnersCount: number;
  topRaces: RaceEntry[];
}

const SLIDE_COUNT = 6;
const SLIDE_DURATION_MS = 3500;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

export default function WrappedStoryPlayer({
  isOpen = true,
  inline = false,
  isDemo = false,
  onClose,
  onExpand,
  onFocusSearch,
  onDownloadPng,
  runnerName,
  runnerSlug,
  club,
  totalRaces,
  totalKm,
  totalDuration,
  bestRank,
  rank84,
  pct,
  podiums,
  totalRunnersCount,
  topRaces,
}: WrappedStoryPlayerProps) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const [shareHint, setShareHint] = useState<string | null>(null);
  const [readyVideo, setReadyVideo] = useState<{
    blob: Blob;
    fileName: string;
    mimeType: string;
  } | null>(null);

  const active = inline || isOpen;

  // Reset when opened or runner changes
  useEffect(() => {
    if (active) {
      setSlide(0);
      setPaused(false);
      setProgress(0);
    }
  }, [active, runnerSlug]);

  // Invalidate cached video when runner changes
  useEffect(() => {
    setReadyVideo(null);
    setShareHint(null);
  }, [runnerSlug]);

  // Auto-advance timer like Spotify Wrapped / Instagram Stories
  useEffect(() => {
    if (!active || paused || isRecording) return;
    const stepMs = 40;
    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + stepMs / SLIDE_DURATION_MS;
        if (next >= 1) {
          if (slide < SLIDE_COUNT - 1) {
            setSlide((s) => s + 1);
            return 0;
          }
          if (inline) {
            setSlide(0);
            return 0;
          }
          setPaused(true);
          return 1;
        }
        return next;
      });
    }, stepMs);
    return () => clearInterval(timer);
  }, [active, paused, slide, isRecording, inline]);

  // Keyboard navigation (modal only so we never hijack typing in the search bar)
  useEffect(() => {
    if (inline || !isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) onClose();
      if (e.key === 'ArrowRight') {
        setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1));
        setProgress(0);
      }
      if (e.key === 'ArrowLeft') {
        setSlide((s) => Math.max(0, s - 1));
        setProgress(0);
      }
      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inline, isOpen, onClose]);

  const goNext = () => {
    if (slide < SLIDE_COUNT - 1) {
      setSlide((s) => s + 1);
      setProgress(0);
    }
  };

  const goPrev = () => {
    if (slide > 0) {
      setSlide((s) => s - 1);
      setProgress(0);
    } else {
      setProgress(0);
    }
  };

  const replay = () => {
    setSlide(0);
    setProgress(0);
    setPaused(false);
  };

  const triggerDownloadBlob = (blob: Blob, fileName: string, showHint = false) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    if (showHint) {
      setShareHint('VIDÉO PRÊTE POUR INSTA ✓');
      setTimeout(() => setShareHint(null), 3500);
    }
  };

  // Instant native share (called synchronously on tap so iOS Safari / Android always allow it)
  const shareReadyVideo = useCallback(async () => {
    if (!readyVideo) return;
    const { blob, fileName, mimeType } = readyVideo;
    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
      try {
        const file = new File([blob], fileName, { type: mimeType.split(';')[0] });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `Mon Wrapped 2026 RunVaucluse — ${runnerName}`,
            text: `${totalRaces} courses et ${totalKm} km dans le Vaucluse en 2026 ! @runvaucluse.fr #RunVaucluse`,
          });
          return;
        }
      } catch (shareErr) {
        if (shareErr instanceof Error && shareErr.name === 'AbortError') {
          return;
        }
      }
    }
    triggerDownloadBlob(blob, fileName, true);
  }, [readyVideo, runnerName, totalRaces, totalKm]);

  // Step 1: Generate video client-side (Canvas + MediaRecorder + rAF)
  const generateVideo = useCallback(async (autoDownload = false) => {
    if (readyVideo) {
      if (autoDownload) {
        triggerDownloadBlob(readyVideo.blob, readyVideo.fileName);
      }
      return;
    }

    if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
      onDownloadPng?.();
      return;
    }

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
    if (!mimeType) {
      onDownloadPng?.();
      return;
    }

    setIsRecording(true);
    setPaused(true);
    setRecordPct(0);

    let mountedCanvas: HTMLCanvasElement | null = null;
    try {
      const W = 720;
      const H = 1280;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      // Attach invisibly to DOM so iOS Safari / Android Chrome never throttle captureStream()
      canvas.style.position = 'fixed';
      canvas.style.top = '0';
      canvas.style.left = '0';
      canvas.style.width = '1px';
      canvas.style.height = '1px';
      canvas.style.opacity = '0.01';
      canvas.style.pointerEvents = 'none';
      canvas.style.zIndex = '-1';
      document.body.appendChild(canvas);
      mountedCanvas = canvas;

      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No 2d context');

      const secPerSlide = 2.2;
      const totalSec = SLIDE_COUNT * secPerSlide;

      const drawFittedText = (
        text: string,
        x: number,
        y: number,
        maxW: number,
        weightStyle: string,
        maxSize: number,
        minSize: number,
        family = 'sans-serif',
        alignRight = false
      ) => {
        let size = maxSize;
        ctx.font = `${weightStyle} ${size}px ${family}`;
        while (size > minSize && ctx.measureText(text).width > maxW) {
          size -= 2;
          ctx.font = `${weightStyle} ${size}px ${family}`;
        }
        const drawX = alignRight ? x - ctx.measureText(text).width : x;
        ctx.fillText(text, drawX, y);
      };

      const truncateToWidth = (text: string, maxW: number): string => {
        if (ctx.measureText(text).width <= maxW) return text;
        let t = text;
        while (t.length > 3 && ctx.measureText(`${t}…`).width > maxW) {
          t = t.slice(0, -1);
        }
        return `${t}…`;
      };

      const drawFrame = (tGlobal: number) => {
        const clampedT = Math.min(totalSec - 0.001, Math.max(0, tGlobal));
        const sIdx = Math.min(SLIDE_COUNT - 1, Math.floor(clampedT / secPerSlide));
        const localT = (clampedT - sIdx * secPerSlide) / secPerSlide;
        const ease = easeOutCubic(Math.min(1, localT / 0.32));

        ctx.clearRect(0, 0, W, H);

        // Background per slide
        if (sIdx === 0) {
          const g = ctx.createLinearGradient(0, 0, W, H);
          g.addColorStop(0, '#c84b28');
          g.addColorStop(0.65, '#983217');
          g.addColorStop(1, '#190e0a');
          ctx.fillStyle = g;
        } else if (sIdx === 1) {
          ctx.fillStyle = '#111112';
        } else if (sIdx === 2) {
          ctx.fillStyle = '#ffcd05';
        } else if (sIdx === 3) {
          ctx.fillStyle = '#f3ede1';
        } else if (sIdx === 4) {
          const g = ctx.createLinearGradient(0, 0, W, H);
          g.addColorStop(0, '#161513');
          g.addColorStop(0.65, '#241913');
          g.addColorStop(1, '#c84b28');
          ctx.fillStyle = g;
        } else {
          const g = ctx.createLinearGradient(0, 0, W, H);
          g.addColorStop(0, '#111112');
          g.addColorStop(0.65, '#1c1917');
          g.addColorStop(1, '#2b140d');
          ctx.fillStyle = g;
        }
        ctx.fillRect(0, 0, W, H);

        const isLight = sIdx === 2 || sIdx === 3;
        const fg = isLight ? '#141311' : '#f6f3ec';
        const muted = isLight ? 'rgba(20,19,17,0.62)' : 'rgba(246,243,236,0.68)';

        // Top progress bars
        const pad = 52;
        const maxW = W - pad * 2;
        const gap = 10;
        const barW = (maxW - gap * (SLIDE_COUNT - 1)) / SLIDE_COUNT;
        for (let i = 0; i < SLIDE_COUNT; i++) {
          ctx.fillStyle = isLight ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.22)';
          ctx.fillRect(pad + i * (barW + gap), 34, barW, 5);
          const fillRatio = i < sIdx ? 1 : i === sIdx ? localT : 0;
          ctx.fillStyle = isLight ? '#141311' : '#ffffff';
          ctx.fillRect(pad + i * (barW + gap), 34, barW * fillRatio, 5);
        }

        // Masthead
        ctx.fillStyle = muted;
        ctx.font = '700 19px monospace';
        ctx.fillText('RUNVAUCLUSE.FR  //  SAISON 2026', pad, 94);

        const yShift = (1 - ease) * 38;
        ctx.globalAlpha = ease;

        if (sIdx === 0) {
          ctx.fillStyle = 'rgba(255,250,242,0.8)';
          ctx.font = '700 21px monospace';
          ctx.fillText('TON BILAN RUNNING DANS LE 84', pad, 430 + yShift);

          ctx.fillStyle = '#fffaf2';
          const words = runnerName.toUpperCase().split(/\s+/).filter(Boolean);
          let lineY = 515 + yShift;
          for (const w of words.slice(0, 3)) {
            drawFittedText(w, pad, lineY, maxW, 'italic 900', 72, 38);
            lineY += 80;
          }

          ctx.fillStyle = 'rgba(255,250,242,0.82)';
          drawFittedText(club || 'Vaucluse, Provence', pad, lineY + 32, maxW, '600', 26, 18);
        } else if (sIdx === 1) {
          const animKm = Math.round(totalKm * easeOutCubic(Math.min(1, localT / 0.55)));
          ctx.fillStyle = '#fc4c02';
          ctx.font = '700 21px monospace';
          ctx.fillText('EN COMPÉTITION CETTE ANNÉE', pad, 395 + yShift);

          ctx.fillStyle = '#f6f3ec';
          drawFittedText(`${animKm}`, pad, 560 + yShift, maxW, 'italic 900', 168, 92);

          ctx.fillStyle = '#fc4c02';
          drawFittedText('KILOMÈTRES PARCOURUS', pad, 622 + yShift, maxW, '700', 30, 20, 'monospace');

          ctx.fillStyle = 'rgba(246,243,236,0.82)';
          drawFittedText(
            `${totalRaces} ${totalRaces > 1 ? 'courses officielles' : 'course officielle'} · ${totalDuration} d'effort`,
            pad,
            715 + yShift,
            maxW,
            '600',
            28,
            18
          );
        } else if (sIdx === 2) {
          ctx.fillStyle = 'rgba(17,17,17,0.72)';
          drawFittedText(
            `SUR ${totalRunnersCount.toLocaleString('fr-FR')} COUREURS DU VAUCLUSE`,
            pad,
            395 + yShift,
            maxW,
            '700',
            21,
            15,
            'monospace'
          );

          ctx.fillStyle = '#111111';
          drawFittedText(`TOP ${pct}%`, pad, 560 + yShift, maxW, 'italic 900', 150, 82);

          drawFittedText(`RANG #${rank84} DU 84`, pad, 645 + yShift, maxW, 'italic 900', 42, 26);

          drawFittedText(`MEILLEUR SCRATCH : ${bestRank}`, pad, 725 + yShift, maxW, '700', 26, 18, 'monospace');
        } else if (sIdx === 3) {
          ctx.fillStyle = '#c84b28';
          ctx.font = '700 21px monospace';
          ctx.fillText('TES COURSES MARQUANTES 2026', pad, 250 + yShift);

          ctx.fillStyle = '#141311';
          ctx.font = 'italic 900 52px sans-serif';
          ctx.fillText('PALMARÈS 84', pad, 318 + yShift);

          topRaces.slice(0, 5).forEach((r, idx) => {
            const itemT = easeOutCubic(Math.min(1, Math.max(0, (localT - idx * 0.08) / 0.28)));
            ctx.globalAlpha = itemT;
            const y = 415 + idx * 128;

            ctx.fillStyle = '#c84b28';
            ctx.font = '800 23px monospace';
            const timeClean = r.t.split('.')[0];
            const timeW = ctx.measureText(timeClean).width;
            ctx.fillText(timeClean, W - pad - timeW, y);

            ctx.fillStyle = '#141311';
            ctx.font = '800 26px sans-serif';
            const title = truncateToWidth(r.rn, maxW - timeW - 24);
            ctx.fillText(title, pad, y);

            ctx.fillStyle = '#6f6a60';
            ctx.font = '600 19px monospace';
            const meta = truncateToWidth(`${r.en}  ·  #${r.ro} scratch`, maxW);
            ctx.fillText(meta, pad, y + 32);

            ctx.fillStyle = 'rgba(20,19,17,0.14)';
            ctx.fillRect(pad, y + 54, maxW, 2);
          });
          ctx.globalAlpha = ease;
        } else if (sIdx === 4) {
          ctx.fillStyle = '#ff9c75';
          ctx.font = '700 21px monospace';
          ctx.fillText('BILAN OFFICIEL 2026', pad, 280 + yShift);

          ctx.fillStyle = '#ffffff';
          drawFittedText(runnerName.toUpperCase(), pad, 358 + yShift, maxW, 'italic 900', 54, 30);

          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(pad, 398, maxW, 2);

          const summary: [string, string][] = [
            ['KILOMÈTRES', `${totalKm} KM`],
            ['COURSES 2026', `${totalRaces}`],
            ['TEMPS CUMULÉ', totalDuration],
            ['MEILLEUR RANG', bestRank],
            ['CLASSEMENT 84', `TOP ${pct}% (#${rank84})`],
          ];
          summary.forEach(([lbl, val], i) => {
            const y = 488 + i * 98;
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            ctx.font = '700 19px monospace';
            ctx.fillText(lbl, pad, y);

            ctx.fillStyle = i === 0 ? '#ffcd05' : '#ffffff';
            drawFittedText(val, W - pad, y + 4, maxW * 0.56, 'italic 900', 40, 22, 'sans-serif', true);

            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.fillRect(pad, y + 32, maxW, 1.5);
          });
        } else {
          ctx.fillStyle = '#fc4c02';
          ctx.font = '700 22px monospace';
          ctx.fillText('À TON TOUR  •  VAUCLUSE (84)', pad, 410 + yShift);

          ctx.fillStyle = '#ffffff';
          drawFittedText('RETROUVE TOUTES', pad, 495 + yShift, maxW, 'italic 900', 58, 36);
          drawFittedText('TES STATS ET TON', pad, 565 + yShift, maxW, 'italic 900', 58, 36);
          ctx.fillStyle = '#ffcd05';
          drawFittedText('WRAPPED 2026', pad, 635 + yShift, maxW, 'italic 900', 64, 38);

          // Yellow Ventoux URL pill
          const pillY = 690 + yShift;
          const pillH = 82;
          ctx.fillStyle = '#ffcd05';
          ctx.fillRect(pad, pillY, maxW, pillH);

          ctx.fillStyle = '#111111';
          drawFittedText(
            'RUNVAUCLUSE.FR/BILAN-2026',
            pad + 24,
            pillY + 51,
            maxW - 48,
            '900',
            32,
            20,
            'monospace'
          );

          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          drawFittedText(
            `${totalRunnersCount.toLocaleString('fr-FR')} coureurs du 84 disponibles · @runvaucluse.fr`,
            pad,
            pillY + 132,
            maxW,
            '600',
            22,
            16
          );
        }

        // Footer
        ctx.globalAlpha = 1;
        ctx.fillStyle = muted;
        ctx.font = '700 17px monospace';
        ctx.fillText('@RUNVAUCLUSE.FR', pad, H - 56);
        const cta = 'RUNVAUCLUSE.FR/BILAN-2026';
        ctx.fillStyle = fg;
        ctx.fillText(cta, W - pad - ctx.measureText(cta).width, H - 56);
      };

      // Paint frame 0 before starting MediaRecorder so the stream starts with a valid keyframe
      drawFrame(0);

      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 2_500_000,
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType.split(';')[0] }));
      });

      // No timeslice argument: produces a single contiguous MP4/WebM container
      // so Instagram Stories reads the full 12s duration instead of looping early
      recorder.start();

      // Drive recording with requestAnimationFrame + real clock for smooth playback
      await new Promise<void>((resolve) => {
        const startTs = performance.now();
        let lastPct = -1;
        const step = (now: number) => {
          const elapsedSec = (now - startTs) / 1000;
          if (elapsedSec >= totalSec) {
            drawFrame(totalSec - 0.001);
            setRecordPct(100);
            setTimeout(resolve, 120);
            return;
          }
          drawFrame(elapsedSec);
          const pctNow = Math.min(99, Math.round((elapsedSec / totalSec) * 100));
          if (pctNow !== lastPct) {
            lastPct = pctNow;
            setRecordPct(pctNow);
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

      recorder.stop();
      stream.getTracks().forEach((tr) => tr.stop());
      const blob = await donePromise;
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const fileName = `runvaucluse-wrapped-2026-${runnerSlug}.${ext}`;
      const videoObj = { blob, fileName, mimeType };
      setReadyVideo(videoObj);

      if (autoDownload) {
        triggerDownloadBlob(blob, fileName);
      } else {
        // On desktop without Web Share file support, download immediately
        const canNativeShare =
          typeof navigator !== 'undefined' &&
          Boolean(navigator.share) &&
          Boolean(navigator.canShare) &&
          navigator.canShare({ files: [new File([blob], fileName, { type: mimeType.split(';')[0] })] });
        if (!canNativeShare) {
          triggerDownloadBlob(blob, fileName, true);
        }
      }
    } catch (err) {
      console.error('Video export failed:', err);
      onDownloadPng?.();
    } finally {
      if (mountedCanvas && mountedCanvas.parentNode) {
        mountedCanvas.parentNode.removeChild(mountedCanvas);
      }
      setIsRecording(false);
      setRecordPct(0);
    }
  }, [
    readyVideo,
    runnerName,
    runnerSlug,
    club,
    totalRaces,
    totalKm,
    totalDuration,
    bestRank,
    rank84,
    pct,
    totalRunnersCount,
    topRaces,
    onDownloadPng,
  ]);

  if (!active) return null;

  const playerContent = (
    <div
      className={inline ? styles.phoneFrameInline : styles.phoneFrame}
      onClick={(e) => e.stopPropagation()}
    >
        {/* Progress bars */}
        <div className={styles.progressBarRow}>
          {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
            <div key={i} className={styles.progressTrack}>
              <div
                className={styles.progressFill}
                style={{
                  width: i < slide ? '100%' : i === slide ? `${Math.round(progress * 100)}%` : '0%',
                }}
              />
            </div>
          ))}
        </div>

        {/* Top controls */}
        <div className={styles.topControls}>
          <span className={styles.brandPill}>
            {isDemo ? 'APERÇU WRAPPED 2026' : 'RUNVAUCLUSE WRAPPED 2026'}
          </span>
          <div className={styles.iconRow}>
            <button
              type="button"
              className={styles.ctrlBtn}
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Reprendre' : 'Pause'}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
            {inline && onExpand && (
              <button
                type="button"
                className={styles.ctrlBtn}
                onClick={onExpand}
                aria-label="Plein écran"
                title="Plein écran"
              >
                <Maximize2 size={14} />
              </button>
            )}
            {!inline && onClose && (
              <button type="button" className={styles.ctrlBtn} onClick={onClose} aria-label="Fermer">
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Tap zones */}
        <div className={styles.tapPrev} onClick={goPrev} />
        <div className={styles.tapNext} onClick={goNext} />

        {/* Animated slides */}
        <AnimatePresence mode="wait">
          {slide === 0 && (
            <motion.div
              key="s0"
              className={`${styles.slide} ${styles.slideIntro}`}
              initial={{ opacity: 0, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.4 }}
            >
              <motion.div
                className={styles.kicker}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 0.8, y: 0 }}
                transition={{ delay: 0.12 }}
              >
                SAISON 2026 • VAUCLUSE (84)
              </motion.div>
              <motion.h2
                className={styles.bigDisplay}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                {runnerName}
              </motion.h2>
              <div className={styles.accentRule} />
              <motion.p
                className={styles.subText}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 0.9, y: 0 }}
                transition={{ delay: 0.42 }}
              >
                Prêt à revivre ton année sur les routes et sentiers du Vaucluse ?
              </motion.p>
            </motion.div>
          )}

          {slide === 1 && (
            <motion.div
              key="s1"
              className={`${styles.slide} ${styles.slideKm}`}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -25 }}
              transition={{ duration: 0.35 }}
            >
              <div className={styles.kicker} style={{ color: '#fc4c02' }}>
                EN COMPÉTITION OFFICIELLE
              </div>
              <motion.div
                className={styles.giantNum}
                style={{ color: '#fc4c02' }}
                initial={{ scale: 0.72, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 150, damping: 16 }}
              >
                {totalKm}
              </motion.div>
              <h2 className={styles.bigDisplay} style={{ fontSize: '30px' }}>
                KILOMÈTRES PARCOURUS
              </h2>
              <p className={styles.subText}>
                Répartis sur <strong>{totalRaces} {totalRaces > 1 ? 'épreuves' : 'épreuve'}</strong> du 84, pour{' '}
                <strong>{totalDuration}</strong> d&apos;effort cumulé.
              </p>
            </motion.div>
          )}

          {slide === 2 && (
            <motion.div
              key="s2"
              className={`${styles.slide} ${styles.slideRank}`}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.35 }}
            >
              <div className={styles.kicker}>
                SUR {totalRunnersCount.toLocaleString('fr-FR')} COUREURS DU 84
              </div>
              <motion.div
                className={styles.giantNum}
                initial={{ scale: 0.78, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 160, damping: 16 }}
              >
                TOP {pct}%
              </motion.div>
              <div className={`${styles.statLine} ${styles.statLineDark}`}>
                <span>CLASSEMENT RÉGULARITÉ</span>
                <span className={styles.statLineVal}>#{rank84}</span>
              </div>
              <div className={`${styles.statLine} ${styles.statLineDark}`}>
                <span>MEILLEUR SCRATCH</span>
                <span className={styles.statLineVal}>{bestRank}</span>
              </div>
              {podiums > 0 && (
                <div className={`${styles.statLine} ${styles.statLineDark}`}>
                  <span>PODIUMS SCRATCH</span>
                  <span className={styles.statLineVal}>{podiums}</span>
                </div>
              )}
            </motion.div>
          )}

          {slide === 3 && (
            <motion.div
              key="s3"
              className={`${styles.slide} ${styles.slideRaces}`}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.35 }}
            >
              <div className={styles.kicker} style={{ color: '#c84b28' }}>
                TES COURSES MARQUANTES
              </div>
              <h2 className={styles.bigDisplay} style={{ fontSize: '36px' }}>
                PALMARÈS 2026
              </h2>
              <div className={styles.raceStaggerList}>
                {topRaces.slice(0, 5).map((r, i) => (
                  <motion.div
                    key={`${r.slug}-${i}`}
                    className={styles.raceStaggerItem}
                    initial={{ opacity: 0, x: -18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.14 + i * 0.12 }}
                  >
                    <div>
                      <div className={styles.raceStaggerName}>{r.rn}</div>
                      <div className={styles.raceStaggerMeta}>
                        {r.en} · #{r.ro} scratch
                      </div>
                    </div>
                    <span className={styles.raceStaggerTime}>{r.t.split('.')[0]}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {slide === 4 && (
            <motion.div
              key="s4"
              className={`${styles.slide} ${styles.slideFinal}`}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              <div className={styles.kicker} style={{ color: '#ff9c75' }}>
                BILAN OFFICIEL • RUNVAUCLUSE.FR
              </div>
              <h2 className={styles.bigDisplay} style={{ fontSize: '34px', marginBottom: '18px' }}>
                {runnerName}
              </h2>
              <div className={styles.statLine}>
                <span>KILOMÈTRES</span>
                <span className={styles.statLineVal} style={{ color: '#ffcd05' }}>
                  {totalKm} KM
                </span>
              </div>
              <div className={styles.statLine}>
                <span>COURSES 2026</span>
                <span className={styles.statLineVal}>{totalRaces}</span>
              </div>
              <div className={styles.statLine}>
                <span>TEMPS CUMULÉ</span>
                <span className={styles.statLineVal}>{totalDuration}</span>
              </div>
              <div className={styles.statLine}>
                <span>RANG VAUCLUSE</span>
                <span className={styles.statLineVal}>TOP {pct}%</span>
              </div>
              <p className={styles.subText} style={{ fontSize: '13px', opacity: 0.72 }}>
                Partage ta vidéo ou ton affiche en Story en taguant @runvaucluse.fr !
              </p>
            </motion.div>
          )}

          {slide === 5 && (
            <motion.div
              key="s5"
              className={`${styles.slide} ${styles.slideCta}`}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              <div className={styles.kicker} style={{ color: '#fc4c02' }}>
                À TON TOUR • VAUCLUSE (84)
              </div>
              <h2 className={styles.bigDisplay}>
                RETROUVE TOUTES TES STATS ET TON{' '}
                <span style={{ color: '#ffcd05' }}>WRAPPED 2026</span>
              </h2>
              <div className={styles.ctaUrlBox}>
                runvaucluse.fr/bilan-2026
              </div>
              <p className={styles.subText} style={{ fontSize: '13.5px', opacity: 0.76 }}>
                {totalRunnersCount.toLocaleString('fr-FR')} coureurs du Vaucluse déjà disponibles · Tag <strong>@runvaucluse.fr</strong>
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom action bar */}
        <div className={styles.bottomBar}>
          {isDemo ? (
            <button
              type="button"
              className={styles.videoBtn}
              onClick={onFocusSearch}
            >
              <Search size={15} />
              <span>TAPE TON NOM POUR LE TIEN</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className={`${styles.videoBtn} ${readyVideo ? styles.videoBtnReady : ''}`}
                onClick={() => (readyVideo ? shareReadyVideo() : generateVideo(false))}
                disabled={isRecording}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
                <span>
                  {isRecording
                    ? `PRÉPARATION ${recordPct}%...`
                    : shareHint
                    ? shareHint
                    : readyVideo
                    ? 'PARTAGER EN STORY INSTA ⚡'
                    : 'PRÉPARER MA STORY INSTA'}
                </span>
              </button>
              <button
                type="button"
                className={styles.replayBtn}
                onClick={() => generateVideo(true)}
                disabled={isRecording}
                title="Télécharger la vidéo"
                aria-label="Télécharger la vidéo"
              >
                <Download size={15} />
              </button>
            </>
          )}
          <button type="button" className={styles.replayBtn} onClick={replay} title="Rejouer">
            <RotateCcw size={15} />
          </button>
        </div>
      </div>
  );

  if (inline) return playerContent;

  return (
    <div className={styles.overlay} onClick={onClose}>
      {playerContent}
    </div>
  );
}
