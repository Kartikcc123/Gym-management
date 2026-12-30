import React from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Star, User } from 'lucide-react';
import AnimatedCounter from '../../ui/Animatedcounter';
import heroAthlete from '../../../assets/hero-athlete.png';

const STATS = [
  { label: 'Active Members', value: 1850, suffix: '+' },
  { label: 'Certified Coaches', value: 24, suffix: '' },
  { label: 'Weekly Group Classes', value: 65, suffix: '+' },
  { label: 'Member Success Rate', value: 96, suffix: '%' },
];

// Fill in only with real figures, e.g. { count: '5K+', rating: '4.8/5' }.
// While null, the hero shows your member and coach numbers instead.
const REVIEWS = null;

const order = (i) => ({ '--i': i });

/** Overlapping circles: coach initials when loaded, neutral icons otherwise. */
const Avatars = ({ people }) => (
  <span className="lp-avatars" aria-hidden="true">
    {[0, 1, 2].map((i) => (
      <span key={i}>{people[i]?.name?.charAt(0) ?? <User size={14} />}</span>
    ))}
  </span>
);

const Hero = ({ trainers = [] }) => {
  const reduced = useReducedMotion();

  return (
    <section className="lp-hero">
      <div className="lp-hero__stage">
        {/* z1: edge-to-edge wordmark */}
        <svg className="lp-hero__word" viewBox="0 0 1000 175" aria-hidden="true">
          <defs>
            <linearGradient id="lp-word" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.03" />
            </linearGradient>
          </defs>
          <text x="6" y="170" textLength="988" lengthAdjust="spacingAndGlyphs" fill="url(#lp-word)">IRONPULSE</text>
        </svg>

        <div className="lp-wrap lp-hero__grid">
          <div className="lp-hero__heading">
            <h1 className="lp-hero__title">
              <span className="lp-hero__line"><span style={order(0)}>PULSE your </span></span>
              <span className="lp-hero__line"><span style={order(1)}><em>strongest</em> </span></span>
              <span className="lp-hero__line"><span style={order(2)}>self.</span></span>
            </h1>

            <div className="lp-proof lp-enter" style={order(3)}>
              <p>
                <strong>{REVIEWS ? REVIEWS.count : '1,850+'}</strong>
                <span>{REVIEWS ? 'Verified Reviews' : 'Active Members'}</span>
              </p>
              <Avatars people={[]} />
            </div>

            <p className="lp-tags lp-enter" style={order(4)}>
              Expert Coaches <i aria-hidden="true" /> Fitness Goals
            </p>
          </div>

          {/* z2: athlete */}
          <div className="lp-hero__figure lp-hero__figure--cutout">
            <img src={heroAthlete} alt="IRONPULSE athlete lifting dumbbells" width="469" height="519" fetchpriority="high" />
          </div>

          <div className="lp-hero__copy">
            <div className="lp-rating lp-enter" style={order(2)}>
              <Avatars people={trainers} />
              <span>
                {REVIEWS && <b><Star size={12} fill="currentColor" aria-hidden="true" /> {REVIEWS.rating}</b>}
                24 Certified Coaches
              </span>
            </div>

            <div className="lp-hero__pitch">
              <p className="lp-enter" style={order(3)}>
                Precision programming, elite coaches, smart QR check-ins, and real-time nutrition &amp; workout
                tracking—all under one roof.
              </p>
              <div className="lp-hero__actions lp-enter" style={order(4)}>
                <Link to="/contact" className="lp-btn lp-btn--primary">
                  Book Free Trial <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
                <Link to="/plans" className="lp-btn lp-btn--ghost">Explore Memberships</Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="lp-wrap lp-hero__bar">
        <div className="lp-stats">
          {STATS.map((s) => (
            <div key={s.label}>
              <strong>
                {reduced
                  ? `${s.value.toLocaleString('en-IN')}${s.suffix}`
                  : <AnimatedCounter target={s.value} suffix={s.suffix} />}
              </strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;