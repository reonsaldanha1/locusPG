import {
  BedDouble,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Languages,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { PropertyReviewsPanel } from './PropertyReviewsPanel';
import {
  AMENITY_LABELS,
  FOOD_POLICY_LABELS,
  VERIFICATION_TIER_LABELS,
} from '../data/locusData';
import type {
  BookingKind,
  BookingRequest,
  PGProperty,
  SharingType,
  StudentProfile,
} from '../types/locus';
import {
  computeBookingEstimate,
  computeProfileMatch,
  formatINR,
  generateRoomsForProperty,
} from '../utils/housingLogic';
import { ResidentBreakdownPanel } from './ResidentBreakdownPanel';
import { MagneticButton } from './MagneticButton';

interface PropertyBookingModalProps {
  property: PGProperty | null;
  studentProfile: StudentProfile;
  onClose: () => void;
  onBookingCreated: (booking: BookingRequest, updatedProperty?: PGProperty) => void;
  onViewBookings: () => void;
}

const VISIT_SLOTS = [
  'Tomorrow, 11:00 AM',
  'Tomorrow, 4:00 PM',
  'This Weekend, 10:30 AM',
  'This Weekend, 3:00 PM',
];

export function PropertyBookingModal({
  property,
  studentProfile,
  onClose,
  onBookingCreated,
  onViewBookings,
}: PropertyBookingModalProps) {
  const [selectedSharing, setSelectedSharing] = useState<SharingType>(
    property?.roomOptions[0]?.sharing ?? '2-Sharing',
  );
  const [bookingKind, setBookingKind] = useState<BookingKind>('reserve_bed');
  const [studentName, setStudentName] = useState(studentProfile.fullName || '');
  const [studentEmail, setStudentEmail] = useState(studentProfile.email || '');
  const [studentPhone, setStudentPhone] = useState(
    (studentProfile.phone || '').replace(/\D/g, '').slice(0, 10),
  );
  const [moveInDate, setMoveInDate] = useState(
    studentProfile.expectedMoveIn || '2026-12-01',
  );
  const [visitSlot, setVisitSlot] = useState(VISIT_SLOTS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRequest | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [galleryIndex, setGalleryIndex] = useState<number>(0);
  const [includeElectricity, setIncludeElectricity] = useState(true);
  const [includeLaundry, setIncludeLaundry] = useState(false);
  const [includeMaintenance, setIncludeMaintenance] = useState(false);
  const [showResidentBreakdown, setShowResidentBreakdown] = useState(false);

  const profileMatch = useMemo(
    () => (property ? computeProfileMatch(property, studentProfile) : null),
    [property, studentProfile],
  );

  const allRooms = useMemo(
    () => (property ? generateRoomsForProperty(property, studentProfile) : []),
    [property, studentProfile],
  );

  if (!property) return null;

  const activeSharing = property.roomOptions.some((r) => r.sharing === selectedSharing)
    ? selectedSharing
    : property.roomOptions[0]?.sharing ?? '2-Sharing';

  const roomsForOccupancy = allRooms.filter((r) => r.sharing === activeSharing);
  const selectedRoom =
    roomsForOccupancy.find((r) => r.id === selectedRoomId) ??
    roomsForOccupancy[0] ??
    allRooms[0];

  const estimate = computeBookingEstimate(property, activeSharing);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!studentName.trim() || studentName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!studentEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (studentPhone.length !== 10) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!moveInDate) {
      setError('Please select a move-in date.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyId: property.id,
          studentName: studentName.trim(),
          studentEmail: studentEmail.trim(),
          studentPhone: studentPhone.trim(),
          sharing: activeSharing,
          roomNumber: selectedRoom?.roomNumber,
          moveInDate,
          visitSlot: bookingKind === 'schedule_visit' ? visitSlot : undefined,
          kind: bookingKind,
        }),
      });
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        if (!response.ok) {
          setError(data.error || 'Could not complete your booking request.');
          return;
        }
        setConfirmedBooking(data.booking);
        onBookingCreated(data.booking, data.property);
        return;
      }
      throw new Error('Non-JSON response from bookings endpoint');
    } catch {
      // Local fallback for static deployment / offline mode
      const roomOpt =
        property.roomOptions.find((r) => r.sharing === activeSharing) || property.roomOptions[0];
      const localBooking: BookingRequest = {
        id: `bk-${Date.now().toString(36)}`,
        propertyId: property.id,
        propertyName: property.name,
        collegeId: property.collegeId,
        collegeCode: property.collegeId.toUpperCase(),
        studentName: studentName.trim(),
        studentEmail: studentEmail.trim(),
        studentPhone: studentPhone.trim(),
        sharing: activeSharing,
        roomNumber: selectedRoom?.roomNumber,
        monthlyRent: roomOpt ? roomOpt.monthlyRent : property.startingRent,
        deposit: roomOpt ? roomOpt.deposit : property.deposit,
        moveInDate,
        visitSlot: bookingKind === 'schedule_visit' ? visitSlot : undefined,
        kind: bookingKind,
        status: bookingKind === 'schedule_visit' ? 'visit_scheduled' : 'confirmed',
        createdAt: new Date().toISOString(),
      };
      const updatedProp = {
        ...property,
        bedsAvailable:
          bookingKind === 'reserve_bed' && property.bedsAvailable > 0
            ? property.bedsAvailable - 1
            : property.bedsAvailable,
      };
      setConfirmedBooking(localBooking);
      onBookingCreated(localBooking, updatedProp);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-5 backdrop-blur-[2px] dark:bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:border dark:border-white/15 dark:bg-[#0a0a0f]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-white/10">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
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
                <span>{VERIFICATION_TIER_LABELS[property.verificationTier]}</span>
              </span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-600 dark:text-slate-400 tabular-nums">Audit {property.auditScore}/100</span>
              {profileMatch && (
                <>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowResidentBreakdown((prev) => !prev)}
                    aria-expanded={showResidentBreakdown}
                    className="inline-flex items-center gap-1 rounded-full border border-[#36338B]/20 bg-[#36338B]/8 px-2 py-0.5 text-[11px] font-semibold text-[#36338B] hover:bg-[#36338B]/15 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-300 transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {profileMatch.badgeLabel}
                    {showResidentBreakdown ? (
                      <ChevronUp className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                    )}
                  </button>
                  {profileMatch.languageBadgeLabel && (
                    <button
                      type="button"
                      onClick={() => setShowResidentBreakdown((prev) => !prev)}
                      aria-expanded={showResidentBreakdown}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-700/20 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300 transition-colors cursor-pointer"
                    >
                      <Languages className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {profileMatch.languageBadgeLabel}
                    </button>
                  )}
                </>
              )}
            </div>
            <h2 id="booking-modal-title" className="truncate text-lg font-bold text-slate-900 dark:text-white">
              {property.name}
            </h2>
            {showResidentBreakdown && <ResidentBreakdownPanel residents={property.residents} />}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close property details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {confirmedBooking ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 text-center dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <CheckCircle2
                className="mx-auto h-12 w-12 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
              <h3 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
                {confirmedBooking.kind === 'reserve_bed'
                  ? 'Bed Reservation Confirmed'
                  : 'Campus Visit Scheduled'}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                Booking Reference{' '}
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {confirmedBooking.id.toUpperCase()}
                </span>
              </p>

              <div className="mt-5 space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 text-left text-xs dark:border-white/15 dark:bg-[#12121a]">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Property</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {confirmedBooking.propertyName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Room &amp; Occupancy</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {confirmedBooking.roomNumber ? `${confirmedBooking.roomNumber} · ` : ''}
                    {confirmedBooking.sharing}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Monthly Rent</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatINR(confirmedBooking.monthlyRent)}/mo
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Brokerage Fee</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">₹0 (Zero Brokerage)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    {confirmedBooking.kind === 'reserve_bed' ? 'Move-In Date' : 'Visit Slot'}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {confirmedBooking.kind === 'reserve_bed'
                      ? confirmedBooking.moveInDate
                      : confirmedBooking.visitSlot}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewBookings();
                  }}
                  className="h-11 rounded-xl bg-[#36338B] px-5 text-sm font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
                >
                  View My Bookings
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
                >
                  Back to Map
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Property Info */}
              <div className="space-y-4 lg:col-span-6">
                {/* Photo Gallery Carousel */}
                {(() => {
                  const gallery = [
                    { label: 'Main View', src: property.imageUrl },
                    { label: 'Room Interior', src: '/images/pg_twin_room_1794843949178.jpg' },
                    { label: 'Study & Common', src: '/images/pg_study_lounge_1794844028191.jpg' },
                    { label: 'Dining / Mess', src: '/images/pg_dining_mess_1794844061013.jpg' },
                  ];
                  const activeSlide = gallery[galleryIndex % gallery.length];
                  return (
                    <div className="space-y-2">
                      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-white/5">
                        <img
                          src={activeSlide.src}
                          alt={`${property.name} — ${activeSlide.label}`}
                          referrerPolicy="no-referrer"
                          className="aspect-[4/3] w-full object-cover"
                        />
                        <span className="absolute bottom-2 left-2 rounded-md bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                          {activeSlide.label} ({galleryIndex + 1}/{gallery.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setGalleryIndex((i) => (i - 1 + gallery.length) % gallery.length)}
                          aria-label="Previous photo"
                          className="absolute left-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 cursor-pointer"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setGalleryIndex((i) => (i + 1) % gallery.length)}
                          aria-label="Next photo"
                          className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 cursor-pointer"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {gallery.map((slide, idx) => (
                          <button
                            key={slide.label}
                            type="button"
                            onClick={() => setGalleryIndex(idx)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                              galleryIndex === idx
                                ? 'border-[#36338B] bg-[#36338B] text-white dark:border-indigo-500 dark:bg-indigo-600'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-300'
                            }`}
                          >
                            {slide.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* One-Tap Contact & Walking Directions */}
                <div className="flex flex-wrap gap-2">
                  <a
                    href="tel:+919845000000"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-200"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#36338B] dark:text-indigo-400" aria-hidden="true" />
                    Call Warden
                  </a>
                  <a
                    href={`https://wa.me/919845000000?text=${encodeURIComponent(
                      `Hi! I'm interested in ${property.name} (${property.neighborhood}) on LOCUS.`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    WhatsApp
                  </a>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                      `${property.name}, ${property.address || property.neighborhood}, Bengaluru`,
                    )}&travelmode=walking`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-200"
                  >
                    <Navigation className="h-3.5 w-3.5 text-[#36338B] dark:text-indigo-400" aria-hidden="true" />
                    Directions
                  </a>
                </div>

                <div>
                  <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <MapPin className="h-3.5 w-3.5 text-[#36338B] dark:text-indigo-400" aria-hidden="true" />
                    {property.address} · {property.distanceMeters}m from {property.gateLabel}
                  </p>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Curfew &amp; Access:</span>{' '}
                    {property.curfewPolicy}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <Utensils className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span>
                      {property.foodPolicy.map((f) => FOOD_POLICY_LABELS[f]).join(' · ')}
                    </span>
                  </p>
                </div>

                {/* Hidden Cost / True First-Month Calculator */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-[#12121a]">
                  <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-800 uppercase dark:text-slate-200">
                    <Calculator className="h-3.5 w-3.5 text-[#36338B] dark:text-indigo-400" aria-hidden="true" />
                    True First-Month Cost Estimate
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 dark:border-white/10 dark:bg-black dark:text-slate-300">
                      <input type="checkbox" checked={includeElectricity} onChange={(e) => setIncludeElectricity(e.target.checked)} className="accent-[#36338B]" />
                      Electricity (~₹600)
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 dark:border-white/10 dark:bg-black dark:text-slate-300">
                      <input type="checkbox" checked={includeLaundry} onChange={(e) => setIncludeLaundry(e.target.checked)} className="accent-[#36338B]" />
                      Laundry (~₹400)
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 dark:border-white/10 dark:bg-black dark:text-slate-300">
                      <input type="checkbox" checked={includeMaintenance} onChange={(e) => setIncludeMaintenance(e.target.checked)} className="accent-[#36338B]" />
                      Maintenance (~₹300)
                    </label>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-2 text-xs dark:border-white/10">
                    <span className="text-slate-600 dark:text-slate-400">
                      Est. Total Move-In (incl. deposit)
                    </span>
                    <span className="font-mono font-bold text-[#36338B] dark:text-indigo-300 tabular-nums">
                      {formatINR(
                        estimate.totalMoveInDue +
                          (includeElectricity ? 600 : 0) +
                          (includeLaundry ? 400 : 0) +
                          (includeMaintenance ? 300 : 0),
                      )}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                    Highlights
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {property.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5 text-[#36338B] dark:text-indigo-400" aria-hidden="true" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                    Included Amenities
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {property.amenities.map((a) => AMENITY_LABELS[a]).join(' · ')}
                  </p>
                </div>

                <PropertyReviewsPanel
                  propertyId={property.id}
                  defaultAuthor={studentProfile.fullName}
                  defaultCourse={studentProfile.course}
                />
              </div>

              {/* Right Booking Configurator */}
              <form onSubmit={handleSubmit} noValidate className="space-y-4 lg:col-span-6">
                <div>
                  <span className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                    1. Select Room Occupancy
                  </span>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {property.roomOptions.map((opt) => {
                      const active = activeSharing === opt.sharing;
                      return (
                        <button
                          key={opt.sharing}
                          type="button"
                          onClick={() => {
                            setSelectedSharing(opt.sharing);
                            const matchingRoom = allRooms.find((r) => r.sharing === opt.sharing);
                            if (matchingRoom) setSelectedRoomId(matchingRoom.id);
                          }}
                          aria-pressed={active}
                          className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-[#36338B] bg-[#36338B]/[0.06] ring-1 ring-[#36338B] dark:border-indigo-400 dark:bg-indigo-500/15 dark:ring-indigo-400'
                              : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:hover:bg-white/5'
                          }`}
                        >
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{opt.sharing}</p>
                          <p className="mt-0.5 font-mono text-sm font-bold text-[#36338B] dark:text-indigo-300 tabular-nums">
                            {formatINR(opt.monthlyRent)}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {opt.bedsLeft} {opt.bedsLeft === 1 ? 'bed' : 'beds'} left
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Select Specific Room (Profile Matched) */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                      2. Select Room (Profile Matched)
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {roomsForOccupancy.length} available
                    </span>
                  </div>
                  <div className="mt-2 space-y-2">
                    {roomsForOccupancy.map((room) => {
                      const isRoomSelected = selectedRoom?.id === room.id;
                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => setSelectedRoomId(room.id)}
                          aria-pressed={isRoomSelected}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                            isRoomSelected
                              ? 'border-[#36338B] bg-[#36338B]/[0.06] ring-1 ring-[#36338B] dark:border-indigo-400 dark:bg-indigo-500/15 dark:ring-indigo-400'
                              : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                                <BedDouble className="h-3.5 w-3.5 text-[#36338B] dark:text-indigo-400" aria-hidden="true" />
                                {room.roomNumber} · {room.floorLabel}
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#36338B]/20 bg-[#36338B]/8 px-2 py-0.5 text-[10px] font-semibold text-[#36338B] dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-300">
                                <Sparkles className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                {room.matchLabel}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                              {room.occupantsSummary} · {room.bedsLeft}{' '}
                              {room.bedsLeft === 1 ? 'bed' : 'beds'} left
                            </p>
                          </div>
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                            {formatINR(room.monthlyRent)}/mo
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                    3. Booking Mode
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-black dark:border dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setBookingKind('reserve_bed')}
                      className={`h-10 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        bookingKind === 'reserve_bed'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-indigo-600 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      Reserve Bed Instantly
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookingKind('schedule_visit')}
                      className={`h-10 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        bookingKind === 'schedule_visit'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-indigo-600 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      Schedule Visit First
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bk-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Student Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="bk-name"
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="Full name"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#36338B] focus:outline-none dark:border-white/15 dark:bg-[#12121a] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
                    />
                  </div>
                  <div>
                    <label htmlFor="bk-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Mobile Number <span className="text-rose-600">*</span>
                    </label>
                    <div className="mt-1 flex h-10 w-full items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-[#36338B] dark:border-white/15 dark:bg-[#12121a] dark:focus-within:border-indigo-400">
                      <span className="flex h-full items-center border-r border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-600 select-none dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                        +91
                      </span>
                      <input
                        id="bk-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        pattern="[0-9]{10}"
                        value={studentPhone}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                          setStudentPhone(digitsOnly);
                        }}
                        placeholder="9845000000"
                        className="h-full w-full bg-transparent px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-500 tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bk-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Email <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="bk-email"
                      type="email"
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      placeholder="student@college.edu"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#36338B] focus:outline-none dark:border-white/15 dark:bg-[#12121a] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
                    />
                  </div>

                  {bookingKind === 'reserve_bed' ? (
                    <div>
                      <label htmlFor="bk-date" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Move-In Date <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="bk-date"
                        type="date"
                        value={moveInDate}
                        onChange={(e) => setMoveInDate(e.target.value)}
                        className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#36338B] focus:outline-none dark:border-white/15 dark:bg-[#12121a] dark:text-white dark:focus:border-indigo-400"
                      />
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="bk-slot" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Preferred Visit Slot
                      </label>
                      <select
                        id="bk-slot"
                        value={visitSlot}
                        onChange={(e) => setVisitSlot(e.target.value)}
                        className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#36338B] focus:outline-none dark:border-white/15 dark:bg-[#12121a] dark:text-white dark:focus:border-indigo-400"
                      >
                        {VISIT_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Transparent Pricing Summary */}
                <div className="rounded-xl border border-slate-200 bg-[#F8F9FC] p-4 text-xs dark:border-white/10 dark:bg-[#12121a]">
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>
                      Monthly Rent ({selectedRoom ? `${selectedRoom.roomNumber} · ` : ''}
                      {activeSharing})
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatINR(estimate.monthlyRent)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Refundable Security Deposit</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatINR(estimate.deposit)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                    <span>LOCUS Brokerage Fee</span>
                    <span className="tabular-nums">
                      ₹0 (Saved {formatINR(estimate.brokerageSaved)})
                    </span>
                  </div>
                  <div className="mt-2.5 flex justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-slate-900 dark:border-white/10 dark:text-white">
                    <span>Total Due at Move-In</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(estimate.totalMoveInDue)}
                    </span>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-xs font-semibold text-rose-600">
                    {error}
                  </p>
                )}

                <MagneticButton
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#36338B] px-5 text-sm font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'Submitting...'
                      : bookingKind === 'reserve_bed'
                        ? `Confirm Bed Reservation · ${formatINR(estimate.monthlyRent)}/mo`
                        : 'Schedule Free Campus Visit'}
                  </span>
                </MagneticButton>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
