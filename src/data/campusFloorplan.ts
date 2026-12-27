import type {
  CampusTile,
  PlacedFurniture,
  RoomId,
  WallSegment,
  ZoneDefinition,
  ZoneId,
} from '../types/nexus';

/**
 * Expanded & Reorganized Multi-Level Habbo-Style Architectural Floorplan for NEXUS (v4)
 *
 * Sculpted non-rectangular silhouette on a 26 × 26 coordinate grid (X: 0..25, Z: 0..25)
 * anchored by a generous, airy Hall Central plaza ("o centro de tudo") connecting:
 *  - North-West Mezanino (+1): Escritório Loft
 *  - North-East Wing (L0): Laboratório ORIGO (separated by an open courtyard notch)
 *  - Center Spine + East Terrace Bay (L0): Expanded Hall Central & Café
 *  - South-West Wing (L0): Biblioteca & Estudos (+ hidden Sala Secreta behind movable bookshelf)
 *  - South-Center Raised Deck (+1): Platô de Planejamento
 *  - South-East Wing (L0): Sala de Convivência / Living
 */

export const CAMPUS_WIDTH = 26;
export const CAMPUS_BASE_DEPTH = 22;
export const CAMPUS_TOTAL_DEPTH = 26;
export const ELEVATION_STEP = 0.58; // world units per elevation level

export const SECRET_MIN_Z = 22;
export const SECRET_MAX_Z = 25;
export const SECRET_MAX_X = 5;

export const DEFAULT_PLAYER_SPAWN = { x: 11, z: 13 };

export const ZONE_ORDER: ZoneId[] = [
  'forum',
  'studio',
  'lab',
  'academy',
  'garden',
  'living',
  'secret',
];

