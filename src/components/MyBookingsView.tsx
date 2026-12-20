import {
  Bell,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Compass,
  FileText,
  Square,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { BookingRequest } from '../types/locus';
import { formatINR } from '../utils/housingLogic';
import {
  isNotificationSupported,
  requestNotificationPermission,
  showLocalNotification,
} from '../utils/notifications';

interface MyBookingsViewProps {
  bookings: BookingRequest[];
  onCancelBooking: (bookingId: string) => void;
  onExplorePGs: () => void;
}

const CHECKLIST_ITEMS = [
  { id: 'id_proof', label: 'Aadhaar / College ID proof (2 copies)' },
  { id: 'passport_photos', label: '2 passport-size photographs' },
  { id: 'deposit_receipt', label: 'Digital deposit & rent receipt saved' },
  { id: 'bedding', label: 'Personal bedsheet, pillow cover & lock' },
  { id: 'room_inspection', label: 'Inspect Wi-Fi speed, taps & charging points on move-in' },
];

function openPrintableReceipt(bk: BookingRequest) {
  const win = window.open('', '_blank', 'width=640,height=720');
  if (!win) return;
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>LOCUS Booking Receipt — ${bk.id.toUpperCase()}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 40px; }
    .card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 28px; max-width: 520px; margin: 0 auto; }
    .brand { font-size: 20px; font-weight: 800; color: #36338B; }
    .sub { font-size: 12px; color: #64748b; margin-top: 2px; }
    .row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
    .row strong { color: #0f172a; }
    .total { font-size: 15px; font-weight: 700; color: #36338B; border-bottom: none; padding-top: 14px; }
    .badge { display: inline-block; background: #ecfdf5; color: #047857; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .btn { margin-top: 24px; background: #36338B; color: #fff; border: none; padding: 10px 18px; border-radius: 8px; cursor: pointer; font-weight: 600; }
    @media print { .btn { display: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:18px;">
      <div>
        <div class="brand">LOCUS Student Housing</div>
        <div class="sub">Zero-Brokerage Booking Receipt</div>
      </div>
      <span class="badge">${bk.status.replace('_', ' ').toUpperCase()}</span>
    </div>
    <div class="row"><span>Booking ID</span><strong>${bk.id.toUpperCase()}</strong></div>
    <div class="row"><span>Property</span><strong>${bk.propertyName}</strong></div>
    <div class="row"><span>Resident Name</span><strong>${bk.studentName}</strong></div>
    <div class="row"><span>Email</span><strong>${bk.studentEmail}</strong></div>
    <div class="row"><span>Phone</span><strong>${bk.studentPhone}</strong></div>
    <div class="row"><span>Campus Hub</span><strong>${bk.collegeCode}</strong></div>
    <div class="row"><span>Room &amp; Sharing</span><strong>${bk.roomNumber ? `${bk.roomNumber} · ` : ''}${bk.sharing}</strong></div>
    <div class="row"><span>${bk.kind === 'reserve_bed' ? 'Move-In Date' : 'Visit Slot'}</span><strong>${bk.kind === 'reserve_bed' ? bk.moveInDate : bk.visitSlot || 'Upcoming'}</strong></div>
    <div class="row"><span>Monthly Rent</span><strong>${formatINR(bk.monthlyRent)}/mo</strong></div>
    <div class="row"><span>Brokerage Fee</span><strong style="color:#047857;">₹0 (Zero Brokerage)</strong></div>
    <div class="row total"><span>Refundable Deposit</span><span>${formatINR(bk.deposit)}</span></div>
    <button class="btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
</body>
</html>`;
  win.document.write(html);
  win.document.close();
}

export function MyBookingsView({
  bookings,
  onCancelBooking,
  onExplorePGs,
}: MyBookingsViewProps) {
  const [checkedItems, setCheckedItems] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('locus_movein_checklist');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    isNotificationSupported() ? Notification.permission : 'unsupported',
  );

  const toggleCheck = (id: string) => {
    const next = checkedItems.includes(id)
      ? checkedItems.filter((x) => x !== id)
      : [...checkedItems, id];
    setCheckedItems(next);
    try {
      localStorage.setItem('locus_movein_checklist', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleEnableNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifStatus(res);
    if (res === 'granted') {
      showLocalNotification(
        'LOCUS Alerts Enabled',
        'You will receive booking reminders and bed availability alerts.',
      );
    }
  };

  return (
    <section className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Bookings &amp; Scheduled Visits
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track your direct zero-brokerage bed reservations and campus tour appointments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {notifStatus !== 'unsupported' && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                notifStatus === 'granted'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-200'
              }`}
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {notifStatus === 'granted' ? 'Alerts Enabled' : 'Enable Visit Alerts'}
            </button>
          )}
          <button
            type="button"
            onClick={onExplorePGs}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#36338B] px-5 text-xs font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            Browse Campus Map
          </button>
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-white/10 dark:bg-[#0a0a0f]">
          <Calendar className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Explore verified PGs on the interactive campus map and reserve a bed or schedule a tour.
          </p>
          <button
            type="button"
            onClick={onExplorePGs}
            className="mt-5 inline-flex h-11 items-center rounded-xl bg-[#36338B] px-5 text-sm font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
          >
            Find Student Housing
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {bookings.map((bk) => {
            const isCancelled = bk.status === 'cancelled';
            return (
              <article
                key={bk.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0a0a0f] sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-500 dark:text-slate-400">
                      {bk.id.toUpperCase()}
                    </span>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-semibold text-[#36338B] dark:text-indigo-400">{bk.collegeCode}</span>
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    {bk.status === 'confirmed' && (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Confirmed Reservation
                      </span>
                    )}
                    {bk.status === 'visit_scheduled' && (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        Visit Scheduled ({bk.visitSlot || 'Upcoming'})
                      </span>
                    )}
                    {isCancelled && (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancelled
                      </span>
                    )}
                  </div>

                  <h2 className="text-base font-bold text-slate-900 dark:text-white">{bk.propertyName}</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Resident: <span className="font-medium text-slate-800 dark:text-slate-200">{bk.studentName}</span> ·{' '}
                    {bk.roomNumber ? `${bk.roomNumber} · ` : ''}
                    {bk.sharing} · Move-In {bk.moveInDate}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatINR(bk.monthlyRent)}/mo
                    </p>
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">₹0 Brokerage</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openPrintableReceipt(bk)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-200 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    Receipt PDF
                  </button>

                  {!isCancelled && (
                    <button
                      type="button"
                      onClick={() => onCancelBooking(bk.id)}
                      className="h-10 rounded-lg border border-slate-200 px-3.5 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-white/15 dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Interactive Move-In Checklist */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0a0a0f]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Move-In Checklist
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Keep these ready before moving into your PG or hostel.
            </p>
          </div>
          <span className="rounded-full bg-[#36338B]/10 px-2.5 py-1 text-xs font-bold text-[#36338B] dark:bg-indigo-500/20 dark:text-indigo-300 tabular-nums">
            {checkedItems.length}/{CHECKLIST_ITEMS.length} Done
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CHECKLIST_ITEMS.map((item) => {
            const done = checkedItems.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleCheck(item.id)}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                  done
                    ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800 line-through dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-[#12121a] dark:text-slate-300'
                }`}
              >
                {done ? (
                  <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Square className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
