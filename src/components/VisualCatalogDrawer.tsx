import {
  Archive,
  Armchair,
  Box,
  Clock,
  Columns3,
  Cpu,
  FlaskConical,
  Lamp,
  Leaf,
  Package,
  Redo2,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
  Star,
  Table2,
  Undo2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CATALOG_MAP,
  COLOR_SWATCHES,
  FURNITURE_CATALOG,
  FURNITURE_CATEGORIES,
} from '../data/catalog';
import { renderFurnitureThumbnail } from '../engine/nexus3d/thumbnailRenderer';
import type {
  Direction,
  FurnitureCatalogItem,
  FurnitureCategory,
} from '../types/nexus';

type DrawerTab = 'catalog' | 'favorites' | 'recents' | 'inventory';

const CATEGORY_ICONS: Record<FurnitureCategory, typeof Armchair> = {
  assentos: Armchair,
  mesas: Table2,
  armazenamento: Archive,
  iluminacao: Lamp,
  botanica: Leaf,
  tecnologia: Cpu,
  laboratorio: FlaskConical,
  decoracao: Sparkles,
  arquitetura: Columns3,
};

interface VisualCatalogDrawerProps {
  activeTab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
  totalPlacedCount: number;
  placingCatalogId: string | null;
  placingRotation: Direction;
  placingColorVariant: string;
  surfaceScope: 'zone' | 'tile';
  onSurfaceScopeChange: (scope: 'zone' | 'tile') => void;
  onRestoreSurface: () => void;
  restoringSurface: boolean;
  secretUnlocked: boolean;
  favorites: string[];
  recents: string[];
  inventory: string[];
  canUndo: boolean;
  canRedo: boolean;
  onSelectCatalogItem: (catalogId: string, fromInventory?: boolean) => void;
  onToggleFavorite: (catalogId: string) => void;
  onChangePlacingColor: (hex: string) => void;
  onRotatePlacing: () => void;
  onCancelPlacing: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onResetCampus: () => void;
  onClose: () => void;
}

function FurnitureThumb3D({
  catalogId,
  colorVariant,
}: {
  catalogId: string;
  colorVariant?: string;
}) {
  const [src, setSrc] = useState<string>('');
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    setSrc('');
    const host = hostRef.current;
    let raf = 0;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      raf = window.requestAnimationFrame(() => {
        if (!active) return;
        const url = renderFurnitureThumbnail(catalogId, colorVariant || undefined);
        if (active && url) setSrc(url);
      });
    }, { rootMargin: '160px' });
    if (host) observer.observe(host);
    return () => {
      active = false;
      observer.disconnect();
      window.cancelAnimationFrame(raf);
    };
  }, [catalogId, colorVariant]);

  return (
    <div ref={hostRef} className="flex h-16 w-16 items-center justify-center rounded-lg bg-[#161B19]">
      {src ? <img src={src} alt="" draggable={false} className="h-16 w-16 object-contain select-none" /> : <Box className="h-5 w-5 text-[#F4F1EA]/20" />}
    </div>
  );
}

