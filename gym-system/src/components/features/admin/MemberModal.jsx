import React, { useId } from 'react';
import { X, Save } from 'lucide-react';

const FIELD =
  'w-full rounded-xl border border-white/10 bg-[#111310] px-4 py-3 text-sm text-white outline-none transition-colors focus:border-[#D5F34B] [color-scheme:dark]';
const LABEL = 'block text-xs font-semibold text-[#a9afa2]';

const MemberModal = ({ onClose }) => {
  const titleId = useId();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-in fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#1a1d18] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 p-6">
          <h2 id={titleId} className="text-xl font-semibold tracking-tight text-white">New Member Registration</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full bg-white/5 p-2 text-[#a9afa2] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 overflow-y-auto p-6 md:grid-cols-2">
          <Input label="Full Name" placeholder="Ex: Arjun Das" />
          <Input label="Phone Number" type="tel" placeholder="+91 98765 43210" />
          <Input label="Email Address" type="email" placeholder="arjun@email.com" />

          <label className="block space-y-2">
            <span className={LABEL}>Membership Plan</span>
            <select className={FIELD}>
              <option>Gold Plan (Yearly) - ₹12,000</option>
              <option>Silver Plan (Monthly) - ₹1,500</option>
              <option>Personal Training - ₹5,000</option>
            </select>
          </label>

          <Input label="Start Date" type="date" />

          <label className="block space-y-2">
            <span className={LABEL}>Assign Branch</span>
            <select className={FIELD}>
              <option>Main Branch (Bhilwara)</option>
              <option>City Center</option>
            </select>
          </label>
        </div>

        <div className="flex justify-end gap-3 border-t border-white/10 p-6">
          <button type="button" onClick={onClose} className="rounded-full px-5 text-sm font-semibold text-[#a9afa2] transition-colors hover:text-white">
            Cancel
          </button>
          <button
            type="button"
            className="flex items-center gap-2 rounded-full bg-[#D5F34B] px-6 py-3 text-sm font-bold text-black transition hover:bg-[#C6E63B] active:scale-[0.98]"
          >
            <Save size={16} /> Register Member
          </button>
        </div>
      </div>
    </div>
  );
};

const Input = ({ label, placeholder, type = 'text' }) => (
  <label className="block space-y-2">
    <span className={LABEL}>{label}</span>
    <input type={type} placeholder={placeholder} className={FIELD} />
  </label>
);

export default MemberModal;