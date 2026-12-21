import { motion } from 'motion/react';
import { CheckCircle2, Send, Star } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';

export interface ResidentReview {
  id: string;
  author: string;
  course?: string;
  verified: boolean;
  date: string;
  ratings: {
    food: number;
    wifi: number;
    cleanliness: number;
    safety: number;
  };
  comment: string;
}

const DEFAULT_REVIEWS: ResidentReview[] = [
  {
    id: 'rev-seed-1',
    author: 'Ananya Kulkarni',
    course: 'CSE (AIML)',
    verified: true,
    date: '2026-11-18',
    ratings: { food: 4, wifi: 5, cleanliness: 5, safety: 5 },
    comment: 'Super reliable Wi-Fi for late-night labs and biometric gate entry feels very safe.',
  },
  {
    id: 'rev-seed-2',
    author: 'Siddharth Rao',
    course: 'ECE',
    verified: true,
    date: '2026-10-29',
    ratings: { food: 4, wifi: 4, cleanliness: 4, safety: 5 },
    comment: 'Clean rooms and quick maintenance responses. Walkable to campus even for 8 AM classes.',
  },
];

function loadPropertyReviews(propertyId: string): ResidentReview[] {
  try {
    const raw = localStorage.getItem(`locus_reviews_${propertyId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as ResidentReview[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_REVIEWS;
}

interface PropertyReviewsPanelProps {
  propertyId: string;
  defaultAuthor?: string;
  defaultCourse?: string;
}

export function PropertyReviewsPanel({
  propertyId,
  defaultAuthor = '',
  defaultCourse = '',
}: PropertyReviewsPanelProps) {
  const [reviews, setReviews] = useState<ResidentReview[]>(() => loadPropertyReviews(propertyId));
  const [showForm, setShowForm] = useState(false);
  const [comment, setComment] = useState('');
  const [food, setFood] = useState(4);
  const [wifi, setWifi] = useState(5);
  const [cleanliness, setCleanliness] = useState(4);
  const [safety, setSafety] = useState(5);

  const averages = useMemo(() => {
    const count = Math.max(1, reviews.length);
    const sum = reviews.reduce(
      (acc, r) => ({
        food: acc.food + r.ratings.food,
        wifi: acc.wifi + r.ratings.wifi,
        cleanliness: acc.cleanliness + r.ratings.cleanliness,
        safety: acc.safety + r.ratings.safety,
      }),
      { food: 0, wifi: 0, cleanliness: 0, safety: 0 },
    );
    return {
      food: +(sum.food / count).toFixed(1),
      wifi: +(sum.wifi / count).toFixed(1),
      cleanliness: +(sum.cleanliness / count).toFixed(1),
      safety: +(sum.safety / count).toFixed(1),
    };
  }, [reviews]);

  const handleAddReview = (e: FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    const nextReview: ResidentReview = {
      id: `rev-${Date.now().toString(36)}`,
      author: defaultAuthor.trim() || 'Verified Student',
      course: defaultCourse ? defaultCourse.split('—').pop()?.trim() : undefined,
      verified: true,
      date: new Date().toISOString().slice(0, 10),
      ratings: { food, wifi, cleanliness, safety },
      comment: comment.trim(),
    };
    const nextList = [nextReview, ...reviews];
    setReviews(nextList);
    try {
      localStorage.setItem(`locus_reviews_${propertyId}`, JSON.stringify(nextList));
    } catch {
      // ignore
    }
    setComment('');
    setShowForm(false);
  };

  const bars: { label: string; score: number }[] = [
    { label: 'Food', score: averages.food },
    { label: 'Wi-Fi', score: averages.wifi },
    { label: 'Cleanliness', score: averages.cleanliness },
    { label: 'Safety', score: averages.safety },
  ];

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-[#12121a]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold tracking-wide text-slate-800 uppercase dark:text-slate-200">
          Verified Resident Reviews ({reviews.length})
        </p>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="text-xs font-semibold text-[#36338B] hover:underline dark:text-indigo-400 cursor-pointer"
        >
          {showForm ? 'Cancel' : '+ Write review'}
        </button>
      </div>

      {/* Category rating bars */}
      <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2">
        {bars.map((item) => (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-600 dark:text-slate-400">{item.label}</span>
              <span className="inline-flex items-center gap-0.5 font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                {item.score}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(item.score / 5) * 100}%` }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="h-full rounded-full bg-[#36338B] dark:bg-indigo-500"
              />
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <form onSubmit={handleAddReview} className="mt-3 space-y-2.5 border-t border-slate-200 pt-3 dark:border-white/10">
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            {[
              { label: 'Food', val: food, set: setFood },
              { label: 'Wi-Fi', val: wifi, set: setWifi },
              { label: 'Cleanliness', val: cleanliness, set: setCleanliness },
              { label: 'Safety', val: safety, set: setSafety },
            ].map((field) => (
              <label key={field.label} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2 py-1.5 dark:border-white/10 dark:bg-black">
                <span className="font-medium text-slate-600 dark:text-slate-300">{field.label}</span>
                <select
                  value={field.val}
                  onChange={(e) => field.set(Number(e.target.value))}
                  className="bg-transparent font-semibold text-slate-900 focus:outline-none dark:text-white"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n} className="dark:bg-[#12121a]">
                      {n} ★
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share honest feedback on food, Wi-Fi, safety..."
              className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#36338B] focus:outline-none dark:border-white/15 dark:bg-black dark:text-white dark:placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#36338B] px-3 text-xs font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 cursor-pointer"
            >
              <Send className="h-3 w-3" aria-hidden="true" />
              Post
            </button>
          </div>
        </form>
      )}

      <div className="mt-3 space-y-2">
        {reviews.slice(0, 3).map((r) => (
          <div key={r.id} className="rounded-lg border border-slate-200/80 bg-white p-2.5 text-xs dark:border-white/10 dark:bg-black/60">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-semibold text-slate-900 truncate dark:text-white">{r.author}</span>
                {r.course && (
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-[#36338B] dark:bg-indigo-500/15 dark:text-indigo-300">
                    {r.course}
                  </span>
                )}
                {r.verified && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Verified
                  </span>
                )}
              </div>
              <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">{r.date}</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">{r.comment}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