export function VisualCatalogDrawer({
  activeTab,
  onTabChange,
  totalPlacedCount,
  placingCatalogId,
  placingRotation,
  placingColorVariant,
  surfaceScope,
  onSurfaceScopeChange,
  onRestoreSurface,
  restoringSurface,
  secretUnlocked,
  favorites,
  recents,
  inventory,
  canUndo,
  canRedo,
  onSelectCatalogItem,
  onToggleFavorite,
  onChangePlacingColor,
  onRotatePlacing,
  onCancelPlacing,
  onUndo,
  onRedo,
  onResetCampus,
  onClose,
}: VisualCatalogDrawerProps) {
  const [activeCategory, setActiveCategory] = useState<FurnitureCategory | 'all'>('all');
  const [activeCollection, setActiveCollection] = useState<'all' | NonNullable<FurnitureCatalogItem['expansionCollection']>>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const inventoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const id of inventory) {
      counts.set(id, (counts.get(id) || 0) + 1);
    }
    return counts;
  }, [inventory]);

  const displayedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    let source: FurnitureCatalogItem[] = [];
    if (activeTab === 'catalog') {
      source = FURNITURE_CATALOG.filter((item) => {
        if (item.secretOnly && !secretUnlocked) return false;
        if (activeCategory !== 'all' && item.category !== activeCategory) return false;
        if (activeCollection !== 'all' && item.expansionCollection !== activeCollection) return false;
        return true;
      });
    } else if (activeTab === 'favorites') {
      source = favorites
        .map((id) => CATALOG_MAP[id])
        .filter((item): item is FurnitureCatalogItem => Boolean(item));
    } else if (activeTab === 'recents') {
      source = recents
        .map((id) => CATALOG_MAP[id])
        .filter((item): item is FurnitureCatalogItem => Boolean(item));
    } else {
      source = Array.from(inventoryCounts.keys())
        .map((id) => CATALOG_MAP[id])
        .filter((item): item is FurnitureCatalogItem => Boolean(item));
    }

    if (!q) return source;
    return source.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [
    activeCategory,
    activeCollection,
    activeTab,
    favorites,
    inventoryCounts,
    recents,
    searchQuery,
    secretUnlocked,
  ]);

  const placingItem = placingCatalogId ? CATALOG_MAP[placingCatalogId] : null;
  const dirLabel = ['Sul (SE)', 'Oeste (SW)', 'Norte (NW)', 'Leste (NE)'][placingRotation];

  return (
    <aside className="panel-enter fixed right-3 top-16 bottom-20 z-30 flex w-[340px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-[#F4F1EA]/12 bg-[#1A201E]/96 text-[#F4F1EA] shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#F4F1EA]/10 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-[#F4F1EA]">
            Modo Construtor
          </h2>
          <p className="text-[11px] text-[#F4F1EA]/55">
            {totalPlacedCount} peças no campus · Clique no piso para posicionar
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Desfazer"
            className="rounded-lg p-1.5 text-[#F4F1EA]/70 transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA] disabled:opacity-30"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title="Refazer"
            className="rounded-lg p-1.5 text-[#F4F1EA]/70 transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA] disabled:opacity-30"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-1 rounded-lg p-1.5 text-[#F4F1EA]/60 transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F4F1EA]"
            aria-label="Fechar construtor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Top Mode Tabs */}
      <div className="grid grid-cols-4 gap-1 border-b border-[#F4F1EA]/10 bg-[#141918] p-1.5">
        {(
          [
            { id: 'catalog', label: 'Catálogo', icon: Box },
            { id: 'favorites', label: 'Favoritos', icon: Star },
            { id: 'recents', label: 'Recentes', icon: Clock },
            { id: 'inventory', label: `Mochila (${inventory.length})`, icon: Package },
          ] as Array<{ id: DrawerTab; label: string; icon: typeof Box }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg px-1.5 py-1.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'bg-[#6B8074] text-[#F4F1EA]'
                  : 'text-[#F4F1EA]/60 hover:bg-[#F4F1EA]/8 hover:text-[#F4F1EA]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Placement Controls */}
      {placingItem && (
        <div className="border-b border-[#D99B52]/30 bg-[#252C29] px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D99B52]">
                Posicionando · {dirLabel}
              </p>
              <p className="truncate text-xs font-semibold text-[#F4F1EA]">
                {placingItem.name}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={onRotatePlacing}
                className="inline-flex items-center gap-1 rounded-lg bg-[#D99B52] px-2.5 py-1.5 text-[11px] font-semibold text-[#1E2422] hover:bg-[#E2AA66]"
                title="Girar peça (Tecla R)"
              >
                <RotateCw className="h-3 w-3" />
                Girar
              </button>
              <button
                type="button"
                onClick={onCancelPlacing}
                className="rounded-lg border border-[#F4F1EA]/15 px-2 py-1.5 text-[11px] text-[#F4F1EA]/75 hover:bg-[#F4F1EA]/10"
                title="Cancelar (Esc)"
              >
                Esc
              </button>
            </div>
          </div>

          {/* Color / Finish Swatches */}
          {(placingItem.placementKind === 'surfaceFloor' || placingItem.placementKind === 'surfaceWall') && (
            <div className="mt-2 flex items-center gap-1 text-[10px]">
              {(['zone', 'tile'] as const).map(scope => <button key={scope} type="button" onClick={() => onSurfaceScopeChange(scope)} className={`rounded px-2 py-1 ${surfaceScope === scope ? 'bg-[#6B8074] text-white' : 'bg-[#141918] text-[#F4F1EA]/70'}`}>{scope === 'zone' ? 'Ambiente inteiro' : 'Peça / trecho'}</button>)}
              <button type="button" onClick={onRestoreSurface} className={`rounded px-2 py-1 ${restoringSurface ? 'bg-[#D99B52] text-[#1E2422]' : 'bg-[#141918] text-[#F4F1EA]/70'}`}>{restoringSurface ? 'Restaurando…' : 'Restaurar'}</button>
            </div>
          )}
          <div className="mt-2 flex items-center gap-1.5">
            <span className="text-[10px] text-[#F4F1EA]/55">Acabamento:</span>
            <div className="flex items-center gap-1">
              {COLOR_SWATCHES.map((sw) => {
                const selected = placingColorVariant === sw.hex;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => onChangePlacingColor(sw.hex)}
                    title={sw.label}
                    className={`h-4.5 w-4.5 rounded-full border transition-transform ${
                      selected
                        ? 'scale-110 border-[#F4F1EA] ring-1 ring-[#D99B52]'
                        : 'border-[#F4F1EA]/25 hover:scale-105'
                    }`}
                    style={{
                      background:
                        sw.hex ||
                        'linear-gradient(135deg, #6B8074 50%, #9C7A5B 50%)',
                    }}
                  />
                );
              })}
            </div>
            {placingItem.id === 'NX01-12' && <input type="color" aria-label="Escolher cor da pintura" value={/^#[\da-f]{6}$/i.test(placingColorVariant) ? placingColorVariant : placingItem.accentColor} onChange={e => onChangePlacingColor(e.target.value)} className="h-6 w-7 cursor-pointer border-0 bg-transparent" />}
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="border-b border-[#F4F1EA]/10 px-3 py-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#F4F1EA]/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar cadeiras, mesas, plantas, lab..."
            className="w-full rounded-lg border border-[#F4F1EA]/12 bg-[#141918] py-1.5 pl-8 pr-7 text-xs text-[#F4F1EA] placeholder-[#F4F1EA]/40 focus:border-[#6B8074] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#F4F1EA]/45 hover:text-[#F4F1EA]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* 9 Category Icon Strip (only in Catalog tab) */}
        {activeTab === 'catalog' && (
          <><div className="mt-2 flex gap-1 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                activeCategory === 'all'
                  ? 'bg-[#F4F1EA] text-[#1E2422]'
                  : 'bg-[#232A27] text-[#F4F1EA]/70 hover:bg-[#2D3632]'
              }`}
            >
              Todos
            </button>
            {FURNITURE_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id];
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  title={cat.label}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-[#6B8074] text-[#F4F1EA]'
                      : 'bg-[#232A27] text-[#F4F1EA]/70 hover:bg-[#2D3632]'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-1.5 flex gap-1 overflow-x-auto pb-0.5">
            {(['all','Architecture','Surfaces','Lab','Botanical','Signature'] as const).map(collection => <button key={collection} type="button" onClick={() => setActiveCollection(collection)} className={`shrink-0 rounded-lg px-2 py-1 text-[10px] ${activeCollection === collection ? 'bg-[#D99B52] text-[#1E2422]' : 'bg-[#232A27] text-[#F4F1EA]/70'}`}>{collection === 'all' ? 'Todas coleções' : collection}</button>)}
          </div></>
        )}
      </div>

      {/* Visual 3D Thumbnail Grid */}
      <div className="flex-1 overflow-y-auto p-3">
        {displayedItems.length === 0 ? (
          <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-[#F4F1EA]/15 px-5 text-center">
            <p className="text-xs font-medium text-[#F4F1EA]/75">
              {activeTab === 'inventory'
                ? 'Seu inventário está vazio'
                : activeTab === 'favorites'
                  ? 'Nenhum item favoritado ainda'
                  : activeTab === 'recents'
                    ? 'Nenhum item posicionado recentemente'
                    : 'Nenhum item encontrado'}
            </p>
            <p className="mt-1 text-[11px] text-[#F4F1EA]/45">
              {activeTab === 'inventory'
                ? 'Clique em qualquer mobi no campus e escolha "Guardar" para trazê-lo para cá.'
                : 'Experimente limpar a busca ou explorar as categorias.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {displayedItems.map((item) => {
              const isPlacing = placingCatalogId === item.id;
              const isFav = favorites.includes(item.id);
              const invCount = inventoryCounts.get(item.id) || 0;
              return (
                <div
                  key={item.id}
                  className={`group relative flex flex-col items-center rounded-xl border p-2.5 text-center transition-colors ${
                    isPlacing
                      ? 'border-[#D99B52] bg-[#D99B52]/12'
                      : 'border-[#F4F1EA]/10 bg-[#222926] hover:border-[#6B8074]/70 hover:bg-[#28312D]'
                  }`}
                >
                  {/* Favorite star */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(item.id);
                    }}
                    className={`absolute right-1.5 top-1.5 rounded-md p-1 transition-colors ${
                      isFav
                        ? 'text-[#D99B52]'
                        : 'text-[#F4F1EA]/25 opacity-0 hover:text-[#F4F1EA]/80 group-hover:opacity-100'
                    }`}
                    title={isFav ? 'Remover dos favoritos' : 'Favoritar'}
                  >
                    <Star
                      className={`h-3 w-3 ${isFav ? 'fill-current' : ''}`}
                    />
                  </button>

                  {/* Inventory badge */}
                  {activeTab === 'inventory' && invCount > 0 && (
                    <span className="absolute left-1.5 top-1.5 rounded-md bg-[#6B8074] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#F4F1EA]">
                      x{invCount}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onSelectCatalogItem(item.id, activeTab === 'inventory')
                    }
                    className="flex w-full flex-col items-center"
                  >
                    <div className="flex h-18 w-full items-center justify-center rounded-lg bg-[#161B19]">
                      <FurnitureThumb3D
                        catalogId={item.id}
                        colorVariant={isPlacing ? placingColorVariant : undefined}
                      />
                    </div>
                    <p className="mt-2 line-clamp-1 w-full text-[11px] font-semibold text-[#F4F1EA]">
                      {item.name}
                    </p>
                    {item.expansionCollection && <p className="font-mono text-[9px] text-[#D99B52]">{item.id}</p>}
                    <p className="mt-0.5 text-[10px] text-[#F4F1EA]/45">
                      {item.width}×{item.depth}
                      {item.sittable
                        ? ' · Assento'
                        : item.tabletop
                          ? ' · Bancada'
                          : item.interactiveType
                            ? ' · Interativo'
                            : ''}
                    </p>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer with guarded Reset confirmation */}
      <div className="border-t border-[#F4F1EA]/10 bg-[#141918] px-3.5 py-2.5">
        {confirmReset ? (
          <div className="space-y-2">
            <p className="text-[11px] font-medium text-[#E9A69D]">
              Restaurar toda a planta arquitetônica ao projeto original?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-lg border border-[#F4F1EA]/15 py-1.5 text-[11px] text-[#F4F1EA]/80 hover:bg-[#F4F1EA]/10"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetCampus();
                  setConfirmReset(false);
                }}
                className="flex-1 rounded-lg bg-[#B85D53] py-1.5 text-[11px] font-semibold text-[#F4F1EA] hover:bg-[#A14C43]"
              >
                Confirmar reset
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#F4F1EA]/10 bg-[#222926] py-1.5 text-[11px] font-medium text-[#F4F1EA]/70 transition-colors hover:border-[#F4F1EA]/25 hover:text-[#F4F1EA]"
          >
            <RotateCcw className="h-3 w-3" />
            Restaurar planta padrão
          </button>
        )}
      </div>
    </aside>
  );
}
