import {
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudAlert,
  CloudCheck,
  CloudOff,
  Compass,
  Eye,
  Footprints,
  Hammer,
  Lamp,
  LogOut,
  Maximize2,
  MessageSquare,
  Package,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Send,
  Settings,
  Sparkles,
  SunMoon,
  User as UserIcon,
  Users,
  UserX,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useState } from 'react';
import { ZONE_ORDER, ZONES } from '../data/campusFloorplan';
import { MODE_ORDER, NPC_CAST, OPERATING_MODES } from '../data/defaults';
import type {
  AvatarConfig,
  EmoteType,
  OperatingMode,
  SyncStatus,
  ZoneId,
} from '../types/nexus';
import { AvatarHeadBadge } from './PixelPreviews';

const QUICK_EMOTES: Array<{ id: EmoteType; icon: string; label: string }> = [
  { id: 'wave', icon: '👋', label: 'Acenar' },
  { id: 'coffee', icon: '☕', label: 'Café' },
  { id: 'clap', icon: '👏', label: 'Aplaudir' },
  { id: 'idea', icon: '💡', label: 'Ideia' },
  { id: 'heart', icon: '♥', label: 'Afeto' },
];

type DockPopover = 'none' | 'profile' | 'chat' | 'ambient';

interface FloatingHudProps {
  activeZoneId: ZoneId;
  secretVisible: boolean;
  operatingMode: OperatingMode;
  lightsOn: boolean;
  npcsEnabled: boolean;
  muted: boolean;
  zenMode: boolean;
  builderMode: boolean;
  inventoryCount: number;
  avatarName: string;
  avatarMotto: string;
  avatarConfig: AvatarConfig;
  syncStatus: SyncStatus;
  authUserEmail: string | null;
  authUserName: string | null;
  selectedNpcId: string | null;
  onFocusZone: (zoneId: ZoneId) => void;
  onWalkToZone: (zoneId: ZoneId) => void;
  onCameraAction: (
    kind: 'rotate_cw' | 'rotate_ccw' | 'zoom_in' | 'zoom_out' | 'overview' | 'focus_avatar'
  ) => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  onOpenAvatarEditor: () => void;
  onToggleBuilder: (openInventory?: boolean) => void;
  onModeChange: (mode: OperatingMode) => void;
  onToggleLights: () => void;
  onToggleNpcs: () => void;
  onToggleMuted: () => void;
  onToggleZen: () => void;
  onSendChat: (text: string) => void;
  onTriggerEmote: (emote: EmoteType) => void;
  onTalkToNpc: (npcId: string) => void;
  onCloseNpcCard: () => void;
  onManualSync: () => void;
  onGoogleLogin: () => void;
  onSignOut: () => void;
}