export const ZONES: Record<ZoneId, ZoneDefinition> = {
  forum: {
    id: 'forum',
    name: 'Hall Central',
    shortName: 'Hall Central',
    sector: 'Praça Central & Café',
    subtitle: 'Árvore central, espelho d’água, recepção, baía de café e eixos para todas as alas.',
    description:
      'O grande coração do NEXUS: uma praça ampla com circulação livre em 360°, ligando o mezanino do Escritório, o Laboratório ORIGO, a Biblioteca, o Platô de Planejamento e a Convivência.',
    accentColor: '#6B8074',
    floorStyle: 'marfim_stone',
    wallColor: '#EDE7DC',
    bounds: { x0: 3, z0: 7, x1: 25, z1: 14 },
    focusX: 13.5,
    focusZ: 10.8,
    walkX: 11,
    walkZ: 13,
  },
  studio: {
    id: 'studio',
    name: 'Escritório Loft',
    shortName: 'Escritório',
    sector: 'Mezanino · Foco',
    subtitle: 'Mezanino elevado em carvalho com escada dupla, estações criativas e vista para o Hall.',
    description:
      'Loft luminoso acima do Hall Central voltado à criação, escrita, código e design pessoal.',
    accentColor: '#6D86A3',
    floorStyle: 'studio_oak',
    wallColor: '#EAECEB',
    bounds: { x0: 1, z0: 1, x1: 8, z1: 6 },
    focusX: 4.5,
    focusZ: 3.5,
    walkX: 5,
    walkZ: 4,
  },
  lab: {
    id: 'lab',
    name: 'Laboratório ORIGO',
    shortName: 'Laboratório',
    sector: 'Pesquisa & 3D',
    subtitle: 'Bancadas técnicas, impressoras 3D, microscópio digital e vitrine odontológica.',
    description:
      'Ala técnica integrada ao Hall por pórtico de vidro, dedicada à prototipagem em resina, pesquisa e exposição ORIGO.',
    accentColor: '#5B8072',
    floorStyle: 'lab_tile',
    wallColor: '#E8ECE9',
    bounds: { x0: 13, z0: 0, x1: 22, z1: 6 },
    focusX: 17.5,
    focusZ: 3.2,
    walkX: 17,
    walkZ: 4,
  },
  academy: {
    id: 'academy',
    name: 'Biblioteca & Estudos',
    shortName: 'Biblioteca',
    sector: 'Acervo & Trajetória',
    subtitle: 'Ala oeste em nogueira, estantes temáticas de leitura e Parede da Trajetória.',
    description:
      'Refúgio de leitura projetado na extremidade oeste do campus, reunindo estantes com acervo vivo, mesas de estudo e a linha do tempo acadêmica.',
    accentColor: '#7E6B94',
    floorStyle: 'dark_wood',
    wallColor: '#EAE3D8',
    bounds: { x0: 0, z0: 15, x1: 7, z1: 21 },
    focusX: 3.5,
    focusZ: 18,
    walkX: 4,
    walkZ: 16,
  },
  garden: {
    id: 'garden',
    name: 'Platô de Planejamento',
    shortName: 'Planejamento',
    sector: 'Nível Elevado · Metas',
    subtitle: 'Deck elevado com quadro estratégico, mesa de reunião e acompanhamento semanal.',
    description:
      'Plataforma tática acessível por escada central a partir do Hall para organizar metas, projetos e o ritmo da semana.',
    accentColor: '#C49253',
    floorStyle: 'planning_oak',
    wallColor: '#EFE8DB',
    bounds: { x0: 10, z0: 15, x1: 16, z1: 20 },
    focusX: 13,
    focusZ: 18,
    walkX: 13,
    walkZ: 17,
  },
  living: {
    id: 'living',
    name: 'Sala de Convivência',
    shortName: 'Convivência',
    sector: 'Living & Memórias',
    subtitle: 'Terraço acolhedor com sofás, lareira, ilha gourmet, Cápsula do Tempo e MM.',
    description:
      'Casa dentro do campus de Matheus e Marcio com madeira quente, copos-de-leite e tempo sem pressa.',
    accentColor: '#B57A63',
    floorStyle: 'warm_wood',
    wallColor: '#F0E9DD',
    bounds: { x0: 19, z0: 15, x1: 24, z1: 21 },
    focusX: 21.5,
    focusZ: 18,
    walkX: 21,
    walkZ: 17,
  },
  secret: {
    id: 'secret',
    name: 'Sala Secreta',
    shortName: 'Sala Secreta',
    sector: 'Ala Reservada',
    subtitle: 'Refúgio reservado com vitrola de vinil, terminal experimental e protótipos.',
    description:
      'Ambiente reservado atrás da Biblioteca dedicado a experimentos, referências pessoais e projetos em gestação.',
    accentColor: '#D99B52',
    floorStyle: 'secret_parquet',
    wallColor: '#3C3532',
    bounds: { x0: 0, z0: SECRET_MIN_Z, x1: SECRET_MAX_X, z1: SECRET_MAX_Z },
    focusX: 2.5,
    focusZ: 23.5,
    walkX: 2,
    walkZ: 23,
    secretZone: true,
  },
};

// Build the exact non-rectangular sculpted tile map
function buildCampusTiles(): CampusTile[] {
  const tiles: CampusTile[] = [];
  const addRect = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    zoneId: ZoneId,
    elevation: 0 | 1,
    secretOnly = false
  ) => {
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        tiles.push({ x, z, zoneId, elevation, secretOnly });
      }
    }
  };

  // 1. Escritório Loft (NW elevated platform, X: 1..8, Z: 1..6, elev=1)
  addRect(1, 1, 8, 6, 'studio', 1);

  // 2. Laboratório ORIGO (NE wing protruding to Z=0, X: 13..22, Z: 0..6, elev=0)
  addRect(13, 0, 22, 6, 'lab', 0);

  // 3. Expanded Hall Central (generous central plaza X: 3..21, Z: 7..14 + protruding East Café Bay X: 22..25, Z: 8..13)
  addRect(3, 7, 21, 14, 'forum', 0);
  addRect(22, 8, 25, 13, 'forum', 0);

  // 4. Biblioteca & Estudos (protruding West wing, X: 0..7, Z: 15..21, elev=0)
  addRect(0, 15, 7, 21, 'academy', 0);

  // 5. Platô de Planejamento (South-Center raised stage, X: 10..16, Z: 16..20, elev=1)
  addRect(10, 16, 16, 20, 'garden', 1);
  // Double stair tiles at (12,15) and (13,15) climbing South (+Z) from Hall Central (elev 0) up to Platô (elev 1)
  tiles.push(
    { x: 12, z: 15, zoneId: 'garden', elevation: 0, isStair: true, stairUpDir: 's' },
    { x: 13, z: 15, zoneId: 'garden', elevation: 0, isStair: true, stairUpDir: 's' }
  );

  // 6. Sala de Convivência / Living (protruding South-East wing, X: 19..24, Z: 15..21, elev=0)
  addRect(19, 15, 24, 21, 'living', 0);

  // 7. Sala Secreta (Hidden SW alcove behind Biblioteca, X: 0..5, Z: 22..25, elev=0)
  addRect(0, SECRET_MIN_Z, SECRET_MAX_X, SECRET_MAX_Z, 'secret', 0, true);

  // Mark double stairs from Hall Central (5..6, 7) climbing North (-Z) up to Escritório Loft (elev 1)
  for (const t of tiles) {
    if (t.z === 7 && (t.x === 5 || t.x === 6)) {
      t.isStair = true;
      t.stairUpDir = 'n';
    }
  }

  return tiles;
}

