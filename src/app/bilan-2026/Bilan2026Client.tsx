'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toPng } from 'html-to-image';
import { Search, Download, Share2, X, User, Link2, Check, Play } from 'lucide-react';
import WrappedStoryPlayer from './WrappedStoryPlayer';
import styles from './Bilan2026.module.css';

interface RaceEntry {
  rn: string;
  en: string;
  ro: number | string;
  t: string;
  d: string;
  slug: string;
  club?: string;
  cat?: string;
}

interface RunnerData {
  n: string;
  s: string;
  r: RaceEntry[];
  club?: string;
  count: number;
  wins: number;
}

type ThemeKey = 'provence' | 'carbone' | 'ventoux';
type FormatKey = 'story' | 'post';
type PreviewMode = 'video' | 'poster';

const DEMO_RACES: RaceEntry[] = [
  { rn: 'Semi-Marathon du Mont Ventoux', en: '21.1 km', ro: 42, t: '01:54:18', d: '2026-07-05', slug: 'semi-mont-ventoux' },
  { rn: 'Trail du Ventoux', en: '29 km', ro: 68, t: '03:12:40', d: '2026-03-15', slug: 'trail-du-ventoux' },
  { rn: 'Traversée des Dentelles', en: '21 km', ro: 31, t: '02:08:11', d: '2026-06-06', slug: 'traversee-des-dentelles' },
  { rn: 'Foulée des Chasselas', en: '11.5 km', ro: 19, t: '00:46:22', d: '2026-03-08', slug: 'foulee-des-chasselas' },
  { rn: 'Eco Trail de Noël', en: '12 km', ro: 27, t: '01:02:05', d: '2026-12-13', slug: 'eco-trail-de-noel' },
];

function parseDistanceKm(eventName: string): number {
  if (!eventName) return 10;
  const normalized = eventName.replace(',', '.');
  const match = normalized.match(/(\d+(\.\d+)?)\s*k/i);
  if (match) return parseFloat(match[1]);
  const numMatch = normalized.match(/(\d+(\.\d+)?)/);
  if (numMatch) {
    const val = parseFloat(numMatch[1]);
    return val > 0 && val <= 170 ? val : 10;
  }
  return 10;
}

