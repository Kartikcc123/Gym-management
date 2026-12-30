import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Clock, Users, Search, ArrowUpRight } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import publicService from '../services/publicservice';
import { SkeletonCard } from '../components/ui/skeleton';
import Reveal from '../components/features/landing/Reveal';

// Photos: src/assets/trainers/<coach-name>.jpg, e.g. "Asha Rao" -> asha-rao.jpg
const PHOTOS = import.meta.glob('../assets/trainers/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
});

const photoFor = (name = '') => {
  const slug = name.trim().toLowerCase().replace(/\s+/g, '-');
  const key = Object.keys(PHOTOS).find(
    (path) => path.split('/').pop().replace(/\.\w+$/, '').toLowerCase() === slug
  );
  return key ? PHOTOS[key] : null;
};

const tokens = {
  bg: '#111310',
  surface: '#1a1d18',
  surface2: '#22261f',
  line: 'rgba(255, 255, 255, 0.1)',
  text: '#f6f7f2',
  muted: '#a9afa2',
  accent: '#d9f84a',
  accentInk: '#14170b',
  paperInk: '#12140f',
  gutter: 'clamp(1rem, 4vw, 2rem)',
  section: 'clamp(4.5rem, 9vw, 7.5rem)',
  gap: 'clamp(1rem, 2vw, 1.5rem)',
  fsXs: '0.75rem',
  fsSm: '0.875rem',
  fsLg: '1.375rem',
  rMd: '1.5rem',
  rPill: '999px',
  ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
};

