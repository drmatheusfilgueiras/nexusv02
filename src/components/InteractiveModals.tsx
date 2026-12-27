import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Edit3,
  Heart,
  Keyboard,
  Layers,
  LogOut,
  Plus,
  RefreshCw,
  Settings,
  Sliders,
  Sparkles,
  Star,
  Target,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  ActiveModal,
  AppSettings,
  CollectionItem,
  CollectionType,
  GridVisibilityMode,
  OperatingMode,
  PlacedFurniture,
  SyncStatus,
  WallCutawayMode,
  ZoneId,
} from '../types/nexus';
import { soundEngine } from '../utils/sound';
import { BookshelfReaderModal } from './BookshelfReaderModal';
import { CampusBlueprintMapModal } from './CampusBlueprintMapModal';
import {
  ComputerWorkspace,
  MicroscopeWorkspace,
  Printer3DWorkspace,
  StorageWorkspace,
  TvMediaWorkspace,
} from './ObjectWorkspacesModal';

interface InteractiveModalsProps {
  modal: ActiveModal;
  activeZoneId: ZoneId;
  operatingMode: OperatingMode;
  secretVisible: boolean;
  collections: CollectionItem[];
  campusFurniture: PlacedFurniture[];
  playerTile: { x: number; z: number };
  npcsSnapshot: Array<{
    id: string;
    name: string;
    x: number;
    z: number;
    accentColor: string;
  }>;
  npcsEnabled: boolean;
  muted: boolean;
  settings: AppSettings;
  syncStatus: SyncStatus;
  authUserEmail: string | null;
  authUserName: string | null;
  onClose: () => void;
  onSwitchModal: (next: ActiveModal) => void;
  onFocusZone: (zoneId: ZoneId) => void;
  onWalkToZone: (zoneId: ZoneId) => void;
  onOverviewCamera: () => void;
  onSecretWordSolved: () => void;
  onSaveCollectionItem: (item: CollectionItem, isNew: boolean) => void;
  onDeleteCollectionItem: (itemId: string) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleNpcs: () => void;
  onToggleMuted: () => void;
  onManualSync: () => void;
  onGoogleLogin: () => void;
  onSignOut: () => void;
}

const COLLECTION_META: Record<
  CollectionType,
  {
    title: string;
    subtitle: string;
    addLabel: string;
    defaultTag: string;
    tags: string[];
  }
> = {
  origo: {
    title: 'Vitrine da Exposição ORIGO',
    subtitle: 'Modelagem odontológica, espécimes 3D e protótipos experimentais sob vidro',
    addLabel: 'Novo espécime ORIGO',
    defaultTag: 'Anatomia',
    tags: ['Anatomia', 'Impressão 3D', 'Dentística', 'Prótese', 'Pesquisa'],
  },
  trajectory: {
    title: 'Parede da Trajetória',
    subtitle: 'Galeria emoldurada de graduação, mestrado na UFF, publicações, congressos e docência',
    addLabel: 'Novo quadro acadêmico',
    defaultTag: 'Mestrado UFF',
    tags: ['Formação', 'Mestrado UFF', 'Publicações', 'Congressos', 'Docência'],
  },
  capsule: {
    title: 'Galeria Afetiva & Cápsula do Tempo',
    subtitle: 'Quadros, copos-de-leite e memórias de Matheus & Marcio',
    addLabel: 'Nova memória emoldurada',
    defaultTag: 'Memória',
    tags: ['Casamento', 'Viagens', 'Origem', 'Memória', 'Futuro'],
  },
  events: {
    title: 'Calendário do NEXUS',
    subtitle: 'Encontros no Hall Central, apresentações, workshops e celebrações',
    addLabel: 'Agendar evento',
    defaultTag: 'Forum',
    tags: ['Forum', 'Lab', 'Academy', 'Studio', 'Garden / Living'],
  },
};

const PLANNING_TAGS = ['Meta', 'Projeto', 'Semana'] as const;
type SettingsTab = 'visual' | 'controls' | 'audio' | 'sync';

const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];
const WEEKDAY_SHORT_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const CONSTELLATIONS = [
  {
    id: 'origo',
    name: 'Constelação da Origem',
    coords: 'RA 06h 45m · Dec -22° 30′',
    note: 'Homenagem à curiosidade científica que conecta pesquisa, design e ensino.',
    stars: [
      [84, 92],
      [118, 66],
      [164, 78],
      [194, 114],
      [148, 134],
      [104, 128],
    ],
  },
  {
    id: 'serra',
    name: 'Horizonte da Serra',
    coords: 'RA 19h 12m · Dec -22° 51′',
    note: 'Céu limpo das noites na Região Serrana — silêncio, montanha e tempo lento.',
    stars: [
      [72, 146],
      [116, 116],
      [152, 84],
      [188, 108],
      [224, 138],
    ],
  },
  {
    id: 'mm',
    name: 'Estrelas Gêmeas M·M',
    coords: 'RA 21h 08m · Dec -18° 14′',
    note: 'Duas estrelas em órbita harmônica: vínculo afetivo, casa e caminhos compartilhados.',
    stars: [
      [112, 104],
      [148, 92],
      [184, 104],
      [148, 148],
    ],
  },
];

function OrigoSpecimenSvg({ tag }: { tag: string }) {
  if (tag === 'Impressão 3D') {
    return (
      <svg viewBox="0 0 140 88" className="h-20 w-full">
        {[0, 1, 2, 3].map((i) => (
          <polygon
            key={i}
            points={`70,${56 - i * 10} ${108 - i * 4},${68 - i * 10} 70,${80 - i * 10} ${32 + i * 4},${68 - i * 10}`}
            fill={i === 3 ? '#D8EFE4' : '#8EB5A5'}
            fillOpacity={0.78}
            stroke="#2D4A3F"
            strokeWidth="1.2"
          />
        ))}
      </svg>
    );
  }
  if (tag === 'Prótese' || tag === 'Dentística') {
    return (
      <svg viewBox="0 0 140 88" className="h-20 w-full">
        <path
          d="M44 26 C44 14, 62 12, 70 20 C78 12, 96 14, 96 26 C96 46, 88 74, 78 74 C73 74, 72 56, 70 56 C68 56, 67 74, 62 74 C52 74, 44 46, 44 26 Z"
          fill="#F4EFE2"
          stroke="#4F685D"
          strokeWidth="1.8"
        />
        <path
          d="M54 28 Q70 36, 86 28"
          fill="none"
          stroke="#9BB8AA"
          strokeWidth="1.3"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 140 88" className="h-20 w-full">
      <path
        d="M28 68 C28 24, 52 16, 70 16 C88 16, 112 24, 112 68"
        fill="none"
        stroke="#8FB2A3"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      {[
        [38, 60],
        [44, 42],
        [56, 28],
        [70, 24],
        [84, 28],
        [96, 42],
        [102, 60],
      ].map(([cx, cy], idx) => (
        <ellipse
          key={idx}
          cx={cx}
          cy={cy}
          rx="5.5"
          ry="7.5"
          fill="#F6F1E5"
          stroke="#3E584E"
          strokeWidth="1.3"
        />
      ))}
    </svg>
  );
}

function MemoryArtworkSvg({ tag }: { tag: string }) {
  if (tag === 'Casamento') {
    return (
      <svg viewBox="0 0 160 100" className="h-28 w-full">
        <rect width="160" height="100" fill="#2A332E" />
        {/* Calla lilies & MM Monogram */}
        <path d="M56 88 C58 64, 60 44, 54 32" stroke="#85A68E" strokeWidth="2.2" fill="none" />
        <path d="M54 20 C42 26, 42 42, 54 44 C64 40, 66 26, 54 20 Z" fill="#F7F3EA" />
        <line x1="54" y1="26" x2="54" y2="38" stroke="#E0B65E" strokeWidth="2" />
        <path d="M104 88 C102 64, 100 44, 106 32" stroke="#85A68E" strokeWidth="2.2" fill="none" />
        <path d="M106 20 C94 26, 96 40, 106 44 C118 42, 118 26, 106 20 Z" fill="#F7F3EA" />
        <line x1="106" y1="26" x2="106" y2="38" stroke="#E0B65E" strokeWidth="2" />
        <text
          x="80"
          y="58"
          textAnchor="middle"
          fontFamily="serif"
          fontSize="22"
          fill="#E8C98F"
          letterSpacing="3"
        >
          M·M
        </text>
      </svg>
    );
  }
  if (tag === 'Viagens') {
    return (
      <svg viewBox="0 0 160 100" className="h-28 w-full">
        <rect width="160" height="100" fill="#DCE5E8" />
        <circle cx="118" cy="26" r="12" fill="#F2C886" />
        <path d="M0 78 L42 42 L82 68 L118 36 L160 72 L160 100 L0 100 Z" fill="#6F8A7B" />
        <path d="M0 86 L54 58 L104 82 L144 56 L160 70 L160 100 L0 100 Z" fill="#465D52" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 100" className="h-28 w-full">
      <rect width="160" height="100" fill="#ECE4D4" />
      <rect x="26" y="18" width="108" height="64" fill="none" stroke="#9C7A5B" strokeWidth="1.2" />
      <polygon points="80,28 104,42 104,64 80,76 56,64 56,42" fill="#6B8074" fillOpacity="0.24" stroke="#53685D" strokeWidth="1.4" />
      <circle cx="80" cy="52" r="5" fill="#9C7A5B" />
    </svg>
  );
}

/**
 * Extracts a day-of-month (1..31) from loose date labels like "14/05", "Dia 18", "Quinta · 19h", etc.
 */
function inferDayForEvent(item: CollectionItem, idx: number): number {
  const m = item.dateLabel.match(/\b([1-2]?[0-9]|3[01])\b/);
  if (m) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 28) return n;
  }
  return ((idx * 5 + 4) % 26) + 2;
}

