import {
  Compass,
  Eye,
  Footprints,
  Layers,
  Map as MapIcon,
  Maximize2,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CAMPUS_BASE_DEPTH,
  CAMPUS_TILES,
  CAMPUS_TOTAL_DEPTH,
  CAMPUS_WALLS,
  CAMPUS_WIDTH,
  getZoneAtTile,
  SECRET_MIN_Z,
  ZONE_ORDER,
  ZONES,
} from '../data/campusFloorplan';
import { CATALOG_MAP, getFurnitureFootprint } from '../data/catalog';
import { OPERATING_MODES } from '../data/defaults';
import type {
  CampusTile,
  OperatingMode,
  PlacedFurniture,
  ZoneId,
} from '../types/nexus';
import { soundEngine } from '../utils/sound';

interface NpcMapMarker {
  id: string;
  name: string;
  x: number;
  z: number;
  accentColor: string;
}

interface CampusBlueprintMapModalProps {
  activeZoneId: ZoneId;
  operatingMode: OperatingMode;
  secretVisible: boolean;
  campusFurniture: PlacedFurniture[];
  playerTile: { x: number; z: number };
  npcsSnapshot: NpcMapMarker[];
  npcsEnabled: boolean;
  onClose: () => void;
  onWalkToZone: (zoneId: ZoneId) => void;
  onFocusZone: (zoneId: ZoneId) => void;
  onOverviewCamera: () => void;
}

interface MergedMapRect {
  x: number;
  z: number;
  w: number;
  d: number;
  zoneId: ZoneId;
  elevation: 0 | 1;
}

function mergeRectsForMap(tiles: CampusTile[]): MergedMapRect[] {
  const nonStair = tiles.filter((t) => !t.isStair);
  const lookup = new Map<string, CampusTile>();
  for (const t of nonStair) lookup.set(`${t.x},${t.z}`, t);

  const visited = new Set<string>();
  const rects: MergedMapRect[] = [];
  const sorted = [...nonStair].sort((a, b) => (a.z !== b.z ? a.z - b.z : a.x - b.x));

  const matches = (t: CampusTile | undefined, ref: CampusTile) =>
    Boolean(
      t &&
        !visited.has(`${t.x},${t.z}`) &&
        t.zoneId === ref.zoneId &&
        t.elevation === ref.elevation
    );

  for (const start of sorted) {
    if (visited.has(`${start.x},${start.z}`)) continue;
    let w = 1;
    while (matches(lookup.get(`${start.x + w},${start.z}`), start)) w++;
    let d = 1;
    let grow = true;
    while (grow) {
      for (let dx = 0; dx < w; dx++) {
        if (!matches(lookup.get(`${start.x + dx},${start.z + d}`), start)) {
          grow = false;
          break;
        }
      }
      if (grow) d++;
    }
    for (let dx = 0; dx < w; dx++) {
      for (let dz = 0; dz < d; dz++) {
        visited.add(`${start.x + dx},${start.z + dz}`);
      }
    }
    rects.push({
      x: start.x,
      z: start.z,
      w,
      d,
      zoneId: start.zoneId,
      elevation: start.elevation,
    });
  }
  return rects;
}

const ZONE_FILL_PALETTE: Record<
  ZoneId,
  { base: string; selected: string; stroke: string; pattern: string }
> = {
  forum: {
    base: '#28312E',
    selected: '#374741',
    stroke: '#8EA698',
    pattern: 'url(#pat_stone)',
  },
  studio: {
    base: '#2A3542',
    selected: '#374A60',
    stroke: '#8FAAC7',
    pattern: 'url(#pat_oak)',
  },
  lab: {
    base: '#22332E',
    selected: '#2E4A41',
    stroke: '#7EB39F',
    pattern: 'url(#pat_lab)',
  },
  academy: {
    base: '#312A39',
    selected: '#443952',
    stroke: '#A693BC',
    pattern: 'url(#pat_wood)',
  },
  garden: {
    base: '#3A3124',
    selected: '#52432E',
    stroke: '#DFB172',
    pattern: 'url(#pat_oak)',
  },
  living: {
    base: '#3B2C27',
    selected: '#533B33',
    stroke: '#D29880',
    pattern: 'url(#pat_wood)',
  },
  secret: {
    base: '#352A21',
    selected: '#4E3B2A',
    stroke: '#E4AC62',
    pattern: 'url(#pat_wood)',
  },
};

const ZONE_HIGHLIGHTS: Record<ZoneId, string[]> = {
  forum: [
    'Árvore Central NEXUS',
    'Totem Diretório & Recepção',
    'Espelho d’Água & Bancos',
    'Baía do Café & Terraço Leste',
  ],
  studio: [
    'Mezanino Elevado (+0.58m)',
    'Estações Display Studio & Wacom',
    'Estante Criativa & Leitura',
  ],
  lab: [
    'Impressoras 3D ORIGO (Resina)',
    'Microscópio Digital & Bancadas',
    'Vitrine Odontológica ORIGO',
  ],
  academy: [
    'Estantes de Acervo Vivo',
    'Parede da Trajetória UFF',
    'Mesa de Leitura & Pesquisa',
  ],
  garden: [
    'Deck Estratégico (+0.58m)',
    'Quadro de Metas & Projetos',
    'Mesa de Reunião Semanal',
  ],
  living: [
    'Lareira & Sofá Cinema',
    'Cápsula do Tempo · M&M',
    'Ilha Gourmet & Copos-de-Leite',
  ],
  secret: [
    'Terminal Experimental',
    'Vitrola de Vinil Clássica',
    'Refúgio de Protótipos',
  ],
};