const styles = {
  page: {
    minHeight: '100vh',
    overflowX: 'clip',
    background: tokens.bg,
    color: tokens.text,
  },
  wrap: {
    width: 'min(100%, 80rem)',
    marginInline: 'auto',
    paddingInline: tokens.gutter,
  },
  pageHero: {
    position: 'relative',
    isolation: 'isolate',
    paddingTop: '7rem',
    background:
      'radial-gradient(70% 60% at 8% 0%, rgba(188, 201, 143, 0.6), transparent 70%), radial-gradient(90% 70% at 70% 20%, rgba(123, 128, 116, 0.8), transparent 75%), linear-gradient(to bottom, #555b4d 0%, #30342c 55%, #111310 100%)',
  },
  tag: {
    display: 'inline-block',
    padding: '0.4rem 0.9rem',
    borderRadius: tokens.rPill,
    background: tokens.text,
    color: tokens.paperInk,
    fontSize: tokens.fsXs,
    fontWeight: 700,
  },
  title: {
    marginTop: '1.25rem',
    fontSize: 'clamp(2.5rem, 5vw, 4.25rem)',
    fontWeight: 500,
    lineHeight: 1.02,
    letterSpacing: '-0.045em',
    maxWidth: '16ch',
  },
  titleEm: {
    fontStyle: 'normal',
    color: tokens.accent,
  },
  heroDesc: {
    marginTop: '1.5rem',
    maxWidth: '34rem',
    lineHeight: 1.7,
  },
  ghostSvg: {
    display: 'block',
    width: '100%',
    height: 'clamp(3.5rem, 11vw, 10rem)',
    marginTop: '1.5rem',
    pointerEvents: 'none',
    userSelect: 'none',
  },
  ghostText: {
    fontSize: '190px',
    fontWeight: 800,
  },
  section: {
    paddingTop: '2rem',
    paddingBottom: tokens.section,
  },
  heroGrid: (isDesktop) => ({
    display: 'grid',
    gap: '2rem',
    alignItems: 'center',
    gridTemplateColumns: isDesktop ? 'minmax(0, 1.3fr) minmax(0, 1fr)' : 'minmax(0, 1fr)',
  }),
  panel: {
    padding: '1.75rem',
    border: `1px solid ${tokens.line}`,
    borderRadius: tokens.rMd,
    background: 'rgba(17, 19, 16, 0.55)',
  },
  panelStats: { display: 'flex', flexWrap: 'wrap', gap: '2.5rem' },
  panelNumber: { display: 'block', fontSize: '3rem', fontWeight: 500, lineHeight: 1 },
  panelLabel: { fontSize: tokens.fsSm, color: tokens.muted },
  avatarRow: { display: 'flex', margin: '1.5rem 0' },
  avatar: (i) => ({
    display: 'grid',
    placeItems: 'center',
    width: '3rem',
    height: '3rem',
    marginLeft: i ? '-0.6rem' : 0,
    borderRadius: '50%',
    border: `2px solid ${tokens.text}`,
    background: tokens.surface2,
    color: tokens.accent,
    fontWeight: 700,
    overflow: 'hidden',
  }),
  toolbar: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: '1rem',
    marginBottom: '2.5rem',
  },
  searchLabel: (focused) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    width: 'min(100%, 24rem)',
    minHeight: '3.25rem',
    padding: '0 1.25rem',
    border: `1px solid ${focused ? tokens.accent : tokens.line}`,
    borderRadius: tokens.rPill,
    background: tokens.surface,
    color: tokens.muted,
    transition: 'border-color 180ms ease',
  }),
  searchInput: {
    flex: 1,
    minWidth: 0,
    border: 0,
    outline: 0,
    background: 'transparent',
    color: tokens.text,
    fontSize: tokens.fsSm,
  },
  filters: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.25rem',
    padding: '0.35rem',
    border: `1px solid ${tokens.line}`,
    borderRadius: tokens.rMd,
    background: tokens.surface,
  },
  filterBtn: (isActive, isHovered) => ({
    minHeight: '2.5rem',
    padding: '0 1rem',
    borderRadius: tokens.rPill,
    border: 'none',
    fontSize: tokens.fsSm,
    fontWeight: 600,
    background: isActive ? tokens.accent : 'transparent',
    color: isActive ? tokens.accentInk : isHovered ? tokens.text : tokens.muted,
    cursor: 'pointer',
    transition: `background-color 180ms ease, color 180ms ease, transform 180ms ${tokens.ease}`,
  }),
  grid3: (isDesktop) => ({
    display: 'grid',
    gap: tokens.gap,
    gridTemplateColumns: isDesktop ? 'repeat(3, minmax(0, 1fr))' : 'minmax(0, 1fr)',
  }),
  empty: {
    padding: '3.5rem 1.5rem',
    border: `1px dashed ${tokens.line}`,
    borderRadius: tokens.rMd,
    textAlign: 'center',
    color: tokens.muted,
  },
  card: (isHovered) => ({
    position: 'relative',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    border: `1px solid ${isHovered ? 'rgba(217, 248, 74, 0.45)' : tokens.line}`,
    borderRadius: tokens.rMd,
    background: tokens.surface,
    overflow: 'hidden',
    transform: isHovered ? 'translateY(-6px)' : 'translateY(0)',
    transition: `transform 420ms ${tokens.ease}, border-color 420ms ease`,
  }),
  portrait: {
    position: 'relative',
    aspectRatio: '4 / 5',
    overflow: 'hidden',
    background: `radial-gradient(80% 70% at 30% 10%, #7b8570, ${tokens.surface2})`,
  },
  portraitImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: 'top',
  },
  portraitInitial: {
    display: 'grid',
    placeItems: 'center',
    height: '100%',
    fontSize: '6rem',
    fontWeight: 500,
    color: tokens.accent,
  },
  portraitTag: {
    position: 'absolute',
    top: '1rem',
    right: '1rem',
    display: 'inline-block',
    padding: '0.4rem 0.9rem',
    borderRadius: tokens.rPill,
    background: tokens.text,
    color: tokens.paperInk,
    fontSize: tokens.fsXs,
    fontWeight: 700,
  },
  cardBody: {
    padding: '1.75rem',
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
  },
  trainerName: {
    fontSize: tokens.fsLg,
    fontWeight: 600,
    margin: 0,
  },
  trainerSpecialty: {
    color: tokens.accent,
    fontSize: tokens.fsSm,
    marginTop: '0.25rem',
  },
  meta: {
    display: 'grid',
    gap: '0.5rem',
    marginTop: '1rem',
    marginBottom: '1.5rem',
    fontSize: tokens.fsSm,
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    margin: 0,
  },
  btnPrimary: (isHovered, extraMargin = {}) => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.6rem',
    minHeight: '3.25rem',
    padding: '0 1.5rem',
    border: '1px solid transparent',
    borderRadius: tokens.rPill,
    background: tokens.accent,
    color: tokens.accentInk,
    fontSize: tokens.fsSm,
    fontWeight: 700,
    textDecoration: 'none',
    cursor: 'pointer',
    transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
    transition: `transform 180ms ${tokens.ease}, background-color 180ms ease`,
    ...extraMargin,
  }),
};

