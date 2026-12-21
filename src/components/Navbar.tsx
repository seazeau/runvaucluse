'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Navbar.module.css';
import LogoIcon from './LogoIcon';
import { Menu, X } from 'lucide-react';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

  const isHome = pathname === '/';
  const isBilanPage = pathname.startsWith('/bilan-2026');

  return (
    <header className={styles.headerWrapper}>
      {!isBilanPage && (
        <Link
          href="/bilan-2026/"
          className={styles.topPromoBar}
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <span className={styles.topPromoBadge}>BILAN 2026</span>
          <span>Ta carte récap de la saison en Vaucluse est prête</span>
          <span className={styles.topPromoCta}>Générer ma carte →</span>
        </Link>
      )}
      <nav className={`${styles.navbar} ${isScrolled ? styles.scrolled : ''} ${isMobileMenuOpen ? styles.mobileOpen : ''}`}>
        <div className={styles.navContainer}>
          <Link href="/" className={styles.logo} onClick={() => setIsMobileMenuOpen(false)}>
            <LogoIcon className={styles.logoIcon} size={28} />
            <span>RUNVAUCLUSE</span>
            <span className={styles.registered}>®</span>
          </Link>

          <div className={`${styles.links} ${isMobileMenuOpen ? styles.linksVisible : ''}`}>
            <Link href={isHome ? "#accueil" : "/"} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)}>Accueil</Link>
            <Link href={isHome ? "#calendrier" : "/#calendrier"} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)}>Calendrier</Link>
            <Link href="/resultats" className={`${styles.navLink} ${pathname.startsWith('/resultats') ? styles.active : ''}`} onClick={() => setIsMobileMenuOpen(false)}>RÉSULTATS</Link>
            <Link href="/records" className={`${styles.navLink} ${pathname.startsWith('/records') || pathname.startsWith('/wall-of-fame') ? styles.active : ''}`} onClick={() => setIsMobileMenuOpen(false)}>RECORDS</Link>
            <Link href="/organisateurs/" className={`${styles.navLink} ${pathname.startsWith('/organisateurs') ? styles.active : ''}`} onClick={() => setIsMobileMenuOpen(false)}>ORGANISATEURS</Link>
            <a href="https://runpassion.fr/" target="_blank" rel="noopener" className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)}>
              TESTS &amp; ACTU ↗
            </a>
            <Link href={isHome ? "#clubs" : "/#clubs"} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)}>Clubs</Link>
            <Link href={isHome ? "#a-propos" : "/#a-propos"} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)}>À propos</Link>
            <Link href={isHome ? "#contact" : "/#contact"} className={styles.navLink} onClick={() => setIsMobileMenuOpen(false)}>Contact</Link>
          </div>

          <button className={styles.mobileToggle} onClick={toggleMobileMenu} aria-label="Toggle menu">
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>
    </header>
  );
}