function parseTimeSeconds(timeStr: string): number {
  if (!timeStr) return 0;
  const clean = timeStr.split('.')[0].trim();
  const parts = clean.split(':').map((p) => parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

function formatTotalDuration(totalSec: number): string {
  if (totalSec <= 0) return '—';
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  if (h === 0) return `${m} min`;
  return `${h}h${String(m).padStart(2, '0')}`;
}

function sortHighlightRaces(races: RaceEntry[]): RaceEntry[] {
  return [...races].sort((a, b) => {
    const distA = parseDistanceKm(a.en);
    const distB = parseDistanceKm(b.en);
    const isLongA = distA >= 20;
    const isLongB = distB >= 20;

    // 1. Plus longues distances d'abord si >= 20 km
    if (isLongA && !isLongB) return -1;
    if (!isLongA && isLongB) return 1;
    if (isLongA && isLongB && distA !== distB) return distB - distA;

    // 2. Puis meilleur classement scratch
    const rankA = typeof a.ro === 'number' ? a.ro : parseInt(String(a.ro), 10);
    const rankB = typeof b.ro === 'number' ? b.ro : parseInt(String(b.ro), 10);
    const validA = !Number.isNaN(rankA) && rankA > 0 ? rankA : 999999;
    const validB = !Number.isNaN(rankB) && rankB > 0 ? rankB : 999999;
    return validA - validB;
  });
}

function normalizeSearch(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export default function Bilan2026Client() {
  const searchParams = useSearchParams();
  const [runners, setRunners] = useState<RunnerData[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<RunnerData | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [theme, setTheme] = useState<ThemeKey>('provence');
  const [format, setFormat] = useState<FormatKey>('story');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('video');
  const [isExporting, setIsExporting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showWrapped, setShowWrapped] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/data/wall-of-fame.json?v=20261221')
      .then((res) => res.json())
      .then((data: RunnerData[]) => {
        setRunners(data);
        const paramSlug = searchParams.get('c');
        if (paramSlug) {
          const found = data.find((r) => r.s === paramSlug);
          if (found) {
            setSelected(found);
            setQuery(found.n);
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [searchParams]);

  const matches = useMemo(() => {
    const q = normalizeSearch(query);
    if (q.length < 2) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    const results: RunnerData[] = [];
    for (const r of runners) {
      const hay = normalizeSearch(`${r.n} ${r.club || ''}`);
      if (tokens.every((t) => hay.includes(t))) {
        results.push(r);
        if (results.length >= 12) break;
      }
    }
    return results;
  }, [query, runners]);

  const stats = useMemo(() => {
    if (!selected) return null;
    let totalKm = 0;
    let totalSec = 0;
    let bestRank = 999999;
    let podiums = 0;

    for (const r of selected.r) {
      totalKm += parseDistanceKm(r.en);
      totalSec += parseTimeSeconds(r.t);
      const rk = typeof r.ro === 'number' ? r.ro : parseInt(String(r.ro), 10);
      if (!Number.isNaN(rk) && rk > 0) {
        if (rk < bestRank) bestRank = rk;
        if (rk <= 3) podiums++;
      }
    }

    const rankIndex = runners.findIndex((x) => x.s === selected.s);
    const rank84 = rankIndex >= 0 ? rankIndex + 1 : 1;
    const pct = runners.length > 0 ? Math.max(1, Math.ceil((rank84 / runners.length) * 100)) : 1;

    const sortedHighlights = sortHighlightRaces(selected.r);
    const maxRacesToShow = format === 'story' ? 5 : 3;
    const topRaces = sortedHighlights.slice(0, maxRacesToShow);

    return {
      totalKm: Math.round(totalKm),
      totalDuration: formatTotalDuration(totalSec),
      bestRank: bestRank < 999999 ? `#${bestRank}` : '—',
      podiums,
      rank84,
      pct,
      topRaces,
      highlightRaces: sortedHighlights.slice(0, 5),
    };
  }, [selected, runners, format]);

  const handleSelectRunner = (runner: RunnerData) => {
    setSelected(runner);
    setQuery(runner.n);
    setShowDropdown(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('c', runner.s);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleDownload = async () => {
    if (!cardRef.current || !selected) return;
    setIsExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 3 });
      const link = document.createElement('a');
      link.download = `runvaucluse-2026-${selected.s}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    if (!cardRef.current || !selected || !stats) return;
    setIsExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 3 });
      if (navigator.share && navigator.canShare) {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], `bilan-2026-${selected.s}.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `Ma saison 2026 en Vaucluse — ${selected.n}`,
            text: `${selected.count} courses et ${stats.totalKm} km dans le 84 en 2026 ! Génère ta carte sur runvaucluse.fr/bilan-2026 #RunVaucluse`,
          });
          return;
        }
      }
      await handleDownload();
    } catch {
      await handleDownload();
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyLink = () => {
    if (!selected || typeof window === 'undefined') return;
    const shareUrl = `https://runvaucluse.fr/bilan-2026/?c=${selected.s}`;
    navigator.clipboard?.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const themeClass =
    theme === 'provence'
      ? styles.themeProvence
      : theme === 'carbone'
      ? styles.themeCarbone
      : styles.themeVentoux;

  return (
    <main className={styles.page}>
      <div className="container">
        <header className={styles.hero}>
          <span className={styles.eyebrow}>SAISON 2026 • VAUCLUSE (84)</span>
          <h1 className={styles.title}>TON BILAN 2026</h1>
          <p className={styles.subtitle}>
            Recherche ton nom parmi <strong>{runners.length > 0 ? runners.length.toLocaleString('fr-FR') : '27 900+'} coureurs</strong>, lance ton Wrapped vidéo animé ou télécharge ton affiche récap pour Instagram.
          </p>
        </header>

        {/* SEARCH BAR */}
        <div className={styles.searchSection}>
          <div className={styles.searchInputWrap}>
            <Search size={19} color="#c84b28" />
            <input
              ref={searchInputRef}
              type="text"
              className={styles.searchInput}
              placeholder={loading ? 'Chargement des classements 2026...' : 'Tape ton nom ou prénom...'}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
            />
            {query && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={() => {
                  setQuery('');
                  setShowDropdown(false);
                }}
                aria-label="Effacer"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {showDropdown && matches.length > 0 && (
            <div className={styles.dropdown}>
              {matches.map((r) => (
                <button
                  key={r.s}
                  type="button"
                  className={styles.dropdownItem}
                  onClick={() => handleSelectRunner(r)}
                >
                  <div>
                    <div className={styles.dropdownName}>{r.n}</div>
                    {r.club && <div className={styles.dropdownClub}>{r.club}</div>}
                  </div>
                  <span className={styles.dropdownCount}>
                    {r.count} {r.count > 1 ? 'courses' : 'course'}
                  </span>
                </button>
              ))}
            </div>
          )}

        </div>

        {/* WORKSPACE */}
        <div className={styles.workspace}>
          {/* CONTROLS */}
          <aside className={styles.controlsPanel}>
            <div className={styles.controlGroup}>
              <span className={styles.controlLabel}>APERÇU</span>
              <div className={styles.formatGrid}>
                <button
                  type="button"
                  className={`${styles.formatBtn} ${previewMode === 'video' ? styles.formatBtnActive : ''}`}
                  onClick={() => setPreviewMode('video')}
                >
                  Vidéo Wrapped
                </button>
                <button
                  type="button"
                  className={`${styles.formatBtn} ${previewMode === 'poster' ? styles.formatBtnActive : ''}`}
                  onClick={() => setPreviewMode('poster')}
                >
                  Affiche PNG
                </button>
              </div>
            </div>

            {selected && stats ? (
              <>
                <div className={styles.controlGroup}>
                  <button
                    type="button"
                    className={styles.actionBtnWrapped}
                    onClick={() => setShowWrapped(true)}
                  >
                    <Play size={16} fill="currentColor" />
                    <span>VOIR EN PLEIN ÉCRAN</span>
                  </button>
                </div>

                {previewMode === 'poster' && (
                  <>
                    <div className={styles.controlGroup}>
                      <span className={styles.controlLabel}>ÉDITION</span>
                      <div className={styles.themeGrid}>
                        <button
                          type="button"
                          className={`${styles.themeBtn} ${theme === 'provence' ? styles.themeBtnActive : ''}`}
                          onClick={() => setTheme('provence')}
                        >
                          <span
                            className={styles.swatch}
                            style={{ background: 'linear-gradient(135deg, #f3ede1 55%, #c84b28 100%)' }}
                          />
                          <span>Provence</span>
                        </button>
                        <button
                          type="button"
                          className={`${styles.themeBtn} ${theme === 'carbone' ? styles.themeBtnActive : ''}`}
                          onClick={() => setTheme('carbone')}
                        >
                          <span
                            className={styles.swatch}
                            style={{ background: 'linear-gradient(135deg, #111112 55%, #fc4c02 100%)' }}
                          />
                          <span>Carbone</span>
                        </button>
                        <button
                          type="button"
                          className={`${styles.themeBtn} ${theme === 'ventoux' ? styles.themeBtnActive : ''}`}
                          onClick={() => setTheme('ventoux')}
                        >
                          <span
                            className={styles.swatch}
                            style={{ background: 'linear-gradient(135deg, #ffcd05 60%, #111111 100%)' }}
                          />
                          <span>Ventoux</span>
                        </button>
                      </div>
                    </div>

                    <div className={styles.controlGroup}>
                      <span className={styles.controlLabel}>FORMAT</span>
                      <div className={styles.formatGrid}>
                        <button
                          type="button"
                          className={`${styles.formatBtn} ${format === 'story' ? styles.formatBtnActive : ''}`}
                          onClick={() => setFormat('story')}
                        >
                          Story (9:16)
                        </button>
                        <button
                          type="button"
                          className={`${styles.formatBtn} ${format === 'post' ? styles.formatBtnActive : ''}`}
                          onClick={() => setFormat('post')}
                        >
                          Post (4:5)
                        </button>
                      </div>
                    </div>
                  </>
                )}

                <div className={styles.controlGroup}>
                  <span className={styles.controlLabel}>PARTAGE</span>
                  {previewMode === 'poster' && (
                    <>
                      <button
                        type="button"
                        className={styles.actionBtnPrimary}
                        onClick={handleShare}
                        disabled={isExporting}
                      >
                        <Share2 size={16} />
                        <span>{isExporting ? 'GÉNÉRATION...' : 'PARTAGER EN STORY'}</span>
                      </button>
                      <button
                        type="button"
                        className={styles.actionBtnSecondary}
                        onClick={handleDownload}
                        disabled={isExporting}
                      >
                        <Download size={15} />
                        <span>Télécharger PNG HD</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className={styles.actionBtnSecondary}
                    onClick={handleCopyLink}
                  >
                    {copiedLink ? <Check size={15} color="#16a34a" /> : <Link2 size={15} />}
                    <span>{copiedLink ? 'Lien copié !' : 'Copier le lien'}</span>
                  </button>
                  <Link href={`/coureur/?id=${selected.s}`} className={styles.actionBtnSecondary}>
                    <User size={15} />
                    <span>Fiche coureur complète</span>
                  </Link>
                </div>
              </>
            ) : (
              <div className={styles.controlGroup}>
                <span className={styles.controlLabel}>COMMENT ÇA MARCHE</span>
                <p style={{ fontSize: '0.86rem', lineHeight: 1.55, color: '#5c5852', margin: 0 }}>
                  Tape ton <strong>nom ou prénom</strong> dans la barre de recherche ci-dessus pour générer instantanément ton Wrapped vidéo 2026 et ton affiche personnalisée.
                </p>
                <button
                  type="button"
                  className={styles.actionBtnWrapped}
                  onClick={() => searchInputRef.current?.focus()}
                >
                  <Search size={15} />
                  <span>RECHERCHER MON NOM</span>
                </button>
              </div>
            )}
          </aside>

          {/* LIVE PREVIEW COLUMN */}
          <div className={styles.previewColumn}>
            {previewMode === 'video' ? (
              <WrappedStoryPlayer
                inline
                isDemo={!selected}
                onExpand={selected ? () => setShowWrapped(true) : undefined}
                onFocusSearch={() => searchInputRef.current?.focus()}
                onDownloadPng={selected ? () => setPreviewMode('poster') : undefined}
                runnerName={selected ? selected.n : 'TON PRÉNOM'}
                runnerSlug={selected ? selected.s : 'demo'}
                club={selected ? selected.club : 'Vaucluse, Provence'}
                totalRaces={selected ? selected.count : 8}
                totalKm={stats ? stats.totalKm : 142}
                totalDuration={stats ? stats.totalDuration : '12h38'}
                bestRank={stats ? stats.bestRank : '#19'}
                rank84={stats ? stats.rank84 : 124}
                pct={stats ? stats.pct : 5}
                podiums={stats ? stats.podiums : 1}
                totalRunnersCount={runners.length || 27918}
                topRaces={stats ? stats.highlightRaces : DEMO_RACES}
              />
            ) : (
              <div
                ref={cardRef}
                className={`${styles.posterCard} ${themeClass} ${
                  format === 'story' ? styles.formatStory : styles.formatPost
                }`}
              >
                {/* Subtle Mont Ventoux ridge line */}
                <svg
                  className={styles.ridgeSvg}
                  viewBox="0 0 390 110"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M0 102 L70 88 L145 72 L220 44 L290 18 L314 14 L334 22 L390 62 L390 110 L0 110 Z"
                    fill="currentColor"
                  />
                </svg>

                <div className={styles.posterInner}>
                  <div>
                    <div className={styles.masthead}>
                      <span className={styles.mastheadBrand}>RUNVAUCLUSE</span>
                      <span>SAISON 2026 • 84</span>
                    </div>

                    <div className={styles.identityBlock}>
                      <div className={styles.seasonTag}>
                        RANG #{stats ? stats.rank84 : 124} DU VAUCLUSE · TOP {stats ? stats.pct : 5}%
                      </div>
                      <h2 className={styles.runnerName}>{selected ? selected.n : 'TON PRÉNOM'}</h2>
                      <div className={styles.runnerMeta}>
                        {(selected && selected.club) || 'VAUCLUSE, PROVENCE'}
                      </div>
                    </div>

                    <div className={styles.heroMetric}>
                      <div>
                        <div className={styles.heroBig}>{stats ? stats.totalKm : 142}</div>
                        <div className={styles.heroBigUnit}>KILOMÈTRES EN COURSE</div>
                      </div>

                      <div className={styles.secondaryMetrics}>
                        <div>
                          <div className={styles.secMetricVal}>{selected ? selected.count : 8}</div>
                          <div className={styles.secMetricLbl}>
                            {(selected ? selected.count : 8) > 1 ? 'COURSES' : 'COURSE'}
                          </div>
                        </div>
                        <div>
                          <div className={styles.secMetricVal}>{stats ? stats.totalDuration : '12h38'}</div>
                          <div className={styles.secMetricLbl}>TEMPS CUMULÉ</div>
                        </div>
                        <div>
                          <div className={styles.secMetricVal}>{stats ? stats.bestRank : '#19'}</div>
                          <div className={styles.secMetricLbl}>MEILLEUR RANG</div>
                        </div>
                      </div>
                    </div>

                    <div className={styles.raceListBlock}>
                      <div className={styles.raceListHeader}>
                        <span>PALMARÈS 2026</span>
                        <span>
                          {stats && stats.podiums > 0
                            ? `${stats.podiums} PODIUM${stats.podiums > 1 ? 'S' : ''}`
                            : 'CHRONOS OFFICIELS'}
                        </span>
                      </div>
                      {(stats ? stats.topRaces : DEMO_RACES.slice(0, format === 'story' ? 5 : 3)).map((r, i) => (
                        <div key={`${r.slug}-${i}`} className={styles.raceLine}>
                          <div className={styles.raceLineLeft}>
                            <span className={styles.raceLineName}>{r.rn}</span>
                            <span className={styles.raceLineDist}>
                              {r.en} · #{r.ro} scratch
                            </span>
                          </div>
                          <span className={styles.raceLineRight}>{r.t.split('.')[0]}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={styles.cardFooter}>
                    <span className={styles.cardFooterMuted}>@RUNVAUCLUSE.FR</span>
                    <span>RUNVAUCLUSE.FR/BILAN-2026</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {selected && stats && (
        <WrappedStoryPlayer
          isOpen={showWrapped}
          onClose={() => setShowWrapped(false)}
          onDownloadPng={handleDownload}
          runnerName={selected.n}
          runnerSlug={selected.s}
          club={selected.club}
          totalRaces={selected.count}
          totalKm={stats.totalKm}
          totalDuration={stats.totalDuration}
          bestRank={stats.bestRank}
          rank84={stats.rank84}
          pct={stats.pct}
          podiums={stats.podiums}
          totalRunnersCount={runners.length}
          topRaces={stats.highlightRaces}
        />
      )}
    </main>
  );
}
