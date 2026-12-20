import {
  Bell,
  Bookmark,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Languages,
  MapPin,
  MessageCircle,
  Navigation,
  Scale,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { shareOrCopyLink, showLocalNotification } from '../utils/notifications';
import { AMENITY_LABELS, VERIFICATION_TIER_LABELS } from '../data/locusData';
import type { PGProperty, SharingType } from '../types/locus';
import {
  formatDistanceLabel,
  formatINR,
  getRentForSharing,
  type ProfileMatchResult,
} from '../utils/housingLogic';
import { ResidentBreakdownPanel } from './ResidentBreakdownPanel';
import { MagneticButton } from './MagneticButton';

interface PropertyCardProps {
  property: PGProperty;
  profileMatch?: ProfileMatchResult;
  distanceOverrideMeters?: number;
  distanceContextLabel?: string;
  isSelectedOnMap: boolean;
  isSaved: boolean;
  isCompared: boolean;
  compareDisabled: boolean;
  activeSharingFilter: SharingType | 'all';
  onSelectOnMap: () => void;
  onHoverChange?: (hovered: boolean) => void;
  onToggleSave: () => void;
  onToggleCompare: () => void;
  onOpenBooking: () => void;
}

export function PropertyCard({
  property,
  profileMatch,
  distanceOverrideMeters,
  distanceContextLabel,
  isSelectedOnMap,
  isSaved,
  isCompared,
  compareDisabled,
  activeSharingFilter,
  onSelectOnMap,
  onHoverChange,
  onToggleSave,
  onToggleCompare,
  onOpenBooking,
}: PropertyCardProps) {
  const [imgError, setImgError] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<'idle' | 'done'>('idle');
  const [alertEnabled, setAlertEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`locus_alert_${property.id}`) === '1';
    } catch {
      return false;
    }
  });
  const prefersReducedMotion = useReducedMotion();
  const displayedRent = getRentForSharing(property, activeSharingFilter);
  const mapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${property.name}, ${property.address || property.neighborhood}, Bengaluru`,
  )}&travelmode=walking`;
  const whatsappUrl = `https://wa.me/919845000000?text=${encodeURIComponent(
    `Hi! I found ${property.name} (${property.neighborhood}) on LOCUS at ${formatINR(displayedRent)}/mo. Is a bed available?`,
  )}`;

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?pg=${encodeURIComponent(property.id)}`;
    const result = await shareOrCopyLink(
      property.name,
      `Check out ${property.name} on LOCUS (${formatINR(displayedRent)}/mo, ${property.neighborhood})`,
      shareUrl,
    );
    if (result !== 'failed') {
      setShareFeedback('done');
      window.setTimeout(() => setShareFeedback('idle'), 1800);
    }
  };

  const handleToggleAlert = () => {
    const next = !alertEnabled;
    setAlertEnabled(next);
    try {
      if (next) {
        localStorage.setItem(`locus_alert_${property.id}`, '1');
        showLocalNotification(
          `Alert enabled for ${property.name}`,
          `We'll alert you on price drops or new bed openings.`,
        );
      } else {
        localStorage.removeItem(`locus_alert_${property.id}`);
      }
    } catch {
      // ignore
    }
  };

  return (
    <motion.article
      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 14 }}
      whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      data-testid={`pg-card-${property.id}`}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
      className={`overflow-hidden rounded-2xl border bg-white transition-all dark:bg-[#0a0a0f] ${
        isSelectedOnMap
          ? 'border-[#36338B] ring-2 ring-[#36338B]/20 shadow-sm dark:border-indigo-400 dark:ring-indigo-500/25'
          : 'border-slate-200/90 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20'
      }`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-12">
        {/* Property Image */}
        <div className="relative aspect-[4/3] sm:col-span-5 sm:aspect-auto sm:min-h-[210px] bg-slate-100 dark:bg-white/5">
          {!imgError ? (
            <img
              src={property.imageUrl}
              alt={`${property.name} interior`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-4 text-center text-slate-500 dark:from-[#0f0f17] dark:to-[#161622] dark:text-slate-400">
              <Building2 className="h-8 w-8 text-slate-400" aria-hidden="true" />
              <span className="mt-2 text-xs font-medium">{property.name}</span>
            </div>
          )}

          {/* Save Bookmark Button */}
          <button
            type="button"
            onClick={onToggleSave}
            aria-label={isSaved ? `Remove ${property.name} from saved` : `Save ${property.name}`}
            aria-pressed={isSaved}
            className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg border backdrop-blur-sm transition-colors cursor-pointer ${
              isSaved
                ? 'border-[#36338B] bg-[#36338B] text-white dark:border-indigo-500 dark:bg-indigo-600'
                : 'border-white/70 bg-white/90 text-slate-700 hover:bg-white dark:border-white/20 dark:bg-black/80 dark:text-slate-200 dark:hover:bg-black'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Property Details */}
        <div className="flex flex-col justify-between p-4 sm:col-span-7 sm:p-5">
          <div>
            {/* Unboxed Metadata Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1 ${
                  property.verificationTier === 'college_owned'
                    ? 'font-bold text-[#36338B] dark:text-indigo-400'
                    : property.verificationTier === 'college_verified'
                      ? 'font-bold text-emerald-800 dark:text-emerald-400'
                      : 'font-semibold text-slate-600 dark:text-slate-400'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {VERIFICATION_TIER_LABELS[property.verificationTier]}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {property.rating.toFixed(1)}
                <span className="font-normal text-slate-400 dark:text-slate-500">({property.reviewCount})</span>
              </span>
            </div>

            <div className="mt-1.5 flex items-start justify-between gap-3">
              <h3 className="text-base font-bold leading-snug text-slate-900 dark:text-white">
                <button
                  type="button"
                  onClick={onSelectOnMap}
                  className="text-left hover:text-[#36338B] dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  {property.name}
                </button>
              </h3>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                {typeof distanceOverrideMeters === 'number'
                  ? `${formatDistanceLabel(distanceOverrideMeters)} from ${distanceContextLabel || 'your location'}`
                  : `${property.distanceMeters}m from ${property.gateLabel}`}
              </span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
              <span>{property.genderPolicy}</span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
              <span
                className={
                  property.bedsAvailable <= 2
                    ? 'font-semibold text-amber-700 dark:text-amber-400'
                    : 'text-slate-600 dark:text-slate-400'
                }
              >
                {property.bedsAvailable} {property.bedsAvailable === 1 ? 'bed' : 'beds'} left
              </span>
            </div>

            {profileMatch && (
              <div className="mt-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowBreakdown((prev) => !prev)}
                    aria-expanded={showBreakdown}
                    data-testid={`profile-match-${property.id}`}
                    title="Click to inspect resident & language breakdown"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#36338B]/20 bg-[#36338B]/8 px-2.5 py-1 text-[11px] font-semibold text-[#36338B] hover:bg-[#36338B]/15 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25 transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{profileMatch.badgeLabel}</span>
                    {showBreakdown ? (
                      <ChevronUp className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                    )}
                  </button>
                  {profileMatch.languageBadgeLabel && (
                    <button
                      type="button"
                      onClick={() => setShowBreakdown((prev) => !prev)}
                      aria-expanded={showBreakdown}
                      data-testid={`language-match-${property.id}`}
                      title="Click to inspect spoken language breakdown"
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-700/20 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25 transition-colors cursor-pointer"
                    >
                      <Languages className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{profileMatch.languageBadgeLabel}</span>
                    </button>
                  )}
                </div>
                {showBreakdown && <ResidentBreakdownPanel residents={property.residents} />}
              </div>
            )}

            {/* Clean Typographic Amenities Line */}
            <p className="mt-2.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {property.amenities
                .slice(0, 4)
                .map((a) => AMENITY_LABELS[a])
                .join(' · ')}
            </p>

            {/* Quick Actions: Directions, WhatsApp, Share, Bed/Price Alert */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <a
                href={mapsDirectionsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:border-[#36338B]/40 hover:text-[#36338B] dark:border-white/15 dark:bg-[#12121a] dark:text-slate-300 dark:hover:border-indigo-400 dark:hover:text-indigo-300"
              >
                <Navigation className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Directions</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
              >
                <MessageCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:border-[#36338B]/40 hover:text-[#36338B] dark:border-white/15 dark:bg-[#12121a] dark:text-slate-300 cursor-pointer"
              >
                {shareFeedback === 'done' ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                    <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>Share</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleToggleAlert}
                aria-pressed={alertEnabled}
                title="Notify me on price drop or bed availability"
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  alertEnabled
                    ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-300'
                }`}
              >
                <Bell className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{alertEnabled ? 'Alert On' : 'Alert'}</span>
              </button>
            </div>
          </div>

          {/* Pricing & Actions Footer */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-white/10">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {activeSharingFilter === 'all' ? 'Starts at' : activeSharingFilter}
              </p>
              <p className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {formatINR(displayedRent)}
                <span className="font-sans text-xs font-normal text-slate-500 dark:text-slate-400">/mo</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <MagneticButton
                type="button"
                onClick={onToggleCompare}
                disabled={compareDisabled && !isCompared}
                aria-pressed={isCompared}
                aria-label={isCompared ? `Remove ${property.name} from compare` : `Compare ${property.name}`}
                className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap ${
                  isCompared
                    ? 'border-[#36338B] bg-[#36338B]/10 text-[#36338B] dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-200 dark:hover:bg-white/10'
                }`}
              >
                {isCompared ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isCompared ? 'Compared' : 'Compare'}</span>
              </MagneticButton>

              <MagneticButton
                type="button"
                onClick={onOpenBooking}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#36338B] px-4 text-xs font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                View &amp; Book
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
