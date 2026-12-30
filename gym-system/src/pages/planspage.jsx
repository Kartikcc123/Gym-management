import React, { useState, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check, Minus, ShieldCheck, Zap, Star, ArrowUpRight, ChevronLeft } from 'lucide-react';

const PLAN_PRICES = {
  Silver: "₹2,999",
  Gold: "₹4,999",
  Platinum: "₹7,999"
};

const PLANS = Object.keys(PLAN_PRICES);

const PlanDetails = () => {
  const { state } = useLocation();
  const navigate = useNavigate();

  // --- LOGIC UPGRADE: State management for interactivity ---
  const [selectedPlan, setSelectedPlan] = useState(state?.plan ?? "Gold");
  
  // Dynamically update the price based on state
  const currentPrice = useMemo(() => PLAN_PRICES[selectedPlan], [selectedPlan]);

  const handleProceed = useCallback(() => {
    navigate("/payment", { state: { plan: selectedPlan, price: currentPrice } });
  }, [navigate, selectedPlan, currentPrice]);

  // Feature Comparison Data
  const features = [
    { name: "Gym Floor Access", silver: true, gold: true, platinum: true },
    { name: "Locker Room", silver: true, gold: true, platinum: true },
    { name: "Free Wifi", silver: true, gold: true, platinum: true },
    { name: "Group Classes", silver: false, gold: "Unlimited", platinum: "Unlimited" },
    { name: "Guest Pass", silver: false, gold: "1/Month", platinum: "Unlimited" },
    { name: "Sauna & Steam", silver: false, gold: true, platinum: true },
    { name: "Personal Training", silver: "1 Session", gold: "2 Sessions", platinum: "Weekly" },
    { name: "Private Locker", silver: false, gold: false, platinum: true },
    { name: "Massage Therapy", silver: false, gold: false, platinum: "Monthly" },
  ];

  // Helper to render consistent UI cells
  const renderCellContent = (value, isSelected) => {
    const tone = isSelected ? 'text-[#d9f84a]' : 'text-[#a9afa2]';
    if (value === true) return <Check size={20} className={`mx-auto ${tone}`} aria-label="Included" />;
    if (value === false) return <Minus size={18} className="mx-auto text-white/20" aria-label="Not included" />;
    return <span className={`text-xs font-semibold ${tone}`}>{value}</span>;
  };

  return (
    <div className="min-h-screen bg-[#111310] pb-36 text-[#f6f7f2]">
      {/* 1. Header */}
      <header className="relative overflow-hidden px-4 pb-24 pt-24 text-center bg-[radial-gradient(70%_80%_at_10%_0%,rgba(188,201,143,0.55),transparent_70%),linear-gradient(to_bottom,#555b4d,#2c3028_60%,#111310)]">
        <button
          onClick={() => navigate(-1)}
          className="absolute left-4 top-6 flex items-center gap-1 rounded-full border border-white/10 bg-black/30 py-2 pl-3 pr-4 text-sm font-semibold transition hover:bg-black/50 sm:left-8"
        >
          <ChevronLeft size={18} /> Back
        </button>

        <span className="inline-block rounded-full bg-[#f6f7f2] px-4 py-1.5 text-xs font-bold text-[#12140f]">You have selected</span>
        <h1 className="mt-5 text-4xl font-medium leading-none tracking-tighter sm:text-6xl">
          The <span className="text-[#d9f84a]">{selectedPlan}</span> Plan
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-white/80">
          Excellent choice. You are unlocking the full potential of IRONPULSE.
        </p>

        <div role="group" aria-label="Choose a plan" className="mt-8 inline-flex flex-wrap justify-center gap-1 rounded-full border border-white/10 bg-[#1a1d18] p-1.5">
          {PLANS.map((plan) => (
            <button
              key={plan}
              onClick={() => setSelectedPlan(plan)}
              aria-pressed={selectedPlan === plan}
              className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                selectedPlan === plan ? 'bg-[#d9f84a] text-[#14170b]' : 'text-[#a9afa2] hover:text-white'
              }`}
            >
              {plan}
            </button>
          ))}
        </div>
      </header>

      <main className="relative z-10 mx-auto -mt-10 max-w-5xl px-4">
        {/* 2. Guarantee cards */}
        <div className="mb-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card icon={<ShieldCheck />} title="No Hidden Fees" desc="What you see is what you pay." />
          <Card icon={<Zap />} title="Instant Access" desc="Start training immediately." />
          <Card icon={<Star />} title="7-Day Guarantee" desc="Money back if not satisfied." />
        </div>

        {/* 3. Comparison table */}
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#1a1d18]">
          <h2 className="border-b border-white/10 p-6 text-2xl font-semibold tracking-tight">Plan Comparison</h2>
          <div className="overflow-x-auto">
            <table className="w-full table-fixed border-collapse text-left">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-[#a9afa2]">
                  <th className="w-[34%] p-3 font-semibold sm:p-4 sm:pl-6">Feature</th>
                  {PLANS.map((plan) => (
                    <th key={plan} className={selectedPlan === plan ? 'bg-[#d9f84a]' : ''}>
                      <button
                        onClick={() => setSelectedPlan(plan)}
                        className={`w-full px-1 py-4 text-xs font-bold uppercase ${selectedPlan === plan ? 'text-[#14170b]' : 'hover:text-white'}`}
                      >
                        {plan}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {features.map((feature) => (
                  <tr key={feature.name}>
                    <td className="p-3 text-sm sm:p-4 sm:pl-6">{feature.name}</td>
                    {PLANS.map((plan) => {
                      const isSelected = selectedPlan === plan;
                      return (
                        <td
                          key={plan}
                          onClick={() => setSelectedPlan(plan)}
                          className={`cursor-pointer p-2 text-center sm:p-4 ${isSelected ? 'bg-[#d9f84a]/10' : ''}`}
                        >
                          {renderCellContent(feature[plan.toLowerCase()], isSelected)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* 4. Sticky bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#111310]/95 p-4 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs text-[#a9afa2]">Total due today</span>
            <p>
              <span className="text-3xl font-semibold tracking-tight">{currentPrice}</span>
              <span className="text-sm text-[#a9afa2]">/month</span>
            </p>
          </div>
          <button
            onClick={handleProceed}
            className="group flex items-center gap-2 rounded-full bg-[#d9f84a] px-6 py-3.5 text-sm font-bold text-[#14170b] transition hover:-translate-y-0.5 active:scale-95"
          >
            Proceed to Payment
            <ArrowUpRight size={18} className="transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </div>
  );
};

const Card = ({ icon, title, desc }) => (
  <div className="flex items-center gap-4 rounded-3xl border border-white/10 bg-[#22261f] p-5 shadow-xl">
    <div className="rounded-full bg-[#d9f84a] p-3 text-[#14170b]">{icon}</div>
    <div>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-xs text-[#a9afa2]">{desc}</p>
    </div>
  </div>
);

export default PlanDetails;