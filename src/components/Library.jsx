import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowDownTrayIcon,
  Bars3Icon,
  BookOpenIcon,
  ChevronLeftIcon,
  MagnifyingGlassIcon,
  Squares2X2Icon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import api from '../services/api';
import toast from 'react-hot-toast';

// ── Cover palette ─────────────────────────────────────────────────────────────
const PALETTES = [
  { bg: '#173D4B', text: '#F8E8C8' },
  { bg: '#8A3D2C', text: '#FFF0D9' },
  { bg: '#3C7050', text: '#F4F3D8' },
  { bg: '#294C7C', text: '#F4E8C8' },
  { bg: '#8A6A38', text: '#FFF0D9' },
  { bg: '#4A2D6B', text: '#EFE8F8' },
  { bg: '#1E5C4A', text: '#E8F8F0' },
  { bg: '#6B2D3E', text: '#F8E8EC' },
];

function paletteFor(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
  return PALETTES[Math.abs(h) % PALETTES.length];
}

function BookCover({ title = '', subject = '', size = 'md' }) {
  const { bg, text } = paletteFor(subject || title);
  const fs = size === 'sm' ? '9px' : size === 'lg' ? '14px' : '12px';
  const sub = size === 'sm' ? '5px' : '6px';
  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden p-2"
      style={{ background: bg, color: text }}
    >
      <div className="absolute -right-5 top-5 h-16 w-16 rounded-full border border-white/15" />
      <div className="absolute -right-2 top-9 h-10 w-10 rounded-full border border-white/15" />
      <span className="relative text-[5px] font-semibold uppercase tracking-[0.2em] opacity-60">
        Learning Library
      </span>
      <div className="relative z-10">
        <div className="font-serif font-bold leading-tight" style={{ fontSize: fs }}>{title}</div>
        <div className="mt-1 uppercase opacity-60" style={{ fontSize: sub, letterSpacing: '0.12em' }}>{subject}</div>
      </div>
      <div className="relative border-t border-white/20 pt-1 opacity-50"
        style={{ fontSize: '5px', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
        Study edition
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
const Library = () => {
  const [loading, setLoading]             = useState(true);
  const [notes, setNotes]                 = useState([]);
  const [activeSubject, setActiveSubject] = useState(null);
  const [search, setSearch]               = useState('');
  const [view, setView]                   = useState('grid');   // 'grid' | 'list'
  const [mobileTab, setMobileTab]         = useState('home');   // 'home' | 'subjects' | 'pdfs'
  const [viewerSrc, setViewerSrc]         = useState(null);
  const [viewerTitle, setViewerTitle]     = useState('');
  const [showSearch, setShowSearch]       = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        const res = await api.get('/api/library/notes', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data.success) setNotes(res.data.notes || []);
      } catch { toast.error('Could not load the Library.'); }
      finally { setLoading(false); }
    })();
  }, []);

  const subjectGroups = useMemo(() => {
    const map = {};
    notes.forEach(n => {
      const name = n.subject_name || 'General';
      if (!map[name]) map[name] = [];
      map[name].push(n);
    });
    return Object.entries(map)
      .map(([name, items]) => ({ name, items }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [notes]);

  const pdfNotes = useMemo(() => notes.filter(n => n.pdf_url), [notes]);

  const displayNotes = useMemo(() => {
    const term = search.trim().toLowerCase();
    const pool =
      activeSubject ? notes.filter(n => (n.subject_name || 'General') === activeSubject)
      : mobileTab === 'pdfs' ? pdfNotes
      : notes;
    if (!term) return pool;
    return pool.filter(n =>
      n.title?.toLowerCase().includes(term) ||
      n.subject_name?.toLowerCase().includes(term)
    );
  }, [notes, activeSubject, mobileTab, pdfNotes, search]);

  const openFile = (note) => {
    if (!note.pdf_url) { toast.error('No file attached.'); return; }
    setViewerSrc(note.pdf_url);
    setViewerTitle(note.title || 'Notes');
  };

  const goBack = () => {
    if (activeSubject) { setActiveSubject(null); return; }
    setMobileTab('home');
  };

  const inSubLevel = !!activeSubject;
  const showingHome = !activeSubject && mobileTab === 'home' && !search;

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col bg-[#EBEBEB] text-[#252525]"
      style={{ minHeight: 520 }}>

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 border-b border-[#D0D0D0] bg-[#F7F7F7] px-3 py-2 min-h-[46px]">
        {/* Back button */}
        {(inSubLevel || mobileTab !== 'home') ? (
          <button onClick={goBack}
            className="flex items-center gap-1 text-[#176B9B] text-[11px] font-semibold shrink-0">
            <ChevronLeftIcon className="h-4 w-4" />
            <span className="sm:inline hidden">Back</span>
          </button>
        ) : (
          <BookOpenIcon className="h-4 w-4 text-[#555] shrink-0" />
        )}

        {/* Title / search */}
        {showSearch ? (
          <div className="flex flex-1 items-center gap-2 rounded border border-[#C5C5C5] bg-white px-2 py-1">
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search titles & subjects…"
              className="flex-1 text-[12px] outline-none bg-transparent"
            />
            <button onClick={() => { setSearch(''); setShowSearch(false); }}
              className="text-[#999] hover:text-[#333]">
              <XMarkIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <span className="flex-1 truncate text-[13px] font-semibold text-[#333]">
            {inSubLevel ? activeSubject : mobileTab === 'pdfs' ? 'PDFs' : mobileTab === 'subjects' ? 'Subjects' : 'Library'}
          </span>
        )}

        {/* Right controls */}
        <div className="flex items-center gap-1 shrink-0">
          {!showSearch && (
            <button onClick={() => setShowSearch(true)}
              className="rounded p-1.5 text-[#555] hover:bg-[#E5E5E5]">
              <MagnifyingGlassIcon className="h-4 w-4" />
            </button>
          )}
          {/* View toggle — only when showing notes */}
          {(inSubLevel || mobileTab === 'pdfs' || search) && (
            <>
              <button onClick={() => setView('grid')}
                className={`rounded p-1.5 ${view === 'grid' ? 'bg-[#E0E0E0] text-[#176B9B]' : 'text-[#555] hover:bg-[#E5E5E5]'}`}>
                <Squares2X2Icon className="h-4 w-4" />
              </button>
              <button onClick={() => setView('list')}
                className={`rounded p-1.5 ${view === 'list' ? 'bg-[#E0E0E0] text-[#176B9B]' : 'text-[#555] hover:bg-[#E5E5E5]'}`}>
                <Bars3Icon className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Desktop: sidebar + content ───────────────────────────────────── */}
      {/* Hidden on mobile (<sm), shown on sm+ */}
      <div className="hidden sm:grid sm:grid-cols-[140px_minmax(0,1fr)] flex-1">
        {/* Sidebar */}
        <aside className="border-r border-[#D0D0D0] bg-[#F5F5F5] px-2 py-3 overflow-y-auto">
          <p className="mb-1 px-2 text-[10px] font-bold uppercase tracking-wider text-[#888]">Browse</p>
          <nav className="space-y-[2px] mb-4">
            {[{ id: 'home', label: 'All', count: notes.length }, { id: 'pdfs', label: 'PDFs', count: pdfNotes.length }].map(item => (
              <button key={item.id} type="button"
                onClick={() => { setMobileTab(item.id); setActiveSubject(null); }}
                className={`flex w-full items-center justify-between rounded-sm px-3 py-1.5 text-[11px] transition ${
                  mobileTab === item.id && !activeSubject
                    ? 'bg-[#176B9B] text-white font-semibold'
                    : 'text-[#333] hover:bg-[#E5E5E5]'
                }`}>
                <span>{item.label}</span>
                <span className="opacity-70">{item.count}</span>
              </button>
            ))}
          </nav>
          <p className="mb-1 px-2 text-[10px] font-bold uppercase tracking-wider text-[#888]">Subjects</p>
          <div className="space-y-[2px]">
            {subjectGroups.map(g => (
              <button key={g.name} type="button"
                onClick={() => { setActiveSubject(g.name); setMobileTab('home'); }}
                className={`flex w-full items-center justify-between rounded-sm px-3 py-1.5 text-[10px] transition ${
                  activeSubject === g.name
                    ? 'bg-[#176B9B] text-white font-semibold'
                    : 'text-[#444] hover:bg-[#E5E5E5]'
                }`}>
                <span className="truncate">{g.name}</span>
                <span className="opacity-70">{g.items.length}</span>
              </button>
            ))}
          </div>
        </aside>
        {/* Desktop shelf */}
        <main className="overflow-y-auto px-5 py-4 bg-[#EBEBEB]">
          <DesktopShelf
            loading={loading}
            showingHome={showingHome}
            subjectGroups={subjectGroups}
            setActiveSubject={setActiveSubject}
            displayNotes={displayNotes}
            view={view}
            openFile={openFile}
            activeSubject={activeSubject}
            setActiveSubject2={setActiveSubject}
          />
        </main>
      </div>

      {/* ── Mobile: full-width content ───────────────────────────────────── */}
      <div className="sm:hidden flex-1 overflow-y-auto px-3 py-3 bg-[#EBEBEB]">
        {loading ? (
          <div className="flex h-48 flex-col items-center justify-center gap-3 text-xs text-[#777]">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#D5D5D5] border-t-[#176B9B]" />
            Loading library…
          </div>
        ) : showingHome ? (
          /* ── HOME: subject shelf ── */
          <div>
            <p className="mb-3 text-[11px] font-semibold text-[#777]">
              {subjectGroups.length} subject{subjectGroups.length !== 1 ? 's' : ''}
            </p>
            {subjectGroups.length === 0 ? (
              <div className="py-20 text-center text-xs text-[#888]">No notes uploaded yet.</div>
            ) : (
              <div className="grid grid-cols-3 gap-x-3 gap-y-5">
                {subjectGroups.map(g => (
                  <button key={g.name} type="button"
                    onClick={() => setActiveSubject(g.name)}
                    className="group text-left">
                    <div className="relative aspect-[2/3] w-full overflow-hidden shadow-[1px_3px_8px_rgba(0,0,0,0.26)] transition-transform group-active:scale-95">
                      <BookCover title={g.name} subject={g.name} size="md" />
                      <span className="absolute bottom-1 right-1 rounded-sm bg-black/60 px-1 py-0.5 text-[7px] text-white">
                        {g.items.length}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-[10px] font-semibold text-[#2a2a2a]">{g.name}</p>
                    <p className="text-[9px] text-[#777]">{g.items.length} note{g.items.length !== 1 ? 's' : ''}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : mobileTab === 'subjects' ? (
          /* ── SUBJECTS list ── */
          <div className="divide-y divide-[#D8D8D8]">
            {subjectGroups.map(g => (
              <button key={g.name} type="button"
                onClick={() => setActiveSubject(g.name)}
                className="flex w-full items-center gap-3 py-3 text-left active:bg-white/50">
                <div className="h-14 w-9 shrink-0 overflow-hidden shadow">
                  <BookCover title={g.name} subject={g.name} size="sm" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#1a1a1a]">{g.name}</p>
                  <p className="text-[10px] text-[#777]">{g.items.length} note{g.items.length !== 1 ? 's' : ''}</p>
                </div>
                <ChevronLeftIcon className="h-4 w-4 rotate-180 text-[#AAAAAA]" />
              </button>
            ))}
          </div>
        ) : (
          /* ── NOTES grid or list (inside subject or PDFs or search) ── */
          <>
            <p className="mb-3 text-[11px] text-[#777]">
              {activeSubject || (mobileTab === 'pdfs' ? 'PDFs' : 'Search results')}
              <span className="ml-1">({displayNotes.length})</span>
            </p>
            {displayNotes.length === 0 ? (
              <div className="py-16 text-center text-xs text-[#888]">No notes found.</div>
            ) : view === 'grid' ? (
              <div className="grid grid-cols-3 gap-x-3 gap-y-5">
                {displayNotes.map(note => (
                  <button key={note.id} type="button" onClick={() => openFile(note)}
                    className="group text-left">
                    <div className="relative aspect-[2/3] w-full overflow-hidden shadow-[1px_3px_8px_rgba(0,0,0,0.26)] transition-transform group-active:scale-95">
                      <BookCover title={note.title || 'Notes'} subject={note.subject_name || ''} size="md" />
                      {note.pdf_url && (
                        <span className="absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/65 text-[8px] text-white">✓</span>
                      )}
                    </div>
                    <p className="mt-1.5 truncate text-[10px] font-semibold text-[#2a2a2a]">{note.title || 'Untitled'}</p>
                    <p className="truncate text-[9px] text-[#777]">{note.subject_name || 'General'}</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-[#D8D8D8]">
                {displayNotes.map(note => (
                  <div key={note.id} className="flex items-center gap-3 py-3">
                    <div className="h-14 w-9 shrink-0 overflow-hidden shadow">
                      <BookCover title={note.title || 'Notes'} subject={note.subject_name || ''} size="sm" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{note.title || 'Untitled'}</p>
                      <p className="mt-0.5 truncate text-[10px] text-[#777]">{note.subject_name || 'General'}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {note.pdf_url ? (
                        <>
                          <button onClick={() => openFile(note)}
                            className="rounded bg-[#176B9B] px-2.5 py-1 text-[10px] font-semibold text-white">
                            Open
                          </button>
                          <a href={note.pdf_url} download target="_blank" rel="noopener noreferrer"
                            className="text-[#777]">
                            <ArrowDownTrayIcon className="h-4 w-4" />
                          </a>
                        </>
                      ) : (
                        <span className="text-[9px] text-[#aaa]">No file</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Mobile bottom tab bar ────────────────────────────────────────── */}
      {!inSubLevel && !search && (
        <div className="sm:hidden flex border-t border-[#D0D0D0] bg-[#F7F7F7]">
          {[
            { id: 'home',     label: 'Library',  Icon: BookOpenIcon },
            { id: 'subjects', label: 'Subjects',  Icon: Squares2X2Icon },
            { id: 'pdfs',     label: 'PDFs',      Icon: Bars3Icon },
          ].map(({ id, label, Icon }) => (
            <button key={id} type="button"
              onClick={() => { setMobileTab(id); setActiveSubject(null); }}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition ${
                mobileTab === id
                  ? 'text-[#176B9B] border-t-2 border-[#176B9B] -mt-px bg-white'
                  : 'text-[#888]'
              }`}>
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* ── PDF viewer ───────────────────────────────────────────────────── */}
      {viewerSrc && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
          <div className="flex shrink-0 items-center gap-3 bg-[#1a1a1a] px-4 py-3">
            <button onClick={() => setViewerSrc(null)}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 hover:bg-red-500 transition shrink-0">
              <XMarkIcon className="h-4 w-4 text-white" />
            </button>
            <span className="flex-1 truncate text-sm font-medium text-white">{viewerTitle}</span>
            <a href={viewerSrc} download target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition shrink-0">
              <ArrowDownTrayIcon className="h-3.5 w-3.5" /> Save
            </a>
          </div>
          <div className="flex-1">
            <iframe src={viewerSrc} className="h-full w-full border-none" title={viewerTitle} allowFullScreen />
          </div>
        </div>
      )}
    </div>
  );
};

// ── Desktop shelf (reused inside the sm+ grid) ────────────────────────────────
function DesktopShelf({ loading, showingHome, subjectGroups, setActiveSubject, displayNotes, view, openFile, activeSubject }) {
  if (loading) {
    return (
      <div className="flex h-48 flex-col items-center justify-center gap-2 text-xs text-[#777]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#D5D5D5] border-t-[#176B9B]" />
        Loading library…
      </div>
    );
  }

  if (showingHome) {
    return subjectGroups.length === 0 ? (
      <div className="py-16 text-center text-xs text-[#888]">No notes uploaded yet.</div>
    ) : (
      <div className="grid grid-cols-2 gap-x-5 gap-y-6 md:grid-cols-3 lg:grid-cols-4">
        {subjectGroups.map(g => (
          <button key={g.name} type="button" onClick={() => setActiveSubject(g.name)}
            className="group mx-auto w-full max-w-[112px] text-left">
            <div className="relative aspect-[2/3] w-full overflow-hidden shadow-[1px_3px_7px_rgba(0,0,0,0.24)] transition group-hover:-translate-y-1 group-hover:shadow-[2px_6px_12px_rgba(0,0,0,0.25)]">
              <BookCover title={g.name} subject={g.name} />
              <span className="absolute bottom-1 right-1 rounded-sm bg-black/60 px-1 py-0.5 text-[8px] text-white">{g.items.length}</span>
            </div>
            <p className="mt-2 truncate text-[10px] font-medium text-[#303030]">{g.name}</p>
            <p className="text-[9px] text-[#777]">{g.items.length} note{g.items.length !== 1 ? 's' : ''}</p>
          </button>
        ))}
      </div>
    );
  }

  if (displayNotes.length === 0) {
    return <div className="py-16 text-center text-xs text-[#888]">No notes found.</div>;
  }

  if (view === 'grid') {
    return (
      <div className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {displayNotes.map(note => (
          <button key={note.id} type="button" onClick={() => openFile(note)}
            className="group mx-auto w-full max-w-[112px] text-left">
            <div className="relative aspect-[2/3] w-full overflow-hidden shadow-[1px_3px_7px_rgba(0,0,0,0.24)] transition group-hover:-translate-y-1 group-hover:shadow-[2px_6px_12px_rgba(0,0,0,0.25)]">
              <BookCover title={note.title || 'Notes'} subject={note.subject_name || ''} />
              {note.pdf_url && (
                <span className="absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/65 text-[9px] text-white">✓</span>
              )}
            </div>
            <p className="mt-2 truncate text-[10px] font-medium text-[#303030]">{note.title || 'Untitled'}</p>
            <p className="truncate text-[9px] text-[#777]">{note.subject_name || 'General'}</p>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="divide-y divide-[#DADADA] border-y border-[#DADADA]">
      {displayNotes.map(note => (
        <div key={note.id} className="flex items-center gap-3 py-3">
          <div className="h-[66px] w-[44px] shrink-0 overflow-hidden shadow">
            <BookCover title={note.title || 'Notes'} subject={note.subject_name || ''} size="sm" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">{note.title || 'Untitled'}</p>
            <p className="mt-0.5 truncate text-[10px] text-[#777]">{note.subject_name || 'General'}</p>
            {note.description && <p className="mt-0.5 truncate text-[9px] text-[#999]">{note.description}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {note.pdf_url ? (
              <>
                <button onClick={() => openFile(note)}
                  className="rounded bg-[#176B9B] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#125580] transition">
                  View
                </button>
                <a href={note.pdf_url} download target="_blank" rel="noopener noreferrer"
                  className="text-[#777] hover:text-[#333] transition">
                  <ArrowDownTrayIcon className="h-4 w-4" />
                </a>
              </>
            ) : (
              <span className="text-[9px] text-[#aaa]">No file</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default Library;