export function FloatingHud({
  activeZoneId,
  secretVisible,
  operatingMode,
  lightsOn,
  npcsEnabled,
  muted,
  zenMode,
  builderMode,
  inventoryCount,
  avatarName,
  avatarMotto,
  avatarConfig,
  syncStatus,
  authUserEmail,
  authUserName,
  selectedNpcId,
  onFocusZone,
  onWalkToZone,
  onCameraAction,
  onOpenMap,
  onOpenSettings,
  onOpenAvatarEditor,
  onToggleBuilder,
  onModeChange,
  onToggleLights,
  onToggleNpcs,
  onToggleMuted,
  onToggleZen,
  onSendChat,
  onTriggerEmote,
  onTalkToNpc,
  onCloseNpcCard,
  onManualSync,
  onGoogleLogin,
  onSignOut,
}: FloatingHudProps) {
  const [zoneMenuOpen, setZoneMenuOpen] = useState(false);
  const [syncMenuOpen, setSyncMenuOpen] = useState(false);
  const [dockPopover, setDockPopover] = useState<DockPopover>('none');
  const [chatDraft, setChatDraft] = useState('');

  const activeZone = ZONES[activeZoneId] || ZONES.forum;
  const visibleZones = ZONE_ORDER.filter((id) => id !== 'secret' || secretVisible);
  const selectedNpc = selectedNpcId
    ? NPC_CAST.find((n) => n.id === selectedNpcId) || null
    : null;

  const togglePopover = (p: DockPopover) => {
    setZoneMenuOpen(false);
    setSyncMenuOpen(false);
    setDockPopover((curr) => (curr === p ? 'none' : p));
  };

  const handleChatForm = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatDraft.trim();
    if (!clean) return;
    onSendChat(clean.slice(0, 140));
    setChatDraft('');
  };

  const SyncIcon =
    syncStatus === 'synced'
      ? CloudCheck
      : syncStatus === 'error'
        ? CloudAlert
        : syncStatus === 'local'
          ? CloudOff
          : Cloud;

  const syncBadgeLabel =
    syncStatus === 'saving'
      ? 'Salvando...'
      : syncStatus === 'synced'
        ? 'Nuvem'
        : syncStatus === 'unsaved'
          ? 'Pendente'
          : syncStatus === 'error'
            ? 'Erro'
            : 'Local';

  return (
    <>
      {/* ==================== MINIMAL FLOATING TOP BAR ==================== */}
      <header className="pointer-events-none fixed inset-x-0 top-3 z-30 flex items-center justify-between gap-3 px-3 sm:px-4">
        {/* Left: NEXUS Wordmark + Current Environment Selector */}
        <div className="pointer-events-auto relative flex items-center gap-1.5 rounded-xl border border-[#F4F1EA]/12 bg-[#1A201E]/95 px-2.5 py-1.5 shadow-xl">
          <button
            type="button"
            onClick={() => onCameraAction('focus_avatar')}
            title="Centralizar câmera no avatar"
            className="px-1.5 font-display text-sm font-bold tracking-[0.22em] text-[#F4F1EA] transition-opacity hover:opacity-85"
          >
            NEXUS
          </button>

          <div className="h-4 w-px bg-[#F4F1EA]/15" />

          <button
            type="button"
            onClick={() => {
              setSyncMenuOpen(false);
              setDockPopover('none');
              setZoneMenuOpen((v) => !v);
            }}
            className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium text-[#F4F1EA] transition-colors hover:bg-[#F4F1EA]/10"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: activeZone.accentColor }}
            />
            <span className="max-w-[140px] truncate">{activeZone.shortName}</span>
            <ChevronDown className="h-3.5 w-3.5 text-[#F4F1EA]/55" />
          </button>

          {/* Dropdown of integrated campus environments */}
          {zoneMenuOpen && (
            <div className="panel-enter absolute left-0 top-12 w-72 overflow-hidden rounded-xl border border-[#F4F1EA]/14 bg-[#1A201E]/98 p-1.5 shadow-2xl">
              <div className="flex items-center justify-between px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#F4F1EA]/45">
                <span>Ambientes Integrados</span>
                <span>{OPERATING_MODES[operatingMode].label}</span>
              </div>
              <div className="space-y-0.5">
                {visibleZones.map((zId) => {
                  const z = ZONES[zId];
                  const isHere = zId === activeZoneId;
                  return (
                    <div
                      key={zId}
                      className={`flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 transition-colors ${
                        isHere ? 'bg-[#6B8074]/22' : 'hover:bg-[#F4F1EA]/8'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onWalkToZone(zId);
                          setZoneMenuOpen(false);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: z.accentColor }}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#F4F1EA]">
                            {z.name}
                          </p>
                          <p className="truncate text-[10px] text-[#F4F1EA]/50">
                            {z.sector}
                          </p>
                        </div>
                      </button>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            onFocusZone(zId);
                            setZoneMenuOpen(false);
                          }}
                          title="Focar câmera"
                          className="rounded-md p-1.5 text-[#F4F1EA]/55 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onWalkToZone(zId);
                            setZoneMenuOpen(false);
                          }}
                          title="Caminhar até aqui"
                          className="rounded-md p-1.5 text-[#A7C4B5] hover:bg-[#6B8074]/25"
                        >
                          <Footprints className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-1 border-t border-[#F4F1EA]/10 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setZoneMenuOpen(false);
                    onOpenMap();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium text-[#A7C4B5] hover:bg-[#F4F1EA]/8"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Abrir planta arquitetônica
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Camera Controls + Cloud Sync + Settings */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {/* Compact Camera Cluster */}
          <div className="hidden items-center gap-0.5 rounded-xl border border-[#F4F1EA]/12 bg-[#1A201E]/95 p-1 shadow-xl md:flex">
            <button
              type="button"
              onClick={() => onCameraAction('rotate_ccw')}
              title="Girar câmera -90° (Q)"
              className="rounded-lg p-1.5 text-[#F4F1EA]/70 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onCameraAction('rotate_cw')}
              title="Girar câmera +90° (E)"
              className="rounded-lg p-1.5 text-[#F4F1EA]/70 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <div className="mx-0.5 h-3.5 w-px bg-[#F4F1EA]/12" />
            <button
              type="button"
              onClick={() => onCameraAction('zoom_out')}
              title="Afastar zoom"
              className="rounded-lg p-1.5 text-[#F4F1EA]/70 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onCameraAction('zoom_in')}
              title="Aproximar zoom"
              className="rounded-lg p-1.5 text-[#F4F1EA]/70 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onCameraAction('overview')}
              title="Visão geral do campus"
              className="rounded-lg p-1.5 text-[#F4F1EA]/70 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Sync Status + Account Popover Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setZoneMenuOpen(false);
                setDockPopover('none');
                setSyncMenuOpen((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F4F1EA]/12 bg-[#1A201E]/95 px-3 py-2 text-xs font-medium text-[#F4F1EA] shadow-xl transition-colors hover:bg-[#252D2A]"
            >
              <SyncIcon
                className={`h-3.5 w-3.5 ${
                  syncStatus === 'synced'
                    ? 'text-[#7AB893]'
                    : syncStatus === 'error'
                      ? 'text-[#E5988F]'
                      : syncStatus === 'unsaved' || syncStatus === 'saving'
                        ? 'text-[#D99B52]'
                        : 'text-[#F4F1EA]/55'
                }`}
              />
              <span className="hidden sm:inline">{syncBadgeLabel}</span>
            </button>

            {syncMenuOpen && (
              <div className="panel-enter absolute right-0 top-12 w-64 rounded-xl border border-[#F4F1EA]/14 bg-[#1A201E]/98 p-3.5 shadow-2xl">
                <p className="text-xs font-semibold text-[#F4F1EA]">
                  {authUserEmail ? authUserName || 'Conta conectada' : 'Modo Local'}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#F4F1EA]/55">
                  {authUserEmail || 'Salvo automaticamente neste navegador'}
                </p>
                <div className="mt-3 flex flex-col gap-1.5">
                  {authUserEmail ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onManualSync();
                          setSyncMenuOpen(false);
                        }}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#6B8074] py-1.5 text-xs font-semibold text-[#F4F1EA] hover:bg-[#586C61]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Salvar agora
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSignOut();
                          setSyncMenuOpen(false);
                        }}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#F4F1EA]/12 py-1.5 text-xs text-[#F4F1EA]/75 hover:bg-[#F4F1EA]/10"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sair da conta
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onGoogleLogin();
                        setSyncMenuOpen(false);
                      }}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#6B8074] py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#586C61]"
                    >
                      <Cloud className="h-3.5 w-3.5" />
                      Conectar Google
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Settings Button */}
          <button
            type="button"
            onClick={() => {
              setZoneMenuOpen(false);
              setSyncMenuOpen(false);
              setDockPopover('none');
              onOpenSettings();
            }}
            title="Configurações"
            aria-label="Configurações"
            className="rounded-xl border border-[#F4F1EA]/12 bg-[#1A201E]/95 p-2 text-[#F4F1EA]/80 shadow-xl transition-colors hover:bg-[#252D2A] hover:text-[#F4F1EA]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* ==================== COMPACT NPC INTERACTION CARD ==================== */}
      {selectedNpc && (
        <div className="panel-enter fixed bottom-20 right-4 z-30 w-64 overflow-hidden rounded-2xl border border-[#F4F1EA]/14 bg-[#1A201E]/96 p-3.5 text-[#F4F1EA] shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <AvatarHeadBadge
                config={selectedNpc.avatar}
                size={36}
                accentColor={selectedNpc.accentColor}
                isMainAvatar={false}
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#F4F1EA]">
                  {selectedNpc.name}
                </p>
                <p className="truncate text-[10px] text-[#F4F1EA]/55">
                  {selectedNpc.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseNpcCard}
              className="rounded-lg p-1 text-[#F4F1EA]/45 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onTalkToNpc(selectedNpc.id)}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#6B8074] py-1.5 text-xs font-semibold text-[#F4F1EA] hover:bg-[#586C61]"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Conversar
          </button>
        </div>
      )}

      {/* ==================== FLOATING BOTTOM DOCK + POPOVERS ==================== */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-3">
        {/* Popover: Profile */}
        {!zenMode && dockPopover === 'profile' && (
          <div className="panel-enter pointer-events-auto w-72 rounded-2xl border border-[#F4F1EA]/14 bg-[#1A201E]/97 p-4 text-[#F4F1EA] shadow-2xl">
            <div className="flex items-center gap-3">
              <AvatarHeadBadge config={avatarConfig} size={42} isMainAvatar={true} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{avatarName}</p>
                <p className="truncate text-[11px] text-[#F4F1EA]/60">
                  {avatarMotto || 'Explorando o NEXUS'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDockPopover('none')}
                className="rounded-lg p-1 text-[#F4F1EA]/45 hover:bg-[#F4F1EA]/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between gap-1">
              {QUICK_EMOTES.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => onTriggerEmote(em.id)}
                  title={em.label}
                  className="flex h-8 flex-1 items-center justify-center rounded-lg bg-[#252D2A] text-sm transition-colors hover:bg-[#323E3A]"
                >
                  {em.icon}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setDockPopover('none');
                onOpenAvatarEditor();
              }}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#6B8074] py-2 text-xs font-semibold text-[#F4F1EA] hover:bg-[#586C61]"
            >
              <UserIcon className="h-3.5 w-3.5" />
              Personalizar avatar
            </button>
          </div>
        )}

        {/* Popover: Collapsible Chat */}
        {!zenMode && dockPopover === 'chat' && (
          <div className="panel-enter pointer-events-auto w-[360px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#F4F1EA]/14 bg-[#1A201E]/97 p-3 text-[#F4F1EA] shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#F4F1EA]/65">
                Falar em {activeZone.shortName}
              </span>
              <div className="flex items-center gap-1">
                {QUICK_EMOTES.map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => onTriggerEmote(em.id)}
                    title={em.label}
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-[#252D2A] text-xs hover:bg-[#34403B]"
                  >
                    {em.icon}
                  </button>
                ))}
              </div>
            </div>
            <form onSubmit={handleChatForm} className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                maxLength={140}
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder="Digite uma mensagem ou nota..."
                className="flex-1 rounded-xl border border-[#F4F1EA]/15 bg-[#121716] px-3 py-2 text-xs text-[#F4F1EA] placeholder-[#F4F1EA]/40 focus:border-[#6B8074] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#6B8074] p-2 text-[#F4F1EA] hover:bg-[#586C61]"
                aria-label="Enviar"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* Popover: Ambientação (5 Operating Modes + Lights + NPCs) */}
        {!zenMode && dockPopover === 'ambient' && (
          <div className="panel-enter pointer-events-auto w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#F4F1EA]/14 bg-[#1A201E]/97 p-4 text-[#F4F1EA] shadow-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#F4F1EA]">
                Ambientação & Clima
              </p>
              <button
                type="button"
                onClick={() => setDockPopover('none')}
                className="rounded-lg p-1 text-[#F4F1EA]/45 hover:bg-[#F4F1EA]/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-1">
              {MODE_ORDER.map((modeId) => {
                const m = OPERATING_MODES[modeId];
                const active = operatingMode === modeId;
                return (
                  <button
                    key={modeId}
                    type="button"
                    onClick={() => onModeChange(modeId)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-left transition-colors ${
                      active
                        ? 'bg-[#6B8074] text-[#F4F1EA]'
                        : 'bg-[#232A27] text-[#F4F1EA]/80 hover:bg-[#2C3531]'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold">{m.label}</p>
                      <p
                        className={`text-[10px] ${
                          active ? 'text-[#F4F1EA]/85' : 'text-[#F4F1EA]/50'
                        }`}
                      >
                        {m.shortDesc}
                      </p>
                    </div>
                    {active && <Sparkles className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-[#F4F1EA]/10 pt-3">
              <button
                type="button"
                onClick={onToggleLights}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition-colors ${
                  lightsOn
                    ? 'bg-[#D99B52]/20 text-[#E8B878]'
                    : 'bg-[#232A27] text-[#F4F1EA]/60 hover:text-[#F4F1EA]'
                }`}
              >
                <Lamp className="h-3.5 w-3.5" />
                {lightsOn ? 'Luzes On' : 'Luzes Off'}
              </button>
              <button
                type="button"
                onClick={onToggleNpcs}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition-colors ${
                  npcsEnabled
                    ? 'bg-[#6B8074]/28 text-[#CFE0D6]'
                    : 'bg-[#232A27] text-[#F4F1EA]/60 hover:text-[#F4F1EA]'
                }`}
              >
                {npcsEnabled ? (
                  <Users className="h-3.5 w-3.5" />
                ) : (
                  <UserX className="h-3.5 w-3.5" />
                )}
                {npcsEnabled ? 'NPCs On' : 'NPCs Off'}
              </button>
            </div>
          </div>
        )}

        {/* Centered Floating Dock (Collapsible Zen Mode) */}
        {zenMode ? (
          <button
            type="button"
            onClick={onToggleZen}
            title="Expandir barra de ações (H)"
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#F4F1EA]/15 bg-[#1A201E]/95 px-3.5 py-1.5 text-xs font-medium text-[#F4F1EA]/85 shadow-xl transition-colors hover:bg-[#262E2B]"
          >
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Controles</span>
          </button>
        ) : (
          <nav
            aria-label="Barra principal"
            className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-[#F4F1EA]/14 bg-[#1A201E]/96 px-2 py-1.5 shadow-2xl"
          >
            {/* Avatar Portrait */}
            <button
              type="button"
              onClick={() => togglePopover('profile')}
              title={`Perfil: ${avatarName}`}
              className={`flex items-center gap-2 rounded-xl px-2 py-1 transition-colors ${
                dockPopover === 'profile'
                  ? 'bg-[#6B8074] text-[#F4F1EA]'
                  : 'hover:bg-[#F4F1EA]/10'
              }`}
            >
              <AvatarHeadBadge config={avatarConfig} size={26} isMainAvatar={true} />
              <span className="hidden max-w-[78px] truncate text-xs font-medium sm:inline">
                {avatarName}
              </span>
            </button>

            <div className="mx-0.5 h-5 w-px bg-[#F4F1EA]/12" />

            {/* Architectural Map */}
            <button
              type="button"
              onClick={() => {
                setDockPopover('none');
                onOpenMap();
              }}
              title="Planta do Campus"
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[#F4F1EA]/85 transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            >
              <Compass className="h-4 w-4 text-[#7FA6BE]" />
              <span className="hidden md:inline">Planta</span>
            </button>

            {/* Collapsible Chat */}
            <button
              type="button"
              onClick={() => togglePopover('chat')}
              title="Chat & Emotes"
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                dockPopover === 'chat'
                  ? 'bg-[#6B8074] text-[#F4F1EA]'
                  : 'text-[#F4F1EA]/85 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              <span className="hidden md:inline">Chat</span>
            </button>

            {/* Visual Builder Catalog */}
            <button
              type="button"
              onClick={() => {
                setDockPopover('none');
                onToggleBuilder(false);
              }}
              title="Modo Construtor"
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                builderMode
                  ? 'bg-[#D99B52] text-[#1E2422]'
                  : 'text-[#F4F1EA]/90 hover:bg-[#F4F1EA]/10'
              }`}
            >
              <Hammer className="h-4 w-4" />
              <span className="hidden sm:inline">
                {builderMode ? 'Concluir' : 'Construtor'}
              </span>
            </button>

            {/* Inventory shortcut */}
            <button
              type="button"
              onClick={() => {
                setDockPopover('none');
                onToggleBuilder(true);
              }}
              title="Inventário de peças guardadas"
              className="relative inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[#F4F1EA]/85 transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            >
              <Package className="h-4 w-4 text-[#A7C4B5]" />
              {inventoryCount > 0 && (
                <span className="rounded-md bg-[#6B8074] px-1 font-mono text-[10px] font-semibold text-[#F4F1EA]">
                  {inventoryCount}
                </span>
              )}
            </button>

            {/* Ambientação (5 modes + lights + NPCs) */}
            <button
              type="button"
              onClick={() => togglePopover('ambient')}
              title={`Ambientação (${OPERATING_MODES[operatingMode].label})`}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                dockPopover === 'ambient'
                  ? 'bg-[#6B8074] text-[#F4F1EA]'
                  : 'text-[#F4F1EA]/85 hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]'
              }`}
            >
              <SunMoon className="h-4 w-4 text-[#D99B52]" />
              <span className="hidden lg:inline">
                {OPERATING_MODES[operatingMode].label}
              </span>
            </button>

            <div className="mx-0.5 h-5 w-px bg-[#F4F1EA]/12" />

            {/* Audio */}
            <button
              type="button"
              onClick={onToggleMuted}
              title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
              className="rounded-xl p-2 text-[#F4F1EA]/75 transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>

            {/* Zen / Collapse Dock */}
            <button
              type="button"
              onClick={() => {
                setDockPopover('none');
                onToggleZen();
              }}
              title="Recolher barra (Tecla H)"
              className="rounded-xl p-2 text-[#F4F1EA]/55 transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </nav>
        )}
      </div>
    </>
  );
}