// Isometric projection helper for 2.5D Axonometric mode
function isoPoint(x: number, z: number, elev = 0): [number, number] {
  const ix = (x - z) * 0.866;
  const iy = (x + z) * 0.45 - elev * 1.15;
  return [ix, iy];
}

function isoPoly(pts: Array<[number, number]>): string {
  return pts.map(([px, py]) => `${px.toFixed(2)},${py.toFixed(2)}`).join(' ');
}

export function CampusBlueprintMapModal({
  activeZoneId,
  operatingMode,
  secretVisible,
  campusFurniture,
  playerTile,
  npcsSnapshot,
  npcsEnabled,
  onClose,
  onWalkToZone,
  onFocusZone,
  onOverviewCamera,
}: CampusBlueprintMapModalProps) {
  const [selectedZone, setSelectedZone] = useState<ZoneId>(
    activeZoneId === 'secret' && !secretVisible ? 'forum' : activeZoneId
  );
  const [hoveredZone, setHoveredZone] = useState<ZoneId | null>(null);
  const [viewStyle, setViewStyle] = useState<'blueprint' | 'axonometric'>('blueprint');

  const visibleZones = useMemo(
    () => ZONE_ORDER.filter((id) => id !== 'secret' || secretVisible),
    [secretVisible]
  );

  const safeSelectedZone: ZoneId =
    selectedZone === 'secret' && !secretVisible ? 'forum' : selectedZone;
  const inspected = ZONES[safeSelectedZone] || ZONES.forum;

  const visibleTiles = useMemo(
    () => CAMPUS_TILES.filter((t) => !t.secretOnly || secretVisible),
    [secretVisible]
  );
  const mergedRects = useMemo(() => mergeRectsForMap(visibleTiles), [visibleTiles]);
  const stairTiles = useMemo(
    () => visibleTiles.filter((t) => t.isStair),
    [visibleTiles]
  );
  const visibleWalls = useMemo(
    () => CAMPUS_WALLS.filter((w) => !w.secretOnly || secretVisible),
    [secretVisible]
  );
  const visibleFurniture = useMemo(
    () =>
      campusFurniture.filter((item) => {
        if (!secretVisible && item.y >= SECRET_MIN_Z) return false;
        const cat = CATALOG_MAP[item.catalogId];
        if (!cat || cat.tabletop) return false;
        return true;
      }),
    [campusFurniture, secretVisible]
  );

  const zoneAreaTiles = useMemo(() => {
    const counts: Partial<Record<ZoneId, number>> = {};
    for (const t of visibleTiles) {
      counts[t.zoneId] = (counts[t.zoneId] || 0) + 1;
    }
    return counts;
  }, [visibleTiles]);

  const npcsInSelected = useMemo(() => {
    if (!npcsEnabled) return [];
    return npcsSnapshot.filter(
      (n) => getZoneAtTile(n.x, n.z) === safeSelectedZone
    );
  }, [npcsEnabled, npcsSnapshot, safeSelectedZone]);

  const svgDepth = secretVisible ? CAMPUS_TOTAL_DEPTH : CAMPUS_BASE_DEPTH;

  const handleSelectZone = (zId: ZoneId) => {
    soundEngine.playClick();
    setSelectedZone(zId);
  };

  // Render crisp architectural miniature furniture silhouettes in 2D blueprint
  const renderBlueprintFurniture = (item: PlacedFurniture) => {
    const cat = CATALOG_MAP[item.catalogId];
    if (!cat) return null;
    const { w, d } = getFurnitureFootprint(cat, item.rotation);
    const cx = item.x + w / 2;
    const cy = item.y + d / 2;

    if (cat.isRug) {
      return (
        <rect
          key={item.id}
          x={item.x + 0.14}
          y={item.y + 0.14}
          width={w - 0.28}
          height={d - 0.28}
          rx={0.14}
          fill={item.colorVariant || '#9C7A5B'}
          fillOpacity={0.18}
          stroke={item.colorVariant || '#D8C7B2'}
          strokeOpacity={0.35}
          strokeWidth={0.05}
          strokeDasharray="0.22 0.14"
        />
      );
    }

    if (item.catalogId === 'central_tree') {
      return (
        <g key={item.id}>
          <circle
            cx={cx}
            cy={cy}
            r={0.92}
            fill="#5D8761"
            fillOpacity={0.34}
            stroke="#9BC69E"
            strokeWidth={0.08}
          />
          <circle
            cx={cx}
            cy={cy}
            r={0.56}
            fill="#7AA87D"
            fillOpacity={0.42}
            stroke="#D6EBD7"
            strokeOpacity={0.55}
            strokeWidth={0.06}
          />
          <circle cx={cx} cy={cy} r={0.18} fill="#A9825B" />
        </g>
      );
    }

    if (item.catalogId === 'water_mirror') {
      return (
        <g key={item.id}>
          <rect
            x={item.x + 0.1}
            y={item.y + 0.1}
            width={w - 0.2}
            height={d - 0.2}
            rx={0.18}
            fill="#5C89A6"
            fillOpacity={0.36}
            stroke="#9BC8E2"
            strokeOpacity={0.7}
            strokeWidth={0.07}
          />
          <ellipse
            cx={cx}
            cy={cy}
            rx={0.58}
            ry={0.32}
            fill="none"
            stroke="#D2ECF8"
            strokeOpacity={0.5}
            strokeWidth={0.05}
          />
        </g>
      );
    }

    if (item.catalogId === 'potted_monstera' || item.catalogId === 'planter_box') {
      return (
        <rect
          key={item.id}
          x={item.x + 0.2}
          y={item.y + 0.2}
          width={w - 0.4}
          height={d - 0.4}
          rx={Math.min(w, d) * 0.35}
          fill="#68956C"
          fillOpacity={0.52}
          stroke="#A8CFA9"
          strokeOpacity={0.65}
          strokeWidth={0.05}
        />
      );
    }

    if (item.catalogId === 'totem_map') {
      return (
        <g key={item.id}>
          <circle
            cx={cx}
            cy={cy}
            r={0.34}
            fill="#6B8074"
            fillOpacity={0.85}
            stroke="#F4F1EA"
            strokeWidth={0.08}
          />
          <circle cx={cx} cy={cy} r={0.11} fill="#F4F1EA" />
        </g>
      );
    }

    if (item.catalogId === 'fireplace') {
      return (
        <rect
          key={item.id}
          x={item.x + 0.14}
          y={item.y + 0.14}
          width={w - 0.28}
          height={d - 0.28}
          rx={0.12}
          fill="#D98245"
          fillOpacity={0.55}
          stroke="#F7C58E"
          strokeWidth={0.07}
        />
      );
    }

    const isSeat = Boolean(cat.sittable);
    const isBook =
      item.catalogId === 'bookshelf' || item.catalogId === 'secret_bookshelf';

    return (
      <rect
        key={item.id}
        x={item.x + 0.13}
        y={item.y + 0.13}
        width={w - 0.26}
        height={d - 0.26}
        rx={isSeat ? 0.22 : 0.08}
        fill={isBook ? '#9C7A5B' : isSeat ? '#D9D3C7' : '#C8C2B6'}
        fillOpacity={isBook ? 0.48 : isSeat ? 0.26 : 0.22}
        stroke={isBook ? '#E3C29F' : '#F4F1EA'}
        strokeOpacity={isBook ? 0.55 : 0.34}
        strokeWidth={0.05}
      />
    );
  };

  // Compute Axonometric SVG bounds
  const axonViewBox = secretVisible ? '-24 -3 47 29' : '-21 -3 45 26';

  const isSelectedElevated =
    safeSelectedZone === 'studio' || safeSelectedZone === 'garden';

  return (
    <div className="flex max-h-[90vh] flex-col bg-[#F4F1EA] text-[#1E2422]">
      {/* ==================== REFINED ARCHITECTURAL HEADER ==================== */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2422]/12 bg-[#FAF8F3] px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#6B8074]/25 bg-[#18201E] text-[#A8C4B4] shadow-sm">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-serif text-lg font-semibold tracking-tight text-[#1E2422]">
                Planta Arquitetônica · NEXUS
              </h2>
              <span className="hidden rounded border border-[#1E2422]/15 bg-[#EFECE3] px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#1E2422]/65 sm:inline-block">
                2 NÍVEIS · ESCALA 1:50
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#1E2422]/62">
              Hall Central expandido com circulação integrada · Modo{' '}
              <span className="font-medium text-[#465A4F]">
                {OPERATING_MODES[operatingMode].label}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* View Toggle: 2D Blueprint vs 2.5D Axonometric */}
          <div className="flex items-center rounded-lg border border-[#1E2422]/14 bg-[#EDE9DF] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setViewStyle('blueprint');
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition-colors ${
                viewStyle === 'blueprint'
                  ? 'bg-[#18201E] text-[#F4F1EA] shadow-xs'
                  : 'text-[#1E2422]/70 hover:text-[#1E2422]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Planta 2D
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setViewStyle('axonometric');
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition-colors ${
                viewStyle === 'axonometric'
                  ? 'bg-[#18201E] text-[#F4F1EA] shadow-xs'
                  : 'text-[#1E2422]/70 hover:text-[#1E2422]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Axonometria 3D
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#1E2422]/60 transition-colors hover:bg-[#1E2422]/10 hover:text-[#1E2422]"
            aria-label="Fechar mapa"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ==================== MAIN SPLIT BODY ==================== */}
      <div className="grid flex-1 gap-5 overflow-y-auto p-5 lg:grid-cols-[1.52fr_0.92fr]">
        {/* LEFT: ARCHITECTURAL DRAFTING PLATE */}
        <div className="flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-2xl border border-[#2C3733] bg-[#101614] p-3.5 shadow-[inset_0_1px_0_rgba(244,241,234,0.06),0_14px_34px_rgba(16,22,20,0.22)]">
            {/* Subtle Corner Drafting Sheet Metadata */}
            <div className="pointer-events-none absolute left-4 top-3 z-10 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.18em] text-[#F4F1EA]/42">
              <span>PRANCHA A-01</span>
              <span>·</span>
              <span>{viewStyle === 'blueprint' ? 'PLANTA BAIXA' : 'PROJEÇÃO ISOMÉTRICA'}</span>
            </div>

            {/* Compass Rose (Top Right) */}
            <div className="pointer-events-none absolute right-4 top-3 z-10 flex flex-col items-center font-mono text-[9px] text-[#F4F1EA]/52">
              <span className="font-semibold text-[#A8C4B4]">N</span>
              <svg width="24" height="24" viewBox="0 0 24 24" className="mt-0.5">
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  fill="none"
                  stroke="#F4F1EA"
                  strokeOpacity="0.22"
                  strokeWidth="0.9"
                />
                <polygon points="12,3 14.3,12 12,10.5 9.7,12" fill="#A8C4B4" />
                <polygon points="12,21 14.3,12 12,13.5 9.7,12" fill="#F4F1EA" fillOpacity="0.28" />
              </svg>
            </div>

            {viewStyle === 'blueprint' ? (
              <svg
                viewBox={`-1.4 -1.4 ${CAMPUS_WIDTH + 2.8} ${svgDepth + 2.8}`}
                className="h-auto w-full select-none"
                role="img"
                aria-label="Planta arquitetônica detalhada do campus NEXUS"
              >
                <defs>
                  {/* Blueprint Drafting Grid */}
                  <pattern
                    id="bp_grid"
                    width="1"
                    height="1"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 1 0 L 0 0 0 1"
                      fill="none"
                      stroke="#F4F1EA"
                      strokeOpacity="0.045"
                      strokeWidth="0.035"
                    />
                  </pattern>
                  {/* Subtle Architectural Floor Hatches */}
                  <pattern
                    id="pat_stone"
                    width="1"
                    height="1"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect width="1" height="1" fill="none" stroke="#F4F1EA" strokeOpacity="0.07" strokeWidth="0.04" />
                  </pattern>
                  <pattern
                    id="pat_oak"
                    width="1"
                    height="0.5"
                    patternUnits="userSpaceOnUse"
                  >
                    <line x1="0" y1="0.25" x2="1" y2="0.25" stroke="#F4E2C4" strokeOpacity="0.09" strokeWidth="0.04" />
                  </pattern>
                  <pattern
                    id="pat_wood"
                    width="0.5"
                    height="1"
                    patternUnits="userSpaceOnUse"
                  >
                    <line x1="0.25" y1="0" x2="0.25" y2="1" stroke="#F0D9C4" strokeOpacity="0.08" strokeWidth="0.04" />
                  </pattern>
                  <pattern
                    id="pat_lab"
                    width="1"
                    height="1"
                    patternUnits="userSpaceOnUse"
                  >
                    <circle cx="0.5" cy="0.5" r="0.06" fill="#A8D4C2" fillOpacity="0.16" />
                  </pattern>
                  <filter id="elev_shadow" x="-15%" y="-15%" width="140%" height="140%">
                    <feDropShadow dx="0.28" dy="0.35" stdDeviation="0.28" floodColor="#050807" floodOpacity="0.72" />
                  </filter>
                </defs>

                {/* Full Sheet Drafting Grid Background */}
                <rect
                  x={-1.4}
                  y={-1.4}
                  width={CAMPUS_WIDTH + 2.8}
                  height={svgDepth + 2.8}
                  fill="url(#bp_grid)"
                />

                {/* Layer 1: Ground Level (Elevation 0) Sculpted Floor Slabs */}
                {mergedRects
                  .filter((r) => r.elevation === 0)
                  .map((r) => {
                    const pal = ZONE_FILL_PALETTE[r.zoneId];
                    const isSel = safeSelectedZone === r.zoneId;
                    const isHov = hoveredZone === r.zoneId;
                    return (
                      <g
                        key={`r0_${r.x}_${r.z}_${r.zoneId}`}
                        onClick={() => handleSelectZone(r.zoneId)}
                        onMouseEnter={() => setHoveredZone(r.zoneId)}
                        onMouseLeave={() => setHoveredZone(null)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={r.x}
                          y={r.z}
                          width={r.w}
                          height={r.d}
                          rx={0.14}
                          fill={isSel ? pal.selected : pal.base}
                          stroke={pal.stroke}
                          strokeOpacity={isSel ? 0.95 : isHov ? 0.72 : 0.32}
                          strokeWidth={isSel ? 0.14 : 0.07}
                        />
                        <rect
                          x={r.x}
                          y={r.z}
                          width={r.w}
                          height={r.d}
                          rx={0.14}
                          fill={pal.pattern}
                          pointerEvents="none"
                        />
                      </g>
                    );
                  })}

                {/* Layer 2: Elevated Level +1 Decks with Architectural Drop Shadow */}
                {mergedRects
                  .filter((r) => r.elevation === 1)
                  .map((r) => {
                    const pal = ZONE_FILL_PALETTE[r.zoneId];
                    const isSel = safeSelectedZone === r.zoneId;
                    const isHov = hoveredZone === r.zoneId;
                    return (
                      <g
                        key={`r1_${r.x}_${r.z}_${r.zoneId}`}
                        onClick={() => handleSelectZone(r.zoneId)}
                        onMouseEnter={() => setHoveredZone(r.zoneId)}
                        onMouseLeave={() => setHoveredZone(null)}
                        className="cursor-pointer"
                        filter="url(#elev_shadow)"
                      >
                        <rect
                          x={r.x}
                          y={r.z}
                          width={r.w}
                          height={r.d}
                          rx={0.16}
                          fill={isSel ? pal.selected : pal.base}
                          stroke={isSel ? '#F4F1EA' : '#E7D4B5'}
                          strokeOpacity={isSel ? 0.95 : isHov ? 0.8 : 0.55}
                          strokeWidth={isSel ? 0.16 : 0.1}
                        />
                        <rect
                          x={r.x}
                          y={r.z}
                          width={r.w}
                          height={r.d}
                          rx={0.16}
                          fill={pal.pattern}
                          pointerEvents="none"
                        />
                      </g>
                    );
                  })}

                {/* Layer 3: Staircases with Architectural Treads & Ascent Direction */}
                {stairTiles.map((t) => {
                  const isUpNorth = t.stairUpDir === 'n';
                  return (
                    <g
                      key={`st_${t.x}_${t.z}`}
                      onClick={() => handleSelectZone(t.zoneId)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={t.x + 0.04}
                        y={t.z + 0.04}
                        width={0.92}
                        height={0.92}
                        rx={0.08}
                        fill="#C89655"
                        fillOpacity={0.78}
                        stroke="#F4E2C4"
                        strokeWidth={0.06}
                      />
                      <g stroke="#1C1915" strokeWidth={0.07} strokeOpacity={0.65}>
                        <line x1={t.x + 0.14} y1={t.z + 0.25} x2={t.x + 0.86} y2={t.z + 0.25} />
                        <line x1={t.x + 0.14} y1={t.z + 0.5} x2={t.x + 0.86} y2={t.z + 0.5} />
                        <line x1={t.x + 0.14} y1={t.z + 0.75} x2={t.x + 0.86} y2={t.z + 0.75} />
                      </g>
                      <path
                        d={
                          isUpNorth
                            ? `M ${t.x + 0.34} ${t.z + 0.62} L ${t.x + 0.5} ${t.z + 0.36} L ${t.x + 0.66} ${t.z + 0.62}`
                            : `M ${t.x + 0.34} ${t.z + 0.38} L ${t.x + 0.5} ${t.z + 0.64} L ${t.x + 0.66} ${t.z + 0.38}`
                        }
                        fill="none"
                        stroke="#FAF6EE"
                        strokeWidth={0.09}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  );
                })}

                {/* Layer 4: Subtle Integrated Circulation Axes (Hall Central -> All Wings) */}
                <g
                  fill="none"
                  stroke="#8EB9A0"
                  strokeOpacity={0.28}
                  strokeWidth={0.09}
                  strokeDasharray="0.32 0.26"
                  strokeLinecap="round"
                  pointerEvents="none"
                >
                  {/* Hall hub (11.5, 13.5) -> Escritório stairs (5.5, 7) */}
                  <path d="M 11.5 13.2 L 5.5 13.2 L 5.5 5.6" />
                  {/* Hall hub -> Laboratório glass archway (17.5, 7) */}
                  <path d="M 11.5 13.2 L 17.5 13.2 L 17.5 5.4" />
                  {/* Hall hub -> Biblioteca (5.5, 16) */}
                  <path d="M 5.5 13.2 L 5.5 16.4" />
                  {/* Hall hub -> Platô stairs (12.5, 15.5) */}
                  <path d="M 12.5 13.2 L 12.5 16.8" />
                  {/* Hall hub -> Convivência (20.5, 16) */}
                  <path d="M 17.5 13.2 L 20.5 13.2 L 20.5 16.4" />
                  {/* Hall hub -> Café Bay */}
                  <path d="M 20.5 11.2 L 23.2 11.2" />
                </g>

                {/* Layer 5: Live Miniature Architectural Furniture Silhouettes */}
                <g pointerEvents="none">
                  {visibleFurniture.map(renderBlueprintFurniture)}
                </g>

                {/* Layer 6: Architectural Walls, Windows, Glass Partitions & Railings */}
                <g pointerEvents="none">
                  {visibleWalls.map((w) => {
                    const x1 = w.axis === 'x' ? w.start : w.pos;
                    const y1 = w.axis === 'x' ? w.pos : w.start;
                    const x2 = w.axis === 'x' ? w.start + w.length : w.pos;
                    const y2 = w.axis === 'x' ? w.pos : w.start + w.length;

                    if (w.kind === 'railing') {
                      return (
                        <line
                          key={w.id}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke="#E5C99D"
                          strokeWidth={0.14}
                          strokeDasharray="0.28 0.14"
                          strokeLinecap="round"
                        />
                      );
                    }
                    if (w.kind === 'glass') {
                      return (
                        <line
                          key={w.id}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke="#86C5D8"
                          strokeOpacity={0.85}
                          strokeWidth={0.16}
                          strokeLinecap="round"
                        />
                      );
                    }
                    if (w.kind === 'window') {
                      return (
                        <g key={w.id}>
                          <line
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke="#F4F1EA"
                            strokeWidth={0.28}
                            strokeLinecap="square"
                          />
                          <line
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke="#7AB6D6"
                            strokeWidth={0.14}
                            strokeLinecap="butt"
                          />
                        </g>
                      );
                    }
                    return (
                      <line
                        key={w.id}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#EAE5DA"
                        strokeWidth={0.26}
                        strokeLinecap="square"
                      />
                    );
                  })}
                </g>

                {/* Layer 7: Refined Zone Labels with Clean Contrast Backing */}
                {visibleZones.map((zId) => {
                  const z = ZONES[zId];
                  const isElev = zId === 'studio' || zId === 'garden';
                  const isSel = safeSelectedZone === zId;
                  const lx = zId === 'forum' ? 12.2 : z.focusX;
                  const ly = zId === 'forum' ? 8.35 : z.focusZ;
                  const boxW = Math.max(4.4, z.shortName.length * 0.56);
                  return (
                    <g
                      key={`lbl_${zId}`}
                      onClick={() => handleSelectZone(zId)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={lx - boxW / 2}
                        y={ly - 0.72}
                        width={boxW}
                        height={1.48}
                        rx={0.26}
                        fill="#101614"
                        fillOpacity={isSel ? 0.92 : 0.74}
                        stroke={isSel ? z.accentColor : '#F4F1EA'}
                        strokeOpacity={isSel ? 0.95 : 0.16}
                        strokeWidth={isSel ? 0.08 : 0.05}
                      />
                      <text
                        x={lx}
                        y={ly - 0.06}
                        textAnchor="middle"
                        fill="#F4F1EA"
                        fontSize={0.68}
                        fontWeight={600}
                        letterSpacing={0.03}
                      >
                        {z.shortName}
                      </text>
                      <text
                        x={lx}
                        y={ly + 0.5}
                        textAnchor="middle"
                        fill={isElev ? '#F2D29B' : '#B8C4BE'}
                        fontSize={0.39}
                        fontWeight={500}
                      >
                        {isElev ? 'NÍVEL +1' : zId === 'forum' ? 'PRAÇA & CAFÉ' : 'TÉRREO'}
                      </text>
                    </g>
                  );
                })}

                {/* Café Bay subtle secondary callout */}
                <g pointerEvents="none">
                  <text
                    x={23.9}
                    y={9.45}
                    textAnchor="middle"
                    fill="#E9D6BD"
                    fillOpacity={0.78}
                    fontSize={0.44}
                    fontWeight={600}
                    letterSpacing={0.08}
                  >
                    CAFÉ
                  </text>
                </g>

                {/* Layer 8: Active NPC Markers */}
                {npcsEnabled &&
                  npcsSnapshot.map((npc) => (
                    <g key={npc.id}>
                      <circle
                        cx={npc.x + 0.5}
                        cy={npc.z + 0.5}
                        r={0.44}
                        fill={npc.accentColor}
                        stroke="#101614"
                        strokeWidth={0.14}
                      >
                        <title>{npc.name}</title>
                      </circle>
                      <text
                        x={npc.x + 0.5}
                        y={npc.z + 0.65}
                        textAnchor="middle"
                        fill="#101614"
                        fontSize={0.44}
                        fontWeight={700}
                        pointerEvents="none"
                      >
                        {npc.name.charAt(0)}
                      </text>
                    </g>
                  ))}

                {/* Layer 9: Live Player Architectural Marker */}
                <g pointerEvents="none">
                  <circle
                    cx={playerTile.x + 0.5}
                    cy={playerTile.z + 0.5}
                    r={0.95}
                    fill="#A8C4B4"
                    fillOpacity={0.22}
                    stroke="#A8C4B4"
                    strokeOpacity={0.5}
                    strokeWidth={0.07}
                  />
                  <circle
                    cx={playerTile.x + 0.5}
                    cy={playerTile.z + 0.5}
                    r={0.48}
                    fill="#F4F1EA"
                    stroke="#18201E"
                    strokeWidth={0.15}
                  />
                  <circle
                    cx={playerTile.x + 0.5}
                    cy={playerTile.z + 0.5}
                    r={0.18}
                    fill="#5C7A6B"
                  />
                </g>
              </svg>
            ) : (
              /* ==================== 2.5D AXONOMETRIC ISOMETRIC VIEW ==================== */
              <svg
                viewBox={axonViewBox}
                className="h-auto w-full select-none"
                role="img"
                aria-label="Vista axonométrica isométrica do campus NEXUS"
              >
                {/* Ground Level & Elevated Slabs sorted back-to-front by (x + z) */}
                {[...mergedRects]
                  .sort((a, b) => a.x + a.z - (b.x + b.z) || a.elevation - b.elevation)
                  .map((r) => {
                    const pal = ZONE_FILL_PALETTE[r.zoneId];
                    const isSel = safeSelectedZone === r.zoneId;
                    const slabH = r.elevation === 1 ? 1.15 : 0.55;
                    const e = r.elevation;
                    const topNW = isoPoint(r.x, r.z, e);
                    const topNE = isoPoint(r.x + r.w, r.z, e);
                    const topSE = isoPoint(r.x + r.w, r.z + r.d, e);
                    const topSW = isoPoint(r.x, r.z + r.d, e);

                    const botNE: [number, number] = [topNE[0], topNE[1] + slabH];
                    const botSE: [number, number] = [topSE[0], topSE[1] + slabH];
                    const botSW: [number, number] = [topSW[0], topSW[1] + slabH];

                    const rightFaceColor = r.elevation === 1 ? '#B8A890' : '#2C3532';
                    const leftFaceColor = r.elevation === 1 ? '#D4C5AE' : '#3C4743';

                    return (
                      <g
                        key={`iso_${r.x}_${r.z}_${r.zoneId}`}
                        onClick={() => handleSelectZone(r.zoneId)}
                        className="cursor-pointer"
                      >
                        {/* South-West Extruded Side */}
                        <polygon
                          points={isoPoly([topSW, topSE, botSE, botSW])}
                          fill={leftFaceColor}
                          stroke="#101614"
                          strokeWidth={0.09}
                        />
                        {/* South-East Extruded Side */}
                        <polygon
                          points={isoPoly([topSE, topNE, botNE, botSE])}
                          fill={rightFaceColor}
                          stroke="#101614"
                          strokeWidth={0.09}
                        />
                        {/* Top Floor Face */}
                        <polygon
                          points={isoPoly([topNW, topNE, topSE, topSW])}
                          fill={isSel ? pal.selected : pal.base}
                          stroke={isSel ? '#F4F1EA' : pal.stroke}
                          strokeWidth={isSel ? 0.16 : 0.09}
                        />
                      </g>
                    );
                  })}

                {/* Isometric Stairs */}
                {stairTiles.map((t) => {
                  const p1 = isoPoint(t.x, t.z, 0.35);
                  const p2 = isoPoint(t.x + 1, t.z, 0.35);
                  const p3 = isoPoint(t.x + 1, t.z + 1, 0.35);
                  const p4 = isoPoint(t.x, t.z + 1, 0.35);
                  return (
                    <polygon
                      key={`iso_st_${t.x}_${t.z}`}
                      points={isoPoly([p1, p2, p3, p4])}
                      fill="#D29F5E"
                      stroke="#101614"
                      strokeWidth={0.08}
                    />
                  );
                })}

                {/* Iconic Hall Central Tree & Water Mirror in Axonometry */}
                {(() => {
                  const [tx, ty] = isoPoint(12, 11, 0);
                  const [wx, wy] = isoPoint(17, 10, 0);
                  return (
                    <g pointerEvents="none">
                      <ellipse
                        cx={wx}
                        cy={wy}
                        rx={1.25}
                        ry={0.65}
                        fill="#6495B3"
                        fillOpacity={0.55}
                        stroke="#A8D4EC"
                        strokeWidth={0.08}
                      />
                      <circle
                        cx={tx}
                        cy={ty - 0.75}
                        r={1.1}
                        fill="#5E8B63"
                        fillOpacity={0.85}
                        stroke="#B7DDBB"
                        strokeWidth={0.09}
                      />
                    </g>
                  );
                })()}

                {/* Isometric Zone Callouts */}
                {visibleZones.map((zId) => {
                  const z = ZONES[zId];
                  const elev = zId === 'studio' || zId === 'garden' ? 1 : 0;
                  const [lx, ly] = isoPoint(z.focusX, z.focusZ, elev);
                  const isSel = safeSelectedZone === zId;
                  return (
                    <g
                      key={`isolbl_${zId}`}
                      onClick={() => handleSelectZone(zId)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={lx - 2.6}
                        y={ly - 0.9}
                        width={5.2}
                        height={1.32}
                        rx={0.25}
                        fill="#101614"
                        fillOpacity={isSel ? 0.95 : 0.78}
                        stroke={isSel ? z.accentColor : '#F4F1EA'}
                        strokeOpacity={isSel ? 0.95 : 0.2}
                        strokeWidth={0.08}
                      />
                      <text
                        x={lx}
                        y={ly - 0.04}
                        textAnchor="middle"
                        fill="#F4F1EA"
                        fontSize={0.72}
                        fontWeight={600}
                      >
                        {z.shortName}
                      </text>
                    </g>
                  );
                })}

                {/* Live Player Marker in Axonometry */}
                {(() => {
                  const pElev =
                    activeZoneId === 'studio' || activeZoneId === 'garden' ? 1 : 0;
                  const [px, py] = isoPoint(playerTile.x + 0.5, playerTile.z + 0.5, pElev);
                  return (
                    <g pointerEvents="none">
                      <line
                        x1={px}
                        y1={py}
                        x2={px}
                        y2={py - 1.35}
                        stroke="#F4F1EA"
                        strokeWidth={0.14}
                      />
                      <circle
                        cx={px}
                        cy={py - 1.5}
                        r={0.55}
                        fill="#F4F1EA"
                        stroke="#5C7A6B"
                        strokeWidth={0.18}
                      />
                    </g>
                  );
                })()}
              </svg>
            )}
          </div>

          {/* Clean Architectural Legend Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E2422]/10 bg-[#FAF8F3] px-3.5 py-2 text-[11px] text-[#1E2422]/70">
            <div className="flex flex-wrap items-center gap-3.5">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#1E2422]">
                <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#5C7A6B] bg-[#F4F1EA]" />
                Você ({ZONES[activeZoneId]?.shortName})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-3.5 rounded-xs bg-[#C89655]" />
                Escadas (+1)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-3.5 bg-[#7AB6D6]" />
                Vidro / Janela
              </span>
              {npcsEnabled && npcsSnapshot.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3 w-3 text-[#6B8074]" />
                  {npcsSnapshot.length} visitantes ativos
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOverviewCamera();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2422]/15 bg-white px-2.5 py-1 text-[11px] font-medium text-[#1E2422] transition-colors hover:bg-[#ECE7DC]"
            >
              <Maximize2 className="h-3 w-3 text-[#6B8074]" />
              Visão panorâmica
            </button>
          </div>
        </div>

        {/* RIGHT: ARCHITECTURAL WING INSPECTOR & DIRECTORY */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#1E2422]/12 bg-[#FAF8F3] p-5 shadow-xs">
          <div>
            {/* Wing Elevation & Status Row */}
            <div className="flex items-center justify-between gap-2 border-b border-[#1E2422]/10 pb-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-1 rounded-xs"
                  style={{ backgroundColor: inspected.accentColor }}
                />
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: inspected.accentColor }}
                >
                  {inspected.sector}
                </span>
              </div>
              <span className="rounded bg-[#ECE7DC] px-2 py-0.5 font-mono text-[10px] font-medium text-[#1E2422]/75">
                {isSelectedElevated ? 'NÍVEL +1' : 'TÉRREO'} ·{' '}
                {zoneAreaTiles[inspected.id] ?? 0} tiles
              </span>
            </div>

            {/* Wing Name & Editorial Description */}
            <div className="mt-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-serif text-xl font-semibold text-[#1E2422]">
                  {inspected.name}
                </h3>
                {activeZoneId === inspected.id && (
                  <span className="text-[11px] font-semibold text-[#4E695B]">
                    Local atual
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#1E2422]/72">
                {inspected.description}
              </p>
            </div>

            {/* Key Architectural Stations in Selected Wing */}
            <div className="mt-4 rounded-xl border border-[#1E2422]/8 bg-white/85 p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#1E2422]/48">
                <Sparkles className="h-3 w-3 text-[#6B8074]" />
                Destaques do Ambiente
              </p>
              <ul className="mt-2 space-y-1.5">
                {(ZONE_HIGHLIGHTS[inspected.id] || []).map((feat) => (
                  <li
                    key={feat}
                    className="flex items-center gap-2 text-xs text-[#1E2422]/82"
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: inspected.accentColor }}
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {npcsInSelected.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#1E2422]/8 pt-2">
                  <span className="text-[10px] font-medium text-[#1E2422]/50">
                    No local agora:
                  </span>
                  {npcsInSelected.map((n) => (
                    <span
                      key={n.id}
                      className="inline-flex items-center gap-1 rounded bg-[#F1EDE4] px-1.5 py-0.5 text-[10px] font-medium text-[#1E2422]"
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: n.accentColor }}
                      />
                      {n.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Curated Wing Directory */}
            <div className="mt-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1E2422]/48">
                Diretório de Alas ({visibleZones.length})
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {visibleZones.map((zId) => {
                  const z = ZONES[zId];
                  const active = safeSelectedZone === zId;
                  const isHere = activeZoneId === zId;
                  const elev = zId === 'studio' || zId === 'garden';
                  return (
                    <button
                      key={zId}
                      type="button"
                      onClick={() => handleSelectZone(zId)}
                      className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#18201E] bg-[#18201E] text-[#F4F1EA]'
                          : 'border-[#1E2422]/10 bg-white text-[#1E2422]/85 hover:border-[#1E2422]/30'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: z.accentColor }}
                        />
                        <span className="truncate text-xs font-medium">
                          {z.shortName}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 font-mono text-[9px] ${
                          active
                            ? 'text-[#D6C7AE]'
                            : isHere
                              ? 'font-semibold text-[#4E695B]'
                              : 'text-[#1E2422]/45'
                        }`}
                      >
                        {isHere ? 'AQUI' : elev ? '+1' : 'L0'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="mt-5 flex flex-col gap-2 border-t border-[#1E2422]/10 pt-4">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onWalkToZone(inspected.id);
                onClose();
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6B8074] px-4 py-2.5 text-xs font-semibold text-[#F4F1EA] shadow-xs transition-colors hover:bg-[#586C61]"
            >
              <Footprints className="h-4 w-4" />
              Caminhar até {inspected.shortName}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onFocusZone(inspected.id);
                onClose();
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#1E2422]/14 bg-white px-4 py-2 text-xs font-medium text-[#1E2422] transition-colors hover:bg-[#ECE7DC]"
            >
              <Eye className="h-3.5 w-3.5 text-[#6B8074]" />
              Apenas focar câmera aqui
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
