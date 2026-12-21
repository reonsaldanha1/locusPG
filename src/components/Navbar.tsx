import { motion, useScroll, useSpring } from 'motion/react';
import { Building2, Compass, Lock, Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { OccupantRole } from '../types/locus';
import { ClerkNavbarAuth } from './ClerkAuthControls';
import { MagneticButton } from './MagneticButton';

export type StudentNavTab = 'step1' | 'step2' | 'discover' | 'bookings';

interface NavbarProps {
  activeTab: StudentNavTab;
  onNavigate: (tab: StudentNavTab) => void;
  onOpenPartnerPortal: () => void;
  selectedCollegeCode?: string;
  role?: OccupantRole;
  locationLabel?: string;
  bookingsCount: number;
  compareCount: number;
  onOpenCompare: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: (event?: React.MouseEvent<HTMLElement>) => void;
  profileSaved?: boolean;
}

export function Navbar({
  activeTab,
  onNavigate,
  onOpenPartnerPortal,
  selectedCollegeCode,
  role = 'Student',
  locationLabel,
  bookingsCount,
  theme,
  onToggleTheme,
  profileSaved = true,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 34,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: { id: StudentNavTab; label: string }[] = [
    { id: 'step1', label: 'Profile' },
    { id: 'step2', label: role === 'Worker' ? 'Your Location' : 'Select College' },
    {
      id: 'discover',
      label:
        role === 'Worker'
          ? locationLabel
            ? 'PGs · Near You'
            : 'Find PGs'
          : selectedCollegeCode
            ? `PGs · ${selectedCollegeCode}`
            : 'Find PGs',
    },
    {
      id: 'bookings',
      label: bookingsCount > 0 ? `Bookings (${bookingsCount})` : 'My Bookings',
    },
  ];

  const handleSelect = (tab: StudentNavTab) => {
    if (!profileSaved && tab !== 'step1') return;
    onNavigate(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-all duration-200 ${
        isScrolled
          ? 'border-slate-200 bg-white/90 shadow-sm dark:border-white/15 dark:bg-black/85'
          : 'border-slate-200/80 bg-white/95 dark:border-white/10 dark:bg-black/95'
      }`}
    >
      {/* Top 2px violet scroll progress indicator */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress, transformOrigin: '0% 50%' }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#36338B] via-violet-500 to-indigo-400"
      />
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('step1')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36338B] dark:focus-visible:ring-indigo-400 rounded-md px-1 py-1 cursor-pointer"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#36338B] text-white dark:bg-indigo-600">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-[#181548] dark:text-white">LOCUS</span>
        </button>

        {/* Zone 2: Concise single-line nav links (Desktop) */}
        <nav
          aria-label="Primary student navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const isLocked = !profileSaved && item.id !== 'step1';
            return (
              <button
                key={item.id}
                type="button"
                disabled={isLocked}
                onClick={() => handleSelect(item.id)}
                title={isLocked ? 'Complete and save your profile first' : undefined}
                className={`relative inline-flex items-center gap-1.5 py-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36338B] dark:focus-visible:ring-indigo-400 rounded-sm ${
                  isLocked
                    ? 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
                    : isActive
                      ? 'text-[#36338B] dark:text-indigo-400 font-semibold cursor-pointer'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer'
                }`}
              >
                <span>{item.label}</span>
                {isLocked && <Lock className="h-3 w-3 opacity-70" aria-hidden="true" />}
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-[#36338B] dark:bg-indigo-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Google Auth + Partner Portal + Mobile Menu Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <ClerkNavbarAuth />
          <MagneticButton
            type="button"
            onClick={(e) => onToggleTheme(e)}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to AMOLED dark mode'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#36338B]/40 hover:text-[#36338B] dark:border-white/15 dark:bg-[#0a0a0f] dark:text-amber-300 dark:hover:border-indigo-400/50 dark:hover:bg-white/5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36338B] dark:focus-visible:ring-indigo-400"
          >
            <motion.span
              key={theme}
              initial={{ rotate: -65, scale: 0.65, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className="inline-flex items-center justify-center"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </motion.span>
          </MagneticButton>

          <MagneticButton
            type="button"
            onClick={onOpenPartnerPortal}
            className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#181548] hover:border-[#36338B]/40 hover:bg-[#36338B]/5 dark:border-white/15 dark:bg-[#0a0a0f] dark:text-slate-100 dark:hover:border-indigo-400/50 dark:hover:bg-indigo-500/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36338B] dark:focus-visible:ring-indigo-400"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#36338B] dark:text-indigo-400" aria-hidden="true" />
            Partner Portal
          </MagneticButton>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/5 md:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36338B]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-[#0a0a0f] md:hidden">
          <nav aria-label="Mobile student navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              const isLocked = !profileSaved && item.id !== 'step1';
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handleSelect(item.id)}
                  className={`flex h-11 items-center justify-between rounded-lg px-3 text-sm font-medium transition-colors ${
                    isLocked
                      ? 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
                      : isActive
                        ? 'bg-[#36338B]/10 text-[#36338B] dark:bg-indigo-500/15 dark:text-indigo-300 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5'
                  }`}
                >
                  <span>{item.label}</span>
                  {isLocked ? (
                    <Lock className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                  ) : (
                    <Compass className="h-4 w-4 opacity-50" aria-hidden="true" />
                  )}
                </button>
              );
            })}
            <div className="my-2 border-t border-slate-100 dark:border-white/10" />
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenPartnerPortal();
              }}
              className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[#181548] px-4 text-sm font-semibold text-white dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Open Partner Portal
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
