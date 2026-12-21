import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { ComparisonModal } from './components/ComparisonModal';
import {
  ClerkProfileSync,
  isClerkEnabled,
  type SavedLocusUserData,
} from './components/ClerkAuthControls';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar, type StudentNavTab } from './components/Navbar';
import { PartnerPortal } from './components/PartnerPortal';
import { PropertyBookingModal } from './components/PropertyBookingModal';
import { Step1Profile } from './components/Step1Profile';
import { Step2College } from './components/Step2College';
import { Step2WorkerLocation } from './components/Step2WorkerLocation';
import { Step3Discovery } from './components/Step3Discovery';
import { COLLEGES, SEED_PROPERTIES } from './data/locusData';
import type {
  BookingRequest,
  FilterPreferences,
  PartnerUser,
  PGProperty,
  StudentProfile,
  UserLocation,
} from './types/locus';
import { computeBudgetMaxRent, createDefaultFilters } from './utils/housingLogic';
import { resetScrollToTop } from './utils/scrollToTop';
import { runThemeWaveTransition } from './utils/themeWave';

const INITIAL_PROFILE: StudentProfile = {
  fullName: '',
  email: '',
  phone: '',
  role: 'Student',
  course: '',
  languages: ['English'],
  lifestyles: [],
  gender: 'Male',
  lookingFor: ['PG', 'Hostel'],
  bothOrAny: true,
  expectedMoveIn: '2026-12-01',
  targetBudget: '₹9,000 – ₹15,000/mo',
};

function readInitialMode(): { portal: 'student' | 'partner'; tab: StudentNavTab } {
  const hash = window.location.hash;
  const path = window.location.pathname;
  if (hash.startsWith('#/partner') || path.startsWith('/partner')) {
    return { portal: 'partner', tab: 'step1' };
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    return { portal: 'student', tab: 'discover' };
  }
  try {
    const isSignedInSession = localStorage.getItem('locus_clerk_was_signed_in') === '1';
    if (!isSignedInSession) {
      return { portal: 'student', tab: 'step1' };
    }
    const setupDone = localStorage.getItem('locus_setup_completed') === '1';
    const savedTab = localStorage.getItem('locus_active_tab') as StudentNavTab | null;
    if (setupDone && savedTab !== 'bookings') {
      return { portal: 'student', tab: 'discover' };
    }
    if (savedTab && ['step1', 'step2', 'discover', 'bookings'].includes(savedTab)) {
      return { portal: 'student', tab: savedTab };
    }
  } catch {
    // ignore storage read error
  }
  return { portal: 'student', tab: 'step1' };
}

