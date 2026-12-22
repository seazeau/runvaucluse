'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Pause, Play, RotateCcw, Film, Download, Maximize2, Search } from 'lucide-react';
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

const SLIDE_COUNT = 5;
const SLIDE_DURATION_MS = 3800;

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

  const active = inline || isOpen;

  // Reset when opened or runner changes
  useEffect(() => {
    if (active) {
      setSlide(0);
      setPaused(false);
      setProgress(0);
    }
  }, [active, runnerSlug]);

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

  // Client-side Canvas + MediaRecorder video export (100% static, no server!)
  const exportVideo = useCallback(async () => {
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

    try {
      const W = 720;
      const H = 1280;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No 2d context');

      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 4_500_000,
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      recorder.start();

      const secPerSlide = 2.6;
      const totalSec = SLIDE_COUNT * secPerSlide;
      const fps = 30;
      const totalFrames = Math.round(totalSec * fps);

      const drawFrame = (frameIdx: number) => {
        const tGlobal = frameIdx / fps;
        const sIdx = Math.min(SLIDE_COUNT - 1, Math.floor(tGlobal / secPerSlide));
        const localT = (tGlobal - sIdx * secPerSlide) / secPerSlide;
        const ease = easeOutCubic(Math.min(1, localT / 0.35));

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
        } else {
          const g = ctx.createLinearGradient(0, 0, W, H);
          g.addColorStop(0, '#161513');
          g.addColorStop(0.65, '#241913');
          g.addColorStop(1, '#c84b28');
          ctx.fillStyle = g;
        }
        ctx.fillRect(0, 0, W, H);

        const isLight = sIdx === 2 || sIdx === 3;
        const fg = isLight ? '#141311' : '#f6f3ec';
        const muted = isLight ? 'rgba(20,19,17,0.62)' : 'rgba(246,243,236,0.68)';

        // Top progress bars
        const pad = 48;
        const gap = 10;
        const barW = (W - pad * 2 - gap * (SLIDE_COUNT - 1)) / SLIDE_COUNT;
        for (let i = 0; i < SLIDE_COUNT; i++) {
          ctx.fillStyle = isLight ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.22)';
          ctx.fillRect(pad + i * (barW + gap), 32, barW, 5);
          const fillRatio = i < sIdx ? 1 : i === sIdx ? localT : 0;
          ctx.fillStyle = isLight ? '#141311' : '#ffffff';
          ctx.fillRect(pad + i * (barW + gap), 32, barW * fillRatio, 5);
        }

        // Masthead
        ctx.fillStyle = muted;
        ctx.font = '700 20px monospace';
        ctx.fillText('RUNVAUCLUSE.FR  //  SAISON 2026', pad, 92);

        const yShift = (1 - ease) * 44;
        ctx.globalAlpha = ease;

        if (sIdx === 0) {
          ctx.fillStyle = 'rgba(255,250,242,0.78)';
          ctx.font = '700 22px monospace';
          ctx.fillText('TON BILAN RUNNING DANS LE 84', pad, 430 + yShift);

          ctx.fillStyle = '#fffaf2';
          ctx.font = 'italic 900 74px sans-serif';
          const words = runnerName.toUpperCase().split(' ');
          let lineY = 520 + yShift;
          for (const w of words.slice(0, 3)) {
            ctx.fillText(w, pad, lineY);
            lineY += 80;
          }

          ctx.fillStyle = 'rgba(255,250,242,0.82)';
          ctx.font = '600 28px sans-serif';
          ctx.fillText(club || 'Vaucluse, Provence', pad, lineY + 34);
        } else if (sIdx === 1) {
          const animKm = Math.round(totalKm * easeOutCubic(Math.min(1, localT / 0.55)));
          ctx.fillStyle = '#fc4c02';
          ctx.font = '700 22px monospace';
          ctx.fillText('EN COMPÉTITION CETTE ANNÉE', pad, 390 + yShift);

          ctx.fillStyle = '#f6f3ec';
          ctx.font = 'italic 900 175px sans-serif';
          ctx.fillText(`${animKm}`, pad, 565 + yShift);

          ctx.fillStyle = '#fc4c02';
          ctx.font = '700 32px monospace';
          ctx.fillText('KILOMÈTRES PARCOURUS', pad, 625 + yShift);

          ctx.fillStyle = 'rgba(246,243,236,0.78)';
          ctx.font = '600 30px sans-serif';
          ctx.fillText(
            `${totalRaces} ${totalRaces > 1 ? 'courses officielles' : 'course officielle'} · ${totalDuration} d'effort`,
            pad,
            720 + yShift
          );
        } else if (sIdx === 2) {
          ctx.fillStyle = 'rgba(17,17,17,0.7)';
          ctx.font = '700 22px monospace';
          ctx.fillText(`SUR ${totalRunnersCount.toLocaleString('fr-FR')} COUREURS DU VAUCLUSE`, pad, 390 + yShift);

          ctx.fillStyle = '#111111';
          ctx.font = 'italic 900 165px sans-serif';
          ctx.fillText(`TOP ${pct}%`, pad, 565 + yShift);

          ctx.font = 'italic 900 44px sans-serif';
          ctx.fillText(`RANG #${rank84} DU 84`, pad, 650 + yShift);

          ctx.font = '700 28px monospace';
          ctx.fillText(`MEILLEUR SCRATCH : ${bestRank}`, pad, 730 + yShift);
        } else if (sIdx === 3) {
          ctx.fillStyle = '#c84b28';
          ctx.font = '700 22px monospace';
          ctx.fillText('TES COURSES MARQUANTES 2026', pad, 270 + yShift);

          ctx.fillStyle = '#141311';
          ctx.font = 'italic 900 54px sans-serif';
          ctx.fillText('PALMARÈS 84', pad, 340 + yShift);

          topRaces.slice(0, 5).forEach((r, idx) => {
            const itemT = easeOutCubic(Math.min(1, Math.max(0, (localT - idx * 0.09) / 0.3)));
            ctx.globalAlpha = itemT;
            const y = 445 + idx * 125;
            ctx.fillStyle = '#141311';
            ctx.font = '800 28px sans-serif';
            const title = r.rn.length > 28 ? `${r.rn.slice(0, 27)}…` : r.rn;
            ctx.fillText(title, pad, y);

            ctx.fillStyle = '#6f6a60';
            ctx.font = '600 20px monospace';
            ctx.fillText(`${r.en}  ·  #${r.ro} scratch`, pad, y + 32);

            ctx.fillStyle = '#c84b28';
            ctx.font = '800 24px monospace';
            const timeClean = r.t.split('.')[0];
            ctx.fillText(timeClean, W - pad - ctx.measureText(timeClean).width, y);

            ctx.fillStyle = 'rgba(20,19,17,0.14)';
            ctx.fillRect(pad, y + 52, W - pad * 2, 2);
          });
          ctx.globalAlpha = ease;
        } else {
          ctx.fillStyle = '#ff9c75';
          ctx.font = '700 22px monospace';
          ctx.fillText('BILAN OFFICIEL 2026', pad, 290 + yShift);

          ctx.fillStyle = '#ffffff';
          ctx.font = 'italic 900 60px sans-serif';
          ctx.fillText(runnerName.toUpperCase().slice(0, 20), pad, 370 + yShift);

          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(pad, 415, W - pad * 2, 2);

          const summary = [
            ['KILOMÈTRES', `${totalKm} KM`],
            ['COURSES 2026', `${totalRaces}`],
            ['TEMPS CUMULÉ', totalDuration],
            ['MEILLEUR RANG', bestRank],
            ['CLASSEMENT 84', `TOP ${pct}% (#${rank84})`],
          ];
          summary.forEach(([lbl, val], i) => {
            const y = 505 + i * 95;
            ctx.fillStyle = 'rgba(255,255,255,0.62)';
            ctx.font = '700 20px monospace';
            ctx.fillText(lbl, pad, y);

            ctx.fillStyle = i === 0 ? '#ffcd05' : '#ffffff';
            ctx.font = 'italic 900 44px sans-serif';
            const wVal = ctx.measureText(val).width;
            ctx.fillText(val, W - pad - wVal, y + 4);

            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.fillRect(pad, y + 32, W - pad * 2, 1.5);
          });
        }

        // Footer
        ctx.globalAlpha = 1;
        ctx.fillStyle = muted;
        ctx.font = '700 19px monospace';
        ctx.fillText('@RUNVAUCLUSE.FR', pad, H - 56);
        const cta = 'RUNVAUCLUSE.FR/BILAN-2026';
        ctx.fillStyle = fg;
        ctx.fillText(cta, W - pad - ctx.measureText(cta).width, H - 56);
      };

      for (let f = 0; f < totalFrames; f++) {
        drawFrame(f);
        if (f % 6 === 0) {
          setRecordPct(Math.round((f / totalFrames) * 100));
        }
        await new Promise((r) => setTimeout(r, 1000 / fps));
      }

      recorder.stop();
      const blob = await donePromise;
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `runvaucluse-wrapped-2026-${runnerSlug}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err) {
      console.error('Video export failed:', err);
      onDownloadPng?.();
    } finally {
      setIsRecording(false);
      setRecordPct(0);
    }
  }, [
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
                className={styles.videoBtn}
                onClick={exportVideo}
                disabled={isRecording}
              >
                <Film size={15} />
                <span>
                  {isRecording ? `EXPORT VIDÉO ${recordPct}%...` : 'TÉLÉCHARGER LA VIDÉO'}
                </span>
              </button>
              {onDownloadPng && (
                <button
                  type="button"
                  className={styles.replayBtn}
                  onClick={onDownloadPng}
                  title="Télécharger l'affiche PNG"
                >
                  <Download size={15} />
                </button>
              )}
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
