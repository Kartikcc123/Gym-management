import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Menu, X, LayoutDashboard, LogOut } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useScrollPosition from '../../hooks/useScrollPosition';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'Facilities & Classes' },
  { to: '/trainers', label: 'Trainers' },
  { to: '/plans', label: 'Plans' },
  { to: '/blog', label: 'Journal' },
  { to: '/contact', label: 'Free Trial' },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const scrollY = useScrollPosition();
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin' || user?.role === 'manager'
      ? '/admin'
      : user?.role === 'trainer'
      ? '/trainer'
      : '/dashboard';

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        scrollY > 30
          ? 'bg-[#0B0F19]/90 backdrop-blur-xl border-b border-white/10 shadow-lg'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-[#D5F34B] flex items-center justify-center shadow-glow group-hover:scale-105 transition">
            <Flame className="w-6 h-6 text-black" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-white">
              IRON<span className="text-[#D5F34B]">PULSE</span>
            </span>
            <p className="text-[10px] uppercase tracking-[0.22em] text-slate-400 -mt-1">
              Athletic Club
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-[#D5F34B]' : 'text-slate-300 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden lg:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <button
                onClick={() => navigate(dashboardPath)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white border border-white/10 transition"
              >
                <LayoutDashboard className="w-4 h-4 text-[#D5F34B]" />
                Dashboard
              </button>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="p-2.5 rounded-xl text-slate-400 hover:text-[#D5F34B] hover:bg-white/5 transition"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-xl bg-[#D5F34B] hover:bg-[#C6E63B] text-sm font-bold text-black shadow-glow transition"
              >
                Join Now
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setOpen(!open)}
          className="lg:hidden p-2 rounded-xl bg-white/5 border border-white/10 text-white"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-[#0B0F19]/95 backdrop-blur-xl border-b border-white/10 px-4 pb-6 pt-2"
          >
            <div className="flex flex-col space-y-3">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-xl text-sm font-medium ${
                      isActive ? 'bg-[#D5F34B]/15 text-[#D5F34B]' : 'text-slate-300'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="pt-3 border-t border-white/10 flex gap-3">
                {isAuthenticated ? (
                  <button
                    onClick={() => {
                      setOpen(false);
                      navigate(dashboardPath);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-[#D5F34B] hover:bg-[#C6E63B] text-black text-sm font-bold"
                  >
                    Open Dashboard
                  </button>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setOpen(false)}
                      className="flex-1 text-center py-2.5 rounded-xl border border-white/15 text-sm font-semibold text-white"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setOpen(false)}
                      className="flex-1 text-center py-2.5 rounded-xl bg-[#D5F34B] hover:bg-[#C6E63B] text-sm font-bold text-black"
                    >
                      Join Now
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
export default Navbar;
