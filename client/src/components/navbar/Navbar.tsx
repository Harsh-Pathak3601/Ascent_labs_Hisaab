import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useScroll } from 'framer-motion';
import {
  ArrowUpRight,
  BarChart3,
  Bell,
  CheckCheck,
  ChevronDown,
  LogOut,
  Menu,
  Plus,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { Logo } from '../ui/Logo';
import { Avatar } from '../ui/Avatar';
import { useAuth } from '../../context/AuthContext';
import { useHisaab } from '../../context/HisaabContext';
import { useToast } from '../../context/ToastContext';
import {
  computeSquadMemberBalances,
  formatCurrency,
  formatRelativeTime,
} from '../../utils/format';

interface NavbarProps {
  mode: 'public' | 'app';
}

export const Navbar: React.FC<NavbarProps> = ({ mode }) => {
  const { user, logout } = useAuth();
  const {
    squads,
    expenses,
    settlements,
    notificationsList,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
  } = useHisaab();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { scrollYProgress } = useScroll();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activePublicKey, setActivePublicKey] = useState<string>('home');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Close menus on route/hash change
  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
    setNotifOpen(false);
  }, [location.pathname, location.hash]);

  // Sync active public tab with hash & scroll position on Landing Page
  useEffect(() => {
    if (mode !== 'public') return;

    if (location.pathname !== '/') {
      setActivePublicKey('');
      return;
    }

    const hash = location.hash.replace('#', '');
    if (hash === 'how-it-works') setActivePublicKey('how-it-works');
    else if (hash === 'features') setActivePublicKey('features');
    else if (hash === 'about') setActivePublicKey('about');
    else setActivePublicKey('home');

    const handleScroll = () => {
      const y = window.scrollY + 180;
      const sections = ['about', 'features', 'how-it-works'];
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el && y >= el.offsetTop) {
          setActivePublicKey(id);
          return;
        }
      }
      setActivePublicKey('home');
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [mode, location.pathname, location.hash]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const netBalance = useMemo(() => {
    if (mode !== 'app') return 0;
    const uid = user?.id || 'u1';
    let net = 0;
    squads.forEach((sq) => {
      const balances = computeSquadMemberBalances(sq, expenses, settlements);
      net += balances[uid] || 0;
    });
    return net;
  }, [mode, squads, expenses, settlements, user?.id]);

  const handleLogout = () => {
    logout();
    showToast('Signed out', 'Your Hisaab session has been closed safely.', 'info');
    navigate('/');
  };

  const publicLinks = [
    { key: 'home', label: 'Home', to: '/' },
    { key: 'how-it-works', label: 'How It Works', to: '/#how-it-works' },
    { key: 'features', label: 'Features', to: '/#features' },
    { key: 'about', label: 'About', to: '/#about' },
  ];

  const appLinks = [
    { key: 'overview', label: 'Overview', to: '/dashboard' },
    { key: 'squads', label: 'My Squads', to: '/squads' },
    { key: 'expenses', label: 'Expenses', to: '/expenses' },
    { key: 'settlements', label: 'Settlements', to: '/settlements' },
    { key: 'activity', label: 'Activity', to: '/activity' },
  ];

  const handlePublicClick = (key: string, to: string) => {
    setActivePublicKey(key);
    if (to === '/') {
      if (location.pathname === '/') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        navigate('/');
      }
      return;
    }
    const id = to.split('#')[1];
    if (location.pathname !== '/') {
      navigate(to);
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const isAppRouteActive = (to: string) => {
    if (to === '/squads' && location.pathname.startsWith('/squads')) return true;
    if (to === '/expenses' && location.pathname.startsWith('/expenses')) return true;
    return location.pathname === to;
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F4EEE5]/95 backdrop-blur-md border-b border-[#352A28]/20">
      {/* Top Scroll Progress Ledger Thread */}
      <motion.div
        style={{ scaleX: scrollYProgress }}
        className="h-[2.5px] bg-[#702C43] origin-left"
      />

      {/* Double-ruled subtle inner masthead container */}
      <div className="border-b border-[#352A28]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-stretch justify-between gap-4">
          {/* Left: Wallet Seal Brand */}
          <Link
            to={mode === 'app' ? '/dashboard' : '/'}
            className="flex items-center pr-4 shrink-0"
          >
            <Logo size="md" />
          </Link>

          {/* Center: Hanging Physical Bookmark Ribbon Tabs (Desktop) */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-stretch gap-1"
          >
            {mode === 'public'
              ? publicLinks.map((item) => {
                  const active = activePublicKey === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handlePublicClick(item.key, item.to)}
                      className={`relative flex items-center px-5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                        active
                          ? 'text-[#F4EEE5]'
                          : 'text-[#352A28]/75 hover:text-[#702C43]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="ledger-bookmark"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          style={{
                            clipPath:
                              'polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%)',
                          }}
                          className="absolute inset-x-0 top-0 -bottom-2.5 bg-[#702C43] shadow-md"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })
              : appLinks.map((item) => {
                  const active = isAppRouteActive(item.to);
                  return (
                    <Link
                      key={item.key}
                      to={item.to}
                      className={`relative flex items-center px-4 xl:px-5 text-xs font-semibold uppercase tracking-[0.13em] transition-colors ${
                        active
                          ? 'text-[#F4EEE5]'
                          : 'text-[#352A28]/75 hover:text-[#702C43]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="ledger-bookmark"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          style={{
                            clipPath:
                              'polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%)',
                          }}
                          className="absolute inset-x-0 top-0 -bottom-2.5 bg-[#702C43] shadow-md"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </Link>
                  );
                })}
          </nav>

          {/* Right: Chamfered Stamp Actions / Member Pass */}
          <div className="hidden lg:flex items-center gap-3">
            {mode === 'public' ? (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#352A28] hover:text-[#702C43] transition-colors"
                >
                  Login
                </Link>
                <button
                  onClick={() => navigate('/signup')}
                  style={{
                    clipPath:
                      'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)',
                  }}
                  className="flex items-center gap-1.5 px-5 py-2.5 bg-[#352A28] hover:bg-[#702C43] text-[#F4EEE5] text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer group"
                >
                  <span>Get Started</span>
                  <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                {/* Net Balance Tag */}
                <Link
                  to="/settlements"
                  className="hidden xl:flex items-center gap-2 px-3 py-1.5 border border-[#352A28]/20 bg-[#E6D5BE]/45 hover:border-[#702C43] transition-colors"
                >
                  <span className="text-[10px] uppercase tracking-wider text-[#352A28]/60 font-semibold">
                    Net
                  </span>
                  <span
                    className={`font-ledger text-xs font-semibold ${
                      netBalance > 0.5
                        ? 'text-[#702C43]'
                        : netBalance < -0.5
                        ? 'text-[#B8755A]'
                        : 'text-[#352A28]'
                    }`}
                  >
                    {Math.abs(netBalance) < 1
                      ? 'Settled'
                      : formatCurrency(netBalance, true)}
                  </span>
                </Link>

                {/* Chamfered Add Expense */}
                <button
                  onClick={() => navigate('/expenses/new')}
                  style={{
                    clipPath:
                      'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#702C43] hover:bg-[#5B2235] text-[#F4EEE5] text-xs font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Expense</span>
                </button>

                {/* Notifications Bell Popover */}
                <div className="relative" ref={notifRef}>
                  <button
                    onClick={() => setNotifOpen((o) => !o)}
                    className="relative p-2 border border-[#352A28]/20 bg-[#F4EEE5] hover:border-[#702C43] transition-colors cursor-pointer"
                    aria-label="Notifications"
                  >
                    <Bell className="w-4 h-4 text-[#352A28]" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[#702C43] text-[#F4EEE5] font-ledger text-[10px] font-semibold flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {notifOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.16 }}
                        className="absolute right-0 mt-2.5 w-80 bg-[#F4EEE5] border border-[#352A28]/25 shadow-[6px_6px_0px_0px_#702C43] z-50"
                      >
                        <div className="px-4 py-3 border-b border-[#352A28]/12 bg-[#E6D5BE]/35 flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[#352A28]">
                            Notifications ({unreadCount})
                          </span>
                          <div className="flex items-center gap-2">
                            {unreadCount > 0 && (
                              <button
                                onClick={() => markAllNotificationsRead()}
                                className="text-[11px] text-[#702C43] hover:underline inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCheck className="w-3 h-3" />
                                <span>Mark read</span>
                              </button>
                            )}
                            {notificationsList.length > 0 && (
                              <button
                                onClick={() => clearNotifications()}
                                className="text-[11px] text-[#352A28]/60 hover:text-[#702C43] cursor-pointer"
                                title="Clear all"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="max-h-80 overflow-y-auto divide-y divide-[#352A28]/10">
                          {notificationsList.length === 0 ? (
                            <p className="p-6 text-center text-xs text-[#352A28]/60">
                              You are all caught up.
                            </p>
                          ) : (
                            notificationsList.map((n) => (
                              <button
                                key={n.id}
                                onClick={() => {
                                  if (!n.isRead) markNotificationRead(n.id);
                                  if (n.squadId) navigate(`/squads/${n.squadId}`);
                                  setNotifOpen(false);
                                }}
                                className={`w-full text-left px-4 py-3 hover:bg-[#E6D5BE]/35 transition-colors cursor-pointer ${
                                  !n.isRead ? 'bg-[#E6D5BE]/20' : ''
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-semibold text-[#352A28]">
                                    {n.title}
                                  </p>
                                  {!n.isRead && (
                                    <span className="w-2 h-2 rounded-full bg-[#702C43] shrink-0 mt-1" />
                                  )}
                                </div>
                                <p className="text-[11px] text-[#352A28]/70 mt-0.5 leading-relaxed">
                                  {n.message}
                                </p>
                                <p className="text-[10px] text-[#352A28]/50 mt-1">
                                  {formatRelativeTime(n.createdAt)}
                                </p>
                              </button>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Profile Dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setDropdownOpen((o) => !o)}
                    className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 border border-[#352A28]/20 bg-[#F4EEE5] hover:border-[#702C43] transition-colors cursor-pointer"
                    aria-expanded={dropdownOpen}
                    aria-haspopup="true"
                  >
                    <Avatar
                      name={user?.name || 'User'}
                      initials={user?.initials || 'HM'}
                      src={user?.avatarUrl}
                      size="xs"
                    />
                    <span className="text-xs font-semibold text-[#352A28] max-w-[84px] truncate">
                      {user?.name.split(' ')[0] || 'Account'}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#352A28]/70 transition-transform ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {dropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.16 }}
                        className="absolute right-0 mt-2.5 w-60 bg-[#F4EEE5] border border-[#352A28]/25 shadow-[6px_6px_0px_0px_#702C43] py-1.5 z-50"
                      >
                        <div className="px-4 py-2.5 border-b border-[#352A28]/12 bg-[#E6D5BE]/35">
                          <p className="text-xs font-semibold text-[#352A28] truncate">
                            {user?.name}
                          </p>
                          <p className="text-[11px] text-[#352A28]/65 truncate">
                            {user?.email}
                          </p>
                        </div>

                        <Link
                          to="/analytics"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#352A28] hover:bg-[#E6D5BE]/50 transition-colors"
                        >
                          <BarChart3 className="w-4 h-4 text-[#702C43]" />
                          <span>Spending Analytics</span>
                        </Link>

                        <Link
                          to="/settings"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#352A28] hover:bg-[#E6D5BE]/50 transition-colors"
                        >
                          <Settings className="w-4 h-4 text-[#702C43]" />
                          <span>Account Settings</span>
                        </Link>

                        <div className="border-t border-[#352A28]/12 my-1" />

                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#702C43] hover:bg-[#702C43]/10 transition-colors cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Logout</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Trigger */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden my-auto p-2 border border-[#352A28]/20 text-[#352A28] hover:border-[#702C43] transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden overflow-y-auto max-h-[calc(100vh-4.5rem)] bg-[#F4EEE5] border-b border-[#352A28]/20"
          >
            <div className="p-4 space-y-1.5">
              {mode === 'public' ? (
                <>
                  {publicLinks.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handlePublicClick(item.key, item.to)}
                      className={`w-full text-left px-3 py-2.5 text-xs font-semibold uppercase tracking-widest ${
                        activePublicKey === item.key
                          ? 'bg-[#702C43] text-[#F4EEE5]'
                          : 'text-[#352A28] hover:bg-[#E6D5BE]/50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                  <div className="pt-3 border-t border-[#352A28]/12 grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      className="text-center py-2.5 border border-[#352A28]/25 text-xs font-semibold uppercase tracking-wider text-[#352A28]"
                    >
                      Login
                    </Link>
                    <Link
                      to="/signup"
                      className="text-center py-2.5 bg-[#702C43] text-[#F4EEE5] text-xs font-semibold uppercase tracking-wider"
                    >
                      Get Started
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  {appLinks.map((item) => {
                    const active = isAppRouteActive(item.to);
                    return (
                      <Link
                        key={item.key}
                        to={item.to}
                        className={`block px-3 py-2.5 text-xs font-semibold uppercase tracking-widest ${
                          active
                            ? 'bg-[#702C43] text-[#F4EEE5]'
                            : 'text-[#352A28] hover:bg-[#E6D5BE]/50'
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                  <Link
                    to="/analytics"
                    className={`block px-3 py-2.5 text-xs font-semibold uppercase tracking-widest ${
                      location.pathname === '/analytics'
                        ? 'bg-[#702C43] text-[#F4EEE5]'
                        : 'text-[#352A28] hover:bg-[#E6D5BE]/50'
                    }`}
                  >
                    Analytics
                  </Link>
                  <Link
                    to="/settings"
                    className={`block px-3 py-2.5 text-xs font-semibold uppercase tracking-widest ${
                      location.pathname === '/settings'
                        ? 'bg-[#702C43] text-[#F4EEE5]'
                        : 'text-[#352A28] hover:bg-[#E6D5BE]/50'
                    }`}
                  >
                    Account Settings
                  </Link>
                  <div className="pt-3 border-t border-[#352A28]/12 flex flex-col gap-2">
                    <button
                      onClick={() => navigate('/expenses/new')}
                      className="w-full py-2.5 bg-[#702C43] text-[#F4EEE5] text-xs font-semibold uppercase tracking-wider"
                    >
                      + Add Expense
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full py-2 text-xs font-semibold uppercase tracking-wider text-[#702C43]"
                    >
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
