'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const ADMIN_EMAIL = 'kkaleczyc@gmail.com';

type Resource = {
  id: string;
  title: string;
  link: string;
  age_group: string;
  category: string;
  creator_name: string;
  notes?: string;
  upvotes?: number;
  user_id: string;
  created_at?: string;
};

/* Playful hand-drawn ladybug icon matching the background */
function LadybugIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      {/* Antennae */}
      <path d="M14 9C12 5 9 4 7 5" stroke="#1E1D1B" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M22 9C24 5 27 4 29 5" stroke="#1E1D1B" strokeWidth="1.6" strokeLinecap="round" />
      {/* Little legs */}
      <path d="M9 15L4 13M8 21L3 21M10 27L5 30" stroke="#1E1D1B" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M27 15L32 13M28 21L33 21M26 27L31 30" stroke="#1E1D1B" strokeWidth="1.6" strokeLinecap="round" />
      {/* Shell */}
      <ellipse cx="18" cy="21" rx="10" ry="11" fill="#C84B31" stroke="#1E1D1B" strokeWidth="1.8" />
      {/* Head */}
      <path d="M12 12C12 9.5 14.5 8 18 8C21.5 8 24 9.5 24 12H12Z" fill="#1E1D1B" />
      {/* Center wing line & spots */}
      <line x1="18" y1="12" x2="18" y2="32" stroke="#1E1D1B" strokeWidth="1.6" />
      <circle cx="13.5" cy="17.5" r="1.7" fill="#1E1D1B" />
      <circle cx="13" cy="24" r="2" fill="#1E1D1B" />
      <circle cx="22.5" cy="17.5" r="1.7" fill="#1E1D1B" />
      <circle cx="23" cy="24" r="2" fill="#1E1D1B" />
    </svg>
  );
}

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [reportedIds, setReportedIds] = useState<Set<string>>(new Set());
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [filterAge, setFilterAge] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState('');

  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [ageGroup, setAgeGroup] = useState('Ages 4–6');
  const [category, setCategory] = useState('Canva Deck');
  const [customCategory, setCustomCategory] = useState('');
  const [creatorName, setCreatorName] = useState('');
  const [notes, setNotes] = useState('');
  const [postMsg, setPostMsg] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      fetchReports();
    });

    // Load saved hearts from local browser storage so hearts stay highlighted
    try {
      const saved = localStorage.getItem('tutor_archive_hearts');
      if (saved) setLikedIds(new Set(JSON.parse(saved)));
    } catch {}

    fetchResources();
    fetchReports();
    return () => listener.subscription.unsubscribe();
  }, []);

  async function fetchResources() {
    const { data } = await supabase
      .from('resources')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setResources(data);
  }

  async function fetchReports() {
    const { data } = await supabase.from('reports').select('resource_id');
    if (data) {
      setReportedIds(new Set(data.map((r) => r.resource_id)));
    }
  }

  async function toggleHeart(item: Resource) {
    const alreadyLiked = likedIds.has(item.id);
    const currentCount = item.upvotes ?? 0;
    const nextCount = alreadyLiked ? Math.max(0, currentCount - 1) : currentCount + 1;

    const updatedHearts = new Set(likedIds);
    if (alreadyLiked) updatedHearts.delete(item.id);
    else updatedHearts.add(item.id);

    setLikedIds(updatedHearts);
    try {
      localStorage.setItem('tutor_archive_hearts', JSON.stringify(Array.from(updatedHearts)));
    } catch {}

    // Optimistic UI update
    setResources((prev) =>
      prev.map((r) => (r.id === item.id ? { ...r, upvotes: nextCount } : r))
    );

    await supabase
      .from('resources')
      .update({ upvotes: nextCount })
      .eq('id', item.id);
  }

  async function handleAuth(type: 'login' | 'signup') {
    setAuthMsg('');
    const { error } =
      type === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    if (error) setAuthMsg(error.message);
    else if (type === 'signup') setAuthMsg('Account created — sign in now.');
    else setDrawerOpen(false);
  }

  async function handleAddResource(e: React.FormEvent) {
    e.preventDefault();
    setPostMsg('');
    if (!user) return;
    const finalCategory =
      category === 'Other' ? customCategory.trim() || 'Other' : category;
    const { error } = await supabase.from('resources').insert([
      {
        title,
        link,
        age_group: ageGroup,
        category: finalCategory,
        creator_name: creatorName || 'Student Tutor',
        notes: notes.trim() || null,
        upvotes: 0,
        user_id: user.id,
      },
    ]);
    if (error) {
      setPostMsg(error.message);
    } else {
      setTitle('');
      setLink('');
      setCategory('Canva Deck');
      setCustomCategory('');
      setNotes('');
      setDrawerOpen(false);
      fetchResources();
    }
  }

  async function handleDelete(id: string) {
    await supabase.from('resources').delete().eq('id', id);
    fetchResources();
    fetchReports();
  }

  async function handleReport(id: string) {
    const reason = window.prompt('Why are you reporting this link? (e.g., broken link, inappropriate)');
    if (reason === null) return;
    const { error } = await supabase.from('reports').insert([
      {
        resource_id: id,
        reason: reason.trim() || 'No reason given',
      },
    ]);
    if (!error) {
      alert('Flagged for review.');
      fetchReports();
    }
  }

  async function handleClearReports(id: string) {
    await supabase.from('reports').delete().eq('id', id);
    fetchReports();
  }

  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const filtered = resources.filter((r) => {
    const matchAge = filterAge === 'All' || r.age_group === filterAge;
    const matchCat = filterCategory === 'All' || r.category === filterCategory;
    const matchFav = !onlyFavorites || likedIds.has(r.id);
    return matchAge && matchCat && matchFav;
  });

  const getDomainLabel = (url: string) => {
    try {
      const host = new URL(url).hostname.replace('www.', '');
      if (host.includes('canva')) return 'Canva';
      if (host.includes('docs.google')) return 'Google Slides';
      if (host.includes('kahoot')) return 'Kahoot';
      if (host.includes('youtube') || host.includes('youtu.be')) return 'YouTube';
      return host;
    } catch {
      return 'Open Link';
    }
  };

  // Colorful speckled dot badges pulled straight from the ladybug illustration
  const categorySpotColor: Record<string, string> = {
    'Canva Deck': 'bg-[#4D7C57]',
    'Interactive Game': 'bg-[#C84B31]',
    Icebreaker: 'bg-[#4C72B0]',
    'YouTube Video': 'bg-[#E08238]',
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#EFE7D2] text-[#1E1D1B]">
      {/* Full-bleed Ladybug Illustration Background */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-repeat bg-center opacity-45"
        style={{
          backgroundImage: "url('/bg-bugs.jpg')",
          backgroundSize: '540px auto',
        }}
      />
      {/* Warm oat-paper tint so cards pop cleanly while bugs peek through */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-[#EFE7D2]/55 pointer-events-none"
      />

      <main className="relative z-10 max-w-6xl mx-auto px-5 py-8 sm:px-10 sm:py-12 space-y-8">
        {/* Bold Storybook Masthead */}
        <header className="relative">
          <div className="relative bg-[#FBF7EC]/95 border-2 border-[#1E1D1B] px-6 py-7 sm:px-10 sm:py-9 shadow-[6px_6px_0px_#1E1D1B]">
            {/* Colorful Beetle-Spot Tape Strips */}
            <span
              aria-hidden="true"
              className="hidden sm:block absolute -top-3 left-10 w-16 h-5 bg-[#C84B31] border border-[#1E1D1B] -rotate-2"
            />
            <span
              aria-hidden="true"
              className="hidden sm:block absolute -top-3 right-14 w-16 h-5 bg-[#4C72B0] border border-[#1E1D1B] rotate-3"
            />

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <div className="flex items-center gap-2.5 text-[11px] uppercase tracking-[0.2em] text-[#4D7C57] font-bold">
                  <LadybugIcon className="w-6 h-6" />
                  <span>ESL Student Collective</span>
                  <span className="inline-flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#C84B31]" />
                    <span className="w-2 h-2 rounded-full bg-[#E08238]" />
                    <span className="w-2 h-2 rounded-full bg-[#4C72B0]" />
                  </span>
                </div>

                <h1
                  style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                  className="text-6xl sm:text-7xl lg:text-[5.25rem] font-normal tracking-tight leading-[0.88] text-[#1E1D1B]"
                >
                  Tutor <span className="italic text-[#C84B31]">Archive</span>
                </h1>

                <p className="text-sm text-[#2E2C28] leading-relaxed max-w-xl pt-1">
                  Find and share teaching materials for your next lesson.
                </p>
              </div>

              <div className="flex items-center gap-3 self-start md:self-end">
                <button
                  onClick={() => setDrawerOpen(!drawerOpen)}
                  className="text-xs font-semibold tracking-wide bg-[#C84B31] hover:bg-[#B03D25] text-[#FBF7EC] px-5 py-2.5 border-2 border-[#1E1D1B] shadow-[3px_3px_0px_#1E1D1B] active:translate-x-[1px] active:translate-y-[1px] transition flex items-center gap-2"
                >
                  <span>{drawerOpen ? '✕' : '✦'}</span>
                  <span>
                    {drawerOpen
                      ? 'Close'
                      : user
                      ? 'Pin a Resource'
                      : 'Tutor Sign In'}
                  </span>
                </button>
                {user && (
                  <button
                    onClick={() => supabase.auth.signOut()}
                    className="text-xs font-semibold text-[#1E1D1B] hover:bg-[#1E1D1B] hover:text-[#FBF7EC] bg-[#FBF7EC] px-3.5 py-2.5 border-2 border-[#1E1D1B] transition"
                  >
                    Sign out
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Connecting stem */}
          <div
            aria-hidden="true"
            className="mx-auto w-0.5 h-5 bg-[#1E1D1B]"
          />

          {/* Bold Filter & Favorites Strip */}
          <nav className="bg-[#FBF7EC]/95 border-2 border-[#1E1D1B] px-5 py-3.5 shadow-[4px_4px_0px_#1E1D1B] flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-widest text-[#4D7C57] mr-1.5 font-bold">
                Age:
              </span>
              {['All', 'Ages 4–6', 'Ages 7–9', 'Ages 10–12'].map((age) => {
                const active = filterAge === age;
                return (
                  <button
                    key={age}
                    onClick={() => setFilterAge(age)}
                    className={`px-3 py-1 transition border border-[#1E1D1B] font-medium ${
                      active
                        ? 'bg-[#4D7C57] text-[#FBF7EC]'
                        : 'bg-white/80 text-[#1E1D1B] hover:bg-[#EFE7D2]'
                    }`}
                  >
                    {age}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-widest text-[#4C72B0] mr-1.5 font-bold">
                Format:
              </span>
              {['All', 'Canva Deck', 'Interactive Game', 'Icebreaker', 'YouTube Video'].map((cat) => {
                const active = filterCategory === cat;
                const spot = categorySpotColor[cat];
                return (
                  <button
                    key={cat}
                    onClick={() => setFilterCategory(cat)}
                    className={`px-3 py-1 transition border border-[#1E1D1B] font-medium inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#4C72B0] text-[#FBF7EC]'
                        : 'bg-white/80 text-[#1E1D1B] hover:bg-[#EFE7D2]'
                    }`}
                  >
                    {spot && <span className={`w-2 h-2 rounded-full border border-[#1E1D1B] ${spot}`} />}
                    <span>{cat}</span>
                  </button>
                );
              })}

              {/* Heart Favorites Filter Pill */}
              <button
                onClick={() => setOnlyFavorites(!onlyFavorites)}
                className={`ml-1 px-3 py-1 transition border border-[#1E1D1B] font-semibold inline-flex items-center gap-1.5 ${
                  onlyFavorites
                    ? 'bg-[#C84B31] text-[#FBF7EC]'
                    : 'bg-[#F6D5C8] text-[#1E1D1B] hover:bg-[#efb9a6]'
                }`}
              >
                <span>{onlyFavorites ? '♥' : '♡'}</span>
                <span>Favorites ({likedIds.size})</span>
              </button>
            </div>
          </nav>
        </header>

        {/* Collapsible Auth / Pin Sheet */}
        {drawerOpen && (
          <section className="relative bg-[#FBF7EC] border-2 border-[#1E1D1B] p-6 sm:p-8 shadow-[6px_6px_0px_#1E1D1B]">
            {!user ? (
              <div className="space-y-4 max-w-2xl">
                <div>
                  <h2
                    style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                    className="text-3xl text-[#1E1D1B]"
                  >
                    Contributor <span className="italic text-[#C84B31]">Entry</span>
                  </h2>
                  <p className="text-xs text-[#3A3834] mt-0.5">
                    Sign in or create an account to post resources.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-white border-2 border-[#1E1D1B] px-3.5 py-2 text-xs flex-1 focus:outline-none"
                  />
                  <input
                    type="password"
                    placeholder="Password (6+ characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-white border-2 border-[#1E1D1B] px-3.5 py-2 text-xs flex-1 focus:outline-none"
                  />
                  <button
                    onClick={() => handleAuth('login')}
                    className="bg-[#4D7C57] hover:bg-[#3e6647] text-[#FBF7EC] text-xs font-semibold px-5 py-2.5 border-2 border-[#1E1D1B] transition"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => handleAuth('signup')}
                    className="bg-[#E08238] hover:bg-[#cb712b] text-[#1E1D1B] text-xs font-semibold px-4 py-2.5 border-2 border-[#1E1D1B] transition"
                  >
                    Join
                  </button>
                </div>
                {authMsg && <p className="text-xs text-[#C84B31] font-semibold">{authMsg}</p>}
              </div>
            ) : (
              <form onSubmit={handleAddResource} className="space-y-4">
                <div className="flex flex-wrap justify-between items-baseline gap-2">
                  <h2
                    style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                    className="text-3xl text-[#1E1D1B]"
                  >
                    New <span className="italic text-[#C84B31]">Sticky Note</span>
                  </h2>
                  <span className="text-[11px] text-[#4D7C57] font-semibold">
                    Signed in as {user.email}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Lesson title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="bg-white border-2 border-[#1E1D1B] px-3.5 py-2 text-xs focus:outline-none"
                  />
                  <input
                    required
                    type="url"
                    placeholder="Link (Canva, Google Slides, YouTube...)"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    className="bg-white border-2 border-[#1E1D1B] px-3.5 py-2 text-xs focus:outline-none"
                  />
                  <select
                    value={ageGroup}
                    onChange={(e) => setAgeGroup(e.target.value)}
                    className="bg-white border-2 border-[#1E1D1B] px-3.5 py-2 text-xs focus:outline-none"
                  >
                    <option>Ages 4–6</option>
                    <option>Ages 7–9</option>
                    <option>Ages 10–12</option>
                    <option>All Ages</option>
                  </select>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="bg-white border-2 border-[#1E1D1B] px-3.5 py-2 text-xs focus:outline-none"
                  >
                    <option>Canva Deck</option>
                    <option>Interactive Game</option>
                    <option>Icebreaker</option>
                    <option>YouTube Video</option>
                    <option value="Other">Other (Type your own...)</option>
                  </select>
                  {category === 'Other' && (
                    <input
                      required
                      placeholder="Enter custom format (e.g., Kahoot, Quizlet, Song)"
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className="bg-white border-2 border-[#1E1D1B] px-3.5 py-2 text-xs sm:col-span-2 focus:outline-none"
                    />
                  )}
                  <textarea
                    rows={2}
                    placeholder="Quick note — pacing tips or prep needed (optional)"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="bg-white border-2 border-[#1E1D1B] px-3.5 py-2 text-xs sm:col-span-2 focus:outline-none"
                  />
                  <input
                    placeholder="Your name or handle (@you)"
                    value={creatorName}
                    onChange={(e) => setCreatorName(e.target.value)}
                    className="bg-white border-2 border-[#1E1D1B] px-3.5 py-2 text-xs sm:col-span-2 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-4">
                  <button
                    type="submit"
                    className="bg-[#C84B31] hover:bg-[#B03D25] text-[#FBF7EC] text-xs font-semibold px-5 py-2.5 border-2 border-[#1E1D1B] shadow-[3px_3px_0px_#1E1D1B] transition"
                  >
                    ✦ Pin to Board
                  </button>
                  {postMsg && <p className="text-xs text-[#C84B31]">{postMsg}</p>}
                </div>
              </form>
            )}
          </section>
        )}

        {/* Crooked Storybook Sticky-Note Pinboard */}
        {filtered.length === 0 ? (
          <div className="bg-[#FBF7EC]/95 border-2 border-[#1E1D1B] py-16 px-6 text-center space-y-3 shadow-[5px_5px_0px_#1E1D1B]">
            <LadybugIcon className="w-10 h-10 mx-auto" />
            <p
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-3xl text-[#1E1D1B]"
            >
              {onlyFavorites ? (
                <>No hearted favorites <span className="italic text-[#C84B31]">yet</span></>
              ) : (
                <>Nothing pinned here <span className="italic text-[#C84B31]">yet</span></>
              )}
            </p>
            <p className="text-xs text-[#3A3834]">
              {onlyFavorites
                ? 'Tap the ♥ heart on any sticky note to save it here.'
                : 'Sign in above to add the first resource.'}
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 items-start pt-4">
            {filtered.map((item, idx) => {
              const isFlagged = reportedIds.has(item.id);
              const isLiked = likedIds.has(item.id);
              const heartCount = item.upvotes ?? 0;

              // Crooked sticky-note tilts
              const tiltClass =
                idx % 4 === 0
                  ? '-rotate-[1.1deg]'
                  : idx % 4 === 1
                  ? 'rotate-[1.2deg] sm:mt-4'
                  : idx % 4 === 2
                  ? '-rotate-[0.7deg]'
                  : 'rotate-[0.9deg]';

              // Bold ladybug-inspired sticky-note colors
              const variant = idx % 4;
              const isDarkCard = variant === 1 || variant === 2;
              const cardSurface =
                variant === 1
                  ? 'bg-[#C84B31] text-[#FBF7EC]' // Terracotta ladybug
                  : variant === 2
                  ? 'bg-[#4C72B0] text-[#FBF7EC]' // Periwinkle blue beetle
                  : variant === 3
                  ? 'bg-[#F4A688] text-[#1E1D1B]' // Coral peach beetle
                  : 'bg-[#FBF7EC] text-[#1E1D1B]'; // Warm oat paper

              const tapeColor =
                variant === 1
                  ? 'bg-[#4D7C57]'
                  : variant === 2
                  ? 'bg-[#E08238]'
                  : variant === 3
                  ? 'bg-[#4C72B0]'
                  : 'bg-[#C84B31]';

              return (
                <article
                  key={item.id}
                  className={`group relative border-2 border-[#1E1D1B] p-6 shadow-[5px_5px_0px_#1E1D1B] transition-all duration-200 hover:rotate-0 hover:-translate-y-1 flex flex-col justify-between gap-5 ${tiltClass} ${cardSurface}`}
                >
                  {/* Colorful Sticky-Note Tape Strip */}
                  <span
                    aria-hidden="true"
                    className={`absolute -top-2.5 right-6 w-12 h-4 border border-[#1E1D1B] rotate-2 ${tapeColor}`}
                  />

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`px-2 py-0.5 border border-[#1E1D1B] font-bold uppercase tracking-wider text-[10px] ${
                          isDarkCard
                            ? 'bg-[#FBF7EC] text-[#1E1D1B]'
                            : 'bg-[#4D7C57] text-[#FBF7EC]'
                        }`}
                      >
                        {item.age_group}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {isAdmin && isFlagged && (
                          <span className="px-2 py-0.5 bg-[#1E1D1B] text-[#F6D5C8] text-[10px] font-bold uppercase">
                            Flagged
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 border border-[#1E1D1B] text-[10px] font-semibold ${
                            isDarkCard
                              ? 'bg-[#1E1D1B]/20 text-[#FBF7EC]'
                              : 'bg-white/80 text-[#1E1D1B]'
                          }`}
                        >
                          {item.category}
                        </span>
                      </div>
                    </div>

                    <h3
                      style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
                      className="text-3xl leading-[1.06] tracking-tight"
                    >
                      {item.title}
                    </h3>

                    {item.notes && (
                      <div
                        className={`p-3 border border-dashed ${
                          isDarkCard
                            ? 'bg-[#1E1D1B]/15 border-[#FBF7EC]/50 text-[#FBF7EC]'
                            : 'bg-white/75 border-[#1E1D1B]/40 text-[#1E1D1B]'
                        }`}
                      >
                        <p
                          style={{ fontFamily: 'var(--font-script), cursive' }}
                          className="text-xl leading-snug"
                        >
                          {item.notes}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Footer with Heart Favorite Button + Actions */}
                  <div
                    className={`pt-3 border-t flex items-center justify-between gap-2 text-[11px] ${
                      isDarkCard ? 'border-[#FBF7EC]/30' : 'border-[#1E1D1B]/20'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Interactive Heart Favorite Button */}
                      <button
                        onClick={() => toggleHeart(item)}
                        aria-label="Favorite this resource"
                        className={`inline-flex items-center gap-1 px-2.5 py-1 border border-[#1E1D1B] font-bold transition active:scale-95 ${
                          isLiked
                            ? 'bg-[#F6D5C8] text-[#B8292F]'
                            : 'bg-white/90 text-[#1E1D1B] hover:bg-[#F6D5C8]'
                        }`}
                      >
                        <span className="text-xs leading-none">{isLiked ? '♥' : '♡'}</span>
                        <span>{heartCount}</span>
                      </button>

                      <span
                        className={`truncate font-medium ${
                          isDarkCard ? 'text-[#FBF7EC]/90' : 'text-[#2E2C28]'
                        }`}
                      >
                        @{item.creator_name.replace(/^@/, '')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {isAdmin && isFlagged && (
                        <button
                          onClick={() => handleClearReports(item.id)}
                          className="underline opacity-85 hover:opacity-100"
                        >
                          Dismiss
                        </button>
                      )}
                      {(user?.id === item.user_id || isAdmin) ? (
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="underline opacity-85 hover:opacity-100"
                        >
                          Delete
                        </button>
                      ) : (
                        <button
                          onClick={() => handleReport(item.id)}
                          className="underline opacity-75 hover:opacity-100"
                        >
                          Report
                        </button>
                      )}
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`font-bold px-2.5 py-1 border border-[#1E1D1B] transition ${
                          isDarkCard
                            ? 'bg-[#FBF7EC] text-[#1E1D1B] hover:bg-[#E08238] hover:text-white'
                            : 'bg-[#1E1D1B] text-[#FBF7EC] hover:bg-[#C84B31]'
                        }`}
                      >
                        {getDomainLabel(item.link)} ↗
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Playful Ladybug Colophon Footer */}
        <footer className="pt-4 pb-4 text-center">
          <div className="inline-flex items-center gap-2.5 bg-[#FBF7EC] border-2 border-[#1E1D1B] px-5 py-2 text-[11px] font-semibold shadow-[3px_3px_0px_#1E1D1B]">
            <LadybugIcon className="w-5 h-5" />
            <span
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="italic text-base text-[#1E1D1B]"
            >
              Tutor Archive
            </span>
            <span>·</span>
            <span>ESL Collective</span>
          </div>
        </footer>
      </main>
    </div>
  );
}