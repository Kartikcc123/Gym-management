import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard, Users, DollarSign, CalendarCheck, BarChart3,
  LogOut, Bell, Search, Menu, X, UserCog
} from 'lucide-react';

import useAuth from '../hooks/useAuth';
import adminService from '../services/adminService';
import DashboardHome from '../views/DashboardHome';
import MembersView from '../views/MembersView';
import FinanceView from '../views/FinanceView';
import TrainersView from '../views/TrainersView';
import AdminAttendanceView from '../views/AdminAttendanceView';
import AdminReportView from '../views/AdminReportView';

const AdminPanel = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Global Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await adminService.globalSearch(trimmed);
        setSearchResults(res);
      } catch {
        setSearchResults(null);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const initials = (user?.name || 'Admin')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderContent = () => {
    switch (activeTab) {
      case 'overview': return <DashboardHome />;
      case 'attendance': return <AdminAttendanceView />;
      case 'members': return <MembersView />;
      case 'trainers': return <TrainersView />;
      case 'finance': return <FinanceView />;
      case 'reports': return <AdminReportView />;
      default: return <DashboardHome />;
    }
  };

  return (
    <div className="min-h-screen bg-black text-zinc-300 font-sans flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 h-[100dvh] md:h-screen w-64 bg-zinc-950 border-r border-zinc-800 flex flex-col overflow-y-auto overscroll-contain touch-pan-y transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 shrink-0 flex justify-between items-center">
          <h1 className="text-2xl font-black tracking-tighter text-white">IRON<span className="text-red-600">CORE</span></h1>
          <button type="button" onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-zinc-500"><X /></button>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4 pb-4">
          <NavItem id="overview" icon={<LayoutDashboard size={20} />} label="Dashboard" active={activeTab} set={(id) => { setActiveTab(id); setIsMobileMenuOpen(false); }} />
          <NavItem id="attendance" icon={<CalendarCheck size={20} />} label="Attendance" active={activeTab} set={(id) => { setActiveTab(id); setIsMobileMenuOpen(false); }} />
          <NavItem id="members" icon={<Users size={20} />} label="Members" active={activeTab} set={(id) => { setActiveTab(id); setIsMobileMenuOpen(false); }} />
          <NavItem id="trainers" icon={<UserCog size={20} />} label="Trainers" active={activeTab} set={(id) => { setActiveTab(id); setIsMobileMenuOpen(false); }} />
          <NavItem id="finance" icon={<DollarSign size={20} />} label="Finance" active={activeTab} set={(id) => { setActiveTab(id); setIsMobileMenuOpen(false); }} />
          <NavItem id="reports" icon={<BarChart3 size={20} />} label="Reports" active={activeTab} set={(id) => { setActiveTab(id); setIsMobileMenuOpen(false); }} />
        </nav>

        <div className="shrink-0 w-full p-4 border-t border-zinc-900 bg-zinc-950">
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 text-zinc-500 hover:text-red-500 transition-colors font-bold text-sm"
          >
            <LogOut size={18} /> Logout System
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        {/* Top Bar */}
        <div className="h-16 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between px-6 sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden text-zinc-400">
              <Menu />
            </button>
            <h2 className="text-white font-bold text-lg hidden md:block capitalize">
              {activeTab.replace('-', ' ')} Management
            </h2>
          </div>

          <div className="flex items-center gap-6">
            {/* Global Search */}
            <div className="relative hidden md:block">
              <Search size={16} className="absolute left-3 top-3 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search members..."
                className="bg-zinc-900 border border-zinc-800 text-sm text-white rounded-full pl-10 pr-4 py-2 w-72 focus:border-red-600 outline-none"
              />

              {searchResults && (
                <div className="absolute right-0 mt-2 w-80 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl p-3 z-50 space-y-3 text-xs">
                  <div className="flex justify-between items-center text-zinc-500">
                    <span>{searchResults.members?.length || 0} member(s)</span>
                    <button type="button" onClick={() => { setSearchQuery(''); setSearchResults(null); }} className="hover:text-white">
                      <X size={14} />
                    </button>
                  </div>

                  {searchResults.members?.length > 0 ? (
                    <div>
                      <p className="text-[10px] uppercase font-bold text-zinc-500 mb-1">Members</p>
                      {searchResults.members.map((m) => (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() => { setActiveTab('members'); setSearchQuery(''); setSearchResults(null); }}
                          className="w-full text-left px-2 py-1.5 rounded hover:bg-zinc-800 flex justify-between text-white"
                        >
                          <span>{m.name}</span>
                          <span className="text-zinc-500">{m.plan}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-zinc-500 text-center py-2">No members found</p>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <Bell size={20} className="text-zinc-400 hover:text-white cursor-pointer" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />
            </div>

            <div
              className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-white"
              title={`Admin: ${user?.name || 'Admin'}`}
            >
              {initials}
            </div>
          </div>
        </div>

        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

const NavItem = ({ id, icon, label, active, set }) => (
  <button
    type="button"
    onClick={() => set(id)}
    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-bold text-sm ${
      active === id ? 'bg-red-600 text-white shadow-lg shadow-red-900/20' : 'text-zinc-500 hover:bg-zinc-900 hover:text-white'
    }`}
  >
    {icon} {label}
  </button>
);

export default AdminPanel;
