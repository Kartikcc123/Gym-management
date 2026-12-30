import React from 'react';
import {
  Home, Dumbbell, CalendarCheck, CreditCard,
  Utensils, User, LogOut, Settings, HelpCircle, ScanLine, BarChart3
} from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab, onLogout, onOpenScanner, isMobileMenuOpen = false }) => {
  const menuItems = [
    { id: 'home', icon: Home, label: 'Dashboard' },
    { id: 'attendance', icon: CalendarCheck, label: 'Attendance' },
    { id: 'workout', icon: Dumbbell, label: 'Workouts' },
    { id: 'diet', icon: Utensils, label: 'Diet & Nutrition' },
    { id: 'reports', icon: BarChart3, label: 'Reports' },
    { id: 'billing', icon: CreditCard, label: 'Billing & Plan' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  const bottomItems = [
    { id: 'settings', icon: Settings, label: 'Settings' },
    { id: 'help', icon: HelpCircle, label: 'Help' },
  ];

  // Mobile bottom navbar items around the center Scanner button
  const mobileLeft = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'attendance', icon: CalendarCheck, label: 'Attendance' },
  ];
  const mobileRight = [
    { id: 'workout', icon: Dumbbell, label: 'Workouts' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  return (
    <>
      {/* --- DESKTOP SIDEBAR + MOBILE SLIDE-OUT DRAWER --- */}
      <aside
        className={`fixed top-0 bottom-20 md:bottom-0 left-0 w-64 bg-zinc-950 border-r border-white/5 flex flex-col z-50 overflow-y-auto overscroll-contain touch-pan-y transform transition-transform duration-300 ease-in-out ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0`}
      >
        <div className="p-8 pb-5 shrink-0">
          <h1 className="text-2xl font-black italic tracking-tighter text-white">
            IRON<span className="text-[#D5F34B]">PULSE</span>
          </h1>
          <p className="text-xs text-zinc-500 mt-1 uppercase tracking-widest">Member Portal</p>
        </div>

        {/* Main Navigation */}
        <div className="flex-1 px-4 space-y-1.5">
          <p className="px-4 text-xs font-bold text-zinc-600 uppercase tracking-wider mb-2">Menu</p>
          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group ${
                activeTab === item.id
                  ? 'bg-[#D5F34B] text-black font-bold shadow-[0_0_15px_rgba(213,243,75,0.4)]'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <item.icon size={20} className={activeTab === item.id ? 'animate-pulse' : 'group-hover:scale-110 transition-transform'} />
              <span className="font-medium text-sm">{item.label}</span>
            </button>
          ))}
        </div>

        {/* Bottom Actions */}
        <div className="shrink-0 p-4 border-t border-white/5 space-y-2">
          {bottomItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-4 px-4 py-2 rounded-lg transition-colors ${
                activeTab === item.id
                  ? 'text-white bg-white/10'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
              }`}
            >
              <item.icon size={18} />
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-4 px-4 py-2 mt-2 text-red-500 hover:bg-red-900/10 rounded-lg transition-colors"
          >
            <LogOut size={18} />
            <span className="text-sm font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* --- MOBILE BOTTOM NAVBAR WITH CENTER QR SCANNER BUTTON --- */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full h-20 bg-zinc-950/95 backdrop-blur-lg border-t border-white/10 z-50 grid grid-cols-5 items-center px-2 pb-2">
        {mobileLeft.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center justify-center gap-1 pt-2 transition-colors ${
              activeTab === item.id ? 'text-[#D5F34B]' : 'text-zinc-500'
            }`}
          >
            <item.icon size={20} />
            <span className="text-[10px] font-bold">{item.label}</span>
          </button>
        ))}

        {/* CENTER FLOATING QR SCANNER BUTTON */}
        <div className="flex flex-col items-center justify-center -mt-7">
          <button
            type="button"
            onClick={onOpenScanner}
            aria-label="Scan Gym Counter QR"
            className="w-14 h-14 rounded-full bg-[#D5F34B] hover:bg-[#C6E63B] active:scale-95 text-black flex items-center justify-center shadow-[0_0_24px_rgba(213,243,75,0.65)] border-4 border-black transition-transform"
          >
            <ScanLine size={24} />
          </button>
          <span className="text-[10px] font-black uppercase tracking-wider text-[#D5F34B] mt-1">
            Scan
          </span>
        </div>

        {mobileRight.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center justify-center gap-1 pt-2 transition-colors ${
              activeTab === item.id ? 'text-[#D5F34B]' : 'text-zinc-500'
            }`}
          >
            <item.icon size={20} />
            <span className="text-[10px] font-bold">{item.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
};

export default Sidebar;
