import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  GraduationCap,
  Languages,
  Lock,
  Moon,
  Radar,
  ShieldCheck,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { LANGUAGE_OPTIONS } from '../data/locusData';
import type {
  AccommodationInterest,
  BudgetTier,
  GenderOption,
  LifestyleTag,
  OccupantRole,
  StudentProfile,
} from '../types/locus';
import { validateStep1Profile } from '../utils/housingLogic';
import { resetScrollToTop } from '../utils/scrollToTop';
import { ClerkProfileQuickSignIn, isClerkEnabled } from './ClerkAuthControls';
import { MagneticButton } from './MagneticButton';

interface Step1ProfileProps {
  profile: StudentProfile;
  onChange: (next: StudentProfile) => void;
  onContinue: () => void;
}

const OCCUPANT_ROLES: { id: OccupantRole; label: string }[] = [
  { id: 'Student', label: 'Student' },
  { id: 'Worker', label: 'Worker' },
];
const COURSE_GROUPS: { group: string; courses: string[] }[] = [
  {
    group: 'Engineering & Technology',
    courses: [
      'B.E. / B.Tech — Computer Science & Engineering',
      'B.E. / B.Tech — CSE (AIML)',
      'B.E. / B.Tech — AIML (Artificial Intelligence & Machine Learning)',
      'B.E. / B.Tech — Information Science / IT',
      'B.E. / B.Tech — AI & Data Science',
      'B.E. / B.Tech — Electronics & Communication (ECE)',
      'B.E. / B.Tech — Electrical & Electronics (EEE)',
      'B.E. / B.Tech — Mechanical Engineering',
      'B.E. / B.Tech — Civil Engineering',
      'B.E. / B.Tech — Aerospace / Biotechnology / Chemical',
      'M.Tech / M.E.',
    ],
  },
  {
    group: 'Computer Applications & Science',
    courses: [
      'BCA (Bachelor of Computer Applications)',
      'MCA (Master of Computer Applications)',
      'B.Sc (Computer Science / IT / Data Science)',
      'B.Sc (Physics / Chemistry / Mathematics / Life Sciences)',
      'M.Sc',
    ],
  },
  {
    group: 'Management, Commerce & Finance',
    courses: [
      'BBA (Bachelor of Business Administration)',
      'MBA / PGDM',
      'B.Com (General / Honours / Accounting & Finance)',
      'M.Com',
      'CA / CS / CMA',
    ],
  },
  {
    group: 'Architecture, Design & Law',
    courses: [
      'B.Arch',
      'B.Des / M.Des',
      'BA LLB / BBA LLB / LLB',
      'LLM',
    ],
  },
  {
    group: 'Medical, Pharmacy & Health Sciences',
    courses: [
      'MBBS / BDS',
      'B.Pharm / M.Pharm / Pharm.D',
      'B.Sc Nursing / Physiotherapy (BPT) / Allied Health',
    ],
  },
  {
    group: 'Arts, Humanities, Research & Others',
    courses: [
      'B.A. / M.A.',
      'Ph.D. / Research Scholar',
      'Diploma / Polytechnic',
      'Coaching / Competitive Exams (UPSC, GATE, NEET, JEE)',
      'Other / Working Professional',
    ],
  },
];
const LIFESTYLE_OPTIONS: { id: LifestyleTag; label: string }[] = [
  { id: 'Early Bird', label: 'Early Bird' },
  { id: 'Night Owl', label: 'Night Owl' },
  { id: 'Quiet Study', label: 'Quiet Study' },
  { id: 'Social', label: 'Social & Collaborative' },
];
const GENDERS: GenderOption[] = ['Male', 'Female', 'Other'];
const ACCOMMODATION_OPTIONS: { id: AccommodationInterest; label: string }[] = [
  { id: 'PG', label: 'PG (Paying Guest)' },
  { id: 'Hostel', label: 'Hostel' },
  { id: 'Shared Flat', label: 'Shared Flat / Apartment' },
];
const BUDGET_TIERS: BudgetTier[] = [
  '₹6,000 – ₹9,000/mo',
  '₹9,000 – ₹15,000/mo',
  '₹15,000 – ₹22,000/mo',
  '₹22,000+/mo',
];

