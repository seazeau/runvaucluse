import Link from 'next/link';
import { Sparkles, ArrowRight } from 'lucide-react';

export default function Bilan2026Banner() {
  return (
    <Link
      href="/bilan-2026/"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        flexWrap: 'wrap',
        background:
          'radial-gradient(circle at 88% 20%, rgba(255, 92, 26, 0.32) 0%, transparent 45%), #0e0e11',
        border: '1.5px solid rgba(255, 92, 26, 0.55)',
        borderRadius: '18px',
        padding: '1.15rem 1.5rem',
        marginBottom: '1.5rem',
        color: '#ffffff',
        textDecoration: 'none',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.14)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', flexWrap: 'wrap' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            background: '#ff5c1a',
            color: '#ffffff',
            fontSize: '0.7rem',
            fontWeight: 800,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            padding: '0.32rem 0.7rem',
            borderRadius: '999px',
          }}
        >
          <Sparkles size={12} /> NOUVEAU • WRAPPED 2026
        </span>
        <div>
          <div style={{ fontSize: '1.05rem', fontWeight: 900, fontStyle: 'italic', letterSpacing: '-0.01em' }}>
            TON BILAN RUNNING 2026 EST PRÊT !
          </div>
          <div style={{ fontSize: '0.84rem', color: '#a1a1aa', marginTop: '0.1rem' }}>
            Tape ton nom parmi 27 900+ coureurs du 84 et télécharge ta carte Story Instagram en 1 clic.
          </div>
        </div>
      </div>

      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          background: '#ffffff',
          color: '#0e0e11',
          fontSize: '0.8rem',
          fontWeight: 800,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          padding: '0.6rem 1.1rem',
          borderRadius: '999px',
          whiteSpace: 'nowrap',
        }}
      >
        Générer ma carte <ArrowRight size={14} />
      </span>
    </Link>
  );
}
