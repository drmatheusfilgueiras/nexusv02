import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Cpu,
  Eye,
  Film,
  FolderOpen,
  Layers,
  Microscope,
  Monitor,
  Music,
  Pause,
  Play,
  Plus,
  Printer,
  Shirt,
  Sparkles,
  Sun,
  Target,
  Tv,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ActiveModal, CollectionItem, ZoneId } from '../types/nexus';
import { soundEngine } from '../utils/sound';
import { setSiteItem } from '../siteSync';

const COMPUTER_NOTES_KEY = 'nexus_desktop_notes_v1';
const MICROSCOPE_NOTES_KEY = 'nexus_microscope_notes_v1';

// =============================================================================
// 1. VIRTUAL DESKTOP OS (Computers: iMac, Curved Monitor, MacBook, PC Tower)
// =============================================================================
interface ComputerWorkspaceProps {
  deviceName: string;
  zoneId: ZoneId;
  collections: CollectionItem[];
  onSwitchModal: (next: ActiveModal) => void;
  onClose: () => void;
}

export function ComputerWorkspace({
  deviceName,
  zoneId,
  collections,
  onSwitchModal,
  onClose,
}: ComputerWorkspaceProps) {
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  );
  const [noteText, setNoteText] = useState<string>(() => {
    try {
      return (
        localStorage.getItem(COMPUTER_NOTES_KEY) ||
        '• Revisar capítulo 3 da dissertação UFF\n• Conferir tolerância dos modelos ORIGO em 50µm\n• Preparar apresentação de odontologia digital'
      );
    } catch {
      return '';
    }
  });
  const [activeDocId, setActiveDocId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      );
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  const handleNoteChange = (val: string) => {
    setNoteText(val);
    try {
      setSiteItem(COMPUTER_NOTES_KEY, val);
    } catch {
      // Ignore storage quota
    }
  };

  const recentDocs = collections.slice(0, 5);
  const activeDoc = recentDocs.find((d) => d.id === activeDocId) || recentDocs[0];

  const desktopApps: Array<{
    id: string;
    label: string;
    color: string;
    icon: typeof Target;
    action: () => void;
  }> = [
    {
      id: 'planning',
      label: 'Planejamento',
      color: '#C49253',
      icon: Target,
      action: () => onSwitchModal({ type: 'planning' }),
    },
    {
      id: 'origo',
      label: 'Acervo ORIGO',
      color: '#5B8072',
      icon: Layers,
      action: () => onSwitchModal({ type: 'origo' }),
    },
    {
      id: 'library',
      label: 'Biblioteca',
      color: '#7E6B94',
      icon: BookOpen,
      action: () =>
        onSwitchModal({
          type: 'bookshelf',
          shelfId: zoneId === 'lab' ? 'lab' : zoneId === 'studio' ? 'studio' : 'academy',
          shelfTitle: 'Biblioteca Digital NEXUS',
        }),
    },
    {
      id: 'calendar',
      label: 'Calendário',
      color: '#6D86A3',
      icon: Calendar,
      action: () => onSwitchModal({ type: 'events' }),
    },
    {
      id: 'trajectory',
      label: 'Trajetória',
      color: '#9C7A5B',
      icon: FolderOpen,
      action: () => onSwitchModal({ type: 'trajectory' }),
    },
    {
      id: 'printer',
      label: 'Impressão 3D',
      color: '#4F7B6E',
      icon: Printer,
      action: () => onSwitchModal({ type: 'printer3d' }),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0D0E]/82 p-3 sm:p-6"
      onClick={onClose}
    >
      {/* Monitor Physical Bezel */}
      <div
        className="panel-enter flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-4 border-[#232A28] bg-[#141A19] text-[#F4F1EA] shadow-[0_28px_80px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Minimalist OS Top Menu Bar */}
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 bg-[#1B2220] px-4 py-2 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onClose}
                className="h-3 w-3 rounded-full bg-[#C96B5E] transition-transform hover:scale-110"
                aria-label="Fechar tela"
              />
              <span className="h-3 w-3 rounded-full bg-[#D9A758]" />
              <span className="h-3 w-3 rounded-full bg-[#689A7C]" />
            </div>
            <span className="flex items-center gap-1.5 font-medium text-[#F4F1EA]/90">
              <Monitor className="h-3.5 w-3.5 text-[#7FA6BE]" />
              NEXUS OS · {deviceName}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[#F4F1EA]/65">
            <span className="font-mono tabular-nums">{clockText}</span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-[#F4F1EA]/60 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
              aria-label="Fechar"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Desktop Wallpaper Surface */}
        <div
          className="grid flex-1 gap-5 overflow-y-auto p-5 md:grid-cols-[1.15fr_0.85fr]"
          style={{
            background:
              'radial-gradient(circle at 18% 20%, rgba(107,128,116,0.22) 0%, rgba(20,26,25,0.98) 55%, #111615 100%)',
          }}
        >
          {/* Left: App Launcher Grid + Active Document Window */}
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-[#F4F1EA]/10 bg-[#1A211F]/80 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F4F1EA]/50">
                Aplicativos da estação
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-6 md:grid-cols-3">
                {desktopApps.map((app) => {
                  const Icon = app.icon;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        app.action();
                      }}
                      className="group flex flex-col items-center gap-2 rounded-xl border border-[#F4F1EA]/8 bg-[#222B28]/85 p-3 text-center transition-all hover:-translate-y-0.5 hover:border-[#F4F1EA]/25 hover:bg-[#293430]"
                    >
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-[#F4F1EA] shadow-sm transition-transform group-hover:scale-105"
                        style={{ backgroundColor: app.color }}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-[11px] font-medium text-[#F4F1EA]/90">
                        {app.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recent Documents Preview Window */}
            <div className="flex-1 rounded-xl border border-[#F4F1EA]/10 bg-[#1A211F]/85 p-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F4F1EA]/50">
                  Documentos recentes no campus
                </p>
                <span className="font-mono text-[10px] text-[#7FA6BE]">
                  {collections.length} registros
                </span>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-[0.95fr_1.05fr]">
                <div className="space-y-1">
                  {recentDocs.map((doc) => {
                    const selected = activeDoc?.id === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setActiveDocId(doc.id)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                          selected
                            ? 'bg-[#6B8074] text-[#F4F1EA]'
                            : 'bg-[#222A27]/60 text-[#F4F1EA]/75 hover:bg-[#2A3430]'
                        }`}
                      >
                        <span className="truncate font-medium">{doc.title}</span>
                        <span className="ml-2 shrink-0 font-mono text-[10px] opacity-70">
                          {doc.dateLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeDoc && (
                  <div className="rounded-lg border border-[#F4F1EA]/10 bg-[#131817] p-3">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9EB7A8]">
                      {activeDoc.tag}
                    </span>
                    <h4 className="mt-1 text-xs font-semibold text-[#F4F1EA]">
                      {activeDoc.title}
                    </h4>
                    <p className="mt-0.5 text-[11px] text-[#F4F1EA]/55">
                      {activeDoc.subtitle}
                    </p>
                    <p className="mt-2 line-clamp-4 text-[11px] leading-relaxed text-[#F4F1EA]/75">
                      {activeDoc.description || 'Documento sincronizado no acervo do NEXUS.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Persistent Sticky Notes Widget */}
          <div className="flex flex-col rounded-xl border border-[#DFC98A]/25 bg-[#F6EED5] text-[#2B251B] shadow-lg">
            <div className="flex items-center justify-between border-b border-[#2B251B]/10 bg-[#ECE0BC] px-4 py-2.5">
              <span className="text-xs font-semibold text-[#3C311E]">
                Bloco de Notas Rápidas
              </span>
              <span className="text-[10px] text-[#6B5B3E]">Salvo automaticamente</span>
            </div>
            <textarea
              value={noteText}
              onChange={(e) => handleNoteChange(e.target.value)}
              rows={12}
              placeholder="Escreva lembretes, ideias ou rascunhos da sessão..."
              className="w-full flex-1 resize-none bg-transparent p-4 font-serif text-sm leading-relaxed text-[#2B251B] placeholder-[#7B6E57]/60 focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 2. OPTICAL MICROSCOPE VIEWPORT
// =============================================================================
interface MicroscopeSlide {
  id: string;
  name: string;
  subtitle: string;
  idealFocus: number; // 0..100
  scaleLabel: string;
  summary: string;
}

const MICROSCOPE_SLIDES: MicroscopeSlide[] = [
  {
    id: 'enamel_dentin',
    name: 'Esmalte & Junção Amelodentinária',
    subtitle: 'Corte histológico longitudinal · Odontologia',
    idealFocus: 62,
    scaleLabel: '50 µm',
    summary:
      'Prismas de esmalte organizados em feixes ondulados convergindo na junção amelodentinária sobre túbulos dentinários radiais.',
  },
  {
    id: 'resin_composite',
    name: 'Resina Composta Nanohíbrida',
    subtitle: 'Ensaio de carga inorgânica · ORIGO Lab',
    idealFocus: 44,
    scaleLabel: '20 µm',
    summary:
      'Dispersão homogênea de partículas vítreas submicrométricas imersas em matriz polimérica fotopolimerizada a 405 nm.',
  },
  {
    id: 'periodontal',
    name: 'Fibras Colágenas Periodontais',
    subtitle: 'Coloração tricrômica · Bioengenharia',
    idealFocus: 76,
    scaleLabel: '100 µm',
    summary:
      'Feixes fibrosos orientados obliquamente entre cemento radicular e osso alveolar, evidenciando absorção funcional de carga.',
  },
  {
    id: 'mesh_3d',
    name: 'Superfície de Resina Impressa 3D',
    subtitle: 'Camadas de 25µm pós-cura UV · Maker Space',
    idealFocus: 35,
    scaleLabel: '25 µm',
    summary:
      'Microtopografia de camadas paralelas com transição suavizada após lavagem isopropílica e pós-cura controlada.',
  },
];

function MicroscopeSlideSvg({
  slideId,
  magnification,
}: {
  slideId: string;
  magnification: 40 | 100 | 400;
}) {
  const scale = magnification === 40 ? 1 : magnification === 100 ? 1.45 : 2.15;

  return (
    <svg
      viewBox="0 0 300 300"
      className="h-full w-full transition-transform duration-300"
      style={{ transform: `scale(${scale})` }}
    >
      {slideId === 'enamel_dentin' && (
        <g>
          <rect width="300" height="300" fill="#F2E6E9" />
          {/* Enamel prism waves (upper half) */}
          {Array.from({ length: 16 }).map((_, i) => (
            <path
              key={`e_${i}`}
              d={`M -10 ${i * 10} Q 75 ${i * 10 + 14}, 150 ${i * 10} T 310 ${i * 10 + 6}`}
              fill="none"
              stroke="#C28CA5"
              strokeWidth="4"
              strokeOpacity="0.45"
            />
          ))}
          {/* Amelodentinal scalloped junction */}
          <path
            d="M 0 154 Q 30 140, 60 154 T 120 154 T 180 154 T 240 154 T 300 154 L 300 300 L 0 300 Z"
            fill="#DFC4D8"
            stroke="#7B4666"
            strokeWidth="2.5"
          />
          {/* Dentin tubules */}
          {Array.from({ length: 24 }).map((_, i) => (
            <path
              key={`d_${i}`}
              d={`M ${i * 13 + 4} 156 Q ${i * 13 + 12} 225, ${i * 13 - 2} 300`}
              fill="none"
              stroke="#8B5D7C"
              strokeWidth="1.2"
              strokeOpacity="0.55"
            />
          ))}
        </g>
      )}

      {slideId === 'resin_composite' && (
        <g>
          <rect width="300" height="300" fill="#E3ECEE" />
          {[
            [64, 78, 18],
            [142, 62, 12],
            [218, 92, 22],
            [92, 152, 24],
            [176, 144, 15],
            [236, 178, 14],
            [62, 222, 16],
            [138, 212, 26],
            [212, 242, 19],
            [115, 102, 9],
            [196, 118, 10],
            [162, 184, 11],
            [82, 188, 8],
          ].map(([cx, cy, r], idx) => (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={idx % 2 === 0 ? '#7AA4AE' : '#577E89'}
                fillOpacity="0.52"
                stroke="#2E4C55"
                strokeWidth="1.4"
              />
              <circle
                cx={cx - r * 0.28}
                cy={cy - r * 0.28}
                r={r * 0.25}
                fill="#FFFFFF"
                fillOpacity="0.45"
              />
            </g>
          ))}
        </g>
      )}

      {slideId === 'periodontal' && (
        <g>
          <rect width="300" height="300" fill="#E6EEF5" />
          {Array.from({ length: 20 }).map((_, i) => (
            <path
              key={i}
              d={`M -10 ${20 + i * 16} C 85 ${10 + i * 14}, 190 ${48 + i * 15}, 310 ${22 + i * 16}`}
              fill="none"
              stroke={i % 3 === 0 ? '#3E72A2' : '#6598C2'}
              strokeWidth={i % 2 === 0 ? 3.2 : 1.8}
              strokeOpacity="0.58"
            />
          ))}
          {[
            [78, 88],
            [146, 124],
            [208, 96],
            [112, 192],
            [188, 176],
            [236, 216],
            [84, 242],
          ].map(([cx, cy], idx) => (
            <ellipse
              key={idx}
              cx={cx}
              cy={cy}
              rx="10"
              ry="4.2"
              transform={`rotate(${-14 + idx * 5} ${cx} ${cy})`}
              fill="#6D375E"
              fillOpacity="0.72"
            />
          ))}
        </g>
      )}

      {slideId === 'mesh_3d' && (
        <g>
          <rect width="300" height="300" fill="#ECE9DF" />
          {Array.from({ length: 18 }).map((_, i) => (
            <g key={i}>
              <rect
                x="0"
                y={i * 17}
                width="300"
                height="13"
                fill={i % 2 === 0 ? '#D4C9B1' : '#DFD5BF'}
              />
              <line
                x1="0"
                y1={i * 17}
                x2="300"
                y2={i * 17}
                stroke="#85785E"
                strokeWidth="1.2"
                strokeOpacity="0.55"
              />
            </g>
          ))}
          {/* Micro geometric grid overlay */}
          <path
            d="M 40 40 L 260 40 L 260 260 L 40 260 Z M 150 40 L 150 260 M 40 150 L 260 150"
            fill="none"
            stroke="#5B8072"
            strokeWidth="1"
            strokeOpacity="0.45"
          />
        </g>
      )}
    </svg>
  );
}

export function MicroscopeWorkspace({ onClose }: { onClose: () => void }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [magnification, setMagnification] = useState<40 | 100 | 400>(100);
  const [focusVal, setFocusVal] = useState(62);
  const [lightVal, setLightVal] = useState(88);
  const [showReticle, setShowReticle] = useState(true);
  const [notes, setNotes] = useState<string>(() => {
    try {
      return (
        localStorage.getItem(MICROSCOPE_NOTES_KEY) ||
        'Interface de esmalte regular, boa definição de contraste na objetiva de 100x.'
      );
    } catch {
      return '';
    }
  });

  const slide = MICROSCOPE_SLIDES[slideIdx];
  const focusError = Math.abs(focusVal - slide.idealFocus);
  const blurPx = Math.min(9, focusError * 0.16);
  const isSharp = focusError <= 5;

  const handleSelectSlide = (idx: number) => {
    soundEngine.playSwitch();
    setSlideIdx(idx);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C0D]/86 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="panel-enter flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#F4F1EA]/15 bg-[#151A1B] text-[#F4F1EA] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Lab Instrument Header */}
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 bg-[#1B2224] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Microscope className="h-5 w-5 text-[#7CB5A2]" />
            <div>
              <h2 className="text-sm font-semibold text-[#F4F1EA]">
                Microscópio Óptico · Bancada de Pesquisa
              </h2>
              <p className="text-[11px] text-[#F4F1EA]/55">
                Ajuste o foco micrométrico, a objetiva e a iluminação do condensador
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#F4F1EA]/65 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 gap-5 overflow-y-auto p-5 md:grid-cols-[1.05fr_0.95fr]">
          {/* Left: Circular Optical Eyepiece Viewport */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#F4F1EA]/10 bg-[#0D1112] p-5">
            <div className="relative flex h-64 w-64 items-center justify-center overflow-hidden rounded-full border-[6px] border-[#293235] shadow-[0_0_50px_rgba(0,0,0,0.9),inset_0_0_32px_rgba(0,0,0,0.85)] sm:h-72 sm:w-72">
              <div
                className="h-full w-full transition-[filter] duration-150"
                style={{
                  filter: `blur(${blurPx.toFixed(2)}px) brightness(${(0.35 + lightVal / 120).toFixed(2)})`,
                }}
              >
                <MicroscopeSlideSvg slideId={slide.id} magnification={magnification} />
              </div>

              {/* Optical Glass Vignette */}
              <div
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, transparent 58%, rgba(8,10,12,0.58) 88%, rgba(4,6,7,0.92) 100%)',
                }}
              />

              {/* Calibrated Optical Micrometer Reticle */}
              {showReticle && (
                <svg
                  viewBox="0 0 200 200"
                  className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
                >
                  <line x1="100" y1="18" x2="100" y2="182" stroke="#1A2422" strokeWidth="0.7" />
                  <line x1="18" y1="100" x2="182" y2="100" stroke="#1A2422" strokeWidth="0.7" />
                  {Array.from({ length: 11 }).map((_, i) => (
                    <g key={i}>
                      <line
                        x1={50 + i * 10}
                        y1="96"
                        x2={50 + i * 10}
                        y2="104"
                        stroke="#1A2422"
                        strokeWidth="0.8"
                      />
                      <line
                        x1="96"
                        y1={50 + i * 10}
                        x2="104"
                        y2={50 + i * 10}
                        stroke="#1A2422"
                        strokeWidth="0.8"
                      />
                    </g>
                  ))}
                  <circle cx="100" cy="100" r="36" fill="none" stroke="#1A2422" strokeWidth="0.6" strokeDasharray="2 2" />
                </svg>
              )}

              {/* Bottom optical readout inside ocular */}
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[#0D1112]/80 px-2.5 py-0.5 font-mono text-[10px] text-[#DCE9E3]">
                {magnification}x · {slide.scaleLabel}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  isSharp
                    ? 'bg-[#4E7A68]/30 text-[#9AD3BC]'
                    : 'bg-[#C49253]/20 text-[#E6BE86]'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                {isSharp ? 'Foco nítido' : 'Ajuste o parafuso micrométrico'}
              </span>
              <button
                type="button"
                onClick={() => setShowReticle((v) => !v)}
                className="rounded-lg border border-[#F4F1EA]/12 px-2.5 py-1 text-[11px] text-[#F4F1EA]/75 hover:bg-[#F4F1EA]/10"
              >
                {showReticle ? 'Ocultar retículo' : 'Mostrar retículo'}
              </button>
            </div>
          </div>

          {/* Right: Optical Controls, Slide Tray & Field Notes */}
          <div className="flex flex-col gap-4">
            {/* Slide Tray */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F4F1EA]/50">
                Lâminas preparadas
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {MICROSCOPE_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectSlide(idx)}
                    className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                      idx === slideIdx
                        ? 'border-[#7CB5A2] bg-[#243631] text-[#F4F1EA]'
                        : 'border-[#F4F1EA]/10 bg-[#1B2224] text-[#F4F1EA]/75 hover:bg-[#232C2E]'
                    }`}
                  >
                    <p className="truncate text-xs font-semibold">{s.name}</p>
                    <p className="truncate text-[10px] text-[#F4F1EA]/50">{s.subtitle}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Objective Magnification + Optical Focus + Condenser */}
            <div className="space-y-3 rounded-xl border border-[#F4F1EA]/10 bg-[#1B2224] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#F4F1EA]/80">Objetiva</span>
                <div className="flex gap-1.5">
                  {([40, 100, 400] as const).map((mag) => (
                    <button
                      key={mag}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setMagnification(mag);
                      }}
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                        magnification === mag
                          ? 'bg-[#6B8074] text-[#F4F1EA]'
                          : 'bg-[#121718] text-[#F4F1EA]/65 hover:text-[#F4F1EA]'
                      }`}
                    >
                      {mag}x
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#F4F1EA]/80">Foco micrométrico</span>
                  <span className="font-mono text-[11px] text-[#9AD3BC]">{focusVal} µm</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={focusVal}
                  onChange={(e) => setFocusVal(Number(e.target.value))}
                  className="mt-1.5 w-full accent-[#7CB5A2]"
                />
              </label>

              <label className="block">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-[#F4F1EA]/80">
                    <Sun className="h-3.5 w-3.5 text-[#DFB975]" />
                    Iluminação do condensador
                  </span>
                  <span className="font-mono text-[11px] text-[#DFB975]">{lightVal}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={lightVal}
                  onChange={(e) => setLightVal(Number(e.target.value))}
                  className="mt-1.5 w-full accent-[#DFB975]"
                />
              </label>
            </div>

            {/* Specimen description + Observation Notes */}
            <div className="rounded-xl border border-[#F4F1EA]/10 bg-[#1B2224] p-3.5">
              <p className="text-[11px] leading-relaxed text-[#F4F1EA]/75">
                {slide.summary}
              </p>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  try {
                    setSiteItem(MICROSCOPE_NOTES_KEY, e.target.value);
                  } catch {
                    // ignore
                  }
                }}
                placeholder="Registrar nota de observação desta lâmina..."
                className="mt-2.5 w-full rounded-lg border border-[#F4F1EA]/12 bg-[#111617] px-3 py-2 text-xs text-[#F4F1EA] placeholder-[#F4F1EA]/40 focus:border-[#7CB5A2] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 3. TACTILE RESIN 3D PRINTER TOUCHSCREEN (Local Visual Simulation)
// =============================================================================
const PRINTER_STAGES = [
  {
    name: 'Concepção',
    detail: 'Definição clínica e objetivos anatômicos do protótipo ORIGO.',
    progress: 18,
  },
  {
    name: 'Modelagem',
    detail: 'Escultura digital em malha CAD 3D com precisão micrométrica.',
    progress: 38,
  },
  {
    name: 'Prototipagem',
    detail: 'Impressão em resina camada por camada + estabilização da plataforma.',
    progress: 68,
  },
  {
    name: 'Avaliação',
    detail: 'Ensaio dimensional, pós-cura UV e ajuste funcional.',
    progress: 88,
  },
  {
    name: 'Publicação',
    detail: 'Modelo validado e pronto para o acervo aberto do ORIGO Lab.',
    progress: 100,
  },
];

interface Printer3DWorkspaceProps {
  onSaveCollectionItem: (item: CollectionItem, isNew: boolean) => void;
  onClose: () => void;
}

export function Printer3DWorkspace({
  onSaveCollectionItem,
  onClose,
}: Printer3DWorkspaceProps) {
  const [stageIdx, setStageIdx] = useState(2);
  const [resolution, setResolution] = useState<25 | 50 | 100>(50);
  const [uvCureOn, setUvCureOn] = useState(true);
  const [modelName, setModelName] = useState('Arcada Anatômica ORIGO v2');
  const [savedNotice, setSavedNotice] = useState(false);

  const stage = PRINTER_STAGES[stageIdx];
  const visibleLayers = Math.max(1, Math.round((stage.progress / 100) * 10));

  const handleSaveToOrigo = () => {
    const clean = modelName.trim() || 'Protótipo ORIGO 3D';
    onSaveCollectionItem(
      {
        id: `origo_${Date.now()}`,
        collectionType: 'origo',
        title: clean,
        subtitle: `Impressão em Resina · ${resolution}µm · ${stage.name}`,
        description: `Protótipo registrado via bancada de simulação visual da Impressora 3D (${uvCureOn ? 'pós-cura UV 405nm' : 'cura padrão'}).`,
        tag: 'Impressão 3D',
        dateLabel: String(new Date().getFullYear()),
        featured: stageIdx === 4,
      },
      true
    );
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B0C]/84 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="panel-enter flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-[#D98B3A]/45 bg-[#15181A] text-[#F4F1EA] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Amber UV Hood Touchscreen Top Bar */}
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 bg-[#1E2225] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-[#E59B49]" />
            <div>
              <h2 className="text-sm font-semibold text-[#F4F1EA]">
                Painel da Impressora 3D · ORIGO Maker Space
              </h2>
              <p className="text-[11px] text-[#F4F1EA]/55">
                Simulação visual interativa do fluxo experimental de fabricação digital
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#F4F1EA]/65 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 gap-5 overflow-y-auto p-5 md:grid-cols-[1fr_1.05fr]">
          {/* Left: Live Isometric Resin Chamber Preview */}
          <div className="relative flex flex-col items-center justify-between overflow-hidden rounded-2xl border border-[#E59B49]/30 bg-[#1B1713] p-5">
            <div
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                background: uvCureOn
                  ? 'radial-gradient(circle at 50% 62%, rgba(124,148,255,0.42) 0%, rgba(229,155,73,0.16) 45%, transparent 72%)'
                  : 'radial-gradient(circle at 50% 62%, rgba(229,155,73,0.22) 0%, transparent 65%)',
              }}
            />

            <div className="relative flex w-full items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#E8C89B]">
              <span>Resina Biomédica SLA</span>
              <span>{resolution}µm · {uvCureOn ? 'UV 405nm' : 'Standby'}</span>
            </div>

            <svg viewBox="0 0 260 210" className="relative my-2 h-52 w-full max-w-[260px]">
              {/* Z-Axis Rail */}
              <rect x="124" y="14" width="12" height="156" rx="3" fill="#2E3438" stroke="#535D63" strokeWidth="1" />
              {/* Resin Vat Base */}
              <polygon
                points="130,136 224,166 130,196 36,166"
                fill="#272D30"
                stroke="#E59B49"
                strokeOpacity="0.6"
                strokeWidth="1.4"
              />
              {/* Translucent Resin Surface */}
              <polygon
                points="130,142 212,166 130,190 48,166"
                fill={uvCureOn ? '#5D70B8' : '#8A633C'}
                fillOpacity="0.34"
              />
              {/* Animated Isometric Printed Layers */}
              {Array.from({ length: visibleLayers }).map((_, i) => {
                const y = 166 - i * 8.5;
                const w = 52 - i * 2.2;
                const h = 16 - i * 0.6;
                return (
                  <polygon
                    key={i}
                    points={`130,${y - h} ${130 + w},${y} 130,${y + h} ${130 - w},${y}`}
                    fill={i === visibleLayers - 1 ? '#F2D9AE' : '#D5BA8D'}
                    fillOpacity={0.92}
                    stroke="#6B5639"
                    strokeWidth="0.9"
                  />
                );
              })}
              {/* Upper Moving Build Head */}
              <rect
                x="98"
                y={Math.max(22, 134 - visibleLayers * 8.5)}
                width="64"
                height="12"
                rx="3"
                fill="#40484D"
                stroke="#92A1A8"
                strokeWidth="1"
              />
            </svg>

            {/* Progress Bar */}
            <div className="relative w-full">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#F4EFE4]">{stage.name}</span>
                <span className="font-mono text-[#E59B49]">{stage.progress}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#2C2824]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#C87E35] to-[#E9B96E] transition-all duration-300"
                  style={{ width: `${stage.progress}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-[#E8DAC5]/75">
                {stage.detail}
              </p>
            </div>
          </div>

          {/* Right: Interactive Stages, Layer Settings & ORIGO Registration */}
          <div className="flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F4F1EA]/50">
                  Etapas do fluxo experimental
                </p>
                <div className="mt-2 space-y-1.5">
                  {PRINTER_STAGES.map((st, idx) => (
                    <button
                      key={st.name}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setStageIdx(idx);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                        idx === stageIdx
                          ? 'border-[#E59B49] bg-[#2D241A] text-[#F4F1EA]'
                          : idx < stageIdx
                            ? 'border-[#5B8072]/45 bg-[#1B2421] text-[#B8D7C9]'
                            : 'border-[#F4F1EA]/10 bg-[#1B1F22] text-[#F4F1EA]/65 hover:bg-[#22272B]'
                      }`}
                    >
                      <span className="font-medium">
                        {idx + 1}. {st.name}
                      </span>
                      <span className="font-mono text-[10px] opacity-75">
                        {st.progress}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#F4F1EA]/10 bg-[#1C2023] p-3.5">
                <div>
                  <span className="text-[11px] text-[#F4F1EA]/60">Resolução Z</span>
                  <div className="mt-1.5 flex gap-1">
                    {([25, 50, 100] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          soundEngine.playSwitch();
                          setResolution(r);
                        }}
                        className={`flex-1 rounded-md py-1 font-mono text-[11px] font-semibold ${
                          resolution === r
                            ? 'bg-[#E59B49] text-[#1A1612]'
                            : 'bg-[#121517] text-[#F4F1EA]/70'
                        }`}
                      >
                        {r}µm
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] text-[#F4F1EA]/60">Pós-cura UV</span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSwitch();
                      setUvCureOn((v) => !v);
                    }}
                    className={`mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-md py-1 text-xs font-medium ${
                      uvCureOn
                        ? 'bg-[#5D70B8]/35 text-[#C2CFFF]'
                        : 'bg-[#121517] text-[#F4F1EA]/60'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {uvCureOn ? 'Ativa (405nm)' : 'Desligada'}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[#F4F1EA]/10 pt-3">
              <label className="block">
                <span className="text-[11px] text-[#F4F1EA]/65">
                  Nome do protótipo para o acervo
                </span>
                <input
                  type="text"
                  maxLength={80}
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#F4F1EA]/15 bg-[#101315] px-3 py-2 text-xs text-[#F4F1EA] focus:border-[#E59B49] focus:outline-none"
                />
              </label>

              <div className="flex items-center justify-between gap-2">
                {savedNotice ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#8BC9AE]">
                    <CheckCircle2 className="h-4 w-4" />
                    Salvo na Exposição ORIGO!
                  </span>
                ) : (
                  <span className="text-[10px] text-[#F4F1EA]/45">
                    Simulação local · registro real no acervo
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSaveToOrigo}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B8074] px-4 py-2 text-xs font-semibold text-[#F4F1EA] transition-colors hover:bg-[#586C61]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Registrar no Acervo ORIGO
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 4. TELEVISION / AUDIOVISUAL LIVING HUB
// =============================================================================
interface MediaItem {
  id: string;
  category: 'cinema' | 'palestras' | 'musica' | 'memorias';
  title: string;
  subtitle: string;
  duration: string;
  moodColor: string;
  accent: string;
  description: string;
}

const TV_MEDIA_CATALOG: MediaItem[] = [
  {
    id: 'tv_1',
    category: 'cinema',
    title: 'Arquitetura do Silêncio',
    subtitle: 'Documentário · Design & Habitar Contemporâneo',
    duration: '52 min',
    moodColor: '#2B3E4A',
    accent: '#D9A76A',
    description:
      'Um passeio visual por estúdios, casas de madeira e bibliotecas minimalistas ao redor do mundo.',
  },
  {
    id: 'tv_2',
    category: 'palestras',
    title: 'Odontologia Digital & Biomateriais',
    subtitle: 'Simpósio ORIGO · Pesquisa Aplicada',
    duration: '38 min',
    moodColor: '#253D36',
    accent: '#8EC5AE',
    description:
      'Discussão sobre escaneamento intraoral, precisão micrométrica em resina e ensino aberto.',
  },
  {
    id: 'tv_3',
    category: 'musica',
    title: 'Chuva na Região Serrana · Lo-Fi Acústico',
    subtitle: 'Sessão Contínua · Sala de Convivência',
    duration: 'Ao vivo',
    moodColor: '#3D2E29',
    accent: '#E3B07A',
    description:
      'Piano suave, violão e som de chuva leve nas janelas para leitura ou descanso noturno.',
  },
  {
    id: 'tv_4',
    category: 'memorias',
    title: 'Álbum Audiovisual · Matheus & Marcio',
    subtitle: 'Copos-de-Leite & Memórias da Serra',
    duration: '14 min',
    moodColor: '#41323A',
    accent: '#E2C39B',
    description:
      'Seleção afetiva de paisagens de montanha, celebrações e momentos especiais preservados.',
  },
];

export function TvMediaWorkspace({ onClose }: { onClose: () => void }) {
  const [selectedId, setSelectedId] = useState(TV_MEDIA_CATALOG[0].id);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(28);

  const current =
    TV_MEDIA_CATALOG.find((m) => m.id === selectedId) || TV_MEDIA_CATALOG[0];

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setProgress((p) => (p >= 100 ? 0 : p + 0.8));
    }, 500);
    return () => window.clearInterval(id);
  }, [playing]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080A0B]/86 p-3 sm:p-6"
      onClick={onClose}
    >
      {/* Brushed Dark TV Bezel */}
      <div
        className="panel-enter flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-[6px] border-[#1F2326] bg-[#101315] text-[#F4F1EA] shadow-[0_30px_90px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 px-5 py-3">
          <div className="flex items-center gap-2">
            <Tv className="h-4.5 w-4.5 text-[#D9A76A]" />
            <span className="text-xs font-semibold tracking-wider text-[#F4F1EA]/90">
              NEXUS LIVING CINEMA
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#F4F1EA]/60 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            aria-label="Desligar TV"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main Screen Viewport */}
        <div
          className="relative flex min-h-[250px] flex-col justify-between overflow-hidden p-6 transition-colors duration-500 sm:p-8"
          style={{
            background: `radial-gradient(circle at 75% 25%, ${current.accent}33 0%, ${current.moodColor} 58%, #0E1113 100%)`,
          }}
        >
          {/* Ambient Cinema Visual Artwork */}
          <svg
            viewBox="0 0 600 180"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
            preserveAspectRatio="none"
          >
            <path
              d="M0 140 Q 110 70, 220 115 T 450 85 T 600 125 L 600 180 L 0 180 Z"
              fill={current.accent}
            />
            <circle cx="480" cy="48" r="24" fill={current.accent} fillOpacity="0.5" />
          </svg>

          <div className="relative flex items-center justify-between">
            <span className="rounded-md bg-[#0C0F11]/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-[#F4F1EA]/85">
              {current.category}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#F4F1EA]/75">
              <Volume2 className="h-3.5 w-3.5" />
              Som ambiente · {current.duration}
            </span>
          </div>

          <div className="relative mt-10 max-w-xl">
            <h3 className="font-serif text-2xl font-semibold text-[#FAF6EE]">
              {current.title}
            </h3>
            <p className="mt-1 text-xs font-medium text-[#F4F1EA]/75">
              {current.subtitle}
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-[#F4F1EA]/80">
              {current.description}
            </p>
          </div>

          {/* Player Scrubber */}
          <div className="relative mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPlaying((p) => !p);
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F4F1EA] text-[#141817] transition-transform hover:scale-105"
              aria-label={playing ? 'Pausar' : 'Reproduzir'}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
            </button>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F4F1EA]/20">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progress}%`,
                  backgroundColor: current.accent,
                }}
              />
            </div>
          </div>
        </div>

        {/* Visual Media Channel Strip */}
        <div className="grid gap-2.5 bg-[#121618] p-4 sm:grid-cols-2 md:grid-cols-4">
          {TV_MEDIA_CATALOG.map((item) => {
            const active = item.id === current.id;
            const Icon =
              item.category === 'musica'
                ? Music
                : item.category === 'cinema'
                  ? Film
                  : Tv;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playSwitch();
                  setSelectedId(item.id);
                  setProgress(12);
                  setPlaying(true);
                }}
                className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                  active
                    ? 'border-[#E3B07A] bg-[#1F2528]'
                    : 'border-[#F4F1EA]/10 bg-[#171B1E] hover:border-[#F4F1EA]/25'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4" style={{ color: item.accent }} />
                  <span className="font-mono text-[10px] text-[#F4F1EA]/50">
                    {item.duration}
                  </span>
                </div>
                <div className="mt-2.5">
                  <p className="line-clamp-1 text-xs font-semibold text-[#F4F1EA]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-[10px] text-[#F4F1EA]/55">
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 5. TACTILE WOODEN STORAGE DRAWERS & CABINETS (Desk, Sideboard, Wardrobe)
// =============================================================================
interface StorageWorkspaceProps {
  storageKind: 'sideboard' | 'wardrobe' | 'desk';
  furnitureName: string;
  zoneId: ZoneId;
  onSwitchModal: (next: ActiveModal) => void;
  onClose: () => void;
}

const STORAGE_COMPARTMENTS: Record<
  'sideboard' | 'wardrobe' | 'desk',
  Array<{
    id: string;
    label: string;
    itemTitle: string;
    detail: string;
    tag: string;
    targetModal?: ActiveModal;
  }>
> = {
  desk: [
    {
      id: 'd1',
      label: 'Gaveta Superior Esquerda',
      itemTitle: 'Caderno de Esboços & Canetas Técnicas',
      detail: 'Rascunhos de layout, diagramas de pesquisa e marcações da semana.',
      tag: 'Papelaria',
      targetModal: { type: 'planning' },
    },
    {
      id: 'd2',
      label: 'Gaveta Superior Direita',
      itemTitle: 'Pasta da Dissertação UFF',
      detail: 'Artigos impressos, fichas de leitura e cronograma de defesa.',
      tag: 'Acadêmico',
      targetModal: { type: 'trajectory' },
    },
    {
      id: 'd3',
      label: 'Gaveta Inferior',
      itemTitle: 'Protetores, Cabos & Amostras ORIGO',
      detail: 'Peças de resina prototipadas, paquímetro digital e lentes de inspeção.',
      tag: 'ORIGO Lab',
      targetModal: { type: 'origo' },
    },
    {
      id: 'd4',
      label: 'Porta-Documentos',
      itemTitle: 'Cartões de Memória & Anotações Pessoais',
      detail: 'Backup offline de fotografias da Região Serrana e cadernos antigos.',
      tag: 'Arquivo',
      targetModal: { type: 'capsule', focusKind: 'capsule' },
    },
  ],
  sideboard: [
    {
      id: 's1',
      label: 'Compartimento Esquerdo',
      itemTitle: 'Álbuns Impressos & Fotografias',
      detail: 'Registros encadernados de viagens, casamento e momentos afetivos.',
      tag: 'Memórias',
      targetModal: { type: 'capsule', focusKind: 'monogram' },
    },
    {
      id: 's2',
      label: 'Gaveta Central',
      itemTitle: 'Seleção de Vinis & Trilhas',
      detail: 'Discos de jazz acústico, MPB contemporânea e música instrumental.',
      tag: 'Música',
      targetModal: { type: 'tv' },
    },
    {
      id: 's3',
      label: 'Compartimento Direito',
      itemTitle: 'Jogos de Café & Cerâmicas',
      detail: 'Xícaras artesanais, moedor manual e filtros para receber visitas.',
      tag: 'Convivência',
    },
    {
      id: 's4',
      label: 'Prateleira Inferior',
      itemTitle: 'Cadernos de Leitura da Casa',
      detail: 'Livros em andamento e revistas de arquitetura.',
      tag: 'Leitura',
      targetModal: {
        type: 'bookshelf',
        shelfId: 'living',
        shelfTitle: 'Estante Living & Garden',
      },
    },
  ],
  wardrobe: [
    {
      id: 'w1',
      label: 'Cabideiro Principal',
      itemTitle: 'Camisa Social Preta · Estilo Casual Matheus',
      detail: 'Mangas dobradas até o antebraço, corte limpo e caimento confortável.',
      tag: 'Visual Padrão',
      targetModal: { type: 'avatar' },
    },
    {
      id: 'w2',
      label: 'Cabideiro Acadêmico',
      itemTitle: 'Jaleco ORIGO & Blazer Grafite',
      detail: 'Trajes preparados para apresentações, bancadas e defesas.',
      tag: 'Acadêmico',
      targetModal: { type: 'avatar' },
    },
    {
      id: 'w3',
      label: 'Prateleira de Calças & Calçados',
      itemTitle: 'Calça Chino Bege & Tênis Brancos',
      detail: 'Combinação neutra e atemporal para circular por todo o campus.',
      tag: 'Vestuário',
      targetModal: { type: 'avatar' },
    },
    {
      id: 'w4',
      label: 'Gaveta de Acessórios',
      itemTitle: 'Óculos Browline & Relógio Prateado',
      detail: 'Armação browline grafite/prata, crachá e fones de estudo.',
      tag: 'Acessórios',
      targetModal: { type: 'avatar' },
    },
  ],
};

export function StorageWorkspace({
  storageKind,
  furnitureName,
  onSwitchModal,
  onClose,
}: StorageWorkspaceProps) {
  const compartments = STORAGE_COMPARTMENTS[storageKind];
  const [openDrawerId, setOpenDrawerId] = useState(compartments[0].id);
  const selected =
    compartments.find((c) => c.id === openDrawerId) || compartments[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0E0F]/80 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="panel-enter flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#C6A278]/35 bg-[#3A2B20] text-[#F7F1E5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#C6A278]/25 bg-[#2E2118] px-5 py-4">
          <div className="flex items-center gap-2.5">
            {storageKind === 'wardrobe' ? (
              <Shirt className="h-5 w-5 text-[#DEC08D]" />
            ) : (
              <FolderOpen className="h-5 w-5 text-[#DEC08D]" />
            )}
            <div>
              <h2 className="font-serif text-base font-semibold text-[#FAF4E8]">
                {furnitureName}
              </h2>
              <p className="text-[11px] text-[#E6D5BE]/65">
                Clique em uma gaveta ou compartimento para abrir seu conteúdo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#F4EFE4]/65 hover:bg-black/25 hover:text-[#F4EFE4]"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 gap-4 overflow-y-auto bg-[#261B14] p-5 md:grid-cols-[1fr_1fr]">
          {/* Wooden Compartments Grid */}
          <div className="grid grid-cols-1 gap-2.5">
            {compartments.map((comp) => {
              const isOpen = comp.id === openDrawerId;
              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setOpenDrawerId(comp.id);
                  }}
                  className={`group relative rounded-xl border p-3.5 text-left transition-all ${
                    isOpen
                      ? 'translate-x-1 border-[#DFB975] bg-[#664B35] shadow-lg'
                      : 'border-[#8C6A4A]/45 bg-[#4D3828] hover:bg-[#5A4230]'
                  }`}
                >
                  {/* Brass drawer handle */}
                  <span
                    className={`mx-auto mb-2 block h-1.5 w-12 rounded-full transition-colors ${
                      isOpen ? 'bg-[#F0CF89]' : 'bg-[#B39366]/70'
                    }`}
                  />
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#E9D7BC]/65">
                    {comp.label}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#FAF4E8]">
                    {comp.itemTitle}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Open Drawer Interior View */}
          <div className="flex flex-col justify-between rounded-xl border border-[#D4B483]/25 bg-[#F4EEE0] p-5 text-[#262018] shadow-inner">
            <div>
              <span className="inline-block rounded-md bg-[#262018]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#5B4935]">
                {selected.tag}
              </span>
              <h3 className="mt-3 font-serif text-lg font-semibold text-[#231D15]">
                {selected.itemTitle}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#453B2F]">
                {selected.detail}
              </p>
            </div>

            <div className="mt-6 border-t border-[#262018]/12 pt-4">
              {selected.targetModal ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onSwitchModal(selected.targetModal!);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6B8074] px-4 py-2.5 text-xs font-semibold text-[#F4F1EA] transition-colors hover:bg-[#586C61]"
                >
                  {storageKind === 'wardrobe' ? 'Abrir provador do Avatar' : 'Abrir registro relacionado'}
                </button>
              ) : (
                <p className="text-center text-[11px] italic text-[#6D5E4C]">
                  Item guardado e organizado neste compartimento.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
