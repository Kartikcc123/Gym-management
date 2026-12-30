// src/components/features/dashboard/MembershipCard.jsx
import React, { useState } from 'react';
import { Wifi, CheckCircle, Loader2, LogIn } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import fitnessService from '../../../services/fitnessService';

const MembershipCard = ({ user }) => {
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkedInMsg, setCheckedInMsg] = useState('');

  const planName =
    user?.subscription?.plan && user.subscription.plan !== 'None'
      ? `${user.subscription.plan} Member`
      : user?.plan
      ? `${user.plan} Member`
      : 'Elite Member';

  const memberCode = user?.id
    ? `IF-${String(user.id).slice(-6).toUpperCase()}`
    : 'IF-000000';

  const qrPayload = user?.id ? `IRONPULSE:MEMBER:${user.id}` : 'IRONPULSE:GUEST';

  const validThru = user?.subscription?.endDate
    ? new Date(user.subscription.endDate).toLocaleDateString('en-IN', {
        month: '2-digit',
        year: '2-digit',
      })
    : '--/--';

  const isActive =
    user?.subscription?.status === 'active' || (!!user?.plan && user.plan !== 'None');

  const handleSelfCheckIn = async () => {
    try {
      setCheckingIn(true);
      setCheckedInMsg('');
      await fitnessService.checkIn({ qrCode: qrPayload, method: 'self' });
      setCheckedInMsg('Checked in!');
      setTimeout(() => setCheckedInMsg(''), 4000);
    } catch (err) {
      setCheckedInMsg(err.response?.data?.message || 'Check-in failed');
    } finally {
      setCheckingIn(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="perspective-1000">
        <motion.div
          initial={{ rotateY: 0 }}
          whileHover={{ rotateY: 4 }}
          className="relative h-56 w-full rounded-2xl overflow-hidden shadow-2xl transition-all duration-500 bg-gradient-to-br from-zinc-900 to-black border border-zinc-800 text-white p-6 flex flex-col justify-between"
        >
          {/* Card Header */}
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-xl font-black italic tracking-tighter text-white">
                IRON<span className="text-[#D5F34B]">PULSE</span>
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                {planName}
              </span>
            </div>
            <Wifi size={20} className="text-[#D5F34B] rotate-90" />
          </div>

          {/* Card Body (Real Scannable QR) */}
          <div className="flex items-center gap-5">
            <div className="bg-white p-2 rounded-lg shadow-sm border border-[#D5F34B]/40">
              <QRCodeSVG value={qrPayload} size={68} level="M" />
            </div>
            <div>
              <p className="text-[10px] uppercase text-zinc-400 font-bold mb-1">Member ID</p>
              <p className="font-mono text-lg font-bold tracking-wider text-white">{memberCode}</p>
              <div className="flex items-center gap-2 mt-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isActive ? 'bg-[#D5F34B] animate-pulse' : 'bg-red-500'
                  }`}
                />
                <span
                  className={`text-xs font-bold uppercase ${
                    isActive ? 'text-[#D5F34B]' : 'text-red-400'
                  }`}
                >
                  {isActive ? 'Access Granted' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>

          {/* Card Footer */}
          <div className="flex justify-between items-end border-t border-zinc-800 pt-4">
            <div>
              <p className="text-[10px] uppercase text-zinc-400 font-bold">Holder</p>
              <p className="font-bold text-sm text-white">{user?.name || 'Member'}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase text-zinc-400 font-bold">Valid Thru</p>
              <p className="font-bold text-sm text-white">{validThru}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Quick Gym Check-In Button */}
      <button
        type="button"
        disabled={checkingIn || !isActive}
        onClick={handleSelfCheckIn}
        className="w-full py-2.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-[#D5F34B]/40 text-xs font-bold text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
      >
        {checkingIn ? (
          <Loader2 size={14} className="animate-spin text-[#D5F34B]" />
        ) : checkedInMsg === 'Checked in!' ? (
          <CheckCircle size={14} className="text-[#D5F34B]" />
        ) : (
          <LogIn size={14} className="text-[#D5F34B]" />
        )}
        {checkedInMsg || 'Check In at Gym Floor'}
      </button>
    </div>
  );
};

export default MembershipCard;
