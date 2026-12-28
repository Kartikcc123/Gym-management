// src/components/features/dashboard/StatsGrid.jsx
import React, { useState, useEffect } from 'react';
import { Flame, Utensils, Dumbbell } from 'lucide-react';
import Card from '../../common/Card';
import useAuth from '../../../hooks/useAuth';
import fitnessService from '../../../services/fitnessService';

const StatItem = ({ icon: Icon, label, value, subValue, color }) => (
  <Card className="flex items-center justify-between p-5">
    <div>
      <div className={`flex items-center gap-2 mb-2 ${color}`}>
        <Icon size={18} />
        <span className="text-xs font-bold uppercase tracking-wider">{label}</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-black text-white">{value}</span>
        {subValue && <span className="text-xs text-zinc-500 font-medium">{subValue}</span>}
      </div>
    </div>
  </Card>
);

const StatsGrid = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let isMounted = true;
    fitnessService
      .getMemberStats()
      .then((data) => {
        if (isMounted) setStats(data);
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const checkIns = stats?.checkInsThisMonth ?? 0;
  const calories = stats?.caloriesToday ?? 0;
  const caloriesTarget = stats?.caloriesTarget ?? 2400;
  const weight = stats?.weight || user?.profile?.weight;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <StatItem
        icon={Flame}
        label="Check-Ins (Month)"
        value={`${checkIns} ${checkIns === 1 ? 'Visit' : 'Visits'}`}
        subValue={`${stats?.completedWorkouts ?? 0} workouts done`}
        color="text-red-500"
      />
      <StatItem
        icon={Utensils}
        label="Calories Today"
        value={`${calories.toLocaleString()} kcal`}
        subValue={`/ ${caloriesTarget.toLocaleString()} kcal`}
        color="text-blue-500"
      />
      <StatItem
        icon={Dumbbell}
        label="Current Weight"
        value={weight ? `${weight} kg` : '-- kg'}
        subValue={user?.profile?.goal || 'Set in Profile'}
        color="text-green-500"
      />
    </div>
  );
};

export default StatsGrid;
