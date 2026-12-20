import { MessageCircle, Plus, Users, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { College, StudentProfile } from '../types/locus';
import { formatINR } from '../utils/housingLogic';

export interface RoommatePost {
  id: string;
  name: string;
  role: string;
  course: string;
  languages: string[];
  budget: number;
  area: string;
  note: string;
  postedAt: string;
  phone: string;
}

const SEED_POSTS: RoommatePost[] = [
  {
    id: 'rm-1',
    name: 'Karthik Shetty',
    role: 'Student',
    course: 'CSE (AIML)',
    languages: ['English', 'Kannada'],
    budget: 9500,
    area: 'Near Gate 1 (Main)',
    note: 'Early bird, prefers quiet study room and 2-sharing PG with Wi-Fi.',
    postedAt: '2d ago',
    phone: '9845011221',
  },
  {
    id: 'rm-2',
    name: 'Riya Sharma',
    role: 'Student',
    course: 'MBA',
    languages: ['English', 'Hindi'],
    budget: 12000,
    area: 'New BEL Road',
    note: 'Looking for a female roommate in a managed apartment or 2-sharing AC room.',
    postedAt: '1d ago',
    phone: '9845011222',
  },
  {
    id: 'rm-3',
    name: 'Aditya Menon',
    role: 'Worker',
    course: 'Software Engineer',
    languages: ['English', 'Malayalam'],
    budget: 14000,
    area: 'Mathikere / Metro',
    note: 'Hybrid tech role, flexible hours, clean and vegetarian-friendly.',
    postedAt: '6h ago',
    phone: '9845011224',
  },
];

function loadRoommatePosts(): RoommatePost[] {
  try {
    const raw = localStorage.getItem('locus_roommate_posts');
    if (raw) {
      const parsed = JSON.parse(raw) as RoommatePost[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return SEED_POSTS;
}

interface RoommateBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
  college: College;
  studentProfile: StudentProfile;
}

export function RoommateBoardModal({
  isOpen,
  onClose,
  college,
  studentProfile,
}: RoommateBoardModalProps) {
  const [posts, setPosts] = useState<RoommatePost[]>(() => loadRoommatePosts());
  const [showPostForm, setShowPostForm] = useState(false);
  const [area, setArea] = useState(`Near ${college.shortName}`);
  const [budget, setBudget] = useState('10000');
  const [note, setNote] = useState('');
  const [filterLang, setFilterLang] = useState('');

  if (!isOpen) return null;

  const filteredPosts = posts.filter((p) => {
    if (filterLang && !p.languages.includes(filterLang)) return false;
    return true;
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    const newPost: RoommatePost = {
      id: `rm-${Date.now().toString(36)}`,
      name: studentProfile.fullName.trim() || 'LOCUS Member',
      role: studentProfile.role || 'Student',
      course:
        studentProfile.course?.split('—').pop()?.trim() ||
        (studentProfile.role === 'Worker' ? 'Working Professional' : 'Undergraduate'),
      languages:
        studentProfile.languages && studentProfile.languages.length > 0
          ? studentProfile.languages
          : ['English'],
      budget: Math.max(4000, Number(budget) || 10000),
      area: area.trim() || `Near ${college.shortName}`,
      note: note.trim(),
      postedAt: 'Just now',
      phone: studentProfile.phone.replace(/\D/g, '').slice(0, 10) || '9845000000',
    };
    const next = [newPost, ...posts];
    setPosts(next);
    try {
      localStorage.setItem('locus_roommate_posts', JSON.stringify(next));
    } catch {
      // ignore
    }
    setNote('');
    setShowPostForm(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="roommate-board-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0a0a0f]">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-6 dark:border-white/10">
          <div className="flex min-w-0 items-center gap-2.5">
            <Users className="h-5 w-5 shrink-0 text-[#36338B] dark:text-indigo-400" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="roommate-board-title" className="truncate text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Roommate Finder Board
              </h2>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Connect with students &amp; workers near {college.shortName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close roommate finder"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-300 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {['', 'English', 'Kannada', 'Hindi', 'Tamil', 'Malayalam'].map((lang) => (
                <button
                  key={lang || 'all'}
                  type="button"
                  onClick={() => setFilterLang(lang)}
                  className={`h-8 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${
                    filterLang === lang
                      ? 'border-[#36338B] bg-[#36338B] text-white dark:border-indigo-500 dark:bg-indigo-600'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:bg-[#12121a] dark:text-slate-300'
                  }`}
                >
                  {lang || 'All Languages'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowPostForm((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#36338B] px-3 text-xs font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {showPostForm ? 'Cancel' : 'Post Request'}
            </button>
          </div>

          {showPostForm && (
            <form
              onSubmit={handleSubmit}
              className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="Preferred area / gate"
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-white/15 dark:bg-[#12121a] dark:text-white"
                />
                <input
                  type="number"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="Max monthly budget (₹)"
                  min={4000}
                  max={40000}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-white/15 dark:bg-[#12121a] dark:text-white"
                />
              </div>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="e.g. Looking for a quiet 2-sharing roommate, veg food, moving in next month..."
                className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-900 dark:border-white/15 dark:bg-[#12121a] dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#36338B] px-4 text-xs font-semibold text-white hover:bg-[#29266E] dark:bg-indigo-600 cursor-pointer"
              >
                Publish Roommate Request
              </button>
            </form>
          )}

          <div className="space-y-3">
            {filteredPosts.map((post) => {
              const waText = encodeURIComponent(
                `Hi ${post.name}, I saw your roommate post on LOCUS (${post.area}, budget ${formatINR(post.budget)}/mo).`,
              );
              return (
                <div
                  key={post.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#12121a]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {post.name}
                        </span>
                        <span className="rounded-full bg-[#36338B]/10 px-2 py-0.5 text-[10px] font-semibold text-[#36338B] dark:bg-indigo-500/20 dark:text-indigo-300">
                          {post.course}
                        </span>
                        <span className="text-[11px] text-slate-400">· {post.postedAt}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {post.area} · Up to <strong className="text-slate-800 dark:text-slate-200">{formatINR(post.budget)}/mo</strong>
                      </p>
                    </div>
                    <a
                      href={`https://wa.me/91${post.phone}?text=${waText}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Connect
                    </a>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {post.note}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {post.languages.map((l) => (
                      <span
                        key={l}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300"
                      >
                        {l}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
