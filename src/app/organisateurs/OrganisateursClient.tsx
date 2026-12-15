'use client';

import { useState } from 'react';
import styles from './Organisateurs.module.css';
import {
  Check,
  Sparkles,
  Globe,
  TrendingUp,
  Send,
  ArrowRight,
  Building2,
  BarChart3,
} from 'lucide-react';

const B2B_FAQ = [
  {
    q: 'Fournissez-vous une facture conforme pour une association loi 1901 ?',
    a: "Oui, une facture officielle est émise pour chaque prestation afin de simplifier la comptabilité de votre association ou de votre comité d'organisation.",
  },
  {
    q: 'Notre association a un petit budget : proposez-vous un échange de dossards ?',
    a: "Oui ! Pour les petites courses associatives sans budget communication, nous pouvons mettre en place un partenariat via 2 à 4 dossards offerts en jeu-concours sur notre compte Instagram @runvaucluse.fr.",
  },
  {
    q: 'Comment mesurons-nous les inscriptions envoyées par RunVaucluse ?',
    a: "Chaque bouton « S'inscrire » sur votre fiche est suivi sur Google Analytics 4. Vous recevez après votre événement le nombre exact de vues de votre fiche et de clics envoyés vers votre plateforme (Njuko, KMS, Nikrome, JF-Chronotrail, PointCourse, Finishers…).",
  },
  {
    q: 'Sous quel délai notre course est-elle mise en avant ?',
    a: "Dès validation, la mise en avant « Course à la Une » et la mise à jour complète de votre fiche (GPX, programme, lien d'inscription) sont en ligne sous 24 à 48 heures.",
  },
];