export const CAMPUS_TILES: CampusTile[] = buildCampusTiles();

const TILE_LOOKUP = new Map<string, CampusTile>();
for (const t of CAMPUS_TILES) {
  TILE_LOOKUP.set(`${t.x},${t.z}`, t);
}

export function getTileAt(
  x: number,
  z: number,
  secretUnlocked = true
): CampusTile | null {
  const t = TILE_LOOKUP.get(`${Math.round(x)},${Math.round(z)}`) || null;
  if (!t) return null;
  if (t.secretOnly && !secretUnlocked) return null;
  return t;
}

export function isTileInCampus(
  x: number,
  z: number,
  secretUnlocked: boolean
): boolean {
  return getTileAt(x, z, secretUnlocked) !== null;
}

export function getTileElevation(
  x: number,
  z: number,
  secretUnlocked = true
): number {
  const t = getTileAt(x, z, secretUnlocked);
  if (!t) return 0;
  return t.elevation;
}

export function getZoneAtTile(x: number, z: number): ZoneId {
  const t = TILE_LOOKUP.get(`${Math.round(x)},${Math.round(z)}`);
  if (t) return t.zoneId;
  return 'forum';
}

/**
 * Classic Habbo Diorama Walls:
 * - Tall thick architectural walls on North (-Z) and West (-X) outer back borders
 *   (so the front South/East diorama edges remain completely open like classic Habbo!)
 * - Crisp interior glass studio partitions with wide archways between wings
 * - Modern balustrades along elevated Level +1 loft edges!
 */
