import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar, Clock, MapPin, Users, Dumbbell, Shield, Flame } from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import publicService from '../services/publicservice';
import fitnessService from '../services/fitnessService';
import useAuth from '../hooks/useAuth';
import { SkeletonTable } from '../components/ui/skeleton';
import Reveal from '../components/features/landing/Reveal';

const EQUIPMENT_SHOWCASE = [
  { zone: 'Power & Olympic', items: 'Eleiko IWF Barbells, Squat Racks, Calibrated Plates, Deadlift Platforms' },
  { zone: 'Selectorized & Plate-Loaded', items: 'Hammer Strength Chest/Row, Pendulum Squat, Cable Functional Trainers' },
  { zone: 'Conditioning Turf', items: '30m Sprint Turf, Prowler Sleds, SkiErgs, Concept2 Rowers, Assault AirBikes' },
  { zone: 'Recovery Suite', items: 'Infrared Sauna, Cold Plunge (4°C), Percussive & Normatec Recovery' },
];

const AboutUs = () => {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const { isAuthenticated } = useAuth();

  const loadClasses = async () => {
    setLoading(true);
    try {
      const list = await publicService.getPublicClasses();
      setClasses(list);
    } catch {
      toast.error('Could not load class schedule');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const handleBookToggle = async (cls) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to book a class');
      return;
    }
    try {
      if (cls.isBooked) {
        const updated = await fitnessService.cancelClassBooking(cls._id);
        setClasses((prev) => prev.map((c) => (c._id === cls._id ? updated : c)));
        toast.success('Class booking cancelled');
      } else {
        const updated = await fitnessService.bookClass(cls._id);
        setClasses((prev) => prev.map((c) => (c._id === cls._id ? updated : c)));
        toast.success(`Booked ${cls.title}!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking action failed');
    }
  };

  const categories = ['All', 'HIIT', 'Strength', 'Yoga', 'Cardio', 'CrossFit', 'Mobility'];
  const filtered = categoryFilter === 'All' ? classes : classes.filter((c) => c.category === categoryFilter);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#111310] text-[#f6f7f2] selection:bg-[#d9f84a] selection:text-[#14170b]">
      {/* Scoped keyframes for entrance animations */}
      <style>{`
        @keyframes lpFade {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: no-preference) {
          .animate-lp-enter {
            animation: lpFade 800ms cubic-bezier(0.22, 1, 0.36, 1) both;
            animation-delay: calc(var(--i, 0) * 90ms);
          }
        }
      `}</style>

      <Navbar />

      {/* Hero / Story */}
      <section className="relative isolate pt-32 bg-[radial-gradient(70%_60%_at_8%_0%,rgba(188,201,143,0.6),transparent_70%),radial-gradient(90%_70%_at_70%_20%,rgba(123,128,116,0.8),transparent_75%),linear-gradient(to_bottom,#555b4d_0%,#30342c_55%,#111310_100%)]">
        <div className="relative z-[2] w-full max-w-[80rem] mx-auto px-[clamp(1rem,4vw,2rem)] grid gap-12 items-center lg:grid-cols-2">
          <div>
            <span
              className="animate-lp-enter inline-block px-[0.9rem] py-[0.4rem] rounded-full bg-[#f6f7f2] text-[#12140f] text-xs font-bold"
              style={{ '--i': 0 }}
            >
              Our Philosophy
            </span>

            <h1
              className="animate-lp-enter mt-5 text-[clamp(2.5rem,5vw,4.25rem)] font-medium leading-[1.02] tracking-[-0.045em]"
              style={{ '--i': 1 }}
            >
              Engineered for <em className="not-italic text-[#d9f84a]">Discipline</em> &amp; Longevity
            </h1>

            <p
              className="animate-lp-enter mt-6 max-w-[34rem] leading-[1.7] text-[#f6f7f2]/90"
              style={{ '--i': 2 }}
            >
              Founded in 2019, IRONPULSE was built to eliminate crowded commercial gym compromises. We combine
              competition-grade strength hardware, evidence-based nutrition, and unified digital tracking so every rep
              counts.
            </p>

            <ul className="animate-lp-enter flex flex-wrap gap-[0.6rem] mt-8" style={{ '--i': 3 }}>
              {[
                { icon: Dumbbell, label: '80+ Machines' },
                { icon: Shield, label: 'Certified Staff' },
                { icon: Flame, label: 'Recovery Zone' },
              ].map((b) => (
                <li
                  key={b.label}
                  className="inline-flex items-center gap-2 px-[1.1rem] py-[0.65rem] border border-white/10 rounded-full bg-[#111310]/40 text-sm font-semibold"
                >
                  <b.icon size={18} aria-hidden="true" className="text-[#d9f84a]" />
                  {b.label}
                </li>
              ))}
            </ul>
          </div>

          <img
            src="https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=1200&q=80"
            alt="IRONPULSE Floor"
            className="w-full h-[clamp(18rem,40vw,28rem)] object-cover rounded-t-[12rem] rounded-b-[2rem] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]"
          />
        </div>

        <svg
          className="block w-full h-auto mt-8 pointer-events-none select-none"
          viewBox="0 0 1000 150"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="lp-ghost-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <text
            x="6"
            y="140"
            textLength="988"
            lengthAdjust="spacingAndGlyphs"
            fill="url(#lp-ghost-fill)"
            className="text-[190px] font-extrabold"
          >
            IRONPULSE
          </text>
        </svg>
      </section>

      {/* Equipment Showcase */}
      <section className="py-[clamp(4.5rem,9vw,7.5rem)] bg-[#f1f2ec] text-[#12140f]">
        <div className="w-full max-w-[80rem] mx-auto px-[clamp(1rem,4vw,2rem)]">
          <Reveal className="flex flex-wrap items-end justify-between gap-4 mb-12">
            <h2 className="mt-3 text-[clamp(2rem,4.6vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.035em] [text-wrap:balance]">
              Facility &amp; Equipment Zones
            </h2>
          </Reveal>

          <div className="grid gap-[clamp(1rem,2vw,1.5rem)] sm:grid-cols-2 lg:grid-cols-4">
            {EQUIPMENT_SHOWCASE.map((eq, i) => (
              <Reveal key={eq.zone} delay={i * 0.08}>
                <article
                  className={`h-full p-7 rounded-[1.5rem] ${
                    i === 0 ? 'bg-[#246b3f] text-white' : 'bg-white text-[#12140f]'
                  }`}
                >
                  <h3 className="text-[1.375rem] font-semibold leading-[1.2] tracking-[-0.02em]">{eq.zone}</h3>
                  <p className="mt-3 text-sm leading-[1.7] opacity-90">{eq.items}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Live Class Timetable */}
      <section className="py-[clamp(4.5rem,9vw,7.5rem)]">
        <div className="w-full max-w-[80rem] mx-auto px-[clamp(1rem,4vw,2rem)]">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] uppercase text-[#d9f84a]">
                Live schedule synced from IRONPULSE studio operations
              </p>
              <h2 className="mt-3 text-[clamp(2rem,4.6vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.035em] [text-wrap:balance]">
                Interactive Class Timetable
              </h2>
            </div>

            <div
              className="flex flex-wrap gap-1 p-[0.35rem] border border-white/10 rounded-[1.5rem] bg-[#1a1d18]"
              role="group"
              aria-label="Filter classes by category"
            >
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  aria-pressed={categoryFilter === cat}
                  className="min-h-10 px-4 rounded-full text-sm font-semibold text-[#a9afa2] cursor-pointer transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#f6f7f2] active:scale-[0.96] aria-[pressed=true]:bg-[#d9f84a] aria-[pressed=true]:text-[#14170b] focus-visible:outline-2 focus-visible:outline-[#d9f84a] focus-visible:outline-offset-[3px]"
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <SkeletonTable rows={4} />
          ) : filtered.length === 0 ? (
            <div className="py-14 px-6 border border-dashed border-white/10 rounded-[1.5rem] text-center text-[#a9afa2]">
              <p>No scheduled classes found in this category yet.</p>
              <Link
                to="/contact"
                className="group inline-flex items-center justify-center gap-[0.6rem] min-h-[3.25rem] px-6 mt-6 border border-transparent rounded-full bg-[#d9f84a] text-[#14170b] text-sm font-bold transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#d9f84a] focus-visible:outline-offset-[3px]"
              >
                Book Free Trial
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-[clamp(1rem,2vw,1.5rem)] md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((cls) => (
                <article
                  key={cls._id}
                  className="flex flex-col justify-between p-6 border border-white/10 rounded-[1.5rem] bg-[#181b16]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-[0.12em]">
                      <span className="px-3 py-1 rounded-full bg-white/[0.06] text-[#d9f84a]">{cls.category}</span>
                      <span className="inline-flex items-center gap-1.5 text-[#a9afa2]">
                        <Users size={14} aria-hidden="true" />
                        {cls.spotsLeft} spots left
                      </span>
                    </div>

                    <h3 className="mt-4 text-xl font-semibold">{cls.title}</h3>
                    <p className="mt-1 text-sm text-[#a9afa2]">Coach: {cls.instructor}</p>

                    <div className="mt-5 space-y-2 text-sm text-[#f6f7f2]/85">
                      <p className="flex items-center gap-2">
                        <Calendar size={16} aria-hidden="true" className="text-[#d9f84a]" />
                        {new Date(cls.scheduleTime).toLocaleDateString('en-IN', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock size={16} aria-hidden="true" className="text-[#d9f84a]" />
                        {new Date(cls.scheduleTime).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        ({cls.durationMins} mins)
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin size={16} aria-hidden="true" className="text-[#d9f84a]" />
                        {cls.location}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleBookToggle(cls)}
                    disabled={!cls.isBooked && cls.spotsLeft <= 0}
                    className={`inline-flex items-center justify-center gap-[0.6rem] min-h-[3.25rem] w-full px-6 mt-6 border rounded-full text-sm font-bold cursor-pointer transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:enabled:-translate-y-0.5 active:enabled:scale-[0.97] disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#d9f84a] focus-visible:outline-offset-[3px] ${
                      cls.isBooked
                        ? 'border-white/10 bg-white/[0.06] text-[#f6f7f2] hover:enabled:bg-white/[0.12]'
                        : 'border-transparent bg-[#d9f84a] text-[#14170b]'
                    }`}
                  >
                    {cls.isBooked ? 'Booked (Click to Cancel)' : cls.spotsLeft <= 0 ? 'Class Full' : 'Reserve Spot'}
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AboutUs;