export function InteractiveModals({
  modal,
  activeZoneId,
  operatingMode,
  secretVisible,
  collections,
  campusFurniture,
  playerTile,
  npcsSnapshot,
  npcsEnabled,
  muted,
  settings,
  syncStatus,
  authUserEmail,
  authUserName,
  onClose,
  onSwitchModal,
  onFocusZone,
  onWalkToZone,
  onOverviewCamera,
  onSecretWordSolved,
  onSaveCollectionItem,
  onDeleteCollectionItem,
  onUpdateSettings,
  onToggleNpcs,
  onToggleMuted,
  onManualSync,
  onGoogleLogin,
  onSignOut,
}: InteractiveModalsProps) {
  // Delegate dedicated bespoke workspaces immediately
  if (modal.type === 'bookshelf') {
    return (
      <BookshelfReaderModal
        shelfId={modal.shelfId}
        shelfTitle={modal.shelfTitle}
        onClose={onClose}
        onSecretWordSolved={onSecretWordSolved}
      />
    );
  }
  if (modal.type === 'computer') {
    return (
      <ComputerWorkspace
        deviceName={modal.deviceName}
        zoneId={modal.zoneId}
        collections={collections}
        onSwitchModal={onSwitchModal}
        onClose={onClose}
      />
    );
  }
  if (modal.type === 'microscope') {
    return <MicroscopeWorkspace onClose={onClose} />;
  }
  if (modal.type === 'printer3d') {
    return (
      <Printer3DWorkspace
        onSaveCollectionItem={onSaveCollectionItem}
        onClose={onClose}
      />
    );
  }
  if (modal.type === 'tv') {
    return <TvMediaWorkspace onClose={onClose} />;
  }
  if (modal.type === 'storage') {
    return (
      <StorageWorkspace
        storageKind={modal.storageKind}
        furnitureName={modal.furnitureName}
        zoneId={modal.zoneId}
        onSwitchModal={onSwitchModal}
        onClose={onClose}
      />
    );
  }

  if (modal.type === 'totem') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0E0F]/82 p-3 sm:p-5"
        onClick={onClose}
      >
        <div
          className="panel-enter w-full max-w-5xl overflow-hidden rounded-2xl border border-[#1E2422]/22 bg-[#F4F1EA] text-[#1E2422] shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <CampusBlueprintMapModal
            activeZoneId={activeZoneId}
            operatingMode={operatingMode}
            secretVisible={secretVisible}
            campusFurniture={campusFurniture}
            playerTile={playerTile}
            npcsSnapshot={npcsSnapshot}
            npcsEnabled={npcsEnabled}
            onClose={onClose}
            onWalkToZone={onWalkToZone}
            onFocusZone={onFocusZone}
            onOverviewCamera={onOverviewCamera}
          />
        </div>
      </div>
    );
  }

  if (modal.type === 'avatar') {
    return null;
  }

  return (
    <InteractiveModalsBody
      modal={modal}
      collections={collections}
      npcsEnabled={npcsEnabled}
      muted={muted}
      settings={settings}
      syncStatus={syncStatus}
      authUserEmail={authUserEmail}
      authUserName={authUserName}
      onClose={onClose}
      onSaveCollectionItem={onSaveCollectionItem}
      onDeleteCollectionItem={onDeleteCollectionItem}
      onUpdateSettings={onUpdateSettings}
      onToggleNpcs={onToggleNpcs}
      onToggleMuted={onToggleMuted}
      onManualSync={onManualSync}
      onGoogleLogin={onGoogleLogin}
      onSignOut={onSignOut}
    />
  );
}

type BodyModal = Exclude<
  ActiveModal,
  | { type: 'bookshelf'; shelfId: never; shelfTitle: string }
  | { type: 'computer'; deviceName: string; zoneId: ZoneId }
  | { type: 'microscope' }
  | { type: 'printer3d' }
  | { type: 'tv' }
  | { type: 'storage'; storageKind: 'sideboard' | 'wardrobe' | 'desk'; furnitureName: string; zoneId: ZoneId }
  | { type: 'totem' }
  | { type: 'avatar' }
>;