export function Step1Profile({ profile, onChange, onContinue }: Step1ProfileProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mobileStep, setMobileStep] = useState<0 | 1 | 2>(0);

  const toggleLookingFor = (item: AccommodationInterest) => {
    const exists = profile.lookingFor.includes(item);
    const nextList = exists
      ? profile.lookingFor.filter((x) => x !== item)
      : [...profile.lookingFor, item];
    onChange({
      ...profile,
      lookingFor: nextList,
      bothOrAny: false,
    });
    if (errors.lookingFor) {
      setErrors((prev) => ({ ...prev, lookingFor: '' }));
    }
  };

  const toggleLanguage = (lang: string) => {
    const current = profile.languages ?? [];
    const exists = current.includes(lang);
    const next = exists ? current.filter((l) => l !== lang) : [...current, lang];
    onChange({ ...profile, languages: next });
  };

  const toggleLifestyle = (tag: LifestyleTag) => {
    const current = profile.lifestyles ?? [];
    const exists = current.includes(tag);
    let next = exists ? current.filter((t) => t !== tag) : [...current, tag];
    if (!exists && tag === 'Early Bird') {
      next = next.filter((t) => t !== 'Night Owl');
    } else if (!exists && tag === 'Night Owl') {
      next = next.filter((t) => t !== 'Early Bird');
    }
    onChange({ ...profile, lifestyles: next });
  };

  const handleMobileNext = () => {
    const validationErrors = validateStep1Profile(profile);
    if (validationErrors.fullName) {
      setErrors((prev) => ({ ...prev, fullName: validationErrors.fullName }));
      return;
    }
    setErrors((prev) => ({ ...prev, fullName: '' }));
    setMobileStep(2);
    resetScrollToTop();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateStep1Profile(profile);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      if (validationErrors.fullName) {
        setMobileStep(1);
        resetScrollToTop();
      }
      return;
    }
    setErrors({});
    onContinue();
  };

  const handleFillSample = () => {
    setErrors({});
    onChange({
      fullName: 'Aarav Nair',
      email: 'aarav.nair@student.edu',
      phone: '9845011223',
      role: 'Student',
      course: 'B.E. / B.Tech — Computer Science & Engineering',
      languages: ['English', 'Kannada'],
      lifestyles: ['Early Bird', 'Quiet Study'],
      gender: 'Male',
      lookingFor: ['PG', 'Hostel'],
      bothOrAny: true,
      expectedMoveIn: '2026-12-01',
      targetBudget: '₹9,000 – ₹15,000/mo',
    });
  };

  return (
    <section className="mx-auto max-w-[1200px] px-3 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-10">
      <div className="mb-3 sm:mb-4 flex flex-wrap items-center justify-end gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>Personalized Match · Zero Brokerage</span>
      </div>

      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-white/10 dark:bg-[#0a0a0f] lg:grid-cols-12 lg:items-stretch">
        {/* Left Brand Showcase Panel (Full intro page on mobile step 0; always visible on md+) */}
        <div
          className={`relative overflow-hidden flex-col justify-between bg-gradient-to-br from-[#14113E] via-[#241F66] to-[#36338B] p-6 text-white sm:p-8 lg:col-span-5 lg:p-10 ${
            mobileStep === 0 ? 'flex' : 'hidden md:flex'
          }`}
        >
          {/* Ambient breathing gradient glow */}
          <motion.div
            aria-hidden="true"
            animate={{ opacity: [0.22, 0.42, 0.22], scale: [1, 1.12, 1] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-violet-400/40 blur-3xl"
          />
          <motion.div
            aria-hidden="true"
            animate={{ opacity: [0.16, 0.34, 0.16], scale: [1, 1.08, 1] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-indigo-400/35 blur-3xl"
          />
          <div className="relative z-10">
            <p className="text-xs font-semibold tracking-wider text-indigo-200 uppercase">
              Campus Living Made Effortless
            </p>
            <h1 className="mt-3 text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl lg:text-[2.1rem] text-balance">
              Your university journey starts with a safe sanctuary.
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-indigo-100/85">
              Skip the broker fee traps and shady listings. Connect directly to audited, high-speed
              furnished PGs and hostels within walking distance of Bengaluru campuses.
            </p>

            <div className="mt-6 space-y-3.5 sm:mt-7">
              <div className="rounded-xl border border-white/15 bg-white/8 p-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
                  <div>
                    <h2 className="text-sm font-semibold text-white">100% Verified Properties</h2>
                    <p className="mt-1 text-xs leading-relaxed text-indigo-100/80">
                      Every residence is physically audited for biometric security, Wi-Fi throughput,
                      and FSSAI dining hygiene.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-white/15 bg-white/8 p-4">
                <div className="flex items-start gap-3">
                  <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-indigo-200" aria-hidden="true" />
                  <div>
                    <h2 className="text-sm font-semibold text-white">Zero Brokerage Guarantee</h2>
                    <p className="mt-1 text-xs leading-relaxed text-indigo-100/80">
                      No hidden agent fees or surprise commissions. Direct digital lease with
                      transparent refundable deposits.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-white/15 bg-white/8 p-4">
                <div className="flex items-start gap-3">
                  <Radar className="mt-0.5 h-5 w-5 shrink-0 text-sky-200" aria-hidden="true" />
                  <div>
                    <h2 className="text-sm font-semibold text-white">Campus Gate Distance Radar</h2>
                    <p className="mt-1 text-xs leading-relaxed text-indigo-100/80">
                      Filter verified stays within 500m of Gate 1, Gate 2, or Metro corridors on an
                      interactive campus map.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 md:mt-8">
            <div className="md:hidden mb-4">
              <MagneticButton
                type="button"
                onClick={() => {
                  setMobileStep(1);
                  resetScrollToTop();
                }}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#181548] shadow-sm hover:bg-indigo-50 transition-colors cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </MagneticButton>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4 text-xs text-indigo-200/90 md:pt-5">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Encrypted Student Identity
              </span>
              <span>Zero Marketing Spam</span>
            </div>
          </div>
        </div>

        {/* Right Form Container (Hidden on mobile intro step 0; always visible on md+) */}
        <div
          className={`p-4 sm:p-8 lg:col-span-7 lg:p-10 ${
            mobileStep === 0 ? 'hidden md:block' : 'block'
          }`}
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <h2 className="bg-gradient-to-r from-[#1E1B5E] via-[#36338B] to-violet-700 bg-clip-text text-2xl sm:text-[1.85rem] font-extrabold leading-tight tracking-tight text-transparent dark:from-indigo-400 dark:via-violet-500 dark:to-purple-500">
                Tell us about yourself
              </h2>
              <MagneticButton
                type="button"
                onClick={handleFillSample}
                className="inline-flex min-h-10 items-center rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:border-[#36338B]/40 hover:text-[#36338B] dark:border-white/15 dark:text-slate-300 dark:hover:border-indigo-400 dark:hover:text-indigo-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Use sample student
              </MagneticButton>
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Help us tailor verified PG and hostel recommendations to your budget and move-in
              timeline.
            </p>
            {isClerkEnabled && <ClerkProfileQuickSignIn />}

            {/* Mobile 2-Step Progress Indicator */}
            <div className="mt-4 md:hidden">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                <span>
                  {mobileStep === 1 ? 'Part 1 of 2 · Basic Info' : 'Part 2 of 2 · Preferences'}
                </span>
                <span className="tabular-nums">{mobileStep === 1 ? '50%' : '100%'}</span>
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                <div className="h-1.5 rounded-full bg-[#36338B] dark:bg-indigo-500" />
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    mobileStep === 2
                      ? 'bg-[#36338B] dark:bg-indigo-500'
                      : 'bg-slate-200 dark:bg-white/10'
                  }`}
                />
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            {/* Part 1 (Mobile Page 1 / Always visible on Desktop) */}
            <div className={mobileStep === 1 ? 'space-y-5' : 'hidden md:block space-y-5'}>
              <div>
                <label htmlFor="student-full-name" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Full Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="student-full-name"
                  type="text"
                  value={profile.fullName}
                  onChange={(e) => {
                    onChange({ ...profile, fullName: e.target.value });
                    if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
                  }}
                  placeholder="e.g. Aarav Nair"
                  className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#36338B] focus:outline-none focus:ring-2 focus:ring-[#36338B]/20 dark:bg-[#12121a] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-400 ${
                    errors.fullName ? 'border-rose-500' : 'border-slate-200 dark:border-white/15'
                  }`}
                />
                {errors.fullName && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="student-email" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Email
                  </label>
                  <input
                    id="student-email"
                    type="email"
                    value={profile.email}
                    onChange={(e) => onChange({ ...profile, email: e.target.value })}
                    placeholder="name@college.edu"
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#36338B] focus:outline-none focus:ring-2 focus:ring-[#36338B]/20 dark:border-white/15 dark:bg-[#12121a] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label htmlFor="student-phone" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Phone Number
                  </label>
                  <div className="mt-1.5 flex h-11 w-full items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-[#36338B] focus-within:ring-2 focus-within:ring-[#36338B]/20 dark:border-white/15 dark:bg-[#12121a] dark:focus-within:border-indigo-400">
                    <span className="flex h-full items-center border-r border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-600 select-none dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                      +91
                    </span>
                    <input
                      id="student-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      pattern="[0-9]{10}"
                      value={profile.phone.replace(/\D/g, '').slice(0, 10)}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                        onChange({ ...profile, phone: digitsOnly });
                      }}
                      placeholder="9845000000"
                      className="h-full w-full bg-transparent px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-500 tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 dark:border-white/10 md:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setMobileStep(0);
                    resetScrollToTop();
                  }}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-200 dark:hover:bg-white/5 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <MagneticButton
                  type="button"
                  onClick={handleMobileNext}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#36338B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </MagneticButton>
              </div>
            </div>

            {/* Part 2 (Mobile Page 2 / Always visible on Desktop) */}
            <div className={mobileStep === 2 ? 'space-y-5' : 'hidden md:block space-y-5'}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  I am a <span className="text-rose-600">*</span>
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                  {OCCUPANT_ROLES.map((r) => {
                    const selected = (profile.role ?? 'Student') === r.id;
                    const Icon = r.id === 'Student' ? GraduationCap : Briefcase;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onChange({ ...profile, role: r.id })}
                        aria-pressed={selected}
                        className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#36338B] bg-[#36338B] text-white dark:border-indigo-500 dark:bg-indigo-600'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-300 dark:hover:border-white/25 dark:hover:bg-white/5'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>{r.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="student-course" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Course / Program{' '}
                  {(profile.role ?? 'Student') === 'Worker' && (
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(Optional)</span>
                  )}
                </label>
                <select
                  id="student-course"
                  value={profile.course ?? ''}
                  onChange={(e) => onChange({ ...profile, course: e.target.value })}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-normal text-slate-900 focus:border-[#36338B] focus:outline-none focus:ring-2 focus:ring-[#36338B]/20 dark:border-white/15 dark:bg-[#12121a] dark:text-white dark:focus:border-indigo-400"
                >
                  <option value="">Select your course...</option>
                  {COURSE_GROUPS.map((group) => (
                    <optgroup key={group.group} label={group.group}>
                      {group.courses.map((course) => (
                        <option key={course} value={course}>
                          {course}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="inline-flex flex-wrap items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                <Languages className="h-4 w-4 text-[#36338B] dark:text-indigo-400" aria-hidden="true" />
                <span>Language Preference</span>
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  (matches roommates &amp; PGs)
                </span>
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {LANGUAGE_OPTIONS.map((lang) => {
                  const active = (profile.languages ?? []).includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleLanguage(lang)}
                      aria-pressed={active}
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#36338B] bg-[#36338B] text-white dark:border-indigo-500 dark:bg-indigo-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-300 dark:hover:border-white/25 dark:hover:bg-white/5'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>{lang}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                Roommate Lifestyle{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  (scores rooms inside View &amp; Book)
                </span>
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {LIFESTYLE_OPTIONS.map((opt) => {
                  const active = (profile.lifestyles ?? []).includes(opt.id);
                  const Icon =
                    opt.id === 'Early Bird'
                      ? Sun
                      : opt.id === 'Night Owl'
                        ? Moon
                        : opt.id === 'Quiet Study'
                          ? BookOpen
                          : Users;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleLifestyle(opt.id)}
                      aria-pressed={active}
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#36338B] bg-[#36338B] text-white dark:border-indigo-500 dark:bg-indigo-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-300 dark:hover:border-white/25 dark:hover:bg-white/5'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                Gender <span className="text-rose-600">*</span>
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2.5">
                {GENDERS.map((g) => {
                  const selected = profile.gender === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => onChange({ ...profile, gender: g })}
                      aria-pressed={selected}
                      className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#36338B] bg-[#36338B] text-white dark:border-indigo-500 dark:bg-indigo-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-300 dark:hover:border-white/25 dark:hover:bg-white/5'
                      }`}
                    >
                      {selected && <Check className="h-4 w-4" aria-hidden="true" />}
                      <span>{g}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  I am looking for <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(select all that apply)</span>
                </span>
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={profile.bothOrAny}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      onChange({
                        ...profile,
                        bothOrAny: checked,
                        lookingFor: checked ? ['PG', 'Hostel'] : profile.lookingFor,
                      });
                      if (errors.lookingFor) setErrors((prev) => ({ ...prev, lookingFor: '' }));
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-[#36338B] focus:ring-[#36338B] dark:border-white/20 dark:bg-[#12121a]"
                  />
                  Both / Any nearby
                </label>
              </div>
              <div className="mt-2 flex flex-wrap gap-2.5">
                {ACCOMMODATION_OPTIONS.map((opt) => {
                  const active = profile.lookingFor.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleLookingFor(opt.id)}
                      aria-pressed={active}
                      className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#36338B] bg-[#36338B] text-white dark:border-indigo-500 dark:bg-indigo-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-300 dark:hover:border-white/25 dark:hover:bg-white/5'
                      }`}
                    >
                      {active && <Check className="h-4 w-4" aria-hidden="true" />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              {errors.lookingFor && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.lookingFor}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="expected-move-in" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Expected Move-In <span className="text-rose-600">*</span>
                </label>
                <input
                  id="expected-move-in"
                  type="date"
                  value={profile.expectedMoveIn}
                  onChange={(e) => {
                    onChange({ ...profile, expectedMoveIn: e.target.value });
                    if (errors.expectedMoveIn) {
                      setErrors((prev) => ({ ...prev, expectedMoveIn: '' }));
                    }
                  }}
                  className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 focus:border-[#36338B] focus:outline-none focus:ring-2 focus:ring-[#36338B]/20 dark:bg-[#12121a] dark:text-white dark:focus:border-indigo-400 ${
                    errors.expectedMoveIn ? 'border-rose-500' : 'border-slate-200 dark:border-white/15'
                  }`}
                />
                {errors.expectedMoveIn && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                    {errors.expectedMoveIn}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="target-budget" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Target Monthly Budget
                </label>
                <select
                  id="target-budget"
                  value={profile.targetBudget}
                  onChange={(e) =>
                    onChange({ ...profile, targetBudget: e.target.value as BudgetTier })
                  }
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-normal text-slate-900 focus:border-[#36338B] focus:outline-none focus:ring-2 focus:ring-[#36338B]/20 dark:border-white/15 dark:bg-[#12121a] dark:text-white dark:focus:border-indigo-400"
                >
                  {BUDGET_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {tier}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your budget pre-configures map price filters in PGs.
              </p>
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => {
                    setMobileStep(1);
                    resetScrollToTop();
                  }}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-200 dark:hover:bg-white/5 cursor-pointer md:hidden"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Back to Basic Info</span>
                </button>
                <MagneticButton
                  type="submit"
                  className="btn-shimmer inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#36338B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36338B] focus-visible:ring-offset-2"
                >
                  <span>
                    {(profile.role ?? 'Student') === 'Worker'
                      ? 'Continue to Location Access'
                      : 'Continue to College Selection'}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </MagneticButton>
              </div>
            </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