const TrainersPage = () => {
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('All');

  // Interactive & responsive states for pure inline styling
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [searchFocused, setSearchFocused] = useState(false);
  const [hoveredFilter, setHoveredFilter] = useState(null);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [hoveredBtn, setHoveredBtn] = useState(null);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    publicService
      .getPublicTrainers()
      .then(setTrainers)
      .catch(() => setTrainers([]))
      .finally(() => setLoading(false));
  }, []);

  const specialties = [
    'All',
    ...Array.from(new Set(trainers.map((t) => t.specialty).filter(Boolean))),
  ];

  const filtered = trainers.filter((t) => {
    const matchSpec = specialtyFilter === 'All' || t.specialty === specialtyFilter;
    const matchSearch =
      !search.trim() ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      (t.specialty || '').toLowerCase().includes(search.toLowerCase());
    return matchSpec && matchSearch;
  });

  return (
    <div style={styles.page}>
      <Navbar />

      <section style={styles.pageHero}>
        <div style={{ ...styles.wrap, ...styles.heroGrid(isDesktop), position: 'relative', zIndex: 2 }}>
          <div>
          <span style={styles.tag}>Coaching Team</span>
          <h1 style={styles.title}>
            Certified Performance <em style={styles.titleEm}>Trainers</em>
          </h1>
          <p style={styles.heroDesc}>
            Filter by specialty to find the right coach for strength, hypertrophy,
            conditioning, or mobility.
          </p>
          </div>

          {trainers.length > 0 && (
            <aside style={styles.panel}>
              <div style={styles.panelStats}>
                <p>
                  <span style={styles.panelNumber}>{trainers.length}</span>
                  <span style={styles.panelLabel}>Coaches</span>
                </p>
                <p>
                  <span style={styles.panelNumber}>{specialties.length - 1}</span>
                  <span style={styles.panelLabel}>Specialties</span>
                </p>
              </div>
              <div style={styles.avatarRow} aria-hidden="true">
                {trainers.slice(0, 6).map((t, i) => {
                  const photo = t.photo || photoFor(t.name);
                  return (
                    <span key={t._id} style={styles.avatar(i)}>
                      {photo ? <img src={photo} alt="" style={styles.portraitImg} /> : t.name.charAt(0)}
                    </span>
                  );
                })}
              </div>
              <Link to="/contact" style={styles.btnPrimary(false)}>
                Book Free Trial <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </aside>
          )}
        </div>

        <svg style={styles.ghostSvg} viewBox="0 0 1000 150" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="lp-coach-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <text
            x="6"
            y="140"
            textLength="988"
            lengthAdjust="spacingAndGlyphs"
            fill="url(#lp-coach-fill)"
            style={styles.ghostText}
          >
            IRONPULSE
          </text>
        </svg>
      </section>

      <section style={styles.section}>
        <div style={styles.wrap}>
          <div style={styles.toolbar}>
            <label style={styles.searchLabel(searchFocused)}>
              <Search size={16} aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="Search coach or specialty..."
                aria-label="Search coach or specialty"
                style={styles.searchInput}
              />
            </label>

            <div style={styles.filters} role="group" aria-label="Filter by specialty">
              {specialties.map((spec) => (
                <button
                  key={spec}
                  onClick={() => setSpecialtyFilter(spec)}
                  onMouseEnter={() => setHoveredFilter(spec)}
                  onMouseLeave={() => setHoveredFilter(null)}
                  aria-pressed={specialtyFilter === spec}
                  style={styles.filterBtn(
                    specialtyFilter === spec,
                    hoveredFilter === spec
                  )}
                >
                  {spec}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div style={styles.grid3(isDesktop)}>
              {[...Array(6)].map((_, i) => (
                <SkeletonCard key={i} className="h-56" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div style={styles.empty}>
              <p>No trainers match your current filter.</p>
              <Link
                to="/contact"
                onMouseEnter={() => setHoveredBtn('empty')}
                onMouseLeave={() => setHoveredBtn(null)}
                style={styles.btnPrimary(hoveredBtn === 'empty', {
                  marginTop: '1.5rem',
                })}
              >
                Book Free Trial
                <ArrowUpRight
                  size={18}
                  aria-hidden="true"
                  style={{
                    transform:
                      hoveredBtn === 'empty' ? 'translateX(3px)' : 'translateX(0)',
                    transition: `transform 420ms ${tokens.ease}`,
                  }}
                />
              </Link>
            </div>
          ) : (
            <div style={styles.grid3(isDesktop)}>
              {filtered.map((tr, i) => {
                const photo = tr.photo || photoFor(tr.name);
                const isCardHovered = hoveredCard === tr._id;
                const isBtnHovered = hoveredBtn === tr._id;

                return (
                  <Reveal key={tr._id} delay={(i % 3) * 0.08}>
                    <article
                      style={styles.card(isCardHovered)}
                      onMouseEnter={() => setHoveredCard(tr._id)}
                      onMouseLeave={() => setHoveredCard(null)}
                    >
                      <div style={styles.portrait}>
                        {photo ? (
                          <img
                            src={photo}
                            alt={tr.name}
                            loading="lazy"
                            style={styles.portraitImg}
                          />
                        ) : (
                          <span style={styles.portraitInitial} aria-hidden="true">
                            {tr.name.charAt(0)}
                          </span>
                        )}
                        {tr.status && <span style={styles.portraitTag}>{tr.status}</span>}
                      </div>

                      <div style={styles.cardBody}>
                        <h3 style={styles.trainerName}>{tr.name}</h3>
                        <p style={styles.trainerSpecialty}>{tr.specialty}</p>

                        <div style={styles.meta}>
                          <p style={styles.metaRow}>
                            <Star
                              size={16}
                              aria-hidden="true"
                              style={{ color: tokens.accent, flexShrink: 0 }}
                            />
                            {Number(tr.rating || 5).toFixed(1)} Athlete Rating
                          </p>
                          <p style={styles.metaRow}>
                            <Users
                              size={16}
                              aria-hidden="true"
                              style={{ color: tokens.accent, flexShrink: 0 }}
                            />
                            {tr.activeClients || 0} Active PT Clients
                          </p>
                          <p style={styles.metaRow}>
                            <Clock
                              size={16}
                              aria-hidden="true"
                              style={{ color: tokens.accent, flexShrink: 0 }}
                            />
                            {tr.schedule}
                          </p>
                        </div>

                        <Link
                          to="/contact"
                          state={{
                            notes: `Interested in Personal Training with ${tr.name} (${tr.specialty})`,
                          }}
                          onMouseEnter={() => setHoveredBtn(tr._id)}
                          onMouseLeave={() => setHoveredBtn(null)}
                          style={styles.btnPrimary(isBtnHovered, {
                            marginTop: 'auto',
                          })}
                        >
                          Book Consultation
                          <ArrowUpRight
                            size={16}
                            aria-hidden="true"
                            style={{
                              transform: isBtnHovered
                                ? 'translateX(3px)'
                                : 'translateX(0)',
                              transition: `transform 420ms ${tokens.ease}`,
                            }}
                          />
                        </Link>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default TrainersPage;