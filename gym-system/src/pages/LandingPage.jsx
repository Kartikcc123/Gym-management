import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Hero from '../components/features/landing/Hero';
import Programs from '../components/features/landing/Programs';
import ResultsStack from '../components/features/landing/ResultStacks'
import CallToAction from '../components/features/landing/CallToAction';
import Reveal from '../components/features/landing/Reveal';
import publicService from '../services/publicservice';
import useAuth from '../hooks/useAuth';
import '../components/features/landing/landing.css';

const FACILITIES = [
  {
    title: 'Olympic Lifting Zone',
    desc: '8 competition-grade Eleiko platforms with calibrated bumper plates and turf sled lanes.',
    img: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80',
  },
  {
    title: 'Metabolic & HIIT Arena',
    desc: 'Assault bikes, Concept2 rowers, battle ropes, and heart-rate telemetry screens.',
    img: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80',
  },
  {
    title: 'Recovery & Cryo Lounge',
    desc: 'Infrared sauna, cold plunge tubs, compression boots, and sports massage suites.',
    img: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&q=80',
  },
];

const TRANSFORMATIONS = [
  { name: 'Rohan M.', result: '-14 kg in 16 Weeks', plan: 'Gold + Diet Coaching' },
  { name: 'Ananya S.', result: '+6 kg Lean Muscle', plan: 'Platinum PT' },
  { name: 'Vikram K.', result: '210 kg Deadlift PR', plan: 'Strength Hybrid' },
];

const PRICING = [
  {
    name: 'Silver',
    price: 2999,
    tag: 'Essential',
    features: ['Full Gym Floor Access', 'QR Counter Check-In', 'Locker & Shower Access', 'Monthly Body Assessment'],
  },
  {
    name: 'Gold',
    price: 4999,
    tag: 'Most Popular',
    popular: true,
    features: ['Everything in Silver', 'Unlimited Group Classes', 'Custom Diet & Workout Plan', 'Weekly Adherence Reports'],
  },
  {
    name: 'Platinum',
    price: 7999,
    tag: 'Elite Performance',
    features: ['Everything in Gold', '4x Personal Training Sessions', 'Recovery Sauna & Cold Plunge', 'Priority Class Booking'],
  },
];

const LandingPage = () => {
  const [trainers, setTrainers] = useState([]);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    publicService.getPublicTrainers().then((data) => setTrainers(data.slice(0, 3))).catch(() => {});
  }, []);

  const handleSelectPlan = (planName) => {
    if (!isAuthenticated) {
      navigate('/register', { state: { selectedPlan: planName } });
    } else {
      navigate('/payment', { state: { plan: planName } });
    }
  };

  return (
    <div className="lp">
      <Navbar />
      <Hero trainers={trainers} />
      <Programs />

      {/* FACILITIES */}
      <section className="lp-section" style={{ paddingTop: 0 }}>
        <div className="lp-wrap">
          <Reveal className="lp-head">
            <div>
              <p className="lp-eyebrow">World-Class Zones</p>
              <h2 className="lp-h2">Built for Serious Results</h2>
            </div>
            <Link to="/about" className="lp-link">
              View All Facilities &amp; Timetable <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Reveal>
          <div className="lp-grid3">
            {FACILITIES.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.08}>
                <article className="lp-card">
                  <div className="lp-media" style={{ height: '13rem' }}>
                    <img src={f.img} alt={f.title} loading="lazy" />
                  </div>
                  <div className="lp-pad">
                    <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600 }}>{f.title}</h3>
                    <p className="lp-muted" style={{ marginTop: '0.5rem', fontSize: 'var(--fs-sm)' }}>{f.desc}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <ResultsStack items={TRANSFORMATIONS} />

      {/* TRAINERS */}
      {trainers.length > 0 && (
        <section className="lp-section" style={{ paddingBottom: 0 }}>
          <div className="lp-wrap">
            <Reveal className="lp-head">
              <div>
                <p className="lp-eyebrow">Coaching Roster</p>
                <h2 className="lp-h2">Meet Our Head Coaches</h2>
              </div>
              <Link to="/trainers" className="lp-link">
                All Trainers <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </Reveal>
            <div className="lp-grid3">
              {trainers.map((tr, i) => (
                <Reveal key={tr._id} delay={i * 0.08}>
                  <article className="lp-card lp-pad">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                      <div className="lp-avatar" aria-hidden="true">{tr.name.charAt(0)}</div>
                      <span style={{ fontWeight: 700 }}>★ {Number(tr.rating || 5).toFixed(1)}</span>
                    </div>
                    <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600 }}>{tr.name}</h3>
                    <p style={{ color: 'var(--accent)', fontSize: 'var(--fs-sm)' }}>{tr.specialty}</p>
                    <p className="lp-muted" style={{ marginTop: '0.75rem', fontSize: 'var(--fs-xs)' }}>{tr.schedule}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* PRICING */}
      <section className="lp-section">
        <div className="lp-wrap">
          <Reveal className="lp-head lp-head--center">
            <div>
              <p className="lp-eyebrow">Membership Tiers</p>
              <h2 className="lp-h2">Simple, Transparent Pricing</h2>
            </div>
          </Reveal>
          <div className="lp-grid3">
            {PRICING.map((plan, i) => (
              <Reveal key={plan.name} delay={i * 0.08}>
                <article className={`lp-card lp-plan ${plan.popular ? 'lp-plan--popular' : ''}`}>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {plan.popular
                      ? <span className="lp-badge">{plan.tag}</span>
                      : <p className="lp-muted" style={{ fontSize: 'var(--fs-sm)', paddingBlock: '0.15rem' }}>{plan.tag}</p>}
                    <h3 style={{ marginTop: '0.75rem', fontSize: 'var(--fs-lg)', fontWeight: 700 }}>{plan.name}</h3>
                    <p style={{ marginTop: '1rem' }}>
                      <span className="lp-price">₹{plan.price.toLocaleString('en-IN')}</span>
                      <span className="lp-muted">/month</span>
                    </p>
                    <ul style={{ marginTop: '1.5rem', display: 'grid', gap: '0.75rem' }}>
                      {plan.features.map((feat) => (
                        <li key={feat} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: 'var(--fs-sm)' }}>
                          <CheckCircle2 size={16} style={{ flexShrink: 0 }} aria-hidden="true" /> {feat}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                   
                    onClick={() => handleSelectPlan(plan.name)}
                    className={`lp-btn ${plan.popular ? 'lp-btn--primary' : 'lp-btn--ghost'}`}
                    style={{ marginTop: '2rem', width: '100%' }}
                  >
                    Choose {plan.name}
                  </button>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CallToAction />
      <Footer />
    </div>
  );
};

export default LandingPage;