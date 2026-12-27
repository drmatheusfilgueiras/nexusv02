export type RoomId =
  | 'forum'
  | 'lab'
  | 'academy'
  | 'studio'
  | 'living'
  | 'garden'
  | 'observatory'
  | 'secret';

export type ZoneId =
  | 'studio'      // Escritório Pessoal (Top-Left)
  | 'lab'         // Laboratório de Pesquisa e Fabricação Digital (Top-Right)
  | 'forum'       // Hall Central / Circulação Integrada (Center Spine)
  | 'academy'     // Biblioteca e Sala de Estudos (Bottom-Left)
  | 'garden'      // Sala de Planejamento Estratégico (Bottom-Center — uses 'garden' Firestore slot for rules compat)
  | 'living'      // Sala de Descanso e Convivência (Bottom-Right)
  | 'secret';     // Sala Secreta (Hidden Wing behind Biblioteca)

export type SecretRoomPhase =
  | 'locked'
  | 'unlocking'
  | 'passage_open'
  | 'inside'
  | 'exiting'
  | 'relocking';

export type OperatingMode =
  | 'cotidiano'
  | 'concentracao'
  | 'evento'
  | 'noturno'
  | 'privativo';

export type Direction = 0 | 1 | 2 | 3; // 0: SE (+z), 1: SW (-x), 2: NW (-z), 3: NE (+x)

export type Facing8 = 'S' | 'SW' | 'W' | 'NW' | 'N' | 'NE' | 'E' | 'SE';

export type AvatarActivityPose =
  | 'idle'
  | 'walking'
  | 'sitting'
  | 'typing'
  | 'reading'
  | 'observing'
  | 'emote';

export type HairStyle = 'short' | 'wavy' | 'curly' | 'bun' | 'parted';
export type OutfitStyle = 'casual' | 'blazer' | 'labcoat' | 'sweater';
export type AccessoryType = 'none' | 'glasses' | 'badge' | 'headphones';

export interface AvatarConfig {
  skin: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitStyle: OutfitStyle;
  outfitColor: string;
  pantsColor: string;
  accessory: AccessoryType;
}

export type FurnitureCategory =
  | 'assentos'
  | 'mesas'
  | 'armazenamento'
  | 'iluminacao'
  | 'botanica'
  | 'tecnologia'
  | 'laboratorio'
  | 'decoracao'
  | 'arquitetura';

export type InteractiveType =
  | 'totem'
  | 'coffee'
  | 'printer3d'
  | 'bookshelf'
  | 'secret_bookshelf'
  | 'origo'
  | 'events'
  | 'planning'
  | 'meeting'
  | 'capsule'
  | 'trajectory'
  | 'light_switch'
  | 'portal'
  | 'telescope'
  | 'secret_terminal'
  | 'vinyl'
  | 'toggle_state'
  | 'pet'
  | 'computer'
  | 'microscope'
  | 'tv'
  | 'storage';

export interface FurnitureCatalogItem {
  id: string;
  name: string;
  category: FurnitureCategory;
  width: number;
  depth: number;
  height: number; // height in world units (approx meters)
  walkable: boolean;
  sittable?: boolean;
  seatHeight?: number;
  seatOffsetY?: number;
  /** Forward offset along the seat's facing axis (+Z local) so torso rests cleanly in front of backrest without clipping. */
  seatForward?: number;
  /** Inward lateral nudge on outer tiles of multi-tile sofas/benches so avatars sit centered on cushions away from armrests. */
  seatInset?: number;
  /** Allows tabletop props to be stacked on top of this surface (in world units). */
  surfaceHeight?: number;
  /** Marks small props that can sit on top of desks/tables OR on the floor. */
  tabletop?: boolean;
  /** Flat floor rug that sits beneath other furniture without blocking placement. */
  isRug?: boolean;
  interactiveType?: InteractiveType;
  description: string;
  accentColor: string;
  secretOnly?: boolean;
  /** Available color/material finish presets for this furniture item. */
  variants?: string[];
  /** Expansion collection without changing the existing category filters. */
  expansionCollection?: 'Architecture' | 'Surfaces' | 'Lab' | 'Botanical' | 'Signature';
  placementKind?: 'wallOpening' | 'wallMounted' | 'ceiling' | 'surfaceFloor' | 'surfaceWall';
  materialSlots?: Array<{ id: string; label: string; options: string[] }>;
}

export interface PlacedFurniture {
  id: string;
  catalogId: string;
  x: number;
  y: number; // Grid Z coordinate (kept as 'y' for backwards compatibility with saved layouts)
  rotation: Direction;
  targetRoom?: RoomId;
  label?: string;
  toggled?: boolean;
  colorVariant?: string;
  materialParts?: Record<string, string>;
}

export type FloorStyle =
  | 'marfim_stone'
  | 'warm_wood'
  | 'dark_wood'
  | 'lab_tile'
  | 'studio_oak'
  | 'planning_oak'
  | 'garden_terrace'
  | 'sky_slate'
  | 'secret_parquet';

export interface WallDecorItem {
  wall: 'left' | 'right';
  slot: number;
  kind: 'window' | 'window_serra' | 'poster_nexus' | 'poster_origo' | 'clock' | 'trajectory_frames' | 'mm_frame' | 'screen';
  label?: string;
}

export interface RoomDefinition {
  id: RoomId;
  name: string;
  shortName: string;
  sector: string;
  subtitle: string;
  description: string;
  cols: number;
  rows: number;
  spawn: { x: number; y: number };
  floorStyle: FloorStyle;
  wallStyle: 'warm_plaster' | 'sage_slat' | 'lab_glass' | 'dark_timber' | 'garden_stone' | 'night_sky' | 'secret_brick';
  wallLeftColor: string;
  wallRightColor: string;
  accentColor: string;
  outdoor?: boolean;
  secretRoom?: boolean;
  floorMap?: number[][];
  wallDecor?: WallDecorItem[];
  defaultFurniture: PlacedFurniture[];
}

export interface ZoneDefinition {
  id: ZoneId;
  name: string;
  shortName: string;
  sector: string;
  subtitle: string;
  description: string;
  accentColor: string;
  floorStyle: FloorStyle;
  wallColor: string;
  /** Inclusive tile bounds [x0..x1], [z0..z1] on the unified campus grid */
  bounds: { x0: number; z0: number; x1: number; z1: number };
  /** Camera focus center & walk target */
  focusX: number;
  focusZ: number;
  walkX: number;
  walkZ: number;
  secretZone?: boolean;
}

export interface CampusTile {
  x: number;
  z: number;
  zoneId: ZoneId;
  elevation: 0 | 1;
  isStair?: boolean;
  /** Direction going UP the stair: 'n' (-z), 's' (+z), 'e' (+x), 'w' (-x) */
  stairUpDir?: 'n' | 's' | 'e' | 'w';
  secretOnly?: boolean;
}

export interface WallSegment {
  id: string;
  /** Axis: 'x' runs horizontally along X at fixed grid-edge z; 'z' runs along Z at fixed grid-edge x */
  axis: 'x' | 'z';
  /** Start tile coordinate along the axis */
  start: number;
  /** Length in tiles */
  length: number;
  /** Position on the perpendicular edge (0 = north/west outer edge of tile 0, etc.) */
  pos: number;
  /** Base elevation level (0 or 1) this wall sits on */
  elevation?: 0 | 1;
  /** Architectural wall style */
  kind: 'solid' | 'window' | 'glass' | 'doorway' | 'secret_door' | 'railing';
  /** Which exterior/interior side determines cutaway hiding */
  exteriorSide?: 'north' | 'south' | 'west' | 'east';
  /** Optional wall color override */
  color?: string;
  /** Optional decorative wall attachment (Habbo clock, framed art, wood slats, nexus sign) */
  decor?: 'clock' | 'frames' | 'slats' | 'nexus_sign' | 'trajectory' | 'origo_chart';
  /** Only built when secretUnlocked is true */
  secretOnly?: boolean;
}

export type EmoteType = 'wave' | 'coffee' | 'clap' | 'idea' | 'heart';

export interface AvatarRuntimeState {
  x: number;
  y: number;
  renderX: number;
  renderY: number;
  dir: Direction;
  /** Continuous smooth facing yaw in radians (supports 8 orientations) */
  facingAngle: number;
  path: Array<{ x: number; y: number }>;
  walkFrame: number;
  sittingOnId: string | null;
  emote: EmoteType | null;
  emoteUntil: number;
  holdingCoffeeUntil?: number;
  pendingInteraction?: {
    furnitureId: string;
    catalogId: string;
    targetRoom?: RoomId;
  } | null;
}