export const CAMPUS_WALLS: WallSegment[] = [
  // ---------- ESCRITÓRIO LOFT (Elev 1: X=1..8, Z=1..6) ----------
  { id: 'st_n_1', axis: 'x', pos: 1, start: 1, length: 2, elevation: 1, kind: 'solid', exteriorSide: 'north', color: '#ECE8DF', decor: 'frames' },
  { id: 'st_n_win', axis: 'x', pos: 1, start: 3, length: 3, elevation: 1, kind: 'window', exteriorSide: 'north', color: '#ECE8DF' },
  { id: 'st_n_2', axis: 'x', pos: 1, start: 6, length: 3, elevation: 1, kind: 'solid', exteriorSide: 'north', color: '#ECE8DF', decor: 'clock' },
  { id: 'st_w_1', axis: 'z', pos: 1, start: 1, length: 3, elevation: 1, kind: 'solid', exteriorSide: 'west', color: '#E4DFD5', decor: 'slats' },
  { id: 'st_w_win', axis: 'z', pos: 1, start: 4, length: 2, elevation: 1, kind: 'window', exteriorSide: 'west', color: '#E4DFD5' },
  { id: 'st_w_2', axis: 'z', pos: 1, start: 6, length: 1, elevation: 1, kind: 'solid', exteriorSide: 'west', color: '#E4DFD5' },
  // Elevated loft railings overlooking Hall Central (leaving stairs at X=5..6 open!)
  { id: 'st_rail_w', axis: 'x', pos: 7, start: 1, length: 4, elevation: 1, kind: 'railing', color: '#45504D' },
  { id: 'st_rail_e', axis: 'x', pos: 7, start: 7, length: 2, elevation: 1, kind: 'railing', color: '#45504D' },
  { id: 'st_rail_east', axis: 'z', pos: 9, start: 1, length: 6, elevation: 1, kind: 'railing', color: '#45504D' },

  // ---------- LABORATÓRIO ORIGO (Elev 0: X=13..22, Z=0..6) ----------
  { id: 'lab_n_1', axis: 'x', pos: 0, start: 13, length: 3, elevation: 0, kind: 'solid', exteriorSide: 'north', color: '#E5EAE7', decor: 'origo_chart' },
  { id: 'lab_n_win', axis: 'x', pos: 0, start: 16, length: 4, elevation: 0, kind: 'window', exteriorSide: 'north', color: '#E5EAE7' },
  { id: 'lab_n_2', axis: 'x', pos: 0, start: 20, length: 3, elevation: 0, kind: 'solid', exteriorSide: 'north', color: '#E5EAE7' },
  // West courtyard wall facing open notch (X=13, Z=0..6)
  { id: 'lab_w_1', axis: 'z', pos: 13, start: 0, length: 2, elevation: 0, kind: 'solid', exteriorSide: 'west', color: '#DDE4E0' },
  { id: 'lab_w_win', axis: 'z', pos: 13, start: 2, length: 3, elevation: 0, kind: 'window', exteriorSide: 'west', color: '#DDE4E0' },
  { id: 'lab_w_2', axis: 'z', pos: 13, start: 5, length: 2, elevation: 0, kind: 'solid', exteriorSide: 'west', color: '#DDE4E0' },
  // Glass studio partition between Lab & Hall Central (grand 4-tile archway at X=16..19!)
  { id: 'lab_s_g1', axis: 'x', pos: 7, start: 13, length: 3, elevation: 0, kind: 'glass' },
  { id: 'lab_s_g2', axis: 'x', pos: 7, start: 20, length: 2, elevation: 0, kind: 'glass' },

  // ---------- EXPANDED HALL CENTRAL & CAFÉ BAY (Elev 0: X=3..21 Z=7..14 + Café Bay X=22..25 Z=8..13) ----------
  // Grand North emblem wall bridging courtyard notch (X=9..12 at Z=7) with NEXUS sign
  { id: 'hal_n_mid', axis: 'x', pos: 7, start: 9, length: 4, elevation: 0, kind: 'solid', exteriorSide: 'north', color: '#EBE4D8', decor: 'nexus_sign' },
  // North sunlit window wall of protruding East Café Bay (X=22..25 at Z=8)
  { id: 'hal_cafe_n', axis: 'x', pos: 8, start: 22, length: 4, elevation: 0, kind: 'window', exteriorSide: 'north', color: '#EBE4D8' },
  // West architectural wall of Hall Central (X=3, Z=7..14) with central panoramic window
  { id: 'hal_w_1', axis: 'z', pos: 3, start: 7, length: 2, elevation: 0, kind: 'solid', exteriorSide: 'west', color: '#E4DDD0', decor: 'slats' },
  { id: 'hal_w_win', axis: 'z', pos: 3, start: 9, length: 3, elevation: 0, kind: 'window', exteriorSide: 'west', color: '#E4DDD0' },
  { id: 'hal_w_2', axis: 'z', pos: 3, start: 12, length: 3, elevation: 0, kind: 'solid', exteriorSide: 'west', color: '#E4DDD0', decor: 'frames' },

  // ---------- BIBLIOTECA & ESTUDOS (Elev 0: X=0..7, Z=15..21) ----------
  // North protruding step wall (X=0..2 at Z=15) featuring Parede da Trajetória
  { id: 'bib_n_1', axis: 'x', pos: 15, start: 0, length: 3, elevation: 0, kind: 'solid', exteriorSide: 'north', color: '#E8E0D4', decor: 'trajectory' },
  // West outer wall (X=0, Z=15..21)
  { id: 'bib_w_1', axis: 'z', pos: 0, start: 15, length: 2, elevation: 0, kind: 'solid', exteriorSide: 'west', color: '#DFD6C7' },
  { id: 'bib_w_win', axis: 'z', pos: 0, start: 17, length: 3, elevation: 0, kind: 'window', exteriorSide: 'west', color: '#DFD6C7' },
  { id: 'bib_w_2', axis: 'z', pos: 0, start: 20, length: 2, elevation: 0, kind: 'solid', exteriorSide: 'west', color: '#DFD6C7' },

  // ---------- PLATÔ DE PLANEJAMENTO (Elev 1: X=10..16, Z=16..20) ----------
  // Crisp handrails along raised deck edges (leaving double stair entry at X=12..13 open!)
  { id: 'pl_rail_nw', axis: 'x', pos: 16, start: 10, length: 2, elevation: 1, kind: 'railing', color: '#5A4D3F' },
  { id: 'pl_rail_ne', axis: 'x', pos: 16, start: 14, length: 3, elevation: 1, kind: 'railing', color: '#5A4D3F' },
  { id: 'pl_rail_w', axis: 'z', pos: 10, start: 16, length: 5, elevation: 1, kind: 'railing', color: '#5A4D3F' },

  // ---------- SALA DE CONVIVÊNCIA / LIVING (Elev 0: X=19..24, Z=15..21) ----------
  // West warm accent wall separating Living from southern courtyard gap (X=19, Z=15..21)
  { id: 'liv_w_1', axis: 'z', pos: 19, start: 15, length: 3, elevation: 0, kind: 'solid', exteriorSide: 'west', color: '#EAE1D4', decor: 'slats' },
  { id: 'liv_w_2', axis: 'z', pos: 19, start: 18, length: 4, elevation: 0, kind: 'solid', exteriorSide: 'west', color: '#EAE1D4', decor: 'frames' },
  // North exterior wall overlooking courtyard notch below Café Bay (X=22..24 at Z=15)
  { id: 'liv_n_win', axis: 'x', pos: 15, start: 22, length: 2, elevation: 0, kind: 'window', exteriorSide: 'north', color: '#EFE8DC' },
  { id: 'liv_n_cap', axis: 'x', pos: 15, start: 24, length: 1, elevation: 0, kind: 'solid', exteriorSide: 'north', color: '#EFE8DC' },

  // ---------- SALA SECRETA (Elev 0: X=0..5, Z=22..25 — appears only on unlock) ----------
  { id: 'sec_w', axis: 'z', pos: 0, start: SECRET_MIN_Z, length: 4, elevation: 0, kind: 'solid', exteriorSide: 'west', color: '#453D3A', secretOnly: true },
  { id: 'sec_n_1', axis: 'x', pos: SECRET_MIN_Z, start: 0, length: 2, elevation: 0, kind: 'solid', exteriorSide: 'north', color: '#453D3A', secretOnly: true },
  { id: 'sec_n_2', axis: 'x', pos: SECRET_MIN_Z, start: 4, length: 2, elevation: 0, kind: 'solid', exteriorSide: 'north', color: '#453D3A', secretOnly: true },
];

