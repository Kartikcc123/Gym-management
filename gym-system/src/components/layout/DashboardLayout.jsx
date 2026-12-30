import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, LogOut, Menu, X, ChevronLeft, ChevronRight, Home } from 'lucide-react';
import useAuth from '../../hooks/useAuth';

const DashboardLayout = ({ title, subtitle, navItems = [], activeTab, setActiveTab, children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full">
      <div className="h-20 px-4 flex items-center justify-between border-b border-white/10">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-9 h-9 shrink-0 rounded-xl bg-[#D5F34B] flex items-center justify-center shadow-glow">
            <Flame className="w-5 h-5 text-black" />
          </div>
          {(!collapsed || isMobile) && (
            <span className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap">
              IRON<span className="text-[#D5F34B]">PULSE</span>
            </span>
          )}
        </Link>
        {!isMobile && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                if (isMobile) setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-[#D5F34B] text-black font-bold shadow-glow'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2">
        <Link
          to="/"
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/5"
        >
          <Home className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Public Site</span>}
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-rose-400 hover:bg-rose-500/10"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-white/10 bg-[#0E1422] transition-all duration-300 shrink-0 sticky top-0 h-screen ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 bg-[#0E1422] border-r border-white/10 h-full">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-6 right-4 p-1.5 text-slate-400"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-20 px-4 sm:px-8 border-b border-white/10 bg-[#0B0F19]/80 backdrop-blur-xl sticky top-0 z-30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white/5 border border-white/10"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-white">{title}</h1>
              {subtitle && <p className="text-xs text-slate-400 hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-white">{user?.name}</p>
              <p className="text-[11px] uppercase tracking-wider text-[#D5F34B] font-semibold">
                {user?.role}
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#D5F34B] flex items-center justify-center font-bold text-black overflow-hidden border border-white/20">
              {user?.profile?.avatar ? (
                <img src={user.profile.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                (user?.name || 'U').charAt(0).toUpperCase()
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;