export default function OrganisateursClient() {
  const [formData, setFormData] = useState({
    courseNom: '',
    organisateurNom: '',
    email: '',
    telephone: '',
    pack: 'pack-visibilite',
    dateCourse: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSelectPack = (packKey: string) => {
    setFormData((prev) => ({ ...prev, pack: packKey }));
    const formEl = document.getElementById('devis-form');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const packLabels: Record<string, string> = {
      'pack-gratuit': 'Pack 1 : Référencement Gratuit (0 €)',
      'pack-visibilite': 'Pack 2 : Boost Inscriptions & Course Vedette (149 €)',
      'pack-premium-reel': 'Pack Premium : Visibilité + Reel 3D Parcours (290 €)',
      'pack-site': 'Pack 3 : Création de Site Internet Dédié (490 € + 190 €/an)',
      'partenaire-local': 'Partenaire Officiel Calendrier 84 (dès 250 €/mois)',
      'bilan-ga4': 'Demande de bilan GA4 gratuit de ma course',
    };

    const chosenPack = packLabels[formData.pack] || formData.pack;
    const subject = encodeURIComponent(
      `[Espace Organisateur] ${formData.courseNom || 'Demande'} — ${chosenPack}`
    );
    const body = encodeURIComponent(
      `DEMANDE ESPACE ORGANISATEUR - RUNVAUCLUSE\n\n` +
        `Course / Entreprise : ${formData.courseNom}\n` +
        `Date prévue de l'épreuve : ${formData.dateCourse || 'Non précisée'}\n` +
        `Formule souhaitée : ${chosenPack}\n` +
        `Contact : ${formData.organisateurNom}\n` +
        `Email : ${formData.email}\n` +
        `Téléphone : ${formData.telephone || 'Non renseigné'}\n\n` +
        `Message :\n${formData.message}`
    );

    window.location.href = `mailto:contact@runvaucluse.fr?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <div className={styles.pageWrapper}>
      <div className="container">
        {/* HERO */}
        <header className={styles.hero}>
          <div className={styles.heroBadge}>
            <span className={styles.badgeDot}></span>
            <span>ESPACE ORGANISATEURS &amp; PARTENAIRES • RUNVAUCLUSE</span>
          </div>

          <h1 className={styles.title}>
            REMPLISSEZ VOS SAS DE DÉPART <br />
            <span className={styles.titleHighlight}>GRÂCE AU N°1 DU RUNNING EN VAUCLUSE.</span>
          </h1>

          <p className={styles.subtitle}>
            Plus de <strong>10 850 coureurs actifs chaque mois</strong> préparent leur saison sur
            RunVaucluse.fr. Du référencement 100 % gratuit au boost d&apos;inscriptions mesuré sur
            Google Analytics, jusqu&apos;à la création de votre site officiel clé en main.
          </p>

          <div className={styles.heroActions}>
            <a href="#formules" className={styles.heroBtnPrimary}>
              <span>Voir les formules</span>
              <ArrowRight size={16} />
            </a>
            <button
              type="button"
              className={styles.heroBtnSecondary}
              onClick={() => handleSelectPack('bilan-ga4')}
            >
              <BarChart3 size={16} />
              <span>Recevoir les stats de ma course</span>
            </button>
          </div>
        </header>

        {/* REAL GA4 STATS ROW */}
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statNumber}>10 850+</div>
            <div className={styles.statLabel}>Coureurs Actifs / Mois</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statNumber}>20 700+</div>
            <div className={styles.statLabel}>Pages Vues / Mois</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statNumber}>3 800+</div>
            <div className={styles.statLabel}>Clics Billetteries / Mois</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statNumber}>107</div>
            <div className={styles.statLabel}>Courses du 84 Référencées</div>
          </div>
        </div>

        {/* REAL GA4 PROOF SECTION */}
        <section className={styles.proofSection} aria-label="Exemples réels de clics envoyés">
          <div className={styles.proofHeader}>
            <span className={styles.proofTag}>
              <TrendingUp size={14} />
              PREUVES RÉELLES MESURÉES SUR GOOGLE ANALYTICS 4 (30 DERNIERS JOURS)
            </span>
            <span className={styles.proofSub}>
              Clics directs envoyés vers les billetteries d&apos;inscription
            </span>
          </div>

          <div className={styles.proofGrid}>
            <div className={styles.proofCard}>
              <div className={styles.proofClicks}>669 clics</div>
              <div className={styles.proofRace}>Éco-Trail de Noël</div>
              <div className={styles.proofMeta}>Cavaillon • vers Njuko</div>
            </div>
            <div className={styles.proofCard}>
              <div className={styles.proofClicks}>453 clics</div>
              <div className={styles.proofRace}>Terra Ventoux</div>
              <div className={styles.proofMeta}>Mormoiron • vers JF-Chronotrail</div>
            </div>
            <div className={styles.proofCard}>
              <div className={styles.proofClicks}>423 clics</div>
              <div className={styles.proofRace}>Trail de Beaumes-de-Venise</div>
              <div className={styles.proofMeta}>Beaumes • vers Njuko</div>
            </div>
            <div className={styles.proofCard}>
              <div className={styles.proofClicks}>162 clics</div>
              <div className={styles.proofRace}>Trail AOC Châteauneuf</div>
              <div className={styles.proofMeta}>1ère édition • en 12 jours</div>
            </div>
          </div>
        </section>

        {/* OFFERS GRID */}
        <section id="formules" className={styles.offersSection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>CHOISISSEZ VOTRE FORMULE D&apos;ACCOMPAGNEMENT</h2>
            <p className={styles.sectionDesc}>
              Le référencement reste toujours gratuit. Nos packs payants servent à accélérer vos
              inscriptions et professionnaliser votre présence en ligne.
            </p>
          </div>

          <div className={styles.packsGrid}>
            {/* PACK 1: GRATUIT */}
            <div className={styles.packCard}>
              <div>
                <span className={styles.packBadge}>ESSENTIEL • 100 % GRATUIT</span>
                <h3 className={styles.packTitle}>RÉFÉRENCEMENT OFFICIEL</h3>
                <p className={styles.packSubtitle}>
                  Assurez la présence officielle de votre épreuve sur le calendrier référence du
                  Vaucluse.
                </p>

                <div className={styles.priceTag}>
                  <span className={styles.priceAmount}>0 €</span>
                  <span className={styles.pricePeriod}>Gratuit à vie</span>
                </div>

                <ul className={styles.featuresList}>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>Fiche épreuve dédiée indexée sur Google</span>
                  </li>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>
                      Lien direct vers votre billetterie (KMS, Nikrome, Njuko, JF-Chronotrail…)
                    </span>
                  </li>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>Intégration de votre affiche, distances et programme</span>
                  </li>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>Publication de vos classements officiels post-course</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                className={styles.packCta}
                onClick={() => handleSelectPack('pack-gratuit')}
              >
                <span>Inscrire / mettre à jour ma course</span>
                <ArrowRight size={16} />
              </button>
            </div>

            {/* PACK 2: BOOST INSCRIPTIONS */}
            <div className={`${styles.packCard} ${styles.featuredPack}`}>
              <div>
                <span className={`${styles.packBadge} ${styles.featuredPackBadge}`}>
                  <Sparkles size={11} color="#FAF1D6" /> LE PLUS CHOISI
                </span>
                <h3 className={styles.packTitle}>PACK BOOST INSCRIPTIONS</h3>
                <p className={styles.packSubtitle}>
                  Accélérez le remplissage de vos dossards dans les 30 jours clés avant la clôture.
                </p>

                <div className={styles.priceTag}>
                  <span className={styles.priceAmount}>149 €</span>
                  <span className={styles.pricePeriod}>Par édition</span>
                </div>

                <ul className={styles.featuresList}>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>
                      <strong>Épinglée en « Course à la Une »</strong> pendant 30 jours en tête du
                      calendrier
                    </span>
                  </li>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>
                      Badge exclusif <strong>« Recommandé par RunVaucluse »</strong>
                    </span>
                  </li>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>Post + story dédiés sur nos réseaux Instagram &amp; Facebook</span>
                  </li>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>
                      <strong>Rapport chiffré GA4 post-course</strong> (vues exactes + clics envoyés
                      vers votre billetterie)
                    </span>
                  </li>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>
                      Option <strong>Pack Premium + Reel 3D du parcours GPX</strong> disponible à{' '}
                      <strong>290 €</strong>
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                className={`${styles.packCta} ${styles.packCtaPrimary}`}
                onClick={() => handleSelectPack('pack-visibilite')}
              >
                <span>Booster nos inscriptions</span>
                <ArrowRight size={16} />
              </button>
            </div>

            {/* PACK 3: CRÉATION SITE WEB */}
            <div className={`${styles.packCard} ${styles.premiumPack}`}>
              <div>
                <span className={`${styles.packBadge} ${styles.premiumPackBadge}`}>
                  <Globe size={11} color="#000" /> CLÉ EN MAIN
                </span>
                <h3 className={styles.packTitle}>SITE WEB OFFICIEL DÉDIÉ</h3>
                <p className={styles.packSubtitle}>
                  Offrez à vos coureurs et sponsors une vitrine moderne, ultra-rapide sur mobile et
                  sans tracas technique pour vos bénévoles.
                </p>

                <div className={styles.priceTag}>
                  <div>
                    <span className={styles.priceAmount}>490 €</span>
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: '#5E6973',
                        fontFamily: 'var(--font-mono, monospace)',
                        marginTop: '0.2rem',
                      }}
                    >
                      puis 190 € / an ensuite
                    </div>
                  </div>
                  <span className={styles.pricePeriod}>Création + Suivi Annuel</span>
                </div>

                <ul className={styles.featuresList}>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>
                      <strong>Site rapide &amp; optimisé SEO Google</strong> conçu pour mobile
                    </span>
                  </li>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>
                      <strong>Carte interactive des parcours</strong> avec D+ et téléchargement GPX
                    </span>
                  </li>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>
                      Bouton d&apos;inscription relié à votre chronométreur + espace règlement &amp;
                      FAQ
                    </span>
                  </li>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>
                      <strong>Espace valorisant pour vos sponsors</strong> et partenaires locaux
                    </span>
                  </li>
                  <li className={styles.featureItem}>
                    <Check size={18} className={styles.featureIcon} />
                    <span>
                      Nom de domaine (.fr / .com), hébergement, SSL &amp; mise à jour annuelle
                      inclus
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                className={`${styles.packCta} ${styles.packCtaHighlight}`}
                onClick={() => handleSelectPack('pack-site')}
              >
                <span>Créer le site de notre course</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </section>

        {/* PROCESS 3 STEPS */}
        <section className={styles.processSection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>SIMPLE, RAPIDE ET MESURABLE</h2>
            <p className={styles.sectionDesc}>
              Pensé pour faire gagner du temps aux équipes bénévoles et aux organisateurs.
            </p>
          </div>
          <div className={styles.processGrid}>
            <div className={styles.processCard}>
              <span className={styles.processStep}>01</span>
              <h3 className={styles.processTitle}>Vous choisissez votre formule</h3>
              <p className={styles.processDesc}>
                Envoyez-nous le nom de votre course et vos éléments (affiche, lien billetterie,
                traces GPX). Réponse garantie sous 24h.
              </p>
            </div>
            <div className={styles.processCard}>
              <span className={styles.processStep}>02</span>
              <h3 className={styles.processTitle}>Mise en ligne sous 48h</h3>
              <p className={styles.processDesc}>
                Votre course est mise en avant auprès des coureurs du 84 sur le calendrier, les
                pages piliers Trail/Route et nos réseaux.
              </p>
            </div>
            <div className={styles.processCard}>
              <span className={styles.processStep}>03</span>
              <h3 className={styles.processTitle}>Bilan chiffré de vos résultats</h3>
              <p className={styles.processDesc}>
                Après la course, vous recevez votre rapport Google Analytics : nombre de vues et
                nombre exact de clics envoyés vers vos inscriptions.
              </p>
            </div>
          </div>
        </section>

        {/* LOCAL SPONSORS BANNER */}
        <section className={styles.sponsorBanner} aria-label="Partenariat local">
          <div className={styles.sponsorContent}>
            <div className={styles.sponsorEyebrow}>
              <Building2 size={14} />
              MAGASINS RUNNING • KINÉS / PODOLOGUES • COACHS • MARQUES LOCALES
            </div>
            <h3 className={styles.sponsorTitle}>
              DEVENEZ PARTENAIRE OFFICIEL DU CALENDRIER 84 (DÈS 250 € / MOIS)
            </h3>
            <p className={styles.sponsorDesc}>
              Touchez directement <strong>10 850+ coureurs vauclusiens chaque mois</strong> sur nos
              107 fiches courses, le calendrier et nos pages résultats.
            </p>
            <div className={styles.sponsorPerks}>
              <span>✓ Exclusivité par secteur d&apos;activité</span>
              <span>✓ Visibilité sur 200+ pages du site</span>
              <span>✓ Bilan mensuel vues &amp; clics</span>
            </div>
          </div>
          <button
            type="button"
            className={`${styles.packCta} ${styles.packCtaPrimary}`}
            style={{ width: 'auto', padding: '1rem 1.8rem' }}
            onClick={() => handleSelectPack('partenaire-local')}
          >
            <span>Devenir Partenaire Local</span>
            <ArrowRight size={16} />
          </button>
        </section>

        {/* FAQ B2B */}
        <section className={styles.faqSection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>QUESTIONS FRÉQUENTES ORGANISATEURS</h2>
          </div>
          <div className={styles.faqGrid}>
            {B2B_FAQ.map((item) => (
              <div key={item.q} className={styles.faqCard}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CONTACT / FORM SECTION */}
        <section id="devis-form" className={styles.formSection}>
          <div className={styles.formGrid}>
            {/* LEFT SIDEBAR */}
            <div>
              <h2 className={styles.formSidebarTitle}>ÉCHANGEONS SUR VOTRE ÉVÉNEMENT</h2>
              <p className={styles.formSidebarDesc}>
                Demandez les statistiques actuelles de votre course, réservez un Pack Boost
                Inscriptions ou échangeons sur un partenariat local. Réponse garantie sous 24h.
              </p>

              <div className={styles.contactDirect}>
                <span className={styles.contactDirectLabel}>CONTACT DIRECT PAR EMAIL</span>
                <a href="mailto:contact@runvaucluse.fr" className={styles.contactDirectEmail}>
                  contact@runvaucluse.fr
                </a>
                <span style={{ fontSize: '0.8rem', color: '#5E6973' }}>
                  Réponse garantie sous 24 heures par Vincent Buisson.
                </span>
              </div>
            </div>

            {/* FORM */}
            <form className={styles.form} onSubmit={handleSubmit}>
              <div className={styles.formField}>
                <label htmlFor="pack">FORMULE SOUHAITÉE</label>
                <select
                  id="pack"
                  name="pack"
                  value={formData.pack}
                  onChange={handleChange}
                  required
                >
                  <option value="pack-visibilite">
                    🚀 Pack Boost Inscriptions &amp; Course Vedette (149 €)
                  </option>
                  <option value="pack-premium-reel">
                    🎬 Pack Premium : Visibilité + Reel 3D Parcours (290 €)
                  </option>
                  <option value="pack-site">
                    🌟 Création de Site Officiel Dédié (490 € puis 190 €/an)
                  </option>
                  <option value="partenaire-local">
                    🏪 Partenaire / Sponsor Local Calendrier 84 (dès 250 €/mois)
                  </option>
                  <option value="bilan-ga4">
                    📊 Recevoir gratuitement les stats GA4 de ma course
                  </option>
                  <option value="pack-gratuit">✅ Référencement Gratuit (0 €)</option>
                </select>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formField}>
                  <label htmlFor="courseNom">NOM DE VOTRE COURSE / ENTREPRISE</label>
                  <input
                    type="text"
                    id="courseNom"
                    name="courseNom"
                    placeholder="Ex: Trail du Ventoux, Foulées..."
                    value={formData.courseNom}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className={styles.formField}>
                  <label htmlFor="dateCourse">DATE PRÉVUE DE L&apos;ÉPREUVE</label>
                  <input
                    type="text"
                    id="dateCourse"
                    name="dateCourse"
                    placeholder="Ex: 14 Mars 2027"
                    value={formData.dateCourse}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formField}>
                  <label htmlFor="organisateurNom">VOTRE NOM &amp; PRÉNOM</label>
                  <input
                    type="text"
                    id="organisateurNom"
                    name="organisateurNom"
                    placeholder="Jean Dupont"
                    value={formData.organisateurNom}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className={styles.formField}>
                  <label htmlFor="email">EMAIL DE CONTACT</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    placeholder="contact@votre-club.fr"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className={styles.formField}>
                <label htmlFor="telephone">TÉLÉPHONE (OPTIONNEL)</label>
                <input
                  type="tel"
                  id="telephone"
                  name="telephone"
                  placeholder="06 00 00 00 00"
                  value={formData.telephone}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.formField}>
                <label htmlFor="message">VOTRE MESSAGE OU PRÉCISIONS</label>
                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  placeholder="Nombre de coureurs attendus, objectif d'inscriptions, questions..."
                  value={formData.message}
                  onChange={handleChange}
                />
              </div>

              <button type="submit" className={styles.submitBtn}>
                <Send size={18} />
                <span>ENVOYER MA DEMANDE</span>
              </button>

              {submitted && (
                <div className={styles.successMsg}>
                  ✓ Votre client mail vient de s&apos;ouvrir avec votre demande pré-remplie. Vous
                  pouvez aussi nous écrire directement à{' '}
                  <strong>contact@runvaucluse.fr</strong>.
                </div>
              )}
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