/**
 * Cozy, spacious, lived-in Habbo-style default furnishing across the expanded v4 campus!
 * Every doorway, boulevard, and staircase landing is verified clear.
 */
export const DEFAULT_CAMPUS_FURNITURE: PlacedFurniture[] = [
  // ==================== 1. ESCRITÓRIO LOFT (Elev 1: X=1..8, Z=1..6) ====================
  { id: 'st_rug', catalogId: 'pixel_rug', x: 2, y: 2, rotation: 0, colorVariant: '#6D86A3' },
  { id: 'st_desk', catalogId: 'work_desk', x: 2, y: 1, rotation: 0 },
  { id: 'st_imac', catalogId: 'imac_prop', x: 2, y: 1, rotation: 0, toggled: true },
  { id: 'st_lamp', catalogId: 'desk_lamp', x: 3, y: 1, rotation: 0, toggled: true },
  { id: 'st_chair', catalogId: 'office_chair', x: 2, y: 2, rotation: 2 },
  { id: 'st_desk_2', catalogId: 'work_desk', x: 6, y: 1, rotation: 0 },
  { id: 'st_macbook', catalogId: 'macbook_prop', x: 6, y: 1, rotation: 0, toggled: true },
  { id: 'st_wacom', catalogId: 'wacom_tablet', x: 7, y: 1, rotation: 0 },
  { id: 'st_chair_2', catalogId: 'wood_chair', x: 6, y: 2, rotation: 2 },
  { id: 'st_bookshelf', catalogId: 'bookshelf', x: 8, y: 2, rotation: 1, label: 'Estante Studio' },
  { id: 'st_cabinet', catalogId: 'sideboard_cabinet', x: 1, y: 3, rotation: 3 },
  { id: 'st_small_plant', catalogId: 'small_plant', x: 1, y: 3, rotation: 0 },
  { id: 'st_lounge', catalogId: 'lounge_chair', x: 1, y: 5, rotation: 3, colorVariant: '#6D86A3' },
  { id: 'st_floor_lamp', catalogId: 'floor_lamp', x: 8, y: 1, rotation: 0, toggled: true },
  { id: 'st_plant', catalogId: 'potted_monstera', x: 8, y: 5, rotation: 0 },

  // ==================== 2. LABORATÓRIO ORIGO (Elev 0: X=13..22, Z=0..6) ====================
  { id: 'lab_bench_1', catalogId: 'lab_bench', x: 14, y: 0, rotation: 0 },
  { id: 'lab_p3d_1', catalogId: 'printer_3d', x: 14, y: 0, rotation: 0, toggled: true },
  { id: 'lab_micro', catalogId: 'microscope_prop', x: 15, y: 0, rotation: 0 },
  { id: 'lab_bench_2', catalogId: 'lab_bench', x: 18, y: 0, rotation: 0 },
  { id: 'lab_p3d_2', catalogId: 'printer_3d', x: 18, y: 0, rotation: 0, toggled: true },
  { id: 'lab_imac', catalogId: 'imac_prop', x: 19, y: 0, rotation: 0, toggled: true },
  { id: 'lab_chair_1', catalogId: 'office_chair', x: 15, y: 1, rotation: 2 },
  { id: 'lab_chair_2', catalogId: 'office_chair', x: 19, y: 1, rotation: 2 },
  { id: 'lab_vitrine', catalogId: 'origo_vitrine', x: 13, y: 3, rotation: 3 },
  { id: 'lab_island', catalogId: 'lab_bench', x: 16, y: 3, rotation: 0 },
  { id: 'lab_wacom', catalogId: 'wacom_tablet', x: 17, y: 3, rotation: 0 },
  { id: 'lab_wardrobe', catalogId: 'wardrobe_cabinet', x: 22, y: 1, rotation: 1 },
  { id: 'lab_bookshelf', catalogId: 'bookshelf', x: 22, y: 3, rotation: 1, label: 'Estante Científica' },
  { id: 'lab_plant', catalogId: 'potted_monstera', x: 22, y: 5, rotation: 0 },
  { id: 'lab_switch', catalogId: 'light_switch', x: 13, y: 6, rotation: 3 },

  // ==================== 3. EXPANDED HALL CENTRAL & CAFÉ BAY (Elev 0: X=3..25, Z=7..14) ====================
  // North feature wall & central courtyard plaza
  { id: 'hal_events', catalogId: 'events_board', x: 10, y: 7, rotation: 0 },
  { id: 'hal_plant_w', catalogId: 'potted_monstera', x: 3, y: 7, rotation: 0 },
  { id: 'hal_plant_e', catalogId: 'potted_monstera', x: 21, y: 7, rotation: 0 },
  { id: 'hal_reception', catalogId: 'reception_desk', x: 3, y: 9, rotation: 3 },
  { id: 'hal_totem', catalogId: 'totem_map', x: 7, y: 9, rotation: 0 },
  { id: 'hal_tree', catalogId: 'central_tree', x: 11, y: 10, rotation: 0 },
  { id: 'hal_sofa_l', catalogId: 'curved_sofa', x: 8, y: 12, rotation: 2 },
  { id: 'hal_sofa_r', catalogId: 'curved_sofa', x: 14, y: 12, rotation: 2 },
  { id: 'hal_water', catalogId: 'water_mirror', x: 16, y: 9, rotation: 0 },
  { id: 'hal_bench_e', catalogId: 'garden_bench', x: 19, y: 9, rotation: 1 },
  { id: 'hal_bookshelf', catalogId: 'bookshelf', x: 3, y: 12, rotation: 3, label: 'Estante do Forum' },
  { id: 'hal_telescope', catalogId: 'telescope', x: 3, y: 14, rotation: 3 },
  { id: 'hal_planter', catalogId: 'planter_box', x: 8, y: 14, rotation: 0 },
  // Protruding Sunlit East Café Bay (X=22..25, Z=8..13)
  { id: 'hal_cafe_rug', catalogId: 'pixel_rug', x: 22, y: 10, rotation: 0, colorVariant: '#9C7A5B' },
  { id: 'hal_coffee', catalogId: 'coffee_bar', x: 22, y: 8, rotation: 0 },
  { id: 'hal_stool_1', catalogId: 'puff_seat', x: 22, y: 10, rotation: 0, colorVariant: '#9C7A5B' },
  { id: 'hal_stool_2', catalogId: 'puff_seat', x: 24, y: 10, rotation: 0, colorVariant: '#6B8074' },
  { id: 'hal_cafe_table', catalogId: 'coffee_table', x: 22, y: 12, rotation: 0 },
  { id: 'hal_cafe_lamp', catalogId: 'floor_lamp', x: 25, y: 8, rotation: 0, toggled: true },
  { id: 'hal_cafe_plant', catalogId: 'potted_monstera', x: 25, y: 13, rotation: 0 },

  // ==================== 4. BIBLIOTECA & ESTUDOS (Elev 0: X=0..7, Z=15..21) ====================
  { id: 'bib_rug', catalogId: 'pixel_rug', x: 2, y: 17, rotation: 0, colorVariant: '#7E6B94' },
  { id: 'bib_traj', catalogId: 'trajectory_wall', x: 1, y: 15, rotation: 0 },
  { id: 'bib_shelf_1', catalogId: 'bookshelf', x: 0, y: 15, rotation: 3, label: 'Estante Academy' },
  { id: 'bib_shelf_2', catalogId: 'bookshelf', x: 0, y: 17, rotation: 3, label: 'Estante Academy' },
  { id: 'bib_secret', catalogId: 'secret_bookshelf', x: 2, y: 21, rotation: 2, label: 'Estante Biblioteca' },
  { id: 'bib_table', catalogId: 'reading_table', x: 3, y: 17, rotation: 0 },
  { id: 'bib_desk_lamp', catalogId: 'desk_lamp', x: 3, y: 17, rotation: 0, toggled: true },
  { id: 'bib_chair_1', catalogId: 'wood_chair', x: 2, y: 17, rotation: 3 },
  { id: 'bib_chair_2', catalogId: 'wood_chair', x: 5, y: 17, rotation: 1 },
  { id: 'bib_armchair', catalogId: 'lounge_chair', x: 0, y: 20, rotation: 3, colorVariant: '#7E6B94' },
  { id: 'bib_lamp', catalogId: 'floor_lamp', x: 7, y: 15, rotation: 0, toggled: true },
  { id: 'bib_plant', catalogId: 'potted_monstera', x: 7, y: 21, rotation: 0 },

  // ==================== 5. PLATÔ DE PLANEJAMENTO (Elev 1: X=10..16, Z=16..20) ====================
  { id: 'plan_rug', catalogId: 'pixel_rug', x: 12, y: 17, rotation: 0, colorVariant: '#C49253' },
  { id: 'plan_board', catalogId: 'planning_board', x: 14, y: 16, rotation: 0 },
  { id: 'plan_table', catalogId: 'meeting_table', x: 12, y: 18, rotation: 0 },
  { id: 'plan_laptop', catalogId: 'macbook_prop', x: 12, y: 18, rotation: 0, toggled: true },
  { id: 'plan_c1', catalogId: 'wood_chair', x: 11, y: 18, rotation: 3 },
  { id: 'plan_c2', catalogId: 'wood_chair', x: 14, y: 18, rotation: 1 },
  { id: 'plan_c3', catalogId: 'wood_chair', x: 12, y: 20, rotation: 2 },
  { id: 'plan_side', catalogId: 'sideboard_cabinet', x: 10, y: 17, rotation: 3 },
  { id: 'plan_small_p', catalogId: 'small_plant', x: 10, y: 17, rotation: 0 },
  { id: 'plan_lamp', catalogId: 'floor_lamp', x: 16, y: 16, rotation: 0, toggled: true },
  { id: 'plan_plant', catalogId: 'potted_monstera', x: 16, y: 20, rotation: 0 },

  // ==================== 6. SALA DE CONVIVÊNCIA / LIVING (Elev 0: X=19..24, Z=15..21) ====================
  { id: 'liv_rug', catalogId: 'pixel_rug', x: 20, y: 17, rotation: 0, colorVariant: '#B57A63' },
  { id: 'liv_fire', catalogId: 'fireplace', x: 19, y: 16, rotation: 3, toggled: true },
  { id: 'liv_tv', catalogId: 'media_tv', x: 19, y: 19, rotation: 3, toggled: true },
  { id: 'liv_sofa', catalogId: 'cinema_sofa', x: 23, y: 17, rotation: 1 },
  { id: 'liv_coffee', catalogId: 'coffee_table', x: 21, y: 18, rotation: 0 },
  { id: 'liv_cat', catalogId: 'pixel_cat', x: 21, y: 18, rotation: 0 },
  { id: 'liv_lava', catalogId: 'lava_lamp', x: 22, y: 18, rotation: 0, toggled: true },
  { id: 'liv_capsule', catalogId: 'time_capsule', x: 19, y: 21, rotation: 0 },
  { id: 'liv_bookshelf', catalogId: 'bookshelf', x: 21, y: 21, rotation: 2, label: 'Estante Living' },
  { id: 'liv_mm', catalogId: 'mm_monogram', x: 24, y: 15, rotation: 1 },
  { id: 'liv_island', catalogId: 'kitchen_island', x: 23, y: 20, rotation: 0 },
  { id: 'liv_lily', catalogId: 'calla_lily', x: 23, y: 20, rotation: 0 },
  { id: 'liv_lamp', catalogId: 'floor_lamp', x: 24, y: 21, rotation: 0, toggled: true },
  { id: 'liv_plant', catalogId: 'potted_monstera', x: 19, y: 15, rotation: 0 },

  // ==================== 7. SALA SECRETA (Elev 0: X=0..5, Z=22..25) ====================
  { id: 'sec_terminal', catalogId: 'secret_arcade', x: 0, y: 23, rotation: 3 },
  { id: 'sec_vinyl', catalogId: 'secret_vinyl', x: 4, y: 24, rotation: 1 },
  { id: 'sec_sofa', catalogId: 'curved_sofa', x: 2, y: 24, rotation: 2, colorVariant: '#7E6B94' },
  { id: 'sec_lamp', catalogId: 'floor_lamp', x: 0, y: 25, rotation: 0, toggled: true },
  { id: 'sec_plant', catalogId: 'potted_monstera', x: 5, y: 22, rotation: 0 },
];

