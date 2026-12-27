import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_BOOKS,
  GOLDEN_VOLUME_INSCRIPTION,
  SHELF_METADATA,
} from '../data/booksData';
import type {
  BookDiagramKind,
  BookItem,
  ShelfCollectionId,
} from '../types/nexus';
import { soundEngine } from '../utils/sound';
import { setSiteItem } from '../siteSync';

const CUSTOM_BOOKS_KEY = 'nexus_custom_books_v1';
const BOOKMARKS_KEY = 'nexus_book_bookmarks_v1';

interface BookshelfReaderModalProps {
  shelfId: ShelfCollectionId;
  shelfTitle?: string;
  onClose: () => void;
  onSecretWordSolved: () => void;
}

const WOOD_THEMES: Record<
  'walnut' | 'oak' | 'slate' | 'maple' | 'warm_cedar',
  {
    frame: string;
    back: string;
    plank: string;
    plankEdge: string;
    trim: string;
  }
> = {
  walnut: {
    frame: '#3A281E',
    back: '#221712',
    plank: '#5D402E',
    plankEdge: '#432C1E',
    trim: '#7D5A42',
  },
  oak: {
    frame: '#5A4430',
    back: '#2A2018',
    plank: '#8C6B4B',
    plankEdge: '#664C33',
    trim: '#AD8965',
  },
  slate: {
    frame: '#263033',
    back: '#161C1E',
    plank: '#3E4D52',
    plankEdge: '#293438',
    trim: '#5E757C',
  },
  maple: {
    frame: '#684E35',
    back: '#2C2218',
    plank: '#A8845C',
    plankEdge: '#7D5F3F',
    trim: '#C6A278',
  },
  warm_cedar: {
    frame: '#5A3628',
    back: '#271712',
    plank: '#8B5640',
    plankEdge: '#663B2A',
    trim: '#AE7259',
  },
};

const CUSTOM_SPINE_PALETTE = [
  { spine: '#2E4352', accent: '#D1B074', text: '#F5F0E6' },
  { spine: '#3E5A4C', accent: '#DEC189', text: '#F5F0E6' },
  { spine: '#6A3A3A', accent: '#E2C388', text: '#FAF4EB' },
  { spine: '#4B3E5E', accent: '#D9C08B', text: '#F4F0F7' },
  { spine: '#5B4634', accent: '#D8B77C', text: '#F7F1E8' },
  { spine: '#28363B', accent: '#8CB0A1', text: '#EEF2F0' },
];

function loadCustomBooks(): BookItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_BOOKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BookItem[]) : [];
  } catch {
    return [];
  }
}

function saveCustomBooks(books: BookItem[]) {
  try {
    setSiteItem(CUSTOM_BOOKS_KEY, JSON.stringify(books));
  } catch {
    // Ignore storage quota errors
  }
}

function loadBookmarks(): Record<string, number> {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, number>;
  } catch {
    return {};
  }
}

