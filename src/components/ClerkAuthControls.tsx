import { Show, SignInButton, UserButton, useUser } from '@clerk/react';
import { CheckCircle2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { BookingRequest, StudentProfile, UserLocation } from '../types/locus';
import type { StudentNavTab } from './Navbar';
import { MagneticButton } from './MagneticButton';

export const CLERK_PUBLISHABLE_KEY = (
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined
)?.trim();

export const isClerkEnabled = Boolean(CLERK_PUBLISHABLE_KEY);

export interface SavedLocusUserData {
  profile: StudentProfile;
  selectedCollegeId: string;
  userLocation: UserLocation | null;
  setupCompleted: boolean;
  bookings?: BookingRequest[];
  savedIds?: string[];
  theme?: 'dark' | 'light';
  updatedAt: number;
}

function readLocalUserState(userId: string): SavedLocusUserData | null {
  try {
    const raw = localStorage.getItem(`locus_user_state_${userId}`);
    return raw ? (JSON.parse(raw) as SavedLocusUserData) : null;
  } catch {
    return null;
  }
}

function writeLocalUserState(userId: string, data: SavedLocusUserData) {
  try {
    localStorage.setItem(`locus_user_state_${userId}`, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

function GoogleGlyph() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

interface ClerkProfileSyncProps {
  studentProfile: StudentProfile;
  selectedCollegeId: string;
  userLocation: UserLocation | null;
  setupCompleted: boolean;
  bookings: BookingRequest[];
  savedIds: string[];
  theme: 'dark' | 'light';
  onHydrateSavedState: (data: SavedLocusUserData) => void;
  onSyncIdentity: (name: string, email: string) => void;
  onSignOutReset: () => void;
  onNavigate: (tab: StudentNavTab) => void;
}

/**
 * 1. On Google sign-in, restores saved profile + selected college/location from Clerk
 *    unsafeMetadata (or per-user localStorage) and jumps directly to PGs if setup was completed.
 * 2. Persists any updates to profile, college, location, and setupCompleted back to Clerk
 *    so returning users skip Profile & College on any device.
 */
export function ClerkProfileSync({
  studentProfile,
  selectedCollegeId,
  userLocation,
  setupCompleted,
  bookings,
  savedIds,
  theme,
  onHydrateSavedState,
  onSyncIdentity,
  onSignOutReset,
  onNavigate,
}: ClerkProfileSyncProps) {
  const { isLoaded, isSignedIn, user } = useUser();
  const hydratedUserIdRef = useRef<string | null>(null);
  const wasSignedInRef = useRef<boolean>(false);
  const lastSavedSignatureRef = useRef<string>('');

  // Hydrate once per signed-in user session, and reset profile on sign-out
  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn || !user) {
      let hadSession = wasSignedInRef.current;
      try {
        if (localStorage.getItem('locus_clerk_was_signed_in') === '1') {
          hadSession = true;
          localStorage.removeItem('locus_clerk_was_signed_in');
        }
      } catch {
        // ignore
      }
      wasSignedInRef.current = false;
      hydratedUserIdRef.current = null;
      lastSavedSignatureRef.current = '';
      if (hadSession) {
        onSignOutReset();
      }
      return;
    }

    wasSignedInRef.current = true;
    try {
      localStorage.setItem('locus_clerk_was_signed_in', '1');
    } catch {
      // ignore
    }

    if (hydratedUserIdRef.current === user.id) return;
    hydratedUserIdRef.current = user.id;

    const remoteMeta = (user.unsafeMetadata?.locus ?? null) as SavedLocusUserData | null;
    const localMeta = readLocalUserState(user.id);

    // Pick whichever saved record is newer
    const saved =
      remoteMeta && localMeta
        ? (remoteMeta.updatedAt ?? 0) >= (localMeta.updatedAt ?? 0)
          ? remoteMeta
          : localMeta
        : remoteMeta || localMeta;

    if (saved && saved.profile) {
      lastSavedSignatureRef.current = JSON.stringify({
        profile: saved.profile,
        selectedCollegeId: saved.selectedCollegeId,
        userLocation: saved.userLocation,
        setupCompleted: saved.setupCompleted,
        bookings: saved.bookings ?? [],
        savedIds: saved.savedIds ?? [],
        theme: saved.theme ?? 'light',
      });
      onHydrateSavedState(saved);
      if (saved.setupCompleted) {
        onNavigate('discover');
      }
      return;
    }

    // First-time sign-in: auto-fill empty name & email from Google/Clerk
    const clerkName =
      user.fullName?.trim() ||
      [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
    const clerkEmail = user.primaryEmailAddress?.emailAddress?.trim() || '';
    if (clerkName || clerkEmail) {
      onSyncIdentity(clerkName, clerkEmail);
    }
  }, [isLoaded, isSignedIn, user, onHydrateSavedState, onSyncIdentity, onSignOutReset, onNavigate]);

  // Persist profile + college + setupCompleted to Clerk unsafeMetadata (debounced) & localStorage
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return;
    if (hydratedUserIdRef.current !== user.id) return;

    const coreSnapshot = {
      profile: studentProfile,
      selectedCollegeId,
      userLocation,
      setupCompleted,
      bookings: bookings.slice(0, 15),
      savedIds,
      theme,
    };
    const signature = JSON.stringify(coreSnapshot);
    if (signature === lastSavedSignatureRef.current) return;

    // Only persist once user has at least a name, completed setup, bookings, or explicit dark theme
    if (
      !studentProfile.fullName.trim() &&
      !setupCompleted &&
      bookings.length === 0 &&
      theme !== 'dark'
    ) {
      return;
    }

    const payload: SavedLocusUserData = {
      ...coreSnapshot,
      updatedAt: Date.now(),
    };
    writeLocalUserState(user.id, payload);

    const timer = window.setTimeout(() => {
      lastSavedSignatureRef.current = signature;
      user
        .update({
          unsafeMetadata: {
            ...(user.unsafeMetadata ?? {}),
            locus: payload,
          },
        })
        .catch(() => {
          // ignore transient network errors; localStorage already has the latest state
        });
    }, 700);

    return () => window.clearTimeout(timer);
  }, [
    isLoaded,
    isSignedIn,
    user,
    studentProfile,
    selectedCollegeId,
    userLocation,
    setupCompleted,
    bookings,
    savedIds,
    theme,
  ]);

  return null;
}

