import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowDownTrayIcon,
  Bars3Icon,
  BookOpenIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  PlusIcon,
  Squares2X2Icon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import api from '../services/api';
import toast from 'react-hot-toast';

// ── Kindle-style generated cover ─────────────────────────────────────────────
// Colors cycle based on subject name so each subject always gets the same colour
const COVER_PALETTES = [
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
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return COVER_PALETTES[Math.abs(hash) % COVER_PALETTES.length];
}

function BookCover({ title = '', subject = '', small = false }) {
  const { bg, text } = paletteFor(subject || title);
  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden p-2 shadow-inner"
      style={{ background: bg, color: text }}
    >
      {/* Decorative circles */}
      <div className="absolute -right-6 top-6 h-20 w-20 rounded-full border border-white/20" />
      <div className="absolute -right-2 top-10 h-12 w-12 rounded-full border border-white/20" />

      <span className="relative text-[5px] font-semibold uppercase tracking-[0.2em] opacity-70">
        Learning Library
      </span>
      <div className="relative z-10">
        <div
          className="font-serif font-bold leading-tight"
          style={{ fontSize: small ? '9px' : '12px' }}
        >
          {title}
        </div>
        <div className="mt-1 uppercase opacity-70" style={{ fontSize: small ? '5px' : '6px', letterSpacing: '0.15em' }}>
          {subject}
        </div>
      </div>
      <div className="relative border-t border-white/25 pt-1 opacity-70" style={{ fontSize: '5px', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
        Study edition
      </div>
    </div>
  );
}

// ── Main Library component ────────────────────────────────────────────────────
const Library = () => {
  const [loading, setLoading]         = useState(true);
  const [notes, setNotes]             = useState([]);
  const [section, setSection]         = useState('All');
  const [search, setSearch]           = useState('');
  const [view, setView]               = useState('grid');
  const [activeSubject, setActiveSubject] = useState(null);
  const [collections, setCollections] = useState(['My Favourites']);
  const [newCollection, setNewCollection] = useState('');
  const [addingCollection, setAddingCollection] = useState(false);
  const [viewerSrc, setViewerSrc]     = useState(null);
  const [viewerTitle, setViewerTitle] = useState('');

  // ── Load from API ─────────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        const res = await api.get('/api/library/notes', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data.success) setNotes(res.data.notes || []);
      } catch {
        toast.error('Could not load the Library.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // ── Derived counts ────────────────────────────────────────────────────────
  const pdfCount = notes.filter(n => n.pdf_url).length;

  // ── Subject groups ────────────────────────────────────────────────────────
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

  // ── Filtered list (used inside a subject) ─────────────────────────────────
  const filteredNotes = useMemo(() => {
    const term = search.trim().toLowerCase();
    const pool = activeSubject
      ? notes.filter(n => (n.subject_name || 'General') === activeSubject)
      : notes;

    return pool.filter(n => {
      const matchSearch = !term ||
        n.title?.toLowerCase().includes(term) ||
        n.subject_name?.toLowerCase().includes(term);
      const matchSection =
        section === 'All' ||
        (section === 'PDFs' && n.pdf_url);
      return matchSearch && matchSection;
    });
  }, [notes, search, section, activeSubject]);

  // ── Actions ───────────────────────────────────────────────────────────────
  const openFile = (note) => {
    if (!note.pdf_url) { toast.error('No file attached to this note.'); return; }
    setViewerSrc(note.pdf_url);
    setViewerTitle(note.title || 'Notes');
  };

  const createCollection = (e) => {
    e.preventDefault();
    const val = newCollection.trim();
    if (!val) return;
    setCollections(c => [...c, val]);
    setNewCollection('');
    setAddingCollection(false);
  };

  // breadcrumb label
  const breadcrumb = activeSubject ? `Library › ${activeSubject}` : 'Library';

  return (
    <div className="relative min-h-[560px] w-full overflow-hidden bg-[#EEEEEE] text-[#252525]">

      {/* ── Kindle-style toolbar ─────────────────────────────────────────── */}
      <div className="flex min-h-[48px] flex-wrap items-center gap-2 border-b border-[#D5D5D5] bg-[#F8F8F8] px-3 py-2">
        <div className="flex items-center gap-2 text-[#333]">
          <BookOpenIcon className="h-5 w-5" />
          <span className="text-[13px] font-semibold">Library</span>
        </div>
        <div className="hidden h-6 w-px bg-[#D5D5D5] sm:block" />
        {/* View toggles */}
        <div className="flex items-center gap-1">
          <button onClick={() => setView('grid')} title="Grid view"
            className={`rounded-md p-1.5 ${view === 'grid' ? 'bg-[#E0E0E0] text-[#176B9B]' : 'text-[#444] hover:bg-[#E7E7E7]'}`}>
            <Squares2X2Icon className="h-4 w-4" />
          </button>
          <button onClick={() => setView('list')} title="List view"
            className={`rounded-md p-1.5 ${view === 'list' ? 'bg-[#E0E0E0] text-[#176B9B]' : 'text-[#444] hover:bg-[#E7E7E7]'}`}>
            <Bars3Icon className="h-4 w-4" />
          </button>
        </div>
        {/* Search */}
        <label className="relative min-w-[160px] flex-1 sm:max-w-[300px]">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search titles & subjects…"
            className="h-[32px] w-full rounded-[3px] border border-[#C9C9C9] bg-white px-3 pr-7 text-[12px] outline-none focus:border-[#8A9DA4]"
          />
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-sm text-[#777]">⌕</span>
        </label>
        {/* Breadcrumb on mobile */}
        {activeSubject && (
          <button onClick={() => setActiveSubject(null)}
            className="ml-auto flex items-center gap-1 text-[11px] text-[#176B9B] sm:hidden">
            <ChevronLeftIcon className="h-3.5 w-3.5" /> Back
          </button>
        )}
      </div>

      {/* ── Body ─────────────────────────────────────────────────────────── */}
      <div className="grid min-h-[510px] grid-cols-1 sm:grid-cols-[140px_minmax(0,1fr)]">

        {/* Left nav */}
        <aside className="border-b border-[#D5D5D5] bg-[#F5F5F5] px-2 py-3 sm:border-b-0 sm:border-r">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold text-[#333]">Library</span>
            <button onClick={() => { setActiveSubject(null); setSearch(''); }}
              className="text-xs text-[#777] hover:text-[#333]" title="Reset">⟳</button>
          </div>
          <nav className="space-y-[2px]">
            {[
              { label: 'All',  count: notes.length },
              { label: 'PDFs', count: pdfCount },
            ].map(item => (
              <button key={item.label} type="button"
                onClick={() => { setSection(item.label); setActiveSubject(null); }}
                className={`flex w-full items-center justify-between px-3 py-[7px] text-left text-[11px] rounded-sm transition ${
                  section === item.label && !activeSubject
                    ? 'bg-[#176B9B] font-semibold text-white'
                    : 'text-[#333] hover:bg-[#E5E5E5]'
                }`}>
                <span>{item.label}</span>
                <span className={section === item.label && !activeSubject ? 'text-white/80' : 'text-[#777]'}>
                  {item.count}
                </span>
              </button>
            ))}
          </nav>

          {/* Subject list */}
          <div className="mb-1 mt-4 px-2">
            <span className="text-[11px] font-semibold text-[#333]">Subjects</span>
          </div>
          <div className="space-y-[2px]">
            {subjectGroups.map(group => (
              <button key={group.name} type="button"
                onClick={() => { setActiveSubject(group.name); setSection('All'); }}
                className={`flex w-full items-center justify-between px-3 py-[7px] text-left text-[10px] rounded-sm transition ${
                  activeSubject === group.name
                    ? 'bg-[#176B9B] font-semibold text-white'
                    : 'text-[#444] hover:bg-[#E5E5E5]'
                }`}>
                <span className="truncate">{group.name}</span>
                <span className={activeSubject === group.name ? 'text-white/80' : 'text-[#888]'}>
                  {group.items.length}
                </span>
              </button>
            ))}
          </div>

          {/* Collections */}
          <div className="mb-1 mt-4 flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold text-[#333]">Collections</span>
            <button type="button" onClick={() => setAddingCollection(v => !v)}
              className="text-[#555] hover:text-[#176B9B]" title="Add collection">
              <PlusIcon className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-[2px]">
            {collections.map((col, i) => (
              <button key={`${col}-${i}`} type="button"
                className="flex w-full items-center justify-between px-3 py-[7px] text-left text-[10px] text-[#444] hover:bg-[#E5E5E5] rounded-sm">
                <span className="truncate">{col}</span>
                <span className="ml-2 text-[#888]">0</span>
              </button>
            ))}
          </div>
          {addingCollection && (
            <form onSubmit={createCollection} className="mt-2 px-1">
              <input value={newCollection} onChange={e => setNewCollection(e.target.value)}
                placeholder="Collection name" autoFocus
                className="w-full border border-[#C9C9C9] bg-white px-2 py-1.5 text-[10px] outline-none focus:border-[#8A9DA4]" />
              <button className="mt-1 w-full bg-[#176B9B] px-2 py-1.5 text-[10px] font-semibold text-white">
                Create
              </button>
            </form>
          )}
        </aside>

        {/* ── Shelf area ─────────────────────────────────────────────────── */}
        <main className="min-w-0 bg-[#EEEEEE] px-4 py-4 sm:px-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {activeSubject && (
                <button onClick={() => setActiveSubject(null)}
                  className="hidden sm:flex items-center gap-1 text-[11px] text-[#176B9B] hover:underline">
                  <ChevronLeftIcon className="h-3.5 w-3.5" /> All subjects
                </button>
              )}
              <span className="text-[11px] text-[#555]">
                {activeSubject || section}
                <span className="ml-1 text-[#999]">({filteredNotes.length})</span>
              </span>
            </div>
            <button className="flex items-center gap-1 text-[10px] text-[#555] hover:text-black">
              Sort by <ChevronDownIcon className="h-3 w-3" />
            </button>
          </div>

          {loading ? (
            <div className="flex h-48 items-center justify-center text-xs text-[#777]">
              <div className="flex flex-col items-center gap-2">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#D5D5D5] border-t-[#176B9B]" />
                Loading library…
              </div>
            </div>

          ) : !activeSubject && section === 'All' && search === '' ? (
            /* ── Subject folder grid ── */
            <div className="grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3 md:grid-cols-4">
              {subjectGroups.length === 0 ? (
                <div className="col-span-full py-16 text-center text-xs text-[#777]">
                  No notes in the library yet.
                </div>
              ) : subjectGroups.map(group => (
                <button key={group.name} type="button"
                  onClick={() => setActiveSubject(group.name)}
                  className="group mx-auto w-full max-w-[112px] text-left">
                  {/* Folder cover — made from first note */}
                  <div className="relative aspect-[2/3] w-full overflow-hidden bg-white shadow-[1px_3px_7px_rgba(0,0,0,0.24)] transition group-hover:-translate-y-1 group-hover:shadow-[2px_6px_12px_rgba(0,0,0,0.25)]">
                    <BookCover title={group.name} subject={group.name} />
                    <span className="absolute bottom-1 right-1 rounded-sm bg-black/60 px-1 py-0.5 text-[8px] text-white">
                      {group.items.length}
                    </span>
                  </div>
                  <span className="mt-2 block truncate text-[10px] font-medium text-[#303030]">{group.name}</span>
                  <span className="block text-[9px] text-[#777]">{group.items.length} note{group.items.length !== 1 ? 's' : ''}</span>
                </button>
              ))}
            </div>

          ) : filteredNotes.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#777]">No notes found.</div>

          ) : view === 'grid' ? (
            /* ── Grid of notes ── */
            <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {filteredNotes.map(note => (
                <button key={note.id} type="button" onClick={() => openFile(note)}
                  className="group mx-auto w-full max-w-[112px] text-left">
                  <div className="relative aspect-[2/3] w-full overflow-hidden bg-white shadow-[1px_3px_7px_rgba(0,0,0,0.24)] transition group-hover:-translate-y-1 group-hover:shadow-[2px_6px_12px_rgba(0,0,0,0.25)]">
                    <BookCover title={note.title || 'Notes'} subject={note.subject_name || ''} />
                    {note.pdf_url && (
                      <span className="absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/65 text-[9px] text-white">
                        ✓
                      </span>
                    )}
                  </div>
                  <span className="mt-2 block truncate text-[10px] font-medium text-[#303030]">
                    {note.title || 'Untitled'}
                  </span>
                  <span className="block truncate text-[9px] text-[#777]">
                    {note.subject_name || 'General'}
                  </span>
                </button>
              ))}
            </div>

          ) : (
            /* ── List of notes ── */
            <div className="divide-y divide-[#DADADA] border-y border-[#DADADA]">
              {filteredNotes.map(note => (
                <div key={note.id} className="flex w-full items-center gap-3 py-3">
                  <div className="h-[66px] w-[44px] shrink-0 overflow-hidden shadow">
                    <BookCover title={note.title || 'Notes'} subject={note.subject_name || ''} small />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold">{note.title || 'Untitled'}</div>
                    <div className="mt-0.5 truncate text-[10px] text-[#777]">{note.subject_name || 'General'}</div>
                    {note.description && (
                      <div className="mt-0.5 truncate text-[9px] text-[#999]">{note.description}</div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {note.pdf_url && (
                      <button onClick={() => openFile(note)}
                        className="rounded bg-[#176B9B] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#1259831] transition">
                        View
                      </button>
                    )}
                    {note.pdf_url && (
                      <a href={note.pdf_url} download target="_blank" rel="noopener noreferrer"
                        className="text-[#777] hover:text-[#333] transition">
                        <ArrowDownTrayIcon className="h-4 w-4" />
                      </a>
                    )}
                    {!note.pdf_url && (
                      <span className="text-[9px] text-[#aaa]">No file</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ── PDF Viewer modal ─────────────────────────────────────────────── */}
      {viewerSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6">
          <div className="flex h-full w-full max-h-[88vh] max-w-4xl flex-col overflow-hidden rounded-xl bg-black shadow-2xl">
            <div className="flex shrink-0 items-center gap-3 bg-[#1a1a1a] px-4 py-3">
              <span className="flex-1 truncate text-sm font-medium text-white">{viewerTitle}</span>
              <a href={viewerSrc} download target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition">
                <ArrowDownTrayIcon className="h-3.5 w-3.5" /> Download
              </a>
              <button onClick={() => setViewerSrc(null)}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 hover:bg-red-500 transition">
                <XMarkIcon className="h-4 w-4 text-white" />
              </button>
            </div>
            <div className="flex-1">
              <iframe
                src={viewerSrc}
                className="h-full w-full border-none"
                title={viewerTitle}
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Library;
