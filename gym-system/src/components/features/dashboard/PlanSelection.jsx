import React from 'react';
import { Check, Star, Zap, Crown } from 'lucide-react';

const PlanSelection = ({ onSubscribe }) => {
  // Standardized INR plan prices matching PlanDetails and backend PLAN_CATALOG
  const plans = [
    {
      name: 'Silver',
      price: 2999,
      icon: Star,
      features: ['Access to Gym Floor', 'Locker Room Access', '1 Free PT Session'],
      color: 'text-zinc-400',
      border: 'border-zinc-800',
      buttonVariant: 'bg-zinc-800 hover:bg-zinc-700 text-white',
    },
    {
      name: 'Gold',
      price: 4999,
      badge: 'BEST VALUE',
      icon: Zap,
      features: ['All Silver Features', 'Unlimited Classes', 'Sauna Access', 'Diet Consultation'],
      color: 'text-yellow-500',
      border: 'border-yellow-600/50',
      bg: 'bg-yellow-900/10',
      buttonVariant: 'bg-red-600 hover:bg-red-700 text-white shadow-[0_0_20px_rgba(220,38,38,0.4)]',
    },
    {
      name: 'Platinum',
      price: 7999,
      icon: Crown,
      features: ['All Gold Features', '24/7 Access', 'Private Locker', 'Monthly Massage'],
      color: 'text-zinc-100',
      border: 'border-zinc-700',
      buttonVariant: 'bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-white',
    },
  ];

  const formatINR = (amount) => `₹${amount.toLocaleString('en-IN')}`;

  return (
    <div className="relative">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan) => {
          const Icon = plan.icon;
          const displayPrice = formatINR(plan.price);

          return (
            <div
              key={plan.name}
              className={`relative p-8 rounded-2xl border ${plan.border} ${
                plan.bg || 'bg-zinc-900/50'
              } flex flex-col transition-transform hover:scale-105 duration-300`}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-red-600 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-lg shadow-red-900/50">
                  {plan.badge}
                </div>
              )}

              <div className="mb-6">
                <Icon className={`w-10 h-10 ${plan.color} mb-4`} />
                <h3 className="text-xl font-bold text-white uppercase italic">{plan.name}</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-4xl font-black text-white">{displayPrice}</span>
                  <span className="text-zinc-500 font-bold">/mo</span>
                </div>
              </div>

              <ul className="space-y-4 mb-8 flex-1">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm text-zinc-400">
                    <Check size={16} className="text-red-500" />
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => onSubscribe(plan.name, displayPrice)}
                className={`w-full py-4 rounded-xl font-bold uppercase tracking-wider transition-all ${plan.buttonVariant}`}
              >
                Select Plan
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PlanSelection;