export interface NpcDefinition {
  id: string;
  name: string;
  role: string;
  avatar: AvatarConfig;
  homeRooms: RoomId[];
  activeModes: OperatingMode[];
  linesByRoom: Partial<Record<RoomId, string[]>>;
  replies: string[];
  accentColor: string;
}

export interface NpcRuntimeState {
  def: NpcDefinition;
  x: number;
  y: number;
  renderX: number;
  renderY: number;
  dir: Direction;
  facingAngle: number;
  path: Array<{ x: number; y: number }>;
  walkFrame: number;
  sittingOnId: string | null;
  emote: EmoteType | null;
  emoteUntil: number;
  nextDecisionAt: number;
  nextTalkAt: number;
}

export interface ChatBubble {
  id: string;
  authorName: string;
  authorRole?: string;
  text: string;
  isUser: boolean;
  avatarConfig?: AvatarConfig;
  worldX: number;
  worldY: number;
  createdAt: number;
  accentColor: string;
}

export type SelectedEntity =
  | { kind: 'player' }
  | { kind: 'npc'; npcId: string }
  | { kind: 'furniture'; furnitureId: string };

export type CollectionType = 'origo' | 'trajectory' | 'capsule' | 'events';

export interface CollectionItem {
  id: string;
  collectionType: CollectionType;
  title: string;
  subtitle: string;
  description: string;
  tag: string;
  dateLabel: string;
  featured: boolean;
}

export type ShelfCollectionId =
  | 'academy'
  | 'lab'
  | 'studio'
  | 'forum'
  | 'living'
  | 'secret_shelf';

export type BookDiagramKind =
  | 'none'
  | 'scientific_method'
  | 'dental_arch'
  | 'layer_3d'
  | 'polymer_cure'
  | 'design_grid'
  | 'timeline_compass'
  | 'botanical_leaf'
  | 'origo_emblem';

export interface BookPage {
  chapter?: string;
  heading: string;
  body: string[];
  quote?: string;
  diagram?: BookDiagramKind;
  caption?: string;
}

export interface BookItem {
  id: string;
  shelfId: ShelfCollectionId;
  title: string;
  subtitle: string;
  author: string;
  category: string;
  year: string;
  spineColor: string;
  accentColor: string;
  textColor: string;
  /** Visual spine width in px (24..46) */
  thickness: number;
  /** Visual book height in px (146..194) */
  height: number;
  /** Editorial spine decoration motif */
  motif: 'bands' | 'emblem' | 'minimal' | 'stripe' | 'classic' | 'ornate_gold';
  /** Special golden volume integrated inside the secret bookshelf */
  isGoldenVolume?: boolean;
  /** User-created custom book */
  isCustom?: boolean;
  pages: BookPage[];
}

export interface UserProfileState {
  avatarName: string;
  avatarMotto: string;
  avatarConfig: AvatarConfig;
  activeRoomId: RoomId;
  operatingMode: OperatingMode;
  secretUnlocked: boolean;
  npcsEnabled: boolean;
  lightsMap: Record<RoomId, boolean>;
}

export type WallCutawayMode = 'auto' | 'low' | 'full';
export type GridVisibilityMode = 'builder' | 'always' | 'hidden';
export type SyncStatus = 'local' | 'unsaved' | 'saving' | 'synced' | 'error';

export interface AppSettings {
  wallCutaway: WallCutawayMode;
  shadowsEnabled: boolean;
  gridVisibility: GridVisibilityMode;
  followAvatar: boolean;
  showZoneLabels: boolean;
  reducedMotion: boolean;
  zenMode: boolean;
}

export type ActiveModal =
  | { type: 'totem' }
  | { type: 'printer3d' }
  | { type: 'origo' }
  | { type: 'trajectory' }
  | { type: 'capsule'; focusKind?: 'capsule' | 'monogram' }
  | { type: 'events' }
  | { type: 'planning' }
  | {
      type: 'bookshelf';
      shelfId: ShelfCollectionId;
      shelfTitle: string;
      furnitureId?: string;
    }
  | { type: 'computer'; deviceName: string; zoneId: ZoneId }
  | { type: 'microscope' }
  | { type: 'tv' }
  | { type: 'storage'; storageKind: 'sideboard' | 'wardrobe' | 'desk'; furnitureName: string; zoneId: ZoneId }
  | { type: 'telescope' }
  | { type: 'avatar' }
  | { type: 'secret_terminal' }
  | { type: 'settings' };