function InteractiveModalsBody({
  modal,
  collections,
  npcsEnabled,
  muted,
  settings,
  syncStatus,
  authUserEmail,
  authUserName,
  onClose,
  onSaveCollectionItem,
  onDeleteCollectionItem,
  onUpdateSettings,
  onToggleNpcs,
  onToggleMuted,
  onManualSync,
  onGoogleLogin,
  onSignOut,
}: Pick<
  InteractiveModalsProps,
  | 'collections'
  | 'npcsEnabled'
  | 'muted'
  | 'settings'
  | 'syncStatus'
  | 'authUserEmail'
  | 'authUserName'
  | 'onClose'
  | 'onSaveCollectionItem'
  | 'onDeleteCollectionItem'
  | 'onUpdateSettings'
  | 'onToggleNpcs'
  | 'onToggleMuted'
  | 'onManualSync'
  | 'onGoogleLogin'
  | 'onSignOut'
> & {
  modal: BodyModal;
}) {
  const [filterTag, setFilterTag] = useState<string>('Todos');
  const [editingItem, setEditingItem] = useState<CollectionItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [inspectedItem, setInspectedItem] = useState<CollectionItem | null>(null);

  // Calendar state
  const nowDate = useMemo(() => new Date(), []);
  const [calYear, setCalYear] = useState(nowDate.getFullYear());
  const [calMonth, setCalMonth] = useState(nowDate.getMonth());
  const [selectedDay, setSelectedDay] = useState(nowDate.getDate());

  // Planning pinboard draft state
  const [planDraftTitle, setPlanDraftTitle] = useState('');
  const [planDraftSub, setPlanDraftSub] = useState('');
  const [planDraftDate, setPlanDraftDate] = useState('Esta semana');
  const [planDraftTag, setPlanDraftTag] = useState<'Meta' | 'Projeto' | 'Semana'>('Meta');
  const [planDraftDesc, setPlanDraftDesc] = useState('');

  // Settings tab
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('visual');

  // Observatory telescope state
  const [constellationIdx, setConstellationIdx] = useState(0);
  const [dreamTitle, setDreamTitle] = useState('');
  const [dreamDesc, setDreamDesc] = useState('');
  const [dreamSaved, setDreamSaved] = useState(false);

  // Shared inline form when creating/editing any Firebase collection item
  const renderCollectionEditor = (type: CollectionType) => {
    if (!editingItem) return null;
    const meta = COLLECTION_META[type];
    const handleFormSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingItem.title.trim()) return;
      onSaveCollectionItem(editingItem, isCreating);
      setEditingItem(null);
      setIsCreating(false);
    };

    return (
      <form onSubmit={handleFormSubmit} className="space-y-4 overflow-y-auto p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-base font-semibold text-[#1E2422]">
            {isCreating ? meta.addLabel : 'Editar registro'}
          </h3>
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setIsCreating(false);
            }}
            className="rounded-lg px-3 py-1 text-xs font-medium text-[#1E2422]/65 hover:bg-[#1E2422]/10"
          >
            Voltar
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="text-xs font-medium text-[#1E2422]/75">Título</span>
            <input
              type="text"
              required
              maxLength={90}
              value={editingItem.title}
              onChange={(e) =>
                setEditingItem({ ...editingItem, title: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-sm text-[#1E2422] focus:border-[#6B8074] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#1E2422]/75">Subtítulo / Local</span>
            <input
              type="text"
              maxLength={90}
              value={editingItem.subtitle}
              onChange={(e) =>
                setEditingItem({ ...editingItem, subtitle: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-sm text-[#1E2422] focus:border-[#6B8074] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#1E2422]/75">Data ou período</span>
            <input
              type="text"
              maxLength={40}
              value={editingItem.dateLabel}
              onChange={(e) =>
                setEditingItem({ ...editingItem, dateLabel: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-sm text-[#1E2422] focus:border-[#6B8074] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#1E2422]/75">Categoria</span>
            <select
              value={editingItem.tag}
              onChange={(e) =>
                setEditingItem({ ...editingItem, tag: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-sm text-[#1E2422] focus:border-[#6B8074] focus:outline-none"
            >
              {meta.tags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 self-end pb-2">
            <input
              type="checkbox"
              checked={editingItem.featured}
              onChange={(e) =>
                setEditingItem({ ...editingItem, featured: e.target.checked })
              }
              className="h-4 w-4 accent-[#6B8074]"
            />
            <span className="text-xs font-medium text-[#1E2422]/80">Destaque</span>
          </label>
          <label className="block sm:col-span-2">
            <span className="text-xs font-medium text-[#1E2422]/75">Descrição</span>
            <textarea
              rows={3}
              maxLength={500}
              value={editingItem.description}
              onChange={(e) =>
                setEditingItem({ ...editingItem, description: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-sm text-[#1E2422] focus:border-[#6B8074] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#1E2422]/10 pt-4">
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setIsCreating(false);
            }}
            className="rounded-lg px-4 py-2 text-xs font-medium text-[#1E2422]/70 hover:bg-[#1E2422]/10"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="rounded-lg bg-[#6B8074] px-5 py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#586C61]"
          >
            Salvar registro
          </button>
        </div>
      </form>
    );
  };

  // ==================== 1. FUNCTIONAL MONTHLY CALENDAR ('events') ====================
  const renderCalendarModal = () => {
    const eventItems = collections.filter(
      (c) =>
        c.collectionType === 'events' &&
        !PLANNING_TAGS.includes(c.tag as 'Meta' | 'Projeto' | 'Semana')
    );

    const firstWeekday = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const eventsByDay = new Map<number, CollectionItem[]>();
    eventItems.forEach((ev, idx) => {
      const d = Math.min(daysInMonth, inferDayForEvent(ev, idx));
      const arr = eventsByDay.get(d) || [];
      arr.push(ev);
      eventsByDay.set(d, arr);
    });

    const selectedDayEvents = eventsByDay.get(selectedDay) || [];

    const openCreateForDay = () => {
      setIsCreating(true);
      setEditingItem({
        id: `ev_${Date.now()}`,
        collectionType: 'events',
        title: '',
        subtitle: 'Hall Central · NEXUS',
        description: '',
        tag: 'Forum',
        dateLabel: `${String(selectedDay).padStart(2, '0')}/${String(calMonth + 1).padStart(2, '0')} · 18h`,
        featured: false,
      });
    };

    const stepMonth = (delta: number) => {
      soundEngine.playStep();
      let m = calMonth + delta;
      let y = calYear;
      if (m < 0) {
        m = 11;
        y -= 1;
      } else if (m > 11) {
        m = 0;
        y += 1;
      }
      setCalMonth(m);
      setCalYear(y);
      setSelectedDay(1);
    };

    return (
      <div className="flex max-h-[86vh] flex-col">
        <div className="flex items-center justify-between border-b border-[#1E2422]/10 bg-[#ECE7DC] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-5 w-5 text-[#6B8074]" />
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#1E2422]">
                Calendário do NEXUS
              </h2>
              <p className="text-xs text-[#1E2422]/60">
                Navegue pelos dias e gerencie encontros, defesas e atividades do campus
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#1E2422]/60 hover:bg-[#1E2422]/10"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {editingItem ? (
          renderCollectionEditor('events')
        ) : (
          <div className="grid flex-1 gap-5 overflow-y-auto p-6 md:grid-cols-[1.2fr_0.95fr]">
            {/* Monthly Calendar Grid */}
            <div className="rounded-xl border border-[#1E2422]/12 bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => stepMonth(-1)}
                  className="rounded-lg p-1.5 text-[#1E2422]/70 hover:bg-[#ECE7DC]"
                  aria-label="Mês anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <h3 className="font-serif text-base font-semibold text-[#1E2422]">
                  {MONTH_NAMES_PT[calMonth]} {calYear}
                </h3>
                <button
                  type="button"
                  onClick={() => stepMonth(1)}
                  className="rounded-lg p-1.5 text-[#1E2422]/70 hover:bg-[#ECE7DC]"
                  aria-label="Próximo mês"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-[#1E2422]/45">
                {WEEKDAY_SHORT_PT.map((w) => (
                  <div key={w} className="py-1">
                    {w}
                  </div>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-1">
                {Array.from({ length: firstWeekday }).map((_, i) => (
                  <div key={`pad_${i}`} className="h-11" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const dayEvents = eventsByDay.get(day) || [];
                  const isToday =
                    day === nowDate.getDate() &&
                    calMonth === nowDate.getMonth() &&
                    calYear === nowDate.getFullYear();
                  const isSel = day === selectedDay;

                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedDay(day);
                      }}
                      className={`relative flex h-11 flex-col items-center justify-center rounded-lg border text-xs transition-colors ${
                        isSel
                          ? 'border-[#1E2422] bg-[#1E2422] font-semibold text-[#F4F1EA]'
                          : isToday
                            ? 'border-[#6B8074] bg-[#6B8074]/14 font-semibold text-[#1E2422]'
                            : 'border-transparent bg-[#FAF8F4] text-[#1E2422]/85 hover:border-[#1E2422]/20'
                      }`}
                    >
                      <span>{day}</span>
                      {dayEvents.length > 0 && (
                        <span className="mt-0.5 flex gap-0.5">
                          {dayEvents.slice(0, 3).map((ev) => (
                            <span
                              key={ev.id}
                              className={`h-1.5 w-1.5 rounded-full ${
                                isSel ? 'bg-[#E5B874]' : 'bg-[#6B8074]'
                              }`}
                            />
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Day Inspector & Event List */}
            <div className="flex flex-col justify-between rounded-xl border border-[#1E2422]/12 bg-white p-4">
              <div>
                <div className="flex items-center justify-between border-b border-[#1E2422]/10 pb-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B8074]">
                      Dia {String(selectedDay).padStart(2, '0')} de {MONTH_NAMES_PT[calMonth]}
                    </p>
                    <p className="text-xs text-[#1E2422]/55">
                      {selectedDayEvents.length === 0
                        ? 'Sem compromissos neste dia'
                        : `${selectedDayEvents.length} atividade(s) agendada(s)`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openCreateForDay}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#6B8074] px-2.5 py-1.5 text-xs font-semibold text-[#F4F1EA] hover:bg-[#586C61]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agendar
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  {selectedDayEvents.length > 0 ? (
                    selectedDayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-lg border border-[#1E2422]/10 bg-[#FAF8F4] p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#587265]">
                              {ev.tag} · {ev.dateLabel}
                            </span>
                            <h4 className="mt-0.5 text-sm font-semibold text-[#1E2422]">
                              {ev.title}
                            </h4>
                            {ev.subtitle && (
                              <p className="text-[11px] text-[#1E2422]/60">{ev.subtitle}</p>
                            )}
                          </div>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setIsCreating(false);
                                setEditingItem(ev);
                              }}
                              className="rounded p-1 text-[#1E2422]/50 hover:bg-[#1E2422]/10"
                              aria-label="Editar"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCollectionItem(ev.id)}
                              className="rounded p-1 text-[#1E2422]/50 hover:bg-[#B85D53]/15 hover:text-[#963C32]"
                              aria-label="Excluir"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        {ev.description && (
                          <p className="mt-1.5 text-xs leading-relaxed text-[#1E2422]/75">
                            {ev.description}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="rounded-lg border border-dashed border-[#1E2422]/15 bg-[#FAF8F4]/70 p-4 text-center">
                      <p className="text-xs text-[#1E2422]/60">
                        Clique em “Agendar” para marcar um evento nesta data ou selecione os dias destacados no calendário.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Compact upcoming list */}
              {eventItems.length > 0 && (
                <div className="mt-4 border-t border-[#1E2422]/10 pt-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1E2422]/50">
                    Todos os eventos do campus ({eventItems.length})
                  </p>
                  <div className="mt-1.5 max-h-28 space-y-1 overflow-y-auto">
                    {eventItems.map((ev, idx) => {
                      const d = Math.min(daysInMonth, inferDayForEvent(ev, idx));
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setSelectedDay(d)}
                          className="flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-xs hover:bg-[#ECE7DC]"
                        >
                          <span className="truncate font-medium text-[#1E2422]">
                            {ev.title}
                          </span>
                          <span className="ml-2 shrink-0 font-mono text-[10px] text-[#6B8074]">
                            Dia {d}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==================== 2. VISUAL STRATEGY PINBOARD ('planning') ====================
  const renderPlanningPinboard = () => {
    const planningItems = collections.filter(
      (c) =>
        c.collectionType === 'events' &&
        PLANNING_TAGS.includes(c.tag as 'Meta' | 'Projeto' | 'Semana')
    );
    const completedCount = planningItems.filter((i) => i.featured).length;
    const pct =
      planningItems.length > 0
        ? Math.round((completedCount / planningItems.length) * 100)
        : 0;

    const handleAddPlan = (e: React.FormEvent) => {
      e.preventDefault();
      if (!planDraftTitle.trim()) return;
      onSaveCollectionItem(
        {
          id: `plan_${Date.now()}`,
          collectionType: 'events',
          title: planDraftTitle.trim().slice(0, 90),
          subtitle: planDraftSub.trim().slice(0, 90) || 'Quadro Estratégico',
          description: planDraftDesc.trim().slice(0, 500),
          tag: planDraftTag,
          dateLabel: planDraftDate.trim().slice(0, 40) || '2026',
          featured: false,
        },
        true
      );
      setPlanDraftTitle('');
      setPlanDraftSub('');
      setPlanDraftDesc('');
    };

    const columns: Array<{
      tag: 'Meta' | 'Projeto' | 'Semana';
      title: string;
      noteBg: string;
      pinColor: string;
    }> = [
      { tag: 'Meta', title: 'Metas & Horizonte', noteBg: '#FBF2D8', pinColor: '#C48A3D' },
      { tag: 'Projeto', title: 'Projetos Ativos', noteBg: '#E4F0E9', pinColor: '#4E7D67' },
      { tag: 'Semana', title: 'Ritmo da Semana', noteBg: '#E7EEF6', pinColor: '#5B7C9E' },
    ];

    return (
      <div className="flex max-h-[88vh] flex-col">
        <div className="flex items-center justify-between border-b border-[#3A2D22]/15 bg-[#3B2E24] px-6 py-4 text-[#F6EFE4]">
          <div className="flex items-center gap-3">
            <Target className="h-5 w-5 text-[#E5B874]" />
            <div>
              <h2 className="font-serif text-lg font-semibold">
                Quadro Visual de Planejamento
              </h2>
              <p className="text-xs text-[#E5D7C3]/70">
                Anotações afixadas por metas, projetos e ritmo semanal
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg bg-black/25 px-3 py-1.5 text-xs sm:flex">
              <span className="text-[#E5D7C3]/75">Progresso</span>
              <span className="font-mono font-semibold text-[#E5B874]">{pct}%</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#F6EFE4]/70 hover:bg-white/10"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Cork/Linen Pinboard Body */}
        <div
          className="flex-1 space-y-5 overflow-y-auto p-5"
          style={{
            backgroundColor: '#D9CBB6',
            backgroundImage:
              'radial-gradient(rgba(74,56,38,0.12) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        >
          {/* Three Visual Sticky-Note Columns */}
          <div className="grid gap-4 md:grid-cols-3">
            {columns.map((col) => {
              const colItems = planningItems.filter((i) => i.tag === col.tag);
              return (
                <div
                  key={col.tag}
                  className="flex flex-col gap-2.5 rounded-xl border border-[#5B4734]/20 bg-[#EFE6D7]/70 p-3.5"
                >
                  <div className="flex items-center justify-between border-b border-[#5B4734]/15 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#3A2E22]">
                      {col.title}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#6A5745]">
                      {colItems.length}
                    </span>
                  </div>

                  {colItems.length === 0 ? (
                    <p className="py-6 text-center text-xs italic text-[#6A5745]/75">
                      Nenhum cartão afixado ainda.
                    </p>
                  ) : (
                    colItems.map((item) => (
                      <div
                        key={item.id}
                        style={{ backgroundColor: col.noteBg }}
                        className="relative rounded-lg border border-[#3A2E22]/15 p-3 shadow-[0_4px_10px_rgba(45,35,24,0.12)] transition-transform hover:-translate-y-0.5"
                      >
                        {/* Pinhead */}
                        <span
                          className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border border-black/25 shadow-xs"
                          style={{ backgroundColor: col.pinColor }}
                        />
                        <div className="mt-1 flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onSaveCollectionItem(
                                { ...item, featured: !item.featured },
                                false
                              )
                            }
                            className={`mt-0.5 shrink-0 ${
                              item.featured
                                ? 'text-[#4E7D67]'
                                : 'text-[#3A2E22]/30 hover:text-[#3A2E22]/65'
                            }`}
                            title={item.featured ? 'Reabrir' : 'Concluir'}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-semibold leading-snug ${
                                item.featured
                                  ? 'text-[#3A2E22]/45 line-through'
                                  : 'text-[#251E17]'
                              }`}
                            >
                              {item.title}
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] text-[#5C4E3F]">
                              {item.dateLabel} · {item.subtitle}
                            </p>
                            {item.description && (
                              <p className="mt-1 text-[11px] leading-relaxed text-[#463B30]">
                                {item.description}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteCollectionItem(item.id)}
                            className="rounded p-1 text-[#3A2E22]/35 hover:bg-[#B85D53]/15 hover:text-[#963C32]"
                            aria-label="Remover cartão"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>

          {/* Pin New Card Form */}
          <form
            onSubmit={handleAddPlan}
            className="rounded-xl border border-[#5B4734]/20 bg-[#FAF6EE] p-4 shadow-sm"
          >
            <p className="text-xs font-semibold text-[#2C241B]">
              Afixar novo cartão no quadro
            </p>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-12">
              <input
                type="text"
                required
                maxLength={90}
                value={planDraftTitle}
                onChange={(e) => setPlanDraftTitle(e.target.value)}
                placeholder="Ex.: Revisar artigo científico ou protótipo..."
                className="rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-xs text-[#1E2422] focus:border-[#6B8074] focus:outline-none sm:col-span-5"
              />
              <select
                value={planDraftTag}
                onChange={(e) =>
                  setPlanDraftTag(e.target.value as 'Meta' | 'Projeto' | 'Semana')
                }
                className="rounded-lg border border-[#1E2422]/15 bg-white px-2.5 py-2 text-xs text-[#1E2422] focus:border-[#6B8074] focus:outline-none sm:col-span-2"
              >
                <option value="Meta">Meta</option>
                <option value="Projeto">Projeto</option>
                <option value="Semana">Semana</option>
              </select>
              <input
                type="text"
                maxLength={40}
                value={planDraftDate}
                onChange={(e) => setPlanDraftDate(e.target.value)}
                placeholder="Prazo"
                className="rounded-lg border border-[#1E2422]/15 bg-white px-2.5 py-2 text-xs text-[#1E2422] focus:border-[#6B8074] focus:outline-none sm:col-span-2"
              />
              <input
                type="text"
                maxLength={140}
                value={planDraftDesc}
                onChange={(e) => setPlanDraftDesc(e.target.value)}
                placeholder="Nota curta..."
                className="rounded-lg border border-[#1E2422]/15 bg-white px-3 py-2 text-xs text-[#1E2422] focus:border-[#6B8074] focus:outline-none sm:col-span-3"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#2C241B] px-3 py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#3F3428] sm:col-span-12 md:col-span-3"
              >
                <Plus className="h-3.5 w-3.5" />
                Afixar cartão
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // ==================== 3. MUSEUM EXHIBITION WALL ('trajectory') ====================
  const renderTrajectoryGallery = () => {
    const meta = COLLECTION_META.trajectory;
    const items = collections.filter((c) => c.collectionType === 'trajectory');
    const filtered =
      filterTag === 'Todos' ? items : items.filter((i) => i.tag === filterTag);

    return (
      <div className="flex max-h-[86vh] flex-col">
        <div className="flex items-center justify-between border-b border-[#1E2422]/15 bg-[#202624] px-6 py-4 text-[#F4F1EA]">
          <div>
            <h2 className="font-serif text-lg font-semibold">{meta.title}</h2>
            <p className="text-xs text-[#F4F1EA]/65">{meta.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            {!editingItem && (
              <button
                type="button"
                onClick={() => {
                  setIsCreating(true);
                  setEditingItem({
                    id: `traj_${Date.now()}`,
                    collectionType: 'trajectory',
                    title: '',
                    subtitle: 'UFF · Odontologia',
                    description: '',
                    tag: meta.defaultTag,
                    dateLabel: '2026',
                    featured: false,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B8074] px-3 py-1.5 text-xs font-semibold text-[#F4F1EA] hover:bg-[#586C61]"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo quadro
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#F4F1EA]/65 hover:bg-white/10"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {editingItem ? (
          renderCollectionEditor('trajectory')
        ) : (
          <div className="flex-1 overflow-y-auto bg-[#E9E3D7] p-6">
            {/* Filter strip */}
            <div className="mb-5 flex flex-wrap gap-1.5">
              {['Todos', ...meta.tags].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterTag(t)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    filterTag === t
                      ? 'bg-[#202624] text-[#F4F1EA]'
                      : 'bg-white/75 text-[#1E2422]/75 hover:bg-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Museum Wall Rail + Framed Academic Plaques */}
            <div className="relative border-t-4 border-[#9C8262] pt-6">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((item) => (
                  <div
                    key={item.id}
                    className="group relative flex flex-col justify-between rounded-md border-[6px] border-[#4A3828] bg-[#FAF6EC] p-4 shadow-[0_12px_24px_rgba(30,24,18,0.18)]"
                  >
                    {/* Hanging wire from museum rail */}
                    <span className="pointer-events-none absolute -top-7 left-1/2 h-6 w-px -translate-x-1/2 bg-[#7A6854]/60" />

                    <div>
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-[#7E6B53]">
                        <span>{item.tag}</span>
                        <span className="font-mono">{item.dateLabel}</span>
                      </div>
                      <h3 className="mt-2.5 font-serif text-base font-semibold leading-snug text-[#1E2422]">
                        {item.title}
                      </h3>
                      {item.subtitle && (
                        <p className="mt-0.5 text-xs font-medium text-[#5A6E63]">
                          {item.subtitle}
                        </p>
                      )}
                      {item.description && (
                        <p className="mt-2.5 text-xs leading-relaxed text-[#3E372E]">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {/* Brass Museum Nameplate Footer */}
                    <div className="mt-4 flex items-center justify-between border-t border-[#D8CBB4] pt-2.5">
                      <span className="rounded bg-[#C9A66B]/25 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#6F5528]">
                        {item.featured ? '★ Marco Principal' : 'Acervo Acadêmico'}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsCreating(false);
                            setEditingItem(item);
                          }}
                          className="rounded p-1 text-[#1E2422]/45 hover:bg-[#1E2422]/10 hover:text-[#1E2422]"
                          aria-label="Editar"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCollectionItem(item.id)}
                          className="rounded p-1 text-[#1E2422]/45 hover:bg-[#B85D53]/15 hover:text-[#963C32]"
                          aria-label="Excluir"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==================== 4. ILLUMINATED GLASS VITRINE ('origo') ====================
  const renderOrigoVitrine = () => {
    const meta = COLLECTION_META.origo;
    const items = collections.filter((c) => c.collectionType === 'origo');
    const filtered =
      filterTag === 'Todos' ? items : items.filter((i) => i.tag === filterTag);

    return (
      <div className="flex max-h-[86vh] flex-col">
        <div className="flex items-center justify-between border-b border-[#5B8072]/25 bg-[#192421] px-6 py-4 text-[#F4F1EA]">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-[#8BC9AE]" />
            <div>
              <h2 className="font-serif text-lg font-semibold">{meta.title}</h2>
              <p className="text-xs text-[#C7DDD4]/70">{meta.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!editingItem && (
              <button
                type="button"
                onClick={() => {
                  setIsCreating(true);
                  setEditingItem({
                    id: `origo_${Date.now()}`,
                    collectionType: 'origo',
                    title: '',
                    subtitle: 'ORIGO Lab · Modelo 3D',
                    description: '',
                    tag: meta.defaultTag,
                    dateLabel: '2026',
                    featured: false,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5B8072] px-3 py-1.5 text-xs font-semibold text-[#F4F1EA] hover:bg-[#49695D]"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo espécime
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#F4F1EA]/65 hover:bg-white/10"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {editingItem ? (
          renderCollectionEditor('origo')
        ) : (
          <div className="flex-1 overflow-y-auto bg-[#131B19] p-6 text-[#F4F1EA]">
            <div className="mb-5 flex flex-wrap gap-1.5">
              {['Todos', ...meta.tags].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterTag(t)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    filterTag === t
                      ? 'bg-[#8BC9AE] text-[#141E1B]'
                      : 'bg-[#1D2926] text-[#C7DDD4]/75 hover:bg-[#243430]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#8BC9AE]/25 bg-gradient-to-b from-[#1E2C28] to-[#17211E] shadow-lg"
                >
                  {/* Illuminated Glass Dome Specimen Stage */}
                  <div className="relative border-b border-[#8BC9AE]/18 bg-[radial-gradient(circle_at_50%_20%,rgba(139,201,174,0.22),transparent_72%)] px-4 py-4">
                    <OrigoSpecimenSvg tag={item.tag} />
                    <span className="absolute right-2.5 top-2.5 rounded bg-[#0E1412]/70 px-2 py-0.5 font-mono text-[10px] text-[#9ED6BE]">
                      {item.tag}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="font-serif text-sm font-semibold text-[#F4F1EA]">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#9ED6BE]/80">
                        {item.subtitle} · {item.dateLabel}
                      </p>
                      {item.description && (
                        <p className="mt-2 text-xs leading-relaxed text-[#F4F1EA]/70">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[#F4F1EA]/10 pt-2.5">
                      <span className="text-[10px] text-[#E5B874]">
                        {item.featured ? '★ Em destaque na vitrine' : 'Espécime catalogado'}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsCreating(false);
                            setEditingItem(item);
                          }}
                          className="rounded p-1 text-[#F4F1EA]/55 hover:bg-white/10"
                          aria-label="Editar"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCollectionItem(item.id)}
                          className="rounded p-1 text-[#F4F1EA]/55 hover:bg-[#B85D53]/25 hover:text-[#F2ACA4]"
                          aria-label="Excluir"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==================== 5. ENLARGED FRAMED MEMORY GALLERY ('capsule') ====================
  const renderCapsuleGallery = () => {
    const meta = COLLECTION_META.capsule;
    const items = collections.filter((c) => c.collectionType === 'capsule');

    return (
      <div className="flex max-h-[88vh] flex-col">
        <div className="flex items-center justify-between border-b border-[#B57A63]/20 bg-[#2C2320] px-6 py-4 text-[#F8F1E7]">
          <div className="flex items-center gap-2.5">
            <Heart className="h-5 w-5 text-[#E3A68B]" />
            <div>
              <h2 className="font-serif text-lg font-semibold">
                {modal.type === 'capsule' && modal.focusKind === 'monogram'
                  ? 'Quadros Afetivos · Monograma M·M'
                  : meta.title}
              </h2>
              <p className="text-xs text-[#EBDCD0]/70">{meta.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!editingItem && (
              <button
                type="button"
                onClick={() => {
                  setIsCreating(true);
                  setEditingItem({
                    id: `cap_${Date.now()}`,
                    collectionType: 'capsule',
                    title: '',
                    subtitle: 'Matheus & Marcio',
                    description: '',
                    tag: 'Memória',
                    dateLabel: '2026',
                    featured: false,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#B57A63] px-3 py-1.5 text-xs font-semibold text-[#FAF5EE] hover:bg-[#9C6550]"
              >
                <Plus className="h-3.5 w-3.5" />
                Guardar memória
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#F8F1E7]/65 hover:bg-white/10"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {editingItem ? (
          renderCollectionEditor('capsule')
        ) : inspectedItem ? (
          <div className="flex-1 overflow-y-auto bg-[#EFE8DC] p-6">
            <button
              type="button"
              onClick={() => setInspectedItem(null)}
              className="mb-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1E2422]/10 px-3 py-1.5 text-xs font-medium text-[#1E2422] hover:bg-[#1E2422]/15"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Voltar à galeria
            </button>
            <div className="mx-auto max-w-xl overflow-hidden rounded-lg border-[10px] border-[#594232] bg-[#FAF6EE] p-5 shadow-2xl">
              <div className="overflow-hidden rounded border border-[#1E2422]/15">
                <MemoryArtworkSvg tag={inspectedItem.tag} />
              </div>
              <div className="mt-4 text-center">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9C6A54]">
                  {inspectedItem.tag} · {inspectedItem.dateLabel}
                </span>
                <h3 className="mt-1 font-serif text-xl font-semibold text-[#1E2422]">
                  {inspectedItem.title}
                </h3>
                <p className="text-xs text-[#1E2422]/60">{inspectedItem.subtitle}</p>
                <p className="mt-3 font-serif text-sm leading-relaxed text-[#332B24]">
                  {inspectedItem.description}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto bg-[#EFE8DC] p-6">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-md border-[7px] border-[#5B4433] bg-[#FAF6EE] p-3 shadow-[0_10px_22px_rgba(35,25,18,0.16)]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setInspectedItem(item);
                    }}
                    className="group text-left"
                  >
                    <div className="overflow-hidden rounded-xs border border-[#1E2422]/12">
                      <MemoryArtworkSvg tag={item.tag} />
                    </div>
                    <div className="mt-3">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9C6A54]">
                        {item.tag} · {item.dateLabel}
                      </span>
                      <h3 className="mt-0.5 font-serif text-sm font-semibold text-[#1E2422] group-hover:text-[#6B8074]">
                        {item.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-[#4A4037]">
                        {item.description}
                      </p>
                    </div>
                  </button>

                  <div className="mt-3 flex items-center justify-between border-t border-[#1E2422]/10 pt-2">
                    <span className="text-[10px] text-[#1E2422]/50">
                      Clique para ampliar
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreating(false);
                          setEditingItem(item);
                        }}
                        className="rounded p-1 text-[#1E2422]/45 hover:bg-[#1E2422]/10"
                        aria-label="Editar"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCollectionItem(item.id)}
                        className="rounded p-1 text-[#1E2422]/45 hover:bg-[#B85D53]/15 hover:text-[#963C32]"
                        aria-label="Excluir"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==================== 6. OBSERVATORY TELESCOPE EYEPIECE ('telescope') ====================
  const renderTelescopeModal = () => {
    const activeConst = CONSTELLATIONS[constellationIdx];

    return (
      <div className="flex max-h-[88vh] flex-col bg-[#12161E] text-[#F4F1EA]">
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[#9BBCE0]" />
            <div>
              <h2 className="font-serif text-lg font-semibold">
                Ocular do Observatório · Céu da Serra
              </h2>
              <p className="text-xs text-[#C4D3E5]/65">
                Contemplação noturna, constelações e ideias de longo prazo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#F4F1EA]/65 hover:bg-white/10"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 overflow-y-auto p-6 md:grid-cols-[1fr_1fr]">
          {/* Circular Night-Sky Eyepiece */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#9BBCE0]/18 bg-[#0A0D13] p-5">
            <div className="relative flex h-60 w-60 items-center justify-center overflow-hidden rounded-full border-[5px] border-[#263245] bg-[radial-gradient(circle_at_50%_40%,#1A2740_0%,#0A0F1A_70%,#05070C_100%)] shadow-[0_0_40px_rgba(0,0,0,0.9)]">
              <svg viewBox="0 0 260 220" className="h-full w-full">
                {/* Background stars */}
                {[
                  [28, 42], [66, 26], [204, 38], [234, 86], [42, 162],
                  [94, 184], [198, 174], [220, 140], [54, 96], [142, 34],
                ].map(([sx, sy], i) => (
                  <circle key={i} cx={sx} cy={sy} r={1.2} fill="#DCE8F8" fillOpacity={0.55} />
                ))}
                {/* Constellation lines */}
                <polyline
                  points={activeConst.stars.map(([x, y]) => `${x},${y}`).join(' ')}
                  fill="none"
                  stroke="#9AC0E8"
                  strokeOpacity="0.6"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                {/* Constellation stars */}
                {activeConst.stars.map(([x, y], i) => (
                  <g key={i}>
                    <circle cx={x} cy={y} r="6" fill="#9AC0E8" fillOpacity="0.2" />
                    <circle cx={x} cy={y} r="2.6" fill="#F8F3DF" />
                  </g>
                ))}
              </svg>
              <span className="pointer-events-none absolute bottom-3 rounded-full bg-black/70 px-2.5 py-0.5 font-mono text-[9px] text-[#A8C4E0]">
                {activeConst.coords}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {CONSTELLATIONS.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setConstellationIdx(idx);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    idx === constellationIdx
                      ? 'bg-[#6D86A3] text-[#FAF8F4]'
                      : 'bg-[#19212E] text-[#C4D3E5]/70 hover:bg-[#222D3F]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Right: Constellation Reflection + Future Note to Capsule */}
          <div className="flex flex-col justify-between gap-4">
            <div className="rounded-xl border border-[#F4F1EA]/10 bg-[#171E29] p-4">
              <p className="font-serif text-base font-semibold text-[#F4F1EA]">
                {activeConst.name}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#C9D6E6]/80">
                {activeConst.note}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!dreamTitle.trim()) return;
                onSaveCollectionItem(
                  {
                    id: `dream_${Date.now()}`,
                    collectionType: 'capsule',
                    title: dreamTitle.trim().slice(0, 90),
                    subtitle: `Observatório · ${activeConst.name}`,
                    description: dreamDesc.trim().slice(0, 500),
                    tag: 'Futuro',
                    dateLabel: 'Horizonte',
                    featured: true,
                  },
                  true
                );
                setDreamTitle('');
                setDreamDesc('');
                setDreamSaved(true);
                window.setTimeout(() => setDreamSaved(false), 2600);
              }}
              className="space-y-3 rounded-xl border border-[#F4F1EA]/10 bg-[#171E29] p-4"
            >
              <p className="text-xs font-semibold text-[#E2ECF7]">
                Registrar uma ideia de longo prazo na Cápsula
              </p>
              <input
                type="text"
                required
                maxLength={90}
                value={dreamTitle}
                onChange={(e) => setDreamTitle(e.target.value)}
                placeholder="Ex.: Projeto, livro ou viagem futura..."
                className="w-full rounded-lg border border-[#F4F1EA]/15 bg-[#0E131B] px-3 py-2 text-xs text-[#F4F1EA] placeholder-[#C4D3E5]/40 focus:border-[#7FA6BE] focus:outline-none"
              />
              <textarea
                rows={3}
                maxLength={320}
                value={dreamDesc}
                onChange={(e) => setDreamDesc(e.target.value)}
                placeholder="Descreva essa possibilidade sem pressão..."
                className="w-full rounded-lg border border-[#F4F1EA]/15 bg-[#0E131B] px-3 py-2 text-xs text-[#F4F1EA] placeholder-[#C4D3E5]/40 focus:border-[#7FA6BE] focus:outline-none"
              />
              <div className="flex items-center justify-between">
                {dreamSaved ? (
                  <span className="text-xs text-[#8BC9AE]">Guardado na Cápsula!</span>
                ) : (
                  <span className="text-[11px] text-[#C4D3E5]/50">
                    Sincronizado na nuvem
                  </span>
                )}
                <button
                  type="submit"
                  className="rounded-lg bg-[#6D86A3] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#5B738F]"
                >
                  Guardar no horizonte
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  };

  // ==================== 8. SECRET ROOM TERMINAL ('secret_terminal') ====================
  const renderSecretTerminal = () => (
    <div className="flex max-h-[84vh] flex-col bg-[#111514] text-[#D2E8DC]">
      <div className="flex items-center justify-between border-b border-[#6B8074]/25 bg-[#171E1C] px-5 py-3.5">
        <div className="flex items-center gap-2 font-mono text-xs text-[#9CD2B8]">
          <span className="h-2.5 w-2.5 rounded-full bg-[#7EC49E]" />
          NEXUS://SALA_SECRETA/ORIGO_CORE
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-[#D2E8DC]/60 hover:bg-white/10"
          aria-label="Fechar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="space-y-4 overflow-y-auto p-6 font-mono text-xs leading-relaxed">
        <p className="text-[#E6C587]">
          &gt; Acesso autorizado via inscrição ORIGO.
        </p>
        <p className="text-[#C7DDD2]/85">
          Bem-vindo ao arquivo reservado do NEXUS — um espaço silencioso para experimentos fora da rotina, protótipos embrionários e referências pessoais que não precisam de vitrine.
        </p>
        <div className="rounded-xl border border-[#6B8074]/30 bg-[#18211E] p-4 space-y-2 text-[11px]">
          <p className="text-[#8EC8AB]"># Registro interno do Campus</p>
          <p>• Origem: Projeto Conceitual NEXUS · Conhecimento / Criatividade / Vida</p>
          <p>• Núcleo experimental: ORIGO Lab &amp; Biblioteca Reservada</p>
          <p>• Estado da sala: Aberta enquanto você permanecer neste ambiente. Ao sair de volta à Biblioteca, a passagem desliza e se fecha novamente.</p>
          <p>• Personalização: Tudo o que você construir ou reorganizar aqui permanece salvo automaticamente.</p>
        </div>
      </div>
    </div>
  );

  // ==================== 9. CATEGORIZED SETTINGS ('settings') ====================
  const renderSettingsModal = () => {
    const syncLabels: Record<SyncStatus, string> = {
      local: 'Modo local (navegador)',
      unsaved: 'Alterações pendentes',
      saving: 'Salvando na nuvem...',
      synced: 'Sincronizado na nuvem',
      error: 'Erro ao sincronizar — salvo localmente',
    };

    return (
      <div className="flex max-h-[84vh] flex-col">
        <div className="flex items-start justify-between border-b border-[#1E2422]/10 px-6 py-4">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#1E2422]">
              <Settings className="h-5 w-5 text-[#6B8074]" />
              Configurações do NEXUS
            </h2>
            <p className="mt-0.5 text-xs text-[#1E2422]/65">
              Visualização 3D, câmera, áudio, visitantes e sincronização na nuvem
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#1E2422]/60 hover:bg-[#1E2422]/10"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid min-h-[380px] flex-1 overflow-hidden sm:grid-cols-[175px_1fr]">
          <nav className="flex gap-1 overflow-x-auto border-b border-[#1E2422]/10 bg-[#ECE7DC] p-3 sm:flex-col sm:border-b-0 sm:border-r">
            {(
              [
                { id: 'visual', label: 'Visualização', icon: Sliders },
                { id: 'controls', label: 'Controles', icon: Keyboard },
                { id: 'audio', label: 'Áudio & UI', icon: Volume2 },
                { id: 'sync', label: 'Sincronização', icon: Cloud },
              ] as Array<{ id: SettingsTab; label: string; icon: typeof Sliders }>
            ).map((tab) => {
              const Icon = tab.icon;
              const active = settingsTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSettingsTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#1E2422] text-[#F4F1EA]'
                      : 'text-[#1E2422]/70 hover:bg-[#1E2422]/10'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="space-y-4 overflow-y-auto p-6">
            {settingsTab === 'visual' && (
              <>
                <div>
                  <label className="text-xs font-semibold text-[#1E2422]">
                    Recorte de paredes (Cutaway)
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'auto', label: 'Automático' },
                        { id: 'low', label: 'Sempre baixas' },
                        { id: 'full', label: 'Paredes cheias' },
                      ] as Array<{ id: WallCutawayMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ wallCutaway: opt.id })}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                          settings.wallCutaway === opt.id
                            ? 'border-[#6B8074] bg-[#6B8074] text-[#F4F1EA]'
                            : 'border-[#1E2422]/12 bg-white text-[#1E2422]/75 hover:bg-[#FAF8F4]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1E2422]">
                    Grade espacial do piso
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'builder', label: 'Só no Construtor' },
                        { id: 'always', label: 'Sempre visível' },
                        { id: 'hidden', label: 'Oculta' },
                      ] as Array<{ id: GridVisibilityMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ gridVisibility: opt.id })}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                          settings.gridVisibility === opt.id
                            ? 'border-[#6B8074] bg-[#6B8074] text-[#F4F1EA]'
                            : 'border-[#1E2422]/12 bg-white text-[#1E2422]/75 hover:bg-[#FAF8F4]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-[#1E2422]/10 pt-3">
                  {[
                    {
                      key: 'shadowsEnabled' as const,
                      label: 'Sombras suaves 3D',
                      desc: 'Projeção solar realista sobre pisos e móveis.',
                    },
                    {
                      key: 'followAvatar' as const,
                      label: 'Câmera segue o avatar',
                      desc: 'Acompanha suavemente o personagem ao caminhar.',
                    },
                    {
                      key: 'showZoneLabels' as const,
                      label: 'Rótulos dos ambientes no espaço',
                      desc: 'Exibe etiquetas discretas sobre cada setor.',
                    },
                    {
                      key: 'reducedMotion' as const,
                      label: 'Movimento reduzido',
                      desc: 'Desativa animações suaves extras.',
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#1E2422]/10 bg-white px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#1E2422]">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-[#1E2422]/55">{item.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings[item.key]}
                        onChange={(e) =>
                          onUpdateSettings({ [item.key]: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#6B8074]"
                      />
                    </label>
                  ))}
                </div>
              </>
            )}

            {settingsTab === 'controls' && (
              <div className="space-y-2.5 text-xs text-[#1E2422]/80">
                {[
                  ['Clique no piso', 'Caminha automaticamente desviando de obstáculos'],
                  ['Clique em objetos', 'Abre a interface contextual do objeto (estante, PC, TV, microscópio...)'],
                  ['WASD / Setas', 'Movimenta o avatar passo a passo'],
                  ['Arrastar mouse', 'Move a câmera livremente pelo campus'],
                  ['Roda do mouse', 'Aproxima ou afasta o zoom isométrico'],
                  ['Teclas Q / E', 'Gira a câmera em 90° ao redor do campus'],
                  ['Tecla R', 'Gira o móvel selecionado no Modo Construtor'],
                  ['Tecla H', 'Alterna o Modo Zen (recolhe a barra inferior)'],
                ].map(([key, desc]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#1E2422]/10 bg-white px-3.5 py-2.5"
                  >
                    <span className="font-mono text-[11px] font-semibold text-[#1E2422]">
                      {key}
                    </span>
                    <span className="text-right text-[11px] text-[#1E2422]/65">
                      {desc}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {settingsTab === 'audio' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-[#1E2422]/10 bg-white p-4">
                  <div className="flex items-center gap-3">
                    {muted ? (
                      <VolumeX className="h-5 w-5 text-[#1E2422]/45" />
                    ) : (
                      <Volume2 className="h-5 w-5 text-[#6B8074]" />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-[#1E2422]">
                        Efeitos sonoros do campus
                      </p>
                      <p className="text-[11px] text-[#1E2422]/55">
                        Passos suaves, cliques, páginas e interações.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleMuted}
                    className="rounded-lg bg-[#1E2422] px-3 py-1.5 text-xs font-medium text-[#F4F1EA]"
                  >
                    {muted ? 'Ativar' : 'Silenciar'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#1E2422]/10 bg-white p-4">
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-[#6B8074]" />
                    <div>
                      <p className="text-xs font-semibold text-[#1E2422]">
                        Visitantes simulados (NPCs)
                      </p>
                      <p className="text-[11px] text-[#1E2422]/55">
                        Ative ou desative os moradores que circulam pelo NEXUS.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleNpcs}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      npcsEnabled
                        ? 'bg-[#6B8074] text-[#F4F1EA]'
                        : 'bg-[#E5E0D5] text-[#1E2422]'
                    }`}
                  >
                    {npcsEnabled ? 'Ativados' : 'Desativados'}
                  </button>
                </div>
              </div>
            )}

            {settingsTab === 'sync' && (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#1E2422]/10 bg-white p-4">
                  <p className="text-xs font-semibold text-[#1E2422]">
                    Status da sincronização
                  </p>
                  <p className="mt-1 text-xs text-[#4F6358]">
                    {syncLabels[syncStatus]}
                  </p>
                  {authUserEmail && (
                    <p className="mt-1 text-[11px] text-[#1E2422]/60">
                      Conectado como {authUserName || authUserEmail} ({authUserEmail})
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {authUserEmail ? (
                    <>
                      <button
                        type="button"
                        onClick={onManualSync}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B8074] px-4 py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#586C61]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Sincronizar agora
                      </button>
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2422]/15 bg-white px-4 py-2 text-xs font-medium text-[#1E2422] hover:bg-[#ECE7DC]"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sair da conta
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={onGoogleLogin}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B8074] px-4 py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#586C61]"
                    >
                      <Cloud className="h-3.5 w-3.5" />
                      Conectar conta Google
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const modalSizeClass =
    modal.type === 'planning' ||
    modal.type === 'events' ||
    modal.type === 'origo' ||
    modal.type === 'trajectory' ||
    modal.type === 'capsule'
      ? 'max-w-4xl'
      : 'max-w-2xl';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0E0F]/80 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className={`panel-enter w-full ${modalSizeClass} overflow-hidden rounded-2xl border border-[#1E2422]/18 bg-[#F4F1EA] text-[#1E2422] shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {modal.type === 'events' && renderCalendarModal()}
        {modal.type === 'planning' && renderPlanningPinboard()}
        {modal.type === 'trajectory' && renderTrajectoryGallery()}
        {modal.type === 'origo' && renderOrigoVitrine()}
        {modal.type === 'capsule' && renderCapsuleGallery()}
        {modal.type === 'telescope' && renderTelescopeModal()}
        {modal.type === 'secret_terminal' && renderSecretTerminal()}
        {modal.type === 'settings' && renderSettingsModal()}
      </div>
    </div>
  );
}