export default function App() {
  const initialRoute = readInitialMode();
  const [portalMode, setPortalMode] = useState<'student' | 'partner'>(initialRoute.portal);
  const [activeTab, setActiveTab] = useState<StudentNavTab>(initialRoute.tab);

  const [studentProfile, setStudentProfile] = useState<StudentProfile>(() => {
    try {
      const saved = localStorage.getItem('locus_student_profile');
      return saved ? { ...INITIAL_PROFILE, ...JSON.parse(saved) } : INITIAL_PROFILE;
    } catch {
      return INITIAL_PROFILE;
    }
  });

  const [selectedCollegeId, setSelectedCollegeId] = useState<string>(() => {
    try {
      return localStorage.getItem('locus_selected_college') || 'msrit';
    } catch {
      return 'msrit';
    }
  });

  const [userLocation, setUserLocation] = useState<UserLocation | null>(() => {
    try {
      const raw = localStorage.getItem('locus_user_location');
      return raw ? (JSON.parse(raw) as UserLocation) : null;
    } catch {
      return null;
    }
  });

  const [setupCompleted, setSetupCompleted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('locus_setup_completed') === '1';
    } catch {
      return false;
    }
  });

  const [profileSaved, setProfileSaved] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem('locus_profile_saved') === '1' ||
        localStorage.getItem('locus_setup_completed') === '1'
      );
    } catch {
      return false;
    }
  });

  const [preferences, setPreferences] = useState<FilterPreferences>(() =>
    createDefaultFilters(computeBudgetMaxRent(INITIAL_PROFILE.targetBudget)),
  );

  const [properties, setProperties] = useState<PGProperty[]>(SEED_PROPERTIES);
  const [propertiesLoading, setPropertiesLoading] = useState(true);
  const [bookings, setBookings] = useState<BookingRequest[]>([]);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('locus_saved_ids');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [bookingProperty, setBookingProperty] = useState<PGProperty | null>(null);

  // Theme state (defaults to light mode; restores saved dark/light preference for signed-in users)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const signedIn = localStorage.getItem('locus_clerk_was_signed_in') === '1';
      if (signedIn && localStorage.getItem('locus_theme') === 'dark') {
        return 'dark';
      }
      return 'light';
    } catch {
      return 'light';
    }
  });

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem('locus_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = (event?: React.MouseEvent<HTMLElement>) => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    runThemeWaveTransition(
      nextTheme,
      () => {
        document.documentElement.classList.toggle('dark', nextTheme === 'dark');
        document.documentElement.style.colorScheme = nextTheme;
        setTheme(nextTheme);
      },
      event,
    );
  };

  // Partner Auth State
  const [partnerToken, setPartnerToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('locus_partner_token');
    } catch {
      return null;
    }
  });
  const [partnerUser, setPartnerUser] = useState<PartnerUser | null>(() => {
    try {
      const raw = localStorage.getItem('locus_partner_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Persist student progress
  useEffect(() => {
    try {
      localStorage.setItem('locus_student_profile', JSON.stringify(studentProfile));
    } catch {
      // ignore
    }
  }, [studentProfile]);

  useEffect(() => {
    try {
      localStorage.setItem('locus_selected_college', selectedCollegeId);
    } catch {
      // ignore
    }
  }, [selectedCollegeId]);

  useEffect(() => {
    try {
      if (userLocation) {
        localStorage.setItem('locus_user_location', JSON.stringify(userLocation));
      }
    } catch {
      // ignore
    }
  }, [userLocation]);

  useEffect(() => {
    try {
      localStorage.setItem('locus_active_tab', activeTab);
      if (activeTab === 'discover') {
        setSetupCompleted(true);
        localStorage.setItem('locus_setup_completed', '1');
      }
    } catch {
      // ignore
    }
  }, [activeTab]);

  const handleHydrateSavedState = useCallback((data: SavedLocusUserData) => {
    const mergedProfile = { ...INITIAL_PROFILE, ...data.profile };
    setStudentProfile(mergedProfile);
    if (data.selectedCollegeId) {
      setSelectedCollegeId(data.selectedCollegeId);
    }
    if (data.userLocation !== undefined) {
      setUserLocation(data.userLocation);
    }
    setPreferences((prev) => ({
      ...prev,
      maxRent: computeBudgetMaxRent(mergedProfile.targetBudget),
    }));
    if (data.setupCompleted) {
      setSetupCompleted(true);
      setProfileSaved(true);
      try {
        localStorage.setItem('locus_setup_completed', '1');
        localStorage.setItem('locus_profile_saved', '1');
      } catch {
        // ignore
      }
    } else if (mergedProfile.fullName.trim()) {
      setProfileSaved(true);
      try {
        localStorage.setItem('locus_profile_saved', '1');
      } catch {
        // ignore
      }
    }
    if (Array.isArray(data.bookings)) {
      setBookings((prev) => {
        const byId = new Map<string, BookingRequest>();
        for (const b of data.bookings ?? []) byId.set(b.id, b);
        for (const b of prev) {
          if (!byId.has(b.id)) byId.set(b.id, b);
        }
        return Array.from(byId.values());
      });
    }
    if (Array.isArray(data.savedIds)) {
      setSavedIds(data.savedIds);
    }
    if (data.theme === 'dark' || data.theme === 'light') {
      setTheme(data.theme);
    }
  }, []);

  const handleSyncIdentity = useCallback((name: string, email: string) => {
    setStudentProfile((prev) => {
      const nextName = prev.fullName.trim() ? prev.fullName : name;
      const nextEmail = prev.email.trim() ? prev.email : email;
      if (nextName === prev.fullName && nextEmail === prev.email) {
        return prev;
      }
      return { ...prev, fullName: nextName, email: nextEmail };
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('locus_saved_ids', JSON.stringify(savedIds));
    } catch {
      // ignore
    }
  }, [savedIds]);

  // Sync hash/history navigation for Partner Portal and reset scroll
  useEffect(() => {
    const onRouteChange = () => {
      if (window.location.hash.startsWith('#/partner') || window.location.pathname.startsWith('/partner')) {
        setPortalMode('partner');
      } else {
        setPortalMode('student');
      }
      resetScrollToTop();
    };
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  // Reset scroll to top instantly whenever the active portal mode or view tab changes
  useLayoutEffect(() => {
    resetScrollToTop();
  }, [portalMode, activeTab]);

  // Load initial properties, bookings, and verify stored partner token
  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [propRes, bookRes] = await Promise.all([
          fetch('/api/properties'),
          fetch('/api/bookings'),
        ]);
        if (propRes.ok && active) {
          const data = await propRes.json();
          if (Array.isArray(data.properties)) {
            setProperties(data.properties);
          }
        }
        if (bookRes.ok && active) {
          const data = await bookRes.json();
          if (Array.isArray(data.bookings) && data.bookings.length > 0) {
            setBookings((prev) => {
              const seen = new Set(prev.map((b) => b.id));
              const merged = [...prev];
              for (const b of data.bookings as BookingRequest[]) {
                if (!seen.has(b.id)) {
                  merged.push(b);
                }
              }
              return merged;
            });
          }
        }
      } catch {
        // fallback to seed properties already set
      } finally {
        if (active) setPropertiesLoading(false);
      }

      if (partnerToken && !partnerToken.startsWith('local:') && active) {
        try {
          const meRes = await fetch('/api/partner/me', {
            headers: { Authorization: `Bearer ${partnerToken}` },
          });
          const contentType = meRes.headers.get('content-type') || '';
          if (meRes.ok && contentType.includes('application/json')) {
            const meData = await meRes.json();
            if (active) {
              setPartnerUser(meData.partner);
              localStorage.setItem('locus_partner_user', JSON.stringify(meData.partner));
            }
          } else if (meRes.status === 401) {
            localStorage.removeItem('locus_partner_token');
            localStorage.removeItem('locus_partner_user');
            if (active) {
              setPartnerToken(null);
              setPartnerUser(null);
            }
          }
        } catch {
          // ignore network errors
        }
      }
    }
    loadInitial();
    // Handle shareable deep links (?pg=<id> or ?compare=id1,id2)
    try {
      const params = new URLSearchParams(window.location.search);
      const pgId = params.get('pg');
      const compareParam = params.get('compare');
      if (pgId) {
        const match = SEED_PROPERTIES.find((p) => p.id === pgId);
        if (match && active) {
          setProfileSaved(true);
          setActiveTab('discover');
          setBookingProperty(match);
        }
      } else if (compareParam) {
        const ids = compareParam
          .split(',')
          .map((x) => x.trim())
          .filter((id) => SEED_PROPERTIES.some((p) => p.id === id))
          .slice(0, 3);
        if (ids.length > 0 && active) {
          setProfileSaved(true);
          setActiveTab('discover');
          setCompareIds(ids);
          setCompareModalOpen(true);
        }
      }
    } catch {
      // ignore deep link error
    }
    return () => {
      active = false;
    };
  }, [partnerToken]);

  const selectedCollege =
    COLLEGES.find((c) => c.id === selectedCollegeId) ?? COLLEGES[0];

  const comparedProperties = properties.filter((p) => compareIds.includes(p.id));

  const openPartnerPortal = () => {
    try {
      localStorage.removeItem('locus_partner_token');
      localStorage.removeItem('locus_partner_user');
    } catch {
      // ignore
    }
    setPartnerToken(null);
    setPartnerUser(null);
    window.location.hash = '#/partner';
    setPortalMode('partner');
    resetScrollToTop();
  };

  const exitPartnerPortal = () => {
    window.location.hash = '#/';
    setPortalMode('student');
    resetScrollToTop();
  };

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleCancelBooking = async (bookingId: string) => {
    const res = await fetch(`/api/bookings/${bookingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    if (res.ok) {
      const data = await res.json();
      setBookings((prev) =>
        prev.map((b) => (b.id === data.booking.id ? data.booking : b)),
      );
    }
  };

  const handleSignOutReset = useCallback(() => {
    setStudentProfile(INITIAL_PROFILE);
    setSelectedCollegeId('msrit');
    setUserLocation(null);
    setSetupCompleted(false);
    setProfileSaved(false);
    setBookings([]);
    setSavedIds([]);
    setCompareIds([]);
    setPreferences(createDefaultFilters(computeBudgetMaxRent(INITIAL_PROFILE.targetBudget)));
    setTheme('light');
    setActiveTab('step1');
    try {
      localStorage.removeItem('locus_student_profile');
      localStorage.removeItem('locus_selected_college');
      localStorage.removeItem('locus_user_location');
      localStorage.removeItem('locus_setup_completed');
      localStorage.removeItem('locus_profile_saved');
      localStorage.removeItem('locus_saved_ids');
      localStorage.setItem('locus_theme', 'light');
      localStorage.setItem('locus_active_tab', 'step1');
    } catch {
      // ignore
    }
  }, []);

  const handleNavigate = useCallback(
    (tab: StudentNavTab) => {
      if (!profileSaved && tab !== 'step1') {
        setActiveTab('step1');
        return;
      }
      setActiveTab(tab);
    },
    [profileSaved],
  );

  if (portalMode === 'partner') {
    return (
      <PartnerPortal
        partner={partnerUser}
        token={partnerToken}
        properties={properties}
        bookings={bookings}
        theme={theme}
        onToggleTheme={toggleTheme}
        onAuthenticated={(token, user) => {
          localStorage.setItem('locus_partner_token', token);
          localStorage.setItem('locus_partner_user', JSON.stringify(user));
          setPartnerToken(token);
          setPartnerUser(user);
        }}
        onLogout={() => {
          localStorage.removeItem('locus_partner_token');
          localStorage.removeItem('locus_partner_user');
          setPartnerToken(null);
          setPartnerUser(null);
        }}
        onExitPortal={exitPartnerPortal}
        onPropertyUpdated={(updated) => {
          setProperties((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p)),
          );
        }}
        onPropertyCreated={(created) => {
          setProperties((prev) => [created, ...prev]);
        }}
        onBookingUpdated={(updated) => {
          setBookings((prev) =>
            prev.map((b) => (b.id === updated.id ? updated : b)),
          );
        }}
      />
    );
  }

  return (
    <div className="locus-dot-bg min-h-screen bg-[#F8F9FC] text-slate-900 dark:bg-black dark:text-slate-100">
      {isClerkEnabled && (
        <ClerkProfileSync
          studentProfile={studentProfile}
          selectedCollegeId={selectedCollegeId}
          userLocation={userLocation}
          setupCompleted={setupCompleted}
          bookings={bookings}
          savedIds={savedIds}
          theme={theme}
          onHydrateSavedState={handleHydrateSavedState}
          onSyncIdentity={handleSyncIdentity}
          onSignOutReset={handleSignOutReset}
          onNavigate={setActiveTab}
        />
      )}
      <Navbar
        activeTab={activeTab}
        onNavigate={handleNavigate}
        onOpenPartnerPortal={openPartnerPortal}
        selectedCollegeCode={selectedCollege.code}
        role={studentProfile.role}
        locationLabel={userLocation?.label}
        bookingsCount={bookings.filter((b) => b.status !== 'cancelled').length}
        compareCount={compareIds.length}
        onOpenCompare={() => setCompareModalOpen(true)}
        theme={theme}
        onToggleTheme={toggleTheme}
        profileSaved={profileSaved}
      />

      <main className="pb-20">
        <AnimatePresence mode="wait">
          <motion.div
            key={!profileSaved ? 'step1' : activeTab === 'discover' && studentProfile.role === 'Worker' && !userLocation ? 'step2' : activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
        {(activeTab === 'step1' || !profileSaved) && (
          <Step1Profile
            profile={studentProfile}
            onChange={setStudentProfile}
            onContinue={() => {
              setProfileSaved(true);
              try {
                localStorage.setItem('locus_profile_saved', '1');
              } catch {
                // ignore
              }
              setPreferences((prev) => ({
                ...prev,
                maxRent: computeBudgetMaxRent(studentProfile.targetBudget),
              }));
              setActiveTab('step2');
            }}
          />
        )}

        {profileSaved &&
          (activeTab === 'step2' ||
            (activeTab === 'discover' && studentProfile.role === 'Worker' && !userLocation)) &&
          (studentProfile.role === 'Worker' ? (
            <Step2WorkerLocation
              userLocation={userLocation}
              onSelectLocation={(loc) => {
                setUserLocation(loc);
                setPreferences((prev) => ({
                  ...prev,
                  gateId: 'all',
                  sortBy: 'nearest',
                }));
              }}
              onBack={() => setActiveTab('step1')}
              onContinue={() => setActiveTab('discover')}
            />
          ) : (
            <Step2College
              selectedCollegeId={selectedCollegeId}
              onSelectCollege={(id) => {
                setSelectedCollegeId(id);
                setPreferences((prev) => ({ ...prev, gateId: 'all' }));
              }}
              onBack={() => setActiveTab('step1')}
              onContinue={() => setActiveTab('discover')}
            />
          ))}

        {profileSaved &&
          activeTab === 'discover' &&
          !(studentProfile.role === 'Worker' && !userLocation) && (
            <Step3Discovery
              college={selectedCollege}
              studentProfile={studentProfile}
              userLocation={userLocation}
              properties={properties}
            loading={propertiesLoading}
            preferences={preferences}
            onChangePreferences={setPreferences}
            onResetPreferences={() => setPreferences(createDefaultFilters(25000))}
            onChangeCollege={() => setActiveTab('step2')}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            compareIds={compareIds}
            onToggleCompare={handleToggleCompare}
            onOpenCompareModal={() => setCompareModalOpen(true)}
            onOpenBookingModal={(pg) => setBookingProperty(pg)}
          />
        )}

        {profileSaved && activeTab === 'bookings' && (
          <MyBookingsView
            bookings={bookings}
            onCancelBooking={handleCancelBooking}
            onExplorePGs={() => setActiveTab('discover')}
          />
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      <ComparisonModal
        isOpen={compareModalOpen}
        onClose={() => setCompareModalOpen(false)}
        properties={comparedProperties}
        onRemoveProperty={(id) =>
          setCompareIds((prev) => prev.filter((x) => x !== id))
        }
        onBookProperty={(pg) => {
          setCompareModalOpen(false);
          setBookingProperty(pg);
        }}
      />

      <PropertyBookingModal
        key={bookingProperty?.id || 'closed'}
        property={bookingProperty}
        studentProfile={studentProfile}
        onClose={() => setBookingProperty(null)}
        onBookingCreated={(booking, updatedProp) => {
          setBookings((prev) => [booking, ...prev]);
          if (updatedProp) {
            setProperties((prev) =>
              prev.map((p) => (p.id === updatedProp.id ? updatedProp : p)),
            );
          }
        }}
        onViewBookings={() => setActiveTab('bookings')}
      />
    </div>
  );
}
