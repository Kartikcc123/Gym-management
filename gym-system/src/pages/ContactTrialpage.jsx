import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, MapPin, Phone, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import '../components/features/landing/landing.css';
import publicService from '../services/publicservice';

const ContactTrialPage = () => {
  const location = useLocation();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    interestedPlan: 'Gold',
    trialDate: '',
    notes: location.state?.notes || '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error('Please enter your name and phone number');
      return;
    }
    setSubmitting(true);
    try {
      await publicService.submitFreeTrialLead(form);
      setSubmitted(true);
      toast.success('Free trial booked! Our front desk will contact you shortly.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit inquiry');
    } finally {
      setSubmitting(false);
    }
  };

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="lp">
      <Navbar />

      <main className="lp-page-hero" style={{ paddingBottom: 'var(--section)' }}>
        <div className="lp-wrap lp-contact">
          <div className="lp-enter" style={{ '--i': 0 }}>
            <span className="lp-tag">1-Day Pass</span>
            <h1 className="lp-title">
              Claim Your <em>Free Trial</em> Session
            </h1>
            <p style={{ marginTop: '1.5rem', maxWidth: '34rem', lineHeight: 1.7 }}>
              Experience our Olympic lifting floor, meet a coach, and get a complimentary InBody assessment before committing.
            </p>
            <ul className="lp-info">
              {[
                { icon: MapPin, title: 'Flagship Club', val: '100 Feet Road, Indiranagar, Bengaluru' },
                { icon: Phone, title: 'Front Desk', val: '+91 98765 43210' },
                { icon: Mail, title: 'Support', val: 'hello@IRONPULSE.fit' },
              ].map((item) => (
                <li key={item.title}>
                  <span><item.icon size={18} aria-hidden="true" /></span>
                  <div>
                    <p className="lp-muted" style={{ fontSize: 'var(--fs-xs)' }}>{item.title}</p>
                    <p style={{ fontSize: 'var(--fs-sm)', fontWeight: 600 }}>{item.val}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="lp-panel lp-enter" style={{ '--i': 1 }}>
            {submitted ? (
              <div style={{ textAlign: 'center', paddingBlock: '2.5rem' }}>
                <CheckCircle2 size={64} style={{ color: 'var(--accent)', margin: '0 auto 1rem' }} aria-hidden="true" />
                <h2 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600 }}>Trial Pass Reserved!</h2>
                <p className="lp-muted" style={{ marginTop: '0.5rem', fontSize: 'var(--fs-sm)' }}>
                  We’ve logged your request in our CRM. Show your phone number at reception upon arrival.
                </p>
                <button
                  onClick={() => {
                    setSubmitted(false);
                    setForm({ name: '', phone: '', email: '', interestedPlan: 'Gold', trialDate: '', notes: '' });
                  }}
                  className="lp-btn lp-btn--ghost"
                  style={{ marginTop: '1.5rem' }}
                >
                  Book Another Visit
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="lp-form">
                <h2 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600 }}>Book Your Visit</h2>
                <div className="lp-form__row">
                  <label className="lp-field">
                    Full Name *
                    <input required value={form.name} onChange={update('name')} placeholder="Arjun Verma" />
                  </label>
                  <label className="lp-field">
                    Phone Number *
                    <input required type="tel" value={form.phone} onChange={update('phone')} placeholder="+91 98765 00000" />
                  </label>
                </div>
                <div className="lp-form__row">
                  <label className="lp-field">
                    Email
                    <input type="email" value={form.email} onChange={update('email')} placeholder="arjun@email.com" />
                  </label>
                  <label className="lp-field">
                    Preferred Plan
                    <select value={form.interestedPlan} onChange={update('interestedPlan')}>
                      <option value="Silver">Silver</option>
                      <option value="Gold">Gold</option>
                      <option value="Platinum">Platinum</option>
                    </select>
                  </label>
                </div>
                <label className="lp-field">
                  Preferred Trial Date
                  <input type="date" value={form.trialDate} onChange={update('trialDate')} />
                </label>
                <label className="lp-field">
                  Fitness Goal / Notes
                  <textarea rows={3} value={form.notes} onChange={update('notes')} placeholder="Fat loss, strength gain, evening batch..." />
                </label>
                <button type="submit" disabled={submitting} className="lp-btn lp-btn--primary">
                  {submitting ? 'Submitting...' : 'Confirm Free Trial'} <ArrowUpRight size={18} aria-hidden="true" />
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ContactTrialPage;