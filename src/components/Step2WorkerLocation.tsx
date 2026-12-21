import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
} from 'lucide-react';
import { useState } from 'react';
import { BENGALURU_WORKER_HUBS } from '../data/locusData';
import type { UserLocation } from '../types/locus';
import { MagneticButton } from './MagneticButton';

interface Step2WorkerLocationProps {
  userLocation: UserLocation | null;
  onSelectLocation: (location: UserLocation) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function Step2WorkerLocation({
  userLocation,
  onSelectLocation,
  onBack,
  onContinue,
}: Step2WorkerLocationProps) {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const handleRequestGeolocation = () => {
    setGeoError('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Browser location is not supported on this device. Choose an area below instead.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onSelectLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Your Current Location',
          source: 'geolocation',
        });
        onContinue();
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            'Location permission was denied. Allow location access in your browser or pick your work area below.',
          );
        } else {
          setGeoError(
            'Could not detect your GPS location right now. Please select your work area below.',
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  return (
    <section className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-4 flex items-center justify-start">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-xs hover:border-[#36338B]/40 hover:text-[#36338B] dark:border-white/15 dark:bg-[#12121a] dark:text-slate-200 dark:hover:border-indigo-400 dark:hover:text-indigo-300 transition-colors cursor-pointer"
        >
          <span>Back to Profile Setup</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0a0a0f] sm:p-8">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#36338B] uppercase dark:text-indigo-400">
            <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
            Working Professional Mode
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl text-balance">
            Share your location to find nearest PGs
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Allow location access so we can rank verified PGs and managed studios closest to your
            current location or workplace.
          </p>
        </div>

        {/* Primary Geolocation Card */}
        <div className="mt-6 rounded-2xl border border-[#36338B]/20 bg-[#36338B]/[0.04] p-5 dark:border-indigo-400/25 dark:bg-indigo-500/10 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#36338B] text-white dark:bg-indigo-600">
                <LocateFixed className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Use Current GPS Location
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {userLocation?.source === 'geolocation'
                    ? `Location active (${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)})`
                    : 'One-click browser location access to sort all verified stays by real distance.'}
                </p>
              </div>
            </div>

            <MagneticButton
              type="button"
              onClick={handleRequestGeolocation}
              disabled={locating}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#36338B] px-5 text-sm font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {locating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Detecting Location...</span>
                </>
              ) : (
                <>
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  <span>Allow Location Access</span>
                </>
              )}
            </MagneticButton>
          </div>

          {geoError && (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
            >
              {geoError}
            </p>
          )}
        </div>

        {/* Quick Area Fallback / Manual Selection */}
        <div className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Or choose a Bengaluru work hub
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Useful if you are relocating soon or prefer not to share GPS access
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {BENGALURU_WORKER_HUBS.map((hub) => {
              const isSelected =
                userLocation?.source === 'preset' && userLocation.label === hub.label;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => {
                    onSelectLocation({
                      lat: hub.lat,
                      lng: hub.lng,
                      label: hub.label,
                      source: 'preset',
                    });
                  }}
                  aria-pressed={isSelected}
                  className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#36338B] bg-[#36338B]/[0.05] ring-1 ring-[#36338B] dark:border-indigo-400 dark:bg-indigo-500/15 dark:ring-indigo-400'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-[#12121a] dark:hover:border-white/25 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#36338B] dark:text-indigo-400" aria-hidden="true" />
                      <span className="truncate">{hub.label}</span>
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hub.area}</p>
                  </div>
                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0 text-[#36338B] dark:text-indigo-300" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Continue Action */}
        <div className="mt-8 flex flex-col gap-4 rounded-xl border border-slate-200 bg-[#F8F9FC] p-4 dark:border-white/10 dark:bg-[#12121a] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Selected Location</p>
            <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
              {userLocation ? userLocation.label : 'No location selected yet'}
            </p>
          </div>
          <MagneticButton
            type="button"
            disabled={!userLocation}
            onClick={onContinue}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#36338B] px-6 text-sm font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <span>Show Nearest PGs</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