export function partitionFurnitureByZone(
  allFurniture: PlacedFurniture[]
): Partial<Record<RoomId, PlacedFurniture[]>> {
  const buckets: Partial<Record<RoomId, PlacedFurniture[]>> = {};
  for (const item of allFurniture) {
    const zone = getZoneAtTile(item.x, item.y);
    if (!buckets[zone]) buckets[zone] = [];
    buckets[zone]!.push(item);
  }
  return buckets;
}

export function mergeCloudRoomsToUnified(
  rooms: Partial<Record<RoomId, PlacedFurniture[]>>
): PlacedFurniture[] | null {
  const merged: PlacedFurniture[] = [];
  let hasValidV4 = false;

  for (const zId of ZONE_ORDER) {
    const list = rooms[zId];
    if (Array.isArray(list) && list.length > 0) {
      // Only adopt saved furniture if every item sits inside the v4 tile mask and not on stairs
      const validItems = list.filter((f) => {
        const t = getTileAt(f.x, f.y, true);
        return t !== null && !t.isStair;
      });
      if (validItems.length === list.length && validItems.length > 0) {
        hasValidV4 = true;
        merged.push(...validItems);
      }
    }
  }
  if (!hasValidV4) return null;

  // Guard against adopting older v3 cloud saves where secret_bookshelf was at Z=17 instead of Z=21
  const secretShelf = merged.find((f) => f.catalogId === 'secret_bookshelf');
  if (secretShelf && secretShelf.y !== SECRET_MIN_Z - 1) {
    return null;
  }

  const coveredZones = new Set(merged.map((f) => getZoneAtTile(f.x, f.y)));
  for (const defItem of DEFAULT_CAMPUS_FURNITURE) {
    const z = getZoneAtTile(defItem.x, defItem.y);
    if (!coveredZones.has(z)) {
      merged.push(defItem);
    }
  }
  return merged;
}