/**
 * Compact Google/Clerk Sign-In button or UserButton avatar for the top Navbar.
 */
export function ClerkNavbarAuth() {
  if (!isClerkEnabled) return null;

  return (
    <div className="flex items-center">
      <Show when="signed-out">
        <SignInButton mode="modal">
          <MagneticButton
            type="button"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:border-[#36338B]/40 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-100 dark:hover:border-indigo-400/50 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <GoogleGlyph />
            <span>Sign in</span>
          </MagneticButton>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <UserButton
          appearance={{
            elements: {
              avatarBox: 'h-9 w-9 ring-1 ring-slate-200 dark:ring-white/20',
            },
          }}
        />
      </Show>
    </div>
  );
}

/**
 * "Continue with Google" shortcut banner inside Step 1 Profile Setup.
 */
export function ClerkProfileQuickSignIn() {
  const { user } = useUser();

  if (!isClerkEnabled) return null;

  return (
    <div className="mt-4">
      <Show when="signed-out">
        <SignInButton mode="modal">
          <MagneticButton
            type="button"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 hover:border-[#36338B]/40 hover:bg-white dark:border-white/15 dark:bg-[#12121a] dark:text-slate-100 dark:hover:border-indigo-400/50 dark:hover:bg-[#161622] transition-colors cursor-pointer"
          >
            <GoogleGlyph />
            <span>Continue with Google · Auto-fill</span>
          </MagneticButton>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <span className="inline-flex items-center gap-2 font-medium truncate">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span className="truncate">
              Signed in with Google{user?.primaryEmailAddress?.emailAddress ? ` (${user.primaryEmailAddress.emailAddress})` : ''}
            </span>
          </span>
        </div>
      </Show>
    </div>
  );
}