function saveBookmarks(map: Record<string, number>) {
  try {
    setSiteItem(BOOKMARKS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Editorial SVG illustrations rendered inside open book pages.
 */
function BookDiagramSvg({ kind }: { kind: BookDiagramKind }) {
  if (kind === 'none') return null;

  switch (kind) {
    case 'scientific_method':
      return (
        <svg viewBox="0 0 260 110" className="mx-auto h-28 w-full max-w-[260px]">
          <g fill="none" stroke="#3E352B" strokeWidth="1.4">
            <rect x="10" y="38" width="52" height="30" rx="4" fill="#EFE6D2" />
            <rect x="104" y="14" width="56" height="28" rx="4" fill="#EFE6D2" />
            <rect x="198" y="38" width="52" height="30" rx="4" fill="#EFE6D2" />
            <rect x="104" y="68" width="56" height="28" rx="4" fill="#EFE6D2" />
            <path d="M62 48 C82 32, 86 28, 102 28" markerEnd="url(#arr)" />
            <path d="M160 28 C178 28, 182 36, 196 46" />
            <path d="M196 62 C180 78, 174 82, 162 82" />
            <path d="M102 82 C82 82, 76 74, 62 62" />
          </g>
          <g fill="#2E261E" fontSize="8.5" textAnchor="middle" fontFamily="serif">
            <text x="36" y="56">Observação</text>
            <text x="132" y="31">Hipótese</text>
            <text x="224" y="56">Ensaio</text>
            <text x="132" y="85">Validação</text>
          </g>
        </svg>
      );

    case 'dental_arch':
      return (
        <svg viewBox="0 0 260 115" className="mx-auto h-28 w-full max-w-[260px]">
          <path
            d="M46 96 C46 28, 92 14, 130 14 C168 14, 214 28, 214 96"
            fill="none"
            stroke="#8B7A63"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          {[
            [62, 88, 13],
            [68, 69, 12],
            [79, 51, 11],
            [95, 37, 10],
            [113, 29, 9.5],
            [130, 27, 9.5],
            [147, 29, 9.5],
            [165, 37, 10],
            [181, 51, 11],
            [192, 69, 12],
            [198, 88, 13],
          ].map(([cx, cy, r], i) => (
            <ellipse
              key={i}
              cx={cx}
              cy={cy}
              rx={r * 0.62}
              ry={r * 0.78}
              fill="#F7F1E1"
              stroke="#3B3228"
              strokeWidth="1.3"
            />
          ))}
          <line x1="130" y1="8" x2="130" y2="104" stroke="#6B8074" strokeWidth="0.9" strokeDasharray="2 3" />
          <text x="130" y="106" textAnchor="middle" fontSize="8" fill="#5B5044" fontFamily="serif">
            Linha Média &amp; Curva Parabólica de Arcada
          </text>
        </svg>
      );

    case 'layer_3d':
      return (
        <svg viewBox="0 0 260 112" className="mx-auto h-28 w-full max-w-[260px]">
          {[0, 1, 2, 3, 4].map((idx) => {
            const y = 84 - idx * 13;
            const inset = idx * 8;
            return (
              <polygon
                key={idx}
                points={`${130},${y - 16} ${204 - inset},${y} ${130},${y + 16} ${56 + inset},${y}`}
                fill={idx === 4 ? '#D9C8A3' : '#EFE6D2'}
                fillOpacity={0.92}
                stroke="#3C3328"
                strokeWidth="1.2"
              />
            );
          })}
          <line x1="216" y1="26" x2="216" y2="86" stroke="#5B8072" strokeWidth="1.2" />
          <text x="223" y="58" fontSize="8.5" fill="#4B5D54" fontFamily="monospace">
            50µm
          </text>
        </svg>
      );

    case 'polymer_cure':
      return (
        <svg viewBox="0 0 260 110" className="mx-auto h-28 w-full max-w-[260px]">
          <line x1="28" y1="90" x2="236" y2="90" stroke="#3E352B" strokeWidth="1.3" />
          <line x1="28" y1="16" x2="28" y2="90" stroke="#3E352B" strokeWidth="1.3" />
          <path
            d="M32 86 C68 84, 86 24, 126 24 C166 24, 186 78, 230 85"
            fill="#6D86A3"
            fillOpacity="0.18"
            stroke="#465D78"
            strokeWidth="1.8"
          />
          <line x1="126" y1="18" x2="126" y2="90" stroke="#B27A48" strokeWidth="1.1" strokeDasharray="3 2" />
          <text x="126" y="13" textAnchor="middle" fontSize="8" fill="#8C5B30" fontFamily="monospace">
            405 nm UV Peak
          </text>
          <text x="234" y="102" textAnchor="end" fontSize="7.5" fill="#5A4F42" fontFamily="serif">
            Comprimento de onda (nm)
          </text>
        </svg>
      );

    case 'design_grid':
      return (
        <svg viewBox="0 0 260 110" className="mx-auto h-28 w-full max-w-[260px]">
          <rect x="26" y="12" width="208" height="86" fill="#F3ECDA" stroke="#3E352B" strokeWidth="1.3" />
          <line x1="154" y1="12" x2="154" y2="98" stroke="#6B8074" strokeWidth="1.1" />
          <line x1="154" y1="65" x2="234" y2="65" stroke="#6B8074" strokeWidth="1.1" />
          <line x1="186" y1="65" x2="186" y2="98" stroke="#6B8074" strokeWidth="1.1" />
          <path
            d="M26 98 A128 86 0 0 1 154 12 A80 53 0 0 1 234 65 A48 33 0 0 1 186 98"
            fill="none"
            stroke="#9C7A5B"
            strokeWidth="1.6"
          />
          <text x="90" y="60" textAnchor="middle" fontSize="10" fill="#4A4035" fontFamily="serif">
            φ 1 : 1.618
          </text>
        </svg>
      );

    case 'timeline_compass':
      return (
        <svg viewBox="0 0 260 110" className="mx-auto h-28 w-full max-w-[260px]">
          <circle cx="130" cy="55" r="38" fill="#F2EAD7" stroke="#3E352B" strokeWidth="1.3" />
          <circle cx="130" cy="55" r="28" fill="none" stroke="#8C7B65" strokeWidth="0.9" strokeDasharray="2 2" />
          <polygon points="130,19 136,55 130,91 124,55" fill="#6B8074" fillOpacity="0.65" stroke="#2D3832" strokeWidth="1" />
          <polygon points="94,55 130,49 166,55 130,61" fill="#C49253" fillOpacity="0.45" stroke="#4D3D2A" strokeWidth="1" />
          <circle cx="130" cy="55" r="3.5" fill="#2B241C" />
          <text x="130" y="13" textAnchor="middle" fontSize="8" fill="#3E352B" fontFamily="serif">N</text>
          <text x="130" y="105" textAnchor="middle" fontSize="8" fill="#3E352B" fontFamily="serif">S</text>
        </svg>
      );

    case 'botanical_leaf':
      return (
        <svg viewBox="0 0 260 110" className="mx-auto h-28 w-full max-w-[260px]">
          <path
            d="M130 96 C130 68, 128 42, 130 16"
            fill="none"
            stroke="#4F685B"
            strokeWidth="1.6"
          />
          <path
            d="M130 16 C102 28, 92 62, 130 82 C168 62, 158 28, 130 16 Z"
            fill="#DCE5DC"
            stroke="#4F685B"
            strokeWidth="1.3"
          />
          <path d="M130 34 L112 46 M130 48 L110 60 M130 34 L148 46 M130 48 L150 60" stroke="#6B8074" strokeWidth="1" />
          <text x="130" y="106" textAnchor="middle" fontSize="7.5" fill="#5A5247" fontFamily="serif">
            Estudo Botânico · Equilíbrio &amp; Forma Orgânica
          </text>
        </svg>
      );

    case 'origo_emblem':
      return (
        <svg viewBox="0 0 260 110" className="mx-auto h-28 w-full max-w-[260px]">
          <polygon
            points="130,14 176,40 176,82 130,104 84,82 84,40"
            fill="#F1E7CF"
            stroke="#8A6C3E"
            strokeWidth="1.5"
          />
          <polygon
            points="130,26 164,46 164,76 130,92 96,76 96,46"
            fill="none"
            stroke="#6B8074"
            strokeWidth="1.1"
          />
          <circle cx="130" cy="59" r="10" fill="none" stroke="#8A6C3E" strokeWidth="1.4" />
          <circle cx="130" cy="59" r="3" fill="#8A6C3E" />
        </svg>
      );
  }
}

export function BookshelfReaderModal({
  shelfId,
  shelfTitle,
  onClose,
  onSecretWordSolved,
}: BookshelfReaderModalProps) {
  const meta = SHELF_METADATA[shelfId] || SHELF_METADATA.academy;
  const wood = WOOD_THEMES[meta.woodTone];

  const [customBooks, setCustomBooks] = useState<BookItem[]>(() => loadCustomBooks());
  const [bookmarks, setBookmarks] = useState<Record<string, number>>(() => loadBookmarks());
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredBook, setHoveredBook] = useState<BookItem | null>(null);

  // Active Open Book State
  const [openBook, setOpenBook] = useState<BookItem | null>(null);
  const [spreadIndex, setSpreadIndex] = useState(0); // Each spread shows pages [spreadIndex*2, spreadIndex*2+1]
  const [pageTurnAnim, setPageTurnAnim] = useState<'none' | 'next' | 'prev'>('none');

  // Golden Volume Interaction State (Zero hints / Zero spoilers)
  const [goldenWord, setGoldenWord] = useState('');
  const [goldenError, setGoldenError] = useState(false);
  const [goldenSolvedPulse, setGoldenSolvedPulse] = useState(false);

  // Custom Book Creator State
  const [creatingBook, setCreatingBook] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [draftAuthor, setDraftAuthor] = useState('Matheus');
  const [draftCategory, setDraftCategory] = useState('Anotações');
  const [draftContent, setDraftContent] = useState('');
  const [draftColorIdx, setDraftColorIdx] = useState(0);

  const shelfBooks = useMemo(() => {
    const base = DEFAULT_BOOKS.filter((b) => b.shelfId === shelfId);
    const custom = customBooks.filter((b) => b.shelfId === shelfId);
    const combined = [...base, ...custom];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return combined;
    return combined.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q)
    );
  }, [shelfId, customBooks, searchQuery]);

  // Split shelf books naturally across 2 wooden shelves
  const shelves = useMemo(() => {
    const mid = Math.ceil(shelfBooks.length / 2);
    const top = shelfBooks.slice(0, Math.max(4, mid));
    const bottom = shelfBooks.slice(Math.max(4, mid));
    return [top, bottom];
  }, [shelfBooks]);

  const totalSpreads = openBook
    ? Math.max(1, Math.ceil(openBook.pages.length / 2))
    : 1;

  const handleOpenBook = (book: BookItem) => {
    soundEngine.playClick();
    setOpenBook(book);
    setGoldenWord('');
    setGoldenError(false);
    setGoldenSolvedPulse(false);
    const savedPage = bookmarks[book.id];
    if (savedPage !== undefined && !book.isGoldenVolume) {
      setSpreadIndex(Math.min(Math.floor(savedPage / 2), Math.max(0, Math.ceil(book.pages.length / 2) - 1)));
    } else {
      setSpreadIndex(0);
    }
  };

  const turnSpread = (dir: 'prev' | 'next') => {
    if (!openBook || openBook.isGoldenVolume) return;
    if (dir === 'next' && spreadIndex < totalSpreads - 1) {
      soundEngine.playStep();
      setPageTurnAnim('next');
      setSpreadIndex((s) => s + 1);
      window.setTimeout(() => setPageTurnAnim('none'), 240);
    } else if (dir === 'prev' && spreadIndex > 0) {
      soundEngine.playStep();
      setPageTurnAnim('prev');
      setSpreadIndex((s) => s - 1);
      window.setTimeout(() => setPageTurnAnim('none'), 240);
    }
  };

  // Keyboard navigation while reading
  useEffect(() => {
    if (!openBook || openBook.isGoldenVolume) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') turnSpread('next');
      else if (e.key === 'ArrowLeft') turnSpread('prev');
      else if (e.key === 'Escape') setOpenBook(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openBook, spreadIndex, totalSpreads]);

  const toggleBookmark = () => {
    if (!openBook) return;
    soundEngine.playSwitch();
    const currentPageIdx = spreadIndex * 2;
    setBookmarks((prev) => {
      const next = { ...prev };
      if (next[openBook.id] === currentPageIdx) {
        delete next[openBook.id];
      } else {
        next[openBook.id] = currentPageIdx;
      }
      saveBookmarks(next);
      return next;
    });
  };

  const handleCreateCustomBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    const palette = CUSTOM_SPINE_PALETTE[draftColorIdx] || CUSTOM_SPINE_PALETTE[0];
    const paragraphs = draftContent
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const newBook: BookItem = {
      id: `custom_${Date.now()}`,
      shelfId,
      title: draftTitle.trim().slice(0, 72),
      subtitle: draftSubtitle.trim().slice(0, 96) || 'Volume pessoal registrado no NEXUS',
      author: draftAuthor.trim().slice(0, 48) || 'Matheus',
      category: draftCategory.trim().slice(0, 32) || 'Notas',
      year: String(new Date().getFullYear()),
      spineColor: palette.spine,
      accentColor: palette.accent,
      textColor: palette.text,
      thickness: 30 + (draftTitle.length % 10),
      height: 158 + (draftTitle.length % 24),
      motif: 'bands',
      isCustom: true,
      pages: [
        {
          chapter: 'Abertura',
          heading: draftTitle.trim().slice(0, 72),
          body:
            paragraphs.length > 0
              ? paragraphs.slice(0, 3)
              : ['Anotação registrada diretamente nesta estante do campus NEXUS.'],
        },
        ...(paragraphs.length > 3
          ? [
              {
                chapter: 'Continuação',
                heading: 'Notas Complementares',
                body: paragraphs.slice(3, 7),
              },
            ]
          : []),
      ],
    };

    const next = [...customBooks, newBook];
    setCustomBooks(next);
    saveCustomBooks(next);
    soundEngine.playPlace();
    setCreatingBook(false);
    setDraftTitle('');
    setDraftSubtitle('');
    setDraftContent('');
    handleOpenBook(newBook);
  };

  const handleDeleteCustomBook = (bookId: string) => {
    const next = customBooks.filter((b) => b.id !== bookId);
    setCustomBooks(next);
    saveCustomBooks(next);
    soundEngine.playRemove();
    setOpenBook(null);
  };

  const handleGoldenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (goldenSolvedPulse) return;
    const normalized = goldenWord.trim().toLowerCase();
    if (normalized === 'origo') {
      setGoldenError(false);
      setGoldenSolvedPulse(true);
      soundEngine.playSecretUnlock();
      window.setTimeout(() => {
        setOpenBook(null);
        onClose();
        onSecretWordSolved();
      }, 950);
    } else {
      setGoldenError(true);
      soundEngine.playRemove();
    }
  };

  // ==================== VIEW 2: PHYSICAL OPEN BOOK READER ====================
  if (openBook) {
    // Special Golden Volume Spread (Zero hints, exact inscription)
    if (openBook.isGoldenVolume) {
      return (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0E0F]/84 p-3 sm:p-6"
          onClick={() => !goldenSolvedPulse && setOpenBook(null)}
        >
          <div
            className={`panel-enter relative w-full max-w-3xl overflow-hidden rounded-2xl border-2 transition-all duration-700 ${
              goldenSolvedPulse
                ? 'scale-[1.015] border-[#F0D07B] shadow-[0_0_80px_rgba(232,191,92,0.65)]'
                : 'border-[#B49048]/60 shadow-[0_24px_70px_rgba(0,0,0,0.65)]'
            }`}
            style={{
              background:
                'linear-gradient(135deg, #5C4620 0%, #8C6D32 45%, #4A3718 100%)',
              padding: '12px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Golden luminous pulse overlay on correct answer */}
            {goldenSolvedPulse && (
              <div className="pointer-events-none absolute inset-0 z-30 animate-pulse bg-[radial-gradient(circle_at_center,rgba(248,224,142,0.52)_0%,rgba(218,174,78,0.16)_58%,transparent_100%)]" />
            )}

            {/* Top bar */}
            <div className="mb-2.5 flex items-center justify-between px-1 text-[#F6EBD0]">
              <button
                type="button"
                disabled={goldenSolvedPulse}
                onClick={() => setOpenBook(null)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2A1F0E]/65 px-3 py-1.5 text-xs font-medium text-[#F5E7C4] transition-colors hover:bg-[#2A1F0E]/90"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar à estante
              </button>
              <span className="font-serif text-xs tracking-wider text-[#F2D99B]/85">
                {openBook.title}
              </span>
              <button
                type="button"
                disabled={goldenSolvedPulse}
                onClick={onClose}
                className="rounded-lg bg-[#2A1F0E]/65 p-1.5 text-[#F5E7C4] hover:bg-[#2A1F0E]/90"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Physical Two-Page Antique Gold-Leaf Spread */}
            <div className="relative grid overflow-hidden rounded-xl border border-[#C6A25A]/50 bg-[#F9F2DF] text-[#2B2216] shadow-inner md:grid-cols-2">
              {/* Central Book Gutter */}
              <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#3A2B14]/20 to-transparent md:block" />

              {/* Left Illuminated Frontispiece Page */}
              <div className="relative flex min-h-[340px] flex-col items-center justify-between border-b border-[#C8B287]/50 p-7 sm:p-9 md:border-b-0 md:border-r">
                <div className="pointer-events-none absolute inset-4 rounded border border-[#B9944B]/45" />
                <div className="pointer-events-none absolute inset-5 rounded border border-[#B9944B]/22" />

                <p className="relative font-serif text-[11px] uppercase tracking-[0.26em] text-[#7D602B]">
                  Fólio I
                </p>

                <div className="relative flex flex-col items-center text-center">
                  <svg viewBox="0 0 120 120" className="h-24 w-24 text-[#9C7834]">
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeDasharray="2 3"
                    />
                    <polygon
                      points="60,16 98,38 98,82 60,104 22,82 22,38"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    />
                    <polygon
                      points="60,28 88,44 88,76 60,92 32,76 32,44"
                      fill="rgba(196,154,74,0.12)"
                      stroke="currentColor"
                      strokeWidth="1"
                    />
                    <circle cx="60" cy="60" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
                    <circle cx="60" cy="60" r="2.2" fill="currentColor" />
                  </svg>
                  <h3 className="mt-4 font-serif text-lg font-semibold text-[#3C2C14]">
                    {openBook.title}
                  </h3>
                  <p className="mt-1 font-serif text-xs italic text-[#6F5834]">
                    {openBook.subtitle}
                  </p>
                </div>

                <span className="relative font-serif text-[11px] text-[#7D653D]">
                  i
                </span>
              </div>

              {/* Right Inscription & Word Prompt Page */}
              <div className="relative flex min-h-[340px] flex-col justify-between p-7 sm:p-9">
                <div className="pointer-events-none absolute inset-4 rounded border border-[#B9944B]/45" />

                <p className="relative text-right font-serif text-[11px] uppercase tracking-[0.26em] text-[#7D602B]">
                  Inscrição
                </p>

                <div className="relative my-auto py-4">
                  <blockquote className="font-serif text-[16px] leading-[1.85] italic text-[#332512]">
                    “{GOLDEN_VOLUME_INSCRIPTION}”
                  </blockquote>

                  <form onSubmit={handleGoldenSubmit} className="mt-7 space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        autoFocus
                        autoComplete="off"
                        spellCheck={false}
                        disabled={goldenSolvedPulse}
                        value={goldenWord}
                        onChange={(e) => {
                          setGoldenWord(e.target.value);
                          if (goldenError) setGoldenError(false);
                        }}
                        placeholder="Escreva a palavra..."
                        className="w-full rounded-lg border border-[#B6934F]/55 bg-[#FFFDF7] px-3.5 py-2.5 font-serif text-sm text-[#2B2216] placeholder-[#8A7654]/60 focus:border-[#8C6825] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={goldenSolvedPulse || !goldenWord.trim()}
                        className="shrink-0 rounded-lg bg-[#6E5322] px-4 py-2.5 text-xs font-semibold tracking-wide text-[#FAF3E2] transition-colors hover:bg-[#574018] disabled:opacity-45"
                      >
                        Confirmar
                      </button>
                    </div>

                    {goldenError && (
                      <p className="font-serif text-xs italic text-[#8D3E32]">
                        Ainda não é a palavra que procuramos.
                      </p>
                    )}

                    {goldenSolvedPulse && (
                      <p className="font-serif text-xs italic text-[#7B5A18]">
                        As páginas irradiam um brilho dourado...
                      </p>
                    )}
                  </form>
                </div>

                <span className="relative text-right font-serif text-[11px] text-[#7D653D]">
                  ii
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Standard Physical Open Book Reader
    const leftPageIdx = spreadIndex * 2;
    const rightPageIdx = leftPageIdx + 1;
    const leftPage = openBook.pages[leftPageIdx];
    const rightPage = openBook.pages[rightPageIdx];
    const isBookmarkedHere = bookmarks[openBook.id] === leftPageIdx;

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0E0F]/82 p-3 sm:p-6"
        onClick={() => setOpenBook(null)}
      >
        <div
          className="panel-enter relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#F4F1EA]/16 p-3 shadow-[0_28px_80px_rgba(0,0,0,0.72)] sm:p-4"
          style={{
            background: `linear-gradient(145deg, ${openBook.spineColor} 0%, #1C201E 100%)`,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Reader Top Controls */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[#F4F1EA]">
            <button
              type="button"
              onClick={() => setOpenBook(null)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141817]/75 px-3 py-1.5 text-xs font-medium text-[#F4F1EA] transition-colors hover:bg-[#141817]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar à estante
            </button>

            <div className="hidden text-center sm:block">
              <p className="font-serif text-sm font-semibold text-[#F7F3EA]">
                {openBook.title}
              </p>
              <p className="text-[11px] text-[#F4F1EA]/65">
                {openBook.author} · {openBook.category} · {openBook.year}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleBookmark}
                title={isBookmarkedHere ? 'Remover marcador' : 'Marcar esta página'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isBookmarkedHere
                    ? 'bg-[#C49253] text-[#1C1814]'
                    : 'bg-[#141817]/75 text-[#F4F1EA]/85 hover:bg-[#141817]'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${isBookmarkedHere ? 'fill-current' : ''}`}
                />
                <span className="hidden sm:inline">
                  {isBookmarkedHere ? 'Marcado' : 'Marcar'}
                </span>
              </button>

              {openBook.isCustom && (
                <button
                  type="button"
                  onClick={() => handleDeleteCustomBook(openBook.id)}
                  title="Excluir volume personalizado"
                  className="rounded-lg bg-[#7A322A]/80 p-1.5 text-[#F8E7E5] hover:bg-[#993E34]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[#141817]/75 p-1.5 text-[#F4F1EA]/85 hover:bg-[#141817]"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Open Physical Archival Book Spread */}
          <div className="relative flex-1 overflow-y-auto rounded-xl border border-[#2C241C]/40 bg-[#FAF5E8] text-[#28221B] shadow-inner">
            {/* Subtle page-stack layered paper borders on sides */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-[#D8CEB8] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-2 bg-gradient-to-l from-[#D8CEB8] to-transparent" />
            {/* Central spine crease shadow */}
            <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-12 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#2E2419]/16 to-transparent md:block" />

            {/* Silk bookmark ribbon hanging from top edge */}
            {isBookmarkedHere && (
              <div
                className="pointer-events-none absolute right-10 top-0 z-20 h-16 w-4 bg-[#B85447] shadow-md"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)',
                }}
              />
            )}

            <div
              className={`grid min-h-[420px] transition-opacity duration-200 md:grid-cols-2 ${
                pageTurnAnim !== 'none' ? 'opacity-75' : 'opacity-100'
              }`}
            >
              {/* Left Page */}
              <article className="flex flex-col justify-between border-b border-[#D9CEB6] p-7 sm:p-9 md:border-b-0 md:border-r">
                {leftPage ? (
                  <div>
                    <div className="flex items-center justify-between border-b border-[#D9CEB6]/80 pb-2 text-[10px] uppercase tracking-[0.2em] text-[#7D6E59]">
                      <span>{leftPage.chapter || openBook.category}</span>
                      <span>{openBook.title.slice(0, 26)}</span>
                    </div>

                    <h3 className="mt-5 font-serif text-xl font-semibold leading-snug text-[#231D16]">
                      {leftPage.heading}
                    </h3>

                    <div className="mt-4 space-y-3.5 font-serif text-[14.5px] leading-[1.82] text-[#352E25]">
                      {leftPage.body.map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                    </div>

                    {leftPage.quote && (
                      <blockquote className="mt-5 border-l-2 border-[#8C7454] pl-3.5 font-serif text-sm italic leading-relaxed text-[#524536]">
                        “{leftPage.quote}”
                      </blockquote>
                    )}

                    {leftPage.diagram && leftPage.diagram !== 'none' && (
                      <figure className="mt-5 rounded-lg border border-[#DDD2BA] bg-[#F3EAD6]/70 p-3">
                        <BookDiagramSvg kind={leftPage.diagram} />
                        {leftPage.caption && (
                          <figcaption className="mt-2 text-center font-serif text-[11px] italic text-[#6B5D4A]">
                            {leftPage.caption}
                          </figcaption>
                        )}
                      </figure>
                    )}
                  </div>
                ) : (
                  <div />
                )}

                <div className="mt-6 flex items-center justify-between pt-2 font-serif text-xs text-[#7E705C]">
                  <span>{leftPageIdx + 1}</span>
                  <span className="text-[10px] uppercase tracking-widest opacity-60">
                    NEXUS Biblioteca
                  </span>
                </div>
              </article>

              {/* Right Page */}
              <article className="flex flex-col justify-between bg-[#F7F0E0]/65 p-7 sm:p-9">
                {rightPage ? (
                  <div>
                    <div className="flex items-center justify-between border-b border-[#D9CEB6]/80 pb-2 text-[10px] uppercase tracking-[0.2em] text-[#7D6E59]">
                      <span>{openBook.author}</span>
                      <span>{rightPage.chapter || openBook.year}</span>
                    </div>

                    <h3 className="mt-5 font-serif text-xl font-semibold leading-snug text-[#231D16]">
                      {rightPage.heading}
                    </h3>

                    <div className="mt-4 space-y-3.5 font-serif text-[14.5px] leading-[1.82] text-[#352E25]">
                      {rightPage.body.map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                    </div>

                    {rightPage.quote && (
                      <blockquote className="mt-5 border-l-2 border-[#8C7454] pl-3.5 font-serif text-sm italic leading-relaxed text-[#524536]">
                        “{rightPage.quote}”
                      </blockquote>
                    )}

                    {rightPage.diagram && rightPage.diagram !== 'none' && (
                      <figure className="mt-5 rounded-lg border border-[#DDD2BA] bg-[#EFE5CE]/80 p-3">
                        <BookDiagramSvg kind={rightPage.diagram} />
                        {rightPage.caption && (
                          <figcaption className="mt-2 text-center font-serif text-[11px] italic text-[#6B5D4A]">
                            {rightPage.caption}
                          </figcaption>
                        )}
                      </figure>
                    )}
                  </div>
                ) : (
                  <div className="my-auto flex flex-col items-center justify-center py-12 text-center">
                    <div
                      className="h-12 w-12 rounded-full border border-[#B8A78A]/60"
                      style={{ backgroundColor: `${openBook.spineColor}1A` }}
                    />
                    <p className="mt-4 font-serif text-sm font-semibold text-[#3C3227]">
                      Fim deste volume
                    </p>
                    <p className="mt-1 max-w-[220px] font-serif text-xs italic text-[#6E604C]">
                      {openBook.subtitle}
                    </p>
                  </div>
                )}

                <div className="mt-6 flex items-center justify-between pt-2 font-serif text-xs text-[#7E705C]">
                  <span className="text-[10px] uppercase tracking-widest opacity-60">
                    {openBook.category}
                  </span>
                  <span>{rightPage ? rightPageIdx + 1 : '—'}</span>
                </div>
              </article>
            </div>
          </div>

          {/* Bottom Page Turning Footer */}
          <div className="mt-3 flex items-center justify-between px-1 text-[#F4F1EA]">
            <button
              type="button"
              disabled={spreadIndex <= 0}
              onClick={() => turnSpread('prev')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141817]/75 px-3.5 py-1.5 text-xs font-medium text-[#F4F1EA] transition-colors hover:bg-[#141817] disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
              Página anterior
            </button>

            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalSpreads }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    soundEngine.playStep();
                    setSpreadIndex(i);
                  }}
                  aria-label={`Abertura ${i + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    spreadIndex === i
                      ? 'w-6 bg-[#E6C587]'
                      : 'w-2 bg-[#F4F1EA]/35 hover:bg-[#F4F1EA]/65'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              disabled={spreadIndex >= totalSpreads - 1}
              onClick={() => turnSpread('next')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141817]/75 px-3.5 py-1.5 text-xs font-medium text-[#F4F1EA] transition-colors hover:bg-[#141817] disabled:opacity-35"
            >
              Próxima página
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== VIEW 1: VISUAL WOODEN BOOKSHELF INTERIOR ====================
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0E0F]/80 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="panel-enter flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#F4F1EA]/15 shadow-2xl"
        style={{ backgroundColor: wood.frame }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Architectural Bookcase Cornice Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
          style={{
            borderColor: `${wood.trim}55`,
            background: `linear-gradient(180deg, ${wood.frame} 0%, ${wood.plankEdge} 100%)`,
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg border text-[#F4EFE4]"
              style={{
                borderColor: `${wood.trim}75`,
                backgroundColor: `${wood.back}BB`,
              }}
            >
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#F7F1E4]">
                {shelfTitle || meta.title}
              </h2>
              <p className="text-xs text-[#E7DAC4]/70">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Discreet Search Filter */}
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#E7DAC4]/50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar volumes..."
                className="w-44 rounded-lg border border-[#F4F1EA]/15 bg-[#16120F]/55 py-1.5 pl-8 pr-2.5 text-xs text-[#F4F1EA] placeholder-[#E7DAC4]/45 focus:border-[#D9B477] focus:outline-none"
              />
            </div>

            {!creatingBook && (
              <button
                type="button"
                onClick={() => setCreatingBook(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F4F1EA]/18 bg-[#1E1712]/60 px-3 py-1.5 text-xs font-medium text-[#F4EFE4] transition-colors hover:bg-[#1E1712]/90"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo volume
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#16120F]/50 p-2 text-[#F4EFE4]/80 transition-colors hover:bg-[#16120F]/85 hover:text-[#F4EFE4]"
              aria-label="Fechar estante"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Custom Volume Creator Drawer OR Physical Wooden Shelves */}
        {creatingBook ? (
          <form
            onSubmit={handleCreateCustomBook}
            className="flex-1 space-y-4 overflow-y-auto bg-[#F4F1EA] p-6 text-[#1E2422]"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-base font-semibold text-[#1E2422]">
                  Encadernar novo volume nesta estante
                </h3>
                <p className="text-xs text-[#1E2422]/60">
                  O livro ficará disponível diretamente nas prateleiras desta sala.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreatingBook(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-[#1E2422]/70 hover:bg-[#1E2422]/10"
              >
                Cancelar
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#1E2422]/75">Título do livro</span>
                <input
                  type="text"
                  required
                  maxLength={72}
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Ex.: Caderno de Ideias Experimentais"
                  className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-sm focus:border-[#6B8074] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#1E2422]/75">Subtítulo</span>
                <input
                  type="text"
                  maxLength={96}
                  value={draftSubtitle}
                  onChange={(e) => setDraftSubtitle(e.target.value)}
                  placeholder="Ex.: Ensaios e referências"
                  className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-sm focus:border-[#6B8074] focus:outline-none"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-xs font-medium text-[#1E2422]/75">Autor</span>
                  <input
                    type="text"
                    maxLength={48}
                    value={draftAuthor}
                    onChange={(e) => setDraftAuthor(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-sm focus:border-[#6B8074] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#1E2422]/75">Categoria</span>
                  <input
                    type="text"
                    maxLength={32}
                    value={draftCategory}
                    onChange={(e) => setDraftCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-sm focus:border-[#6B8074] focus:outline-none"
                  />
                </label>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs font-medium text-[#1E2422]/75">
                  Cor da encadernação
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {CUSTOM_SPINE_PALETTE.map((pal, idx) => (
                    <button
                      key={pal.spine}
                      type="button"
                      onClick={() => setDraftColorIdx(idx)}
                      className={`h-7 w-7 rounded-md border-2 transition-transform ${
                        draftColorIdx === idx
                          ? 'scale-110 border-[#1E2422]'
                          : 'border-transparent'
                      }`}
                      style={{
                        background: `linear-gradient(90deg, ${pal.spine} 70%, ${pal.accent} 100%)`,
                      }}
                    />
                  ))}
                </div>
              </div>
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#1E2422]/75">
                  Conteúdo das páginas (separe parágrafos por linha)
                </span>
                <textarea
                  rows={5}
                  maxLength={2400}
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  placeholder="Escreva notas, trechos, referências ou reflexões..."
                  className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 font-serif text-sm focus:border-[#6B8074] focus:outline-none"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#1E2422]/10 pt-4">
              <button
                type="button"
                onClick={() => setCreatingBook(false)}
                className="rounded-lg px-4 py-2 text-xs font-medium text-[#1E2422]/70 hover:bg-[#1E2422]/10"
              >
                Voltar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#6B8074] px-5 py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#586C61]"
              >
                Adicionar à estante
              </button>
            </div>
          </form>
        ) : (
          <div
            className="flex-1 overflow-y-auto px-4 py-5 sm:px-6"
            style={{ backgroundColor: wood.back }}
          >
            {/* Hover / Selection Editorial Preview Bar */}
            <div className="mb-4 flex min-h-[54px] items-center justify-between gap-4 rounded-xl border border-[#F4EFE4]/12 bg-[#14110E]/75 px-4 py-2.5">
              {hoveredBook ? (
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="h-8 w-2.5 shrink-0 rounded-xs"
                    style={{
                      backgroundColor: hoveredBook.spineColor,
                      borderRight: `2px solid ${hoveredBook.accentColor}`,
                    }}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-serif text-sm font-semibold text-[#F7F1E4]">
                      {hoveredBook.title}
                    </p>
                    <p className="truncate text-[11px] text-[#E4D7C1]/70">
                      {hoveredBook.author} · {hoveredBook.category} · {hoveredBook.year}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#E4D7C1]/65">
                  Passe o cursor sobre uma lombada para inspecionar e clique para abrir o volume.
                </p>
              )}

              <span className="shrink-0 font-mono text-[11px] text-[#E4D7C1]/55">
                {shelfBooks.length} {shelfBooks.length === 1 ? 'volume' : 'volumes'}
              </span>
            </div>

            {/* Individual Wooden Shelves with Books */}
            <div className="space-y-6">
              {shelves.map((rowBooks, rowIdx) => (
                <div key={rowIdx} className="relative">
                  {/* Recessed cabinet niche shadow */}
                  <div
                    className="relative flex min-h-[214px] items-end gap-1.5 overflow-x-auto rounded-t-lg px-4 pt-6 sm:gap-2 sm:px-6"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.12) 38%, rgba(0,0,0,0.28) 100%)',
                      boxShadow: 'inset 0 8px 18px rgba(0,0,0,0.45)',
                    }}
                  >
                    {rowBooks.length === 0 ? (
                      <p className="mx-auto mb-12 text-xs italic text-[#E4D7C1]/45">
                        Prateleira livre para novos volumes.
                      </p>
                    ) : (
                      rowBooks.map((book, bIdx) => {
                        const isBookmarked = bookmarks[book.id] !== undefined;
                        const slightTilt =
                          bIdx === rowBooks.length - 1 && rowBooks.length < 5
                            ? 'rotate-[-3deg] origin-bottom-left ml-1'
                            : '';

                        return (
                          <button
                            key={book.id}
                            type="button"
                            onMouseEnter={() => setHoveredBook(book)}
                            onMouseLeave={() => setHoveredBook(null)}
                            onFocus={() => setHoveredBook(book)}
                            onClick={() => handleOpenBook(book)}
                            style={{
                              width: `${Math.max(30, book.thickness + 4)}px`,
                              height: `${book.height}px`,
                              background:
                                book.motif === 'ornate_gold'
                                  ? `linear-gradient(90deg, #9C792C 0%, ${book.spineColor} 32%, #DFBE6A 56%, #8F6D25 100%)`
                                  : `linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.08) 18%, rgba(255,255,255,0) 65%, rgba(0,0,0,0.34) 100%), ${book.spineColor}`,
                            }}
                            className={`group relative flex shrink-0 flex-col items-center justify-between overflow-hidden rounded-t-[3px] border border-black/45 px-1 py-2.5 shadow-[2px_0_6px_rgba(0,0,0,0.45)] transition-all duration-200 hover:-translate-y-2.5 hover:shadow-[0_12px_20px_rgba(0,0,0,0.55)] focus:-translate-y-2.5 focus:outline-none ${slightTilt}`}
                            aria-label={`Abrir livro ${book.title}`}
                          >
                            {/* Top page-block thickness glint */}
                            <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#F5ECD7]/40" />

                            {/* Bookmark ribbon peeking from top */}
                            {isBookmarked && (
                              <span className="pointer-events-none absolute right-1 top-0 h-4 w-1.5 rounded-b-xs bg-[#C85A4B] shadow-xs" />
                            )}

                            {/* Top Editorial Spine Ornament */}
                            <div className="flex w-full flex-col items-center gap-1">
                              {(book.motif === 'bands' || book.motif === 'classic' || book.motif === 'ornate_gold') && (
                                <>
                                  <span
                                    className="h-[2px] w-full opacity-85"
                                    style={{ backgroundColor: book.accentColor }}
                                  />
                                  <span
                                    className="h-[1px] w-4/5 opacity-60"
                                    style={{ backgroundColor: book.accentColor }}
                                  />
                                </>
                              )}
                              {book.motif === 'stripe' && (
                                <span
                                  className="h-2.5 w-full opacity-85"
                                  style={{ backgroundColor: book.accentColor }}
                                />
                              )}
                              {book.motif === 'emblem' && (
                                <span
                                  className="h-2.5 w-2.5 rotate-45 border opacity-85"
                                  style={{ borderColor: book.accentColor }}
                                />
                              )}
                            </div>

                            {/* Vertical Spine Title */}
                            <span
                              className="my-1 max-h-[124px] overflow-hidden text-ellipsis whitespace-nowrap font-serif text-[10.5px] font-semibold tracking-wide"
                              style={{
                                color: book.textColor,
                                writingMode: 'vertical-rl',
                                transform: 'rotate(180deg)',
                              }}
                            >
                              {book.title}
                            </span>

                            {/* Bottom Spine Ornament / Publisher Mark */}
                            <div className="flex w-full flex-col items-center gap-1">
                              {book.motif === 'ornate_gold' ? (
                                <>
                                  <span
                                    className="h-2 w-2 rotate-45 border"
                                    style={{ borderColor: book.accentColor }}
                                  />
                                  <span
                                    className="h-[2px] w-full"
                                    style={{ backgroundColor: book.accentColor }}
                                  />
                                </>
                              ) : (
                                <>
                                  <span
                                    className="h-[1.5px] w-3/4 opacity-75"
                                    style={{ backgroundColor: book.accentColor }}
                                  />
                                  <span
                                    className="font-mono text-[7px] opacity-65"
                                    style={{ color: book.textColor }}
                                  >
                                    {book.year.slice(-2)}
                                  </span>
                                </>
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Thick Solid Wooden Shelf Plank */}
                  <div
                    className="h-4 w-full rounded-b-md border-t shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
                    style={{
                      backgroundColor: wood.plank,
                      borderTopColor: wood.trim,
                      borderBottom: `3px solid ${wood.plankEdge}`,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
