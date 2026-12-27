import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CATALOG_MAP, getFurnitureFootprint } from '../data/catalog';
import {
  CAMPUS_BASE_DEPTH,
  CAMPUS_TILES,
  CAMPUS_WALLS,
  CAMPUS_WIDTH,
  DEFAULT_PLAYER_SPAWN,
  ELEVATION_STEP,
  getTileAt,
  getTileElevation,
  getZoneAtTile,
  isTileInCampus,
  SECRET_MIN_Z,
  ZONE_ORDER,
  ZONES,
} from '../data/campusFloorplan';
import { NPC_CAST } from '../data/defaults';
import {
  canPlaceFurnitureAt,
  deltaToDirection,
  findApproachTileForFurniture,
  findCampusPath,
  getSeatAtTile,
  getSurfaceHeightAt,
  isBlockedByWall,
  isTileWalkable,
} from '../engine/campusNav';
import {
  type AvatarRig,
  createAvatarRig,
  dampAngle,
  directionToYaw,
  updateAvatarPose,
  vectorToFacing8Angle,
} from '../engine/nexus3d/avatarFactory';
import {
  createFurnitureMesh,
  type FurnitureMeshHandle,
} from '../engine/nexus3d/furnitureFactory';
import { applyHabboOutlines } from '../engine/nexus3d/habboStyle';
import { findExpansionWallAnchor } from '../engine/nexus3d/expansionPlacement';
import { getExpansionSurfaceTexture, type SurfaceFinishes } from '../engine/nexus3d/expansionSurfaces';
import {
  getFloorTexture,
  getHabboWallTexture,
  getHabboWindowTexture,
} from '../engine/nexus3d/textures';
import type {
  AppSettings,
  AvatarActivityPose,
  AvatarConfig,
  AvatarRuntimeState,
  CampusTile,
  ChatBubble,
  Direction,
  EmoteType,
  NpcRuntimeState,
  OperatingMode,
  PlacedFurniture,
  RoomId,
  SecretRoomPhase,
  SelectedEntity,
  ZoneId,
} from '../types/nexus';
import { soundEngine } from '../utils/sound';

export interface CameraCommand {
  seq: number;
  kind:
    | 'rotate_cw'
    | 'rotate_ccw'
    | 'zoom_in'
    | 'zoom_out'
    | 'overview'
    | 'focus_zone'
    | 'focus_avatar'
    | 'walk_to_zone';
  zoneId?: ZoneId;
}

export interface ScreenAnchor {
  x: number;
  y: number;
}

export interface ProjectedBubble {
  id: string;
  authorName: string;
  authorRole?: string;
  text: string;
  isUser: boolean;
  accentColor: string;
  sx: number;
  sy: number;
}

export interface ProjectedZoneLabel {
  id: ZoneId;
  name: string;
  sector: string;
  accentColor: string;
  sx: number;
  sy: number;
}

interface Nexus3DViewportProps {
  furniture: PlacedFurniture[];
  galleryImages: Record<string, string>;
  surfaceFinishes: SurfaceFinishes;
  playerConfig: AvatarConfig;
  playerName: string;
  initialPlayerTile?: { x: number; z: number };
  activeActivityPose?: AvatarActivityPose;
  mode: OperatingMode;
  lightsOn: boolean;
  npcsEnabled: boolean;
  builderMode: boolean;
  selectedEntity: SelectedEntity | null;
  placingCatalogId: string | null;
  placingRotation: Direction;
  placingColorVariant?: string;
  secretPhase: SecretRoomPhase;
  interactionLocked?: boolean;
  settings: AppSettings;
  cameraCommand: CameraCommand | null;
  externalEmote: { type: EmoteType; seq: number } | null;
  coffeeRequest: number;
  externalChat: { text: string; seq: number } | null;
  externalNpcTalk: { npcId: string; seq: number } | null;
  onActiveZoneChange: (zoneId: ZoneId) => void;
  onPlayerTileChange: (tile: { x: number; z: number }) => void;
  onSecretPhaseChange: (phase: SecretRoomPhase) => void;
  onNpcsSnapshot: (
    npcs: Array<{ id: string; name: string; x: number; z: number; accentColor: string }>
  ) => void;
  onSelectEntity: (entity: SelectedEntity | null) => void;
  onSelectedScreenAnchor: (anchor: ScreenAnchor | null) => void;
  onPlaceFurniture: (x: number, y: number) => void;
  onInteractFurniture: (furniture: PlacedFurniture) => void;
  onRotatePlacing: () => void;
  onCancelPlacing: () => void;
}

const isSecretWorldVisible = (phase: SecretRoomPhase): boolean => phase !== 'locked';
const isSecretPassable = (phase: SecretRoomPhase): boolean =>
  phase === 'passage_open' || phase === 'inside' || phase === 'exiting';
const isSecretMenuVisible = (phase: SecretRoomPhase): boolean =>
  phase === 'passage_open' || phase === 'inside';

// Reusable scratch vectors outside animation loop (Zero GC)
const _projVec = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _targetSky = new THREE.Color();
const _targetSun = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGnd = new THREE.Color();

// Crisp Habbo obsidian void backdrop & high-contrast isometric shading presets
const MODE_LIGHTING: Record<
  OperatingMode,
  {
    bg: string;
    sunColor: string;
    sunIntensity: number;
    hemiSky: string;
    hemiGnd: string;
    hemiIntensity: number;
    lampIntensity: number;
  }
> = {
  cotidiano: {
    bg: '#0B0E10',
    sunColor: '#FFF7E8',
    sunIntensity: 1.55,
    hemiSky: '#E6F0F6',
    hemiGnd: '#5A5E58',
    hemiIntensity: 1.02,
    lampIntensity: 0.65,
  },
  concentracao: {
    bg: '#0E1318',
    sunColor: '#E3EEFA',
    sunIntensity: 1.32,
    hemiSky: '#C8DCEB',
    hemiGnd: '#48525A',
    hemiIntensity: 0.94,
    lampIntensity: 1.15,
  },
  evento: {
    bg: '#130F14',
    sunColor: '#FFDFB0',
    sunIntensity: 1.65,
    hemiSky: '#F7DFC4',
    hemiGnd: '#615146',
    hemiIntensity: 0.98,
    lampIntensity: 1.45,
  },
  noturno: {
    bg: '#06080C',
    sunColor: '#7594BD',
    sunIntensity: 0.52,
    hemiSky: '#435C7D',
    hemiGnd: '#1B222A',
    hemiIntensity: 0.56,
    lampIntensity: 2.45,
  },
  privativo: {
    bg: '#110D0F',
    sunColor: '#EDBE98',
    sunIntensity: 0.98,
    hemiSky: '#B39B96',
    hemiGnd: '#483B35',
    hemiIntensity: 0.78,
    lampIntensity: 1.95,
  },
};

const EMOTE_GLYPHS: Record<EmoteType, string> = {
  wave: '👋',
  coffee: '☕',
  clap: '👏',
  idea: '💡',
  heart: '♥',
};

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * Smooth continuous world-Y elevation lookup for avatars climbing stairs between Level 0 and Level 1.
 */
function getWorldElevation(rx: number, rz: number, secretUnlocked: boolean): number {
  const tx = Math.floor(rx + 0.5);
  const tz = Math.floor(rz + 0.5);
  const t = getTileAt(tx, tz, secretUnlocked);
  if (!t) return 0;
  if (!t.isStair) return t.elevation * ELEVATION_STEP;

  let progress = 0.5;
  switch (t.stairUpDir) {
    case 'n':
      progress = THREE.MathUtils.clamp(t.z + 0.5 - rz, 0, 1);
      break;
    case 's':
      progress = THREE.MathUtils.clamp(rz - (t.z - 0.5), 0, 1);
      break;
    case 'w':
      progress = THREE.MathUtils.clamp(t.x + 0.5 - rx, 0, 1);
      break;
    case 'e':
      progress = THREE.MathUtils.clamp(rx - (t.x - 0.5), 0, 1);
      break;
  }
  return progress * ELEVATION_STEP;
}

interface MergedFloorRect {
  x: number;
  z: number;
  w: number;
  d: number;
  zoneId: ZoneId;
  elevation: 0 | 1;
  secretOnly: boolean;
}

/**
 * Greedy 2D rectangle merger over non-stair CAMPUS_TILES so each sculpted wing
 * renders as ultra-crisp cutaway slabs with continuous pixel textures and minimal draw calls.
 */
function mergeCampusFloorRects(tiles: CampusTile[]): MergedFloorRect[] {
  const map = new Map<string, CampusTile>();
  for (const t of tiles) {
    if (t.isStair) continue;
    map.set(`${t.x},${t.z}`, t);
  }

  const visited = new Set<string>();
  const rects: MergedFloorRect[] = [];

  const sorted = tiles
    .filter((t) => !t.isStair)
    .sort((a, b) => (a.z !== b.z ? a.z - b.z : a.x - b.x));

  const matches = (t: CampusTile | undefined, ref: CampusTile): boolean =>
    Boolean(
      t &&
        !visited.has(`${t.x},${t.z}`) &&
        t.zoneId === ref.zoneId &&
        t.elevation === ref.elevation &&
        Boolean(t.secretOnly) === Boolean(ref.secretOnly)
    );

  for (const start of sorted) {
    const sk = `${start.x},${start.z}`;
    if (visited.has(sk)) continue;

    let w = 1;
    while (matches(map.get(`${start.x + w},${start.z}`), start)) {
      w++;
    }

    let d = 1;
    let canGrow = true;
    while (canGrow) {
      for (let dx = 0; dx < w; dx++) {
        if (!matches(map.get(`${start.x + dx},${start.z + d}`), start)) {
          canGrow = false;
          break;
        }
      }
      if (canGrow) d++;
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
      secretOnly: Boolean(start.secretOnly),
    });
  }

  return rects;
}

interface WallRuntime {
  segment: (typeof CAMPUS_WALLS)[number];
  group: THREE.Group;
  axis: 'x' | 'z';
  pos: number;
  exteriorSide?: 'north' | 'south' | 'west' | 'east';
  kind: 'solid' | 'window' | 'glass' | 'doorway' | 'secret_door' | 'railing';
  secretOnly?: boolean;
  fullPart: THREE.Group;
  stub?: THREE.Mesh;
  replacementPart?: THREE.Group;
  finishLayer?: THREE.Group;
}

export function Nexus3DViewport(props: Nexus3DViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const [bubblesUI, setBubblesUI] = useState<ProjectedBubble[]>([]);
  const [zoneLabelsUI, setZoneLabelsUI] = useState<ProjectedZoneLabel[]>([]);
  const [webglLost, setWebglLost] = useState(false);

  // Direct DOM refs for zero-re-render hover tooltip (eliminates React thrashing on mouse move)
  const hoverTooltipRef = useRef<HTMLDivElement | null>(null);
  const hoverLabelRef = useRef<HTMLSpanElement | null>(null);
  const hoverSubRef = useRef<HTMLSpanElement | null>(null);

  const startX = props.initialPlayerTile?.x ?? DEFAULT_PLAYER_SPAWN.x;
  const startZ = props.initialPlayerTile?.z ?? DEFAULT_PLAYER_SPAWN.z;

  // Runtime mutable refs kept cleanly outside React re-renders
  const playerRef = useRef<AvatarRuntimeState>({
    x: startX,
    y: startZ,
    renderX: startX,
    renderY: startZ,
    dir: 0,
    facingAngle: 0,
    path: [],
    walkFrame: 0,
    sittingOnId: null,
    emote: null,
    emoteUntil: 0,
    pendingInteraction: null,
  });
  const coffeeStartRef = useRef(0);
  useEffect(() => {if (props.coffeeRequest) coffeeStartRef.current = performance.now();}, [props.coffeeRequest]);

  // Smooth mechanical slide offset for secret bookshelf (0 = closed, 2.15 = open)
  const secretSlideRef = useRef<number>(
    props.secretPhase === 'inside' ||
      props.secretPhase === 'passage_open' ||
      props.secretPhase === 'exiting'
      ? 2.15
      : 0
  );
  const lastDispatchedPhaseRef = useRef<SecretRoomPhase>(props.secretPhase);
  if (lastDispatchedPhaseRef.current !== props.secretPhase) {
    lastDispatchedPhaseRef.current = props.secretPhase;
  }

  const npcsRef = useRef<NpcRuntimeState[]>([]);
  const bubblesRef = useRef<ChatBubble[]>([]);
  const lastNpcSpeechRef = useRef(0);
  const npcConversationIndexRef = useRef<Record<string, number>>({});
  const hoveredTileRef = useRef<{ x: number; z: number } | null>(null);

  // Camera state (4 discrete 90° Habbo azimuths + damped pan + damped zoom)
  const initialZoom = typeof window === 'undefined'
    ? 0.96
    : Math.min(0.96, Math.max(0.78, (window.innerHeight / 785) * 0.96));
  const camStateRef = useRef({
    quarter: 0, // 0: classic SE view (+X/+Z looking toward back North/West walls)
    angle: Math.PI / 4,
    targetAngle: Math.PI / 4,
    targetX: startZ >= SECRET_MIN_Z ? startX + 0.5 : 13.0,
    targetZ: startZ >= SECRET_MIN_Z ? startZ + 0.5 : 11.2,
    curX: startZ >= SECRET_MIN_Z ? startX + 0.5 : 13.0,
    curZ: startZ >= SECRET_MIN_Z ? startZ + 0.5 : 11.2,
    zoom: initialZoom,
    targetZoom: initialZoom,
    frustumSize: 19.5,
    followActive: true,
  });

  // Scene handles ref for dynamic React prop syncing without tearing down WebGL
  const sceneHandlesRef = useRef<{
    scene: THREE.Scene;
    furnitureRoot: THREE.Group;
    furnitureMeshes: Map<
      string,
      { item: PlacedFurniture; handle: FurnitureMeshHandle; baseX: number }
    >;
    furnitureHitBoxes: THREE.Mesh[];
    avatarRoot: THREE.Group;
    playerRig: AvatarRig | null;
    npcRigs: Map<string, AvatarRig>;
    ghostRoot: THREE.Group;
    ghostRing: THREE.Mesh | null;
    selectionRing: THREE.Mesh;
    hoverTileMesh: THREE.Mesh;
    gridHelper: THREE.Group;
    secretGridHelper: THREE.Group;
    secretFloorGroup: THREE.Group;
    walls: WallRuntime[];
    rebuildFurniture: () => void;
    rebuildSurfaces: () => void;
    rebuildPlayer: () => void;
    rebuildNpcs: () => void;
    rebuildGhost: () => void;
  } | null>(null);

  const pushBubble = (
    authorName: string,
    text: string,
    isUser: boolean,
    worldX: number,
    worldY: number,
    accentColor: string,
    authorRole?: string
  ) => {
    bubblesRef.current = [
      ...bubblesRef.current.slice(-5),
      {
        id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        authorName,
        authorRole,
        text,
        isUser,
        worldX,
        worldY,
        createdAt: performance.now(),
        accentColor,
      },
    ];
  };

  // Sync external camera commands
  useEffect(() => {
    const cmd = props.cameraCommand;
    if (!cmd) return;
    const cs = camStateRef.current;

    switch (cmd.kind) {
      case 'rotate_cw':
        cs.quarter = (cs.quarter + 1) % 4;
        cs.targetAngle += Math.PI / 2;
        soundEngine.playRotate();
        break;
      case 'rotate_ccw':
        cs.quarter = (cs.quarter + 3) % 4;
        cs.targetAngle -= Math.PI / 2;
        soundEngine.playRotate();
        break;
      case 'zoom_in':
        cs.targetZoom = Math.min(2.2, cs.targetZoom + 0.25);
        break;
      case 'zoom_out':
        cs.targetZoom = Math.max(0.62, cs.targetZoom - 0.25);
        break;
      case 'overview':
        cs.followActive = false;
        cs.targetX = 13.0;
        cs.targetZ = isSecretMenuVisible(props.secretPhase) ? 12.6 : 11.2;
        cs.targetZoom = 0.68;
        break;
      case 'focus_avatar':
        cs.followActive = true;
        cs.targetX = playerRef.current.renderX + 0.5;
        cs.targetZ = playerRef.current.renderY + 0.5;
        cs.targetZoom = Math.max(1.12, cs.targetZoom);
        break;
      case 'focus_zone':
        if (cmd.zoneId && ZONES[cmd.zoneId]) {
          const z = ZONES[cmd.zoneId];
          cs.followActive = false;
          cs.targetX = z.focusX;
          cs.targetZ = z.focusZ;
          cs.targetZoom = Math.max(1.15, Math.min(1.45, cs.targetZoom));
        }
        break;
      case 'walk_to_zone':
        if (cmd.zoneId && ZONES[cmd.zoneId]) {
          const z = ZONES[cmd.zoneId];
          const p = playerRef.current;
          const path = findCampusPath(
            p.x,
            p.y,
            z.walkX,
            z.walkZ,
            propsRef.current.furniture,
            isSecretPassable(propsRef.current.secretPhase)
          );
          if (path.length > 0) {
            p.path = path;
            p.sittingOnId = null;
            p.pendingInteraction = null;
            cs.followActive = true;
            soundEngine.playClick();
          } else {
            cs.followActive = false;
            cs.targetX = z.focusX;
            cs.targetZ = z.focusZ;
          }
        }
        break;
    }
  }, [props.cameraCommand, props.secretPhase]);

  // Sync external emotes
  useEffect(() => {
    if (!props.externalEmote) return;
    playerRef.current.emote = props.externalEmote.type;
    playerRef.current.emoteUntil = performance.now() + 3600;
    soundEngine.playChat();
  }, [props.externalEmote]);

  // Sync external chat + nearby NPC reaction
  useEffect(() => {
    if (!props.externalChat) return;
    const p = playerRef.current;
    pushBubble(props.playerName, props.externalChat.text, true, p.renderX, p.renderY, '#6B8074');
    soundEngine.playChat();

    if (propsRef.current.npcsEnabled && npcsRef.current.length > 0) {
      let nearest: NpcRuntimeState | null = null;
      let bestDist = 9;
      for (const npc of npcsRef.current) {
        const dist = Math.hypot(npc.renderX - p.renderX, npc.renderY - p.renderY);
        if (dist < bestDist) {
          bestDist = dist;
          nearest = npc;
        }
      }
      if (nearest) {
        const chosen = nearest;
        window.setTimeout(() => {
          if (!propsRef.current.npcsEnabled) return;
          const reply =
            chosen.def.replies[Math.floor(Math.random() * chosen.def.replies.length)];
          pushBubble(
            chosen.def.name,
            reply,
            false,
            chosen.renderX,
            chosen.renderY,
            chosen.def.accentColor,
            chosen.def.role
          );
        }, 900);
      }
    }
  }, [props.externalChat, props.playerName]);

  // Sync manual "Talk to NPC"
  useEffect(() => {
    if (!props.externalNpcTalk || !props.npcsEnabled) return;
    const npc = npcsRef.current.find((n) => n.def.id === props.externalNpcTalk!.npcId);
    if (!npc) return;
    const lines = npc.def.replies;
    const index = npcConversationIndexRef.current[npc.def.id] || 0;
    const line = lines[index % lines.length];
    npcConversationIndexRef.current[npc.def.id] = index + 1;
    pushBubble(
      npc.def.name,
      line,
      false,
      npc.renderX,
      npc.renderY,
      npc.def.accentColor,
      npc.def.role
    );
    npc.emote = 'wave';
    npc.emoteUntil = performance.now() + 2600;
    lastNpcSpeechRef.current = performance.now();
    soundEngine.playChat();
  }, [props.externalNpcTalk, props.npcsEnabled]);

  const secretWorldVisibleFlag = isSecretWorldVisible(props.secretPhase);

  // Rebuild dynamic scene elements on prop updates (only when secret room crosses locked <-> visible)
  useEffect(() => {
    sceneHandlesRef.current?.rebuildFurniture();
  }, [props.furniture, props.galleryImages, secretWorldVisibleFlag]);

  useEffect(() => {
    sceneHandlesRef.current?.rebuildSurfaces();
  }, [props.surfaceFinishes, secretWorldVisibleFlag]);

  useEffect(() => {
    sceneHandlesRef.current?.rebuildPlayer();
  }, [props.playerConfig]);

  useEffect(() => {
    sceneHandlesRef.current?.rebuildNpcs();
  }, [props.npcsEnabled, props.mode]);

  useEffect(() => {
    sceneHandlesRef.current?.rebuildGhost();
  }, [
    props.placingCatalogId,
    props.placingRotation,
    props.placingColorVariant,
    props.builderMode,
  ]);

  useEffect(() => {
    camStateRef.current.followActive = props.settings.followAvatar;
  }, [props.settings.followAvatar]);

  // Clear hover indicators immediately whenever a modal locks canvas interaction
  useEffect(() => {
    if (props.interactionLocked) {
      if (hoverTooltipRef.current) {
        hoverTooltipRef.current.style.opacity = '0';
      }
      if (sceneHandlesRef.current) {
        sceneHandlesRef.current.hoverTileMesh.visible = false;
        sceneHandlesRef.current.ghostRoot.visible = false;
      }
    }
  }, [props.interactionLocked]);

  // ==================== MAIN THREE.JS HABBO DIORAMA LIFECYCLE ====================
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.LinearToneMapping;
    renderer.toneMappingExposure = 1.03;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl && propsRef.current.settings.shadowsEnabled;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => setWebglLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Pure Minimalist Obsidian Dark Void Scene (Classic Habbo Diorama!)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(MODE_LIGHTING[propsRef.current.mode].bg);

    // True Orthographic Dimetric Camera (2:1 Habbo aesthetic)
    const aspect = Math.max(0.5, container.clientWidth / Math.max(1, container.clientHeight));
    const frustum = camStateRef.current.frustumSize;
    const camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      140
    );

    // Crisp High-Contrast Isometric Lighting (Bright top, medium left, deep right)
    const hemiLight = new THREE.HemisphereLight('#E6F0F6', '#5A5E58', 1.02);
    hemiLight.position.set(13, 30, 11);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFF7E8', 1.55);
    sunLight.position.set(32, 38, 22);
    sunLight.target.position.set(13, 0, 11);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 100;
    sunLight.shadow.camera.left = -26;
    sunLight.shadow.camera.right = 26;
    sunLight.shadow.camera.top = 26;
    sunLight.shadow.camera.bottom = -26;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight('#9BB9D4', 0.34);
    rimLight.position.set(-16, 14, -14);
    scene.add(rimLight);

    // 6 Cozy Warm Interior Point Lights calibrated to expanded v4 wings
    const interiorLamps: THREE.PointLight[] = [];
    const lampCoords: Array<[number, number, number]> = [
      [12.0, 2.8, 11.0], // Expanded Hall Central Tree Plaza
      [23.5, 2.5, 10.5], // East Sunlit Café Bay
      [4.5, 2.9, 3.5],   // Escritório Loft (Elev 1)
      [17.5, 2.5, 3.2],  // Laboratório ORIGO
      [3.5, 2.4, 18.0],  // Biblioteca & Estudos
      [21.5, 2.3, 18.0], // Sala de Convivência / Lareira
    ];
    for (const [lx, ly, lz] of lampCoords) {
      const pl = new THREE.PointLight('#FFCE8A', 0.65, 14, 1.8);
      pl.position.set(lx, ly, lz);
      scene.add(pl);
      interiorLamps.push(pl);
    }

    // ==================== SCULPTED FLOATING HABBO FLOOR SLABS & STAIRS ====================
    const archRoot = new THREE.Group();
    scene.add(archRoot);

    const secretFloorGroup = new THREE.Group();
    archRoot.add(secretFloorGroup);

    // Invisible top-surface raycast pick planes (exact elevation 0, elevation 1, and stairs!)
    const floorPickMeshes: THREE.Mesh[] = [];
    const pickMat = new THREE.MeshBasicMaterial({ visible: false });

    const SLAB_BASE_THICK = 0.28;
    const slabEdgeMatL0 = new THREE.MeshLambertMaterial({ color: '#4B524F' });
    const slabEdgeMatL1 = new THREE.MeshLambertMaterial({ color: '#D4CEC3' });
    const slabEdgeSecretMat = new THREE.MeshLambertMaterial({ color: '#2F2A33' });
    const slabBottomMat = new THREE.MeshLambertMaterial({ color: '#1F2322' });

    const floorRects = mergeCampusFloorRects(CAMPUS_TILES);
    for (const r of floorRects) {
      const zone = ZONES[r.zoneId];
      const topY = r.elevation * ELEVATION_STEP;
      const totalH = SLAB_BASE_THICK + topY;

      const tex = getFloorTexture(zone.floorStyle, r.w, r.d);
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      const topMat = new THREE.MeshLambertMaterial({ map: tex });
      const edgeMat = r.secretOnly
        ? slabEdgeSecretMat
        : r.elevation === 1
          ? slabEdgeMatL1
          : slabEdgeMatL0;

      const slab = new THREE.Mesh(new THREE.BoxGeometry(r.w, totalH, r.d), [
        edgeMat,
        edgeMat,
        topMat,
        slabBottomMat,
        edgeMat,
        edgeMat,
      ]);
      slab.position.set(r.x + r.w / 2, topY - totalH / 2, r.z + r.d / 2);
      slab.receiveShadow = true;
      slab.castShadow = r.elevation === 1;
      applyHabboOutlines(slab, true, 30);

      // Dark bottom architectural plinth trim on elevated Level-1 decks
      if (r.elevation === 1) {
        const plinthBand = new THREE.Mesh(
          new THREE.BoxGeometry(r.w + 0.02, SLAB_BASE_THICK, r.d + 0.02),
          slabEdgeMatL0
        );
        plinthBand.position.set(r.x + r.w / 2, -SLAB_BASE_THICK / 2, r.z + r.d / 2);
        applyHabboOutlines(plinthBand, true, 35);
        archRoot.add(plinthBand);
      }

      if (r.secretOnly) {
        secretFloorGroup.add(slab);
      } else {
        archRoot.add(slab);
      }

      // Exact top-surface pick quad for accurate elevation raycasting
      const pickQuad = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), pickMat);
      pickQuad.rotation.x = -Math.PI / 2;
      pickQuad.position.set(r.x + r.w / 2, topY, r.z + r.d / 2);
      pickQuad.userData = { secretOnly: r.secretOnly };
      scene.add(pickQuad);
      floorPickMeshes.push(pickQuad);
    }

    // Build crisp 3D stepped Habbo stairs on every stair tile!
    const stairTreadMat = new THREE.MeshLambertMaterial({ color: '#C8A57E' });
    const stairRiserMat = new THREE.MeshLambertMaterial({ color: '#8A6A4B' });
    const STEP_COUNT = 4;

    for (const tile of CAMPUS_TILES) {
      if (!tile.isStair) continue;
      const stairGroup = new THREE.Group();
      stairGroup.position.set(tile.x + 0.5, 0, tile.z + 0.5);

      const stepD = 1 / STEP_COUNT;
      for (let i = 0; i < STEP_COUNT; i++) {
        const stepTop = ((i + 1) / STEP_COUNT) * ELEVATION_STEP;
        const blockH = stepTop + SLAB_BASE_THICK;
        const offsetAlong = -0.5 + stepD * (i + 0.5);

        let sx = 1;
        let sz = stepD;
        let px = 0;
        let pz = 0;

        if (tile.stairUpDir === 'n') {
          // Ascends from +Z (south) to -Z (north)
          pz = 0.5 - stepD * (i + 0.5);
        } else if (tile.stairUpDir === 's') {
          // Ascends from -Z (north) to +Z (south)
          pz = offsetAlong;
        } else if (tile.stairUpDir === 'w') {
          sx = stepD;
          sz = 1;
          px = 0.5 - stepD * (i + 0.5);
        } else {
          sx = stepD;
          sz = 1;
          px = offsetAlong;
        }

        const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(sx, blockH, sz), [
          stairRiserMat,
          stairRiserMat,
          stairTreadMat,
          slabBottomMat,
          stairRiserMat,
          stairRiserMat,
        ]);
        stepMesh.position.set(px, stepTop - blockH / 2, pz);
        stepMesh.receiveShadow = true;
        stepMesh.castShadow = true;
        stairGroup.add(stepMesh);
      }

      applyHabboOutlines(stairGroup, false, 28);
      archRoot.add(stairGroup);

      // Pick quad for stair tile at mid-elevation
      const stairPick = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pickMat);
      stairPick.rotation.x = -Math.PI / 2;
      stairPick.position.set(tile.x + 0.5, ELEVATION_STEP * 0.5, tile.z + 0.5);
      stairPick.userData = { secretOnly: false };
      scene.add(stairPick);
      floorPickMeshes.push(stairPick);
    }

    // ==================== CLASSIC HABBO BACK-WALLS, SUNLIT WINDOWS & RAILINGS ====================
    const wallTopCapMat = new THREE.MeshLambertMaterial({ color: '#F5F2EA' });
    const wallOuterBackMat = new THREE.MeshLambertMaterial({ color: '#8A8F8C' });
    const wallTrimMat = new THREE.MeshLambertMaterial({ color: '#2F3634' });
    const wallWoodRailMat = new THREE.MeshLambertMaterial({ color: '#8C6A4A' });
    const archGlassMat = new THREE.MeshLambertMaterial({
      color: '#B5D4E2',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const railGlassMat = new THREE.MeshLambertMaterial({
      color: '#C7DFE8',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });

    const windowMaterials: THREE.MeshLambertMaterial[] = [];
    let lastWindowNightState = propsRef.current.mode === 'noturno';

    const WALL_THICK = 0.24;
    const WALL_FULL_H = 2.68;
    const WALL_LOW_H = 0.34;
    const walls: WallRuntime[] = [];

    for (const seg of CAMPUS_WALLS) {
      const wg = new THREE.Group();
      const fullPart = new THREE.Group();
      let wallStub: THREE.Mesh | undefined;
      const len = seg.length;
      const isX = seg.axis === 'x';
      const baseY = (seg.elevation ?? 0) * ELEVATION_STEP;
      const cx = isX ? seg.start + len / 2 : seg.pos;
      const cz = isX ? seg.pos : seg.start + len / 2;

      // Offset outer back walls outward by half thickness so interior floor stays 100% flush!
      const offsetX = !isX && seg.exteriorSide === 'west' ? -WALL_THICK / 2 : 0;
      const offsetZ = isX && seg.exteriorSide === 'north' ? -WALL_THICK / 2 : 0;

      wg.position.set(cx + offsetX, baseY, cz + offsetZ);
      if (!isX) wg.rotation.y = Math.PI / 2;

      const baseColor = seg.color || '#EAE4D8';

      if (seg.kind === 'railing') {
        // Modern Habbo elevated loft balustrade (low, open, never cut away)
        const railH = 0.68;
        const postMat = new THREE.MeshLambertMaterial({ color: seg.color || '#3A4340' });

        // Bottom curb
        const curb = new THREE.Mesh(
          new THREE.BoxGeometry(len + 0.04, 0.08, 0.1),
          postMat
        );
        curb.position.set(0, 0.04, 0);
        wg.add(curb);

        // Glass safety infill
        const glass = new THREE.Mesh(
          new THREE.BoxGeometry(len - 0.08, railH - 0.18, 0.03),
          railGlassMat
        );
        glass.position.set(0, 0.08 + (railH - 0.18) / 2, 0);
        wg.add(glass);

        // Posts every 1 unit
        const posts = Math.max(2, Math.round(len));
        for (let i = 0; i <= posts; i++) {
          const px = -len / 2 + (i / posts) * len;
          const post = new THREE.Mesh(
            new THREE.BoxGeometry(0.07, railH, 0.08),
            postMat
          );
          post.position.set(px, railH / 2, 0);
          post.castShadow = true;
          wg.add(post);
        }

        // Warm wood handrail cap
        const handrail = new THREE.Mesh(
          new THREE.BoxGeometry(len + 0.08, 0.07, 0.11),
          wallWoodRailMat
        );
        handrail.position.set(0, railH + 0.02, 0);
        handrail.castShadow = true;
        wg.add(handrail);

        applyHabboOutlines(wg, false, 30);
      } else if (seg.kind === 'glass') {
        // Floor-to-ceiling interior Lab glass partition
        const stub = new THREE.Mesh(
          new THREE.BoxGeometry(len + 0.02, 0.16, 0.14),
          wallTrimMat
        );
        stub.position.set(0, 0.08, 0);
        wg.add(stub);
        wallStub = stub;

        const glassH = WALL_FULL_H - 0.24;
        const pane = new THREE.Mesh(
          new THREE.BoxGeometry(len - 0.06, glassH, 0.05),
          archGlassMat
        );
        pane.position.set(0, 0.16 + glassH / 2, 0);
        fullPart.add(pane);

        const mullions = Math.max(2, Math.round(len));
        for (let i = 0; i <= mullions; i++) {
          const mx = -len / 2 + (i / mullions) * len;
          const post = new THREE.Mesh(
            new THREE.BoxGeometry(0.07, glassH + 0.08, 0.12),
            wallTrimMat
          );
          post.position.set(mx, 0.16 + glassH / 2, 0);
          fullPart.add(post);
        }

        const topBar = new THREE.Mesh(
          new THREE.BoxGeometry(len + 0.06, 0.09, 0.16),
          wallTrimMat
        );
        topBar.position.set(0, WALL_FULL_H, 0);
        fullPart.add(topBar);
        applyHabboOutlines(wg, true, 30);
        applyHabboOutlines(fullPart, true, 30);
      } else {
        // Solid or Window classic Habbo thick wall with cream top-cap & pixel plaster texture!
        const wallFaceTex = getHabboWallTexture(baseColor, seg.decor);
        const plainFaceTex = getHabboWallTexture(baseColor);
        const faceMat = new THREE.MeshLambertMaterial({ map: wallFaceTex });
        const plainMat = new THREE.MeshLambertMaterial({ map: plainFaceTex });

        // Low architectural stub (always visible even if user chooses Low cutaway)
        const stubMat = new THREE.MeshLambertMaterial({ color: '#534942' });
        const stub = new THREE.Mesh(
          new THREE.BoxGeometry(len + 0.02, WALL_LOW_H, WALL_THICK),
          [wallOuterBackMat, wallOuterBackMat, wallTopCapMat, stubMat, stubMat, wallOuterBackMat]
        );
        stub.position.set(0, WALL_LOW_H / 2, 0);
        stub.receiveShadow = true;
        wg.add(stub);
        wallStub = stub;

        const upperH = WALL_FULL_H - WALL_LOW_H;

        if (seg.kind === 'solid' || seg.kind === 'secret_door') {
          const wallMats = [
            wallOuterBackMat,
            wallOuterBackMat,
            wallTopCapMat,
            wallOuterBackMat,
            faceMat, // +Z interior face (when axis === 'x' or rotated +X when axis === 'z')
            plainMat,
          ];
          const upper = new THREE.Mesh(
            new THREE.BoxGeometry(len + 0.02, WALL_FULL_H, WALL_THICK),
            wallMats
          );
          upper.position.set(0, WALL_FULL_H / 2, 0);
          upper.castShadow = true;
          upper.receiveShadow = true;
          fullPart.add(upper);
        } else if (seg.kind === 'window') {
          // Lower sill wall
          const sillH = 0.72;
          const sill = new THREE.Mesh(
            new THREE.BoxGeometry(len + 0.02, sillH, WALL_THICK),
            [wallOuterBackMat, wallOuterBackMat, wallTopCapMat, wallOuterBackMat, plainMat, plainMat]
          );
          sill.position.set(0, sillH / 2, 0);
          sill.castShadow = true;
          sill.receiveShadow = true;
          fullPart.add(sill);

          // Classic Habbo Framed Sunlit Panorama Window!
          const winH = 1.56;
          const winY = sillH + winH / 2;
          const winTex = getHabboWindowTexture(lastWindowNightState);
          const winMat = new THREE.MeshLambertMaterial({
            map: winTex,
            emissive: new THREE.Color(lastWindowNightState ? '#1D293B' : '#FFF8E2'),
            emissiveIntensity: lastWindowNightState ? 0.35 : 0.22,
          });
          windowMaterials.push(winMat);

          const winBack = new THREE.Mesh(
            new THREE.BoxGeometry(len - 0.14, winH, WALL_THICK * 0.55),
            [wallTrimMat, wallTrimMat, wallTrimMat, wallTrimMat, winMat, winMat]
          );
          winBack.position.set(0, winY, 0);
          fullPart.add(winBack);

          // Left & right side piers framing the window
          const pierL = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, winH, WALL_THICK),
            plainMat
          );
          pierL.position.set(-len / 2 + 0.07, winY, 0);
          fullPart.add(pierL);

          const pierR = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, winH, WALL_THICK),
            plainMat
          );
          pierR.position.set(len / 2 - 0.07, winY, 0);
          fullPart.add(pierR);

          // Deep interior windowsill ledge
          const ledge = new THREE.Mesh(
            new THREE.BoxGeometry(len - 0.06, 0.07, WALL_THICK + 0.08),
            wallTopCapMat
          );
          ledge.position.set(0, sillH + 0.02, 0.02);
          fullPart.add(ledge);

          // Header above window
          const headerH = WALL_FULL_H - (sillH + winH);
          const header = new THREE.Mesh(
            new THREE.BoxGeometry(len + 0.02, headerH, WALL_THICK),
            plainMat
          );
          header.position.set(0, WALL_FULL_H - headerH / 2, 0);
          header.castShadow = true;
          fullPart.add(header);
        } else if (seg.kind === 'doorway') {
          const lintel = new THREE.Mesh(
            new THREE.BoxGeometry(len, 0.36, WALL_THICK),
            plainMat
          );
          lintel.position.set(0, WALL_FULL_H - 0.18, 0);
          fullPart.add(lintel);
        }

        // Iconic thick white/cream Habbo coping cap along top edge!
        const topCap = new THREE.Mesh(
          new THREE.BoxGeometry(len + 0.06, 0.11, WALL_THICK + 0.06),
          wallTopCapMat
        );
        topCap.position.set(0, WALL_FULL_H + 0.055, 0);
        fullPart.add(topCap);

        // Keep upperH referenced cleanly
        void upperH;
        applyHabboOutlines(fullPart, false, 30);
      }

      wg.add(fullPart);
      archRoot.add(wg);
      walls.push({
        segment: seg,
        group: wg,
        axis: seg.axis,
        pos: seg.pos,
        exteriorSide: seg.exteriorSide,
        kind: seg.kind,
        secretOnly: seg.secretOnly,
        fullPart,
        stub: wallStub,
      });
    }

    // ==================== SCULPTED TILE-ACCURATE ARCHITECTURAL FLOOR GRID ====================
    const gridHelper = new THREE.Group();
    const secretGridHelper = new THREE.Group();
    const gridMat = new THREE.LineBasicMaterial({
      color: '#171B19',
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
    });

    const mainGridPts: number[] = [];
    const secretGridPts: number[] = [];
    for (const t of CAMPUS_TILES) {
      if (t.isStair) continue;
      const gy = t.elevation * ELEVATION_STEP + 0.014;
      const target = t.secretOnly ? secretGridPts : mainGridPts;
      // Tile square perimeter
      target.push(
        t.x, gy, t.z, t.x + 1, gy, t.z,
        t.x + 1, gy, t.z, t.x + 1, gy, t.z + 1,
        t.x + 1, gy, t.z + 1, t.x, gy, t.z + 1,
        t.x, gy, t.z + 1, t.x, gy, t.z
      );
    }

    const mainGridGeo = new THREE.BufferGeometry();
    mainGridGeo.setAttribute('position', new THREE.Float32BufferAttribute(mainGridPts, 3));
    gridHelper.add(new THREE.LineSegments(mainGridGeo, gridMat));
    scene.add(gridHelper);

    const secGridGeo = new THREE.BufferGeometry();
    secGridGeo.setAttribute('position', new THREE.Float32BufferAttribute(secretGridPts, 3));
    secretGridHelper.add(new THREE.LineSegments(secGridGeo, gridMat));
    scene.add(secretGridHelper);

    // ==================== INTERACTIVE MARKERS (Classic Habbo White/Sage Tile Selector) ====================
    const hoverTileMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.46, 4),
      new THREE.MeshBasicMaterial({
        color: '#F4F1EA',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    hoverTileMesh.rotation.x = -Math.PI / 2;
    hoverTileMesh.rotation.z = Math.PI / 4;
    hoverTileMesh.position.y = 0.025;
    hoverTileMesh.visible = false;
    scene.add(hoverTileMesh);

    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.56, 4),
      new THREE.MeshBasicMaterial({
        color: '#D99B52',
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.rotation.z = Math.PI / 4;
    selectionRing.position.y = 0.03;
    selectionRing.visible = false;
    scene.add(selectionRing);

    const furnitureRoot = new THREE.Group();
    scene.add(furnitureRoot);
    const avatarRoot = new THREE.Group();
    scene.add(avatarRoot);
    const ghostRoot = new THREE.Group();
    ghostRoot.visible = false;
    scene.add(ghostRoot);

    const furnitureMeshes = new Map<
      string,
      { item: PlacedFurniture; handle: FurnitureMeshHandle; baseX: number }
    >();
    let furnitureHitBoxes: THREE.Mesh[] = [];
    let playerRig: AvatarRig | null = null;
    const npcRigs = new Map<string, AvatarRig>();
    let ghostRing: THREE.Mesh | null = null;

    const disposeGroupChildren = (grp: THREE.Object3D) => {
      while (grp.children.length > 0) {
        const ch = grp.children[0];
        grp.remove(ch);
        ch.traverse((o) => {
          if ((o as THREE.Mesh).isMesh || (o as THREE.LineSegments).isLineSegments) {
            const m = o as THREE.Mesh;
            m.geometry?.dispose();
            const disposeMaterial = (mt: THREE.Material) => {
              const galleryMap = (mt as THREE.MeshLambertMaterial).map;
              if (galleryMap?.userData.dynamicGallery) galleryMap.dispose();
              mt.dispose();
            };
            if (Array.isArray(m.material)) m.material.forEach(disposeMaterial);
            else if (m.material) disposeMaterial(m.material);
          }
        });
      }
    };

    const surfaceRoot = new THREE.Group();
    archRoot.add(surfaceRoot);
    const rebuildSurfaces = () => {
      disposeGroupChildren(surfaceRoot);
      const finishes = propsRef.current.surfaceFinishes;
      const secretVis = isSecretWorldVisible(propsRef.current.secretPhase);
      for (const r of floorRects) {
        if (r.secretOnly && !secretVis) continue;
        const finish = finishes.zoneFloors[r.zoneId];
        if (!finish) continue;
        const tex = getExpansionSurfaceTexture(finish.id, finish.color, r.w, r.d);
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(r.x + r.w / 2, r.elevation * ELEVATION_STEP + 0.009, r.z + r.d / 2);
        mesh.receiveShadow = true;
        surfaceRoot.add(mesh);
      }
      for (const [key, finish] of Object.entries(finishes.tileFloors)) {
        const [tx, tz] = key.split(',').map(Number);
        const tile = getTileAt(tx, tz, secretVis);
        if (!tile) continue;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.995, 0.995), new THREE.MeshLambertMaterial({ map: getExpansionSurfaceTexture(finish.id, finish.color), side: THREE.DoubleSide }));
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(tx + 0.5, tile.elevation * ELEVATION_STEP + 0.012, tz + 0.5);
        mesh.receiveShadow = true;
        surfaceRoot.add(mesh);
      }
      for (const wall of walls) {
        if (wall.finishLayer) {
          wall.group.remove(wall.finishLayer);
          disposeGroupChildren(wall.finishLayer);
        }
        const layer = new THREE.Group();
        wall.group.add(layer);
        wall.finishLayer = layer;
        const seg = wall.segment;
        if (seg.kind !== 'solid' || seg.decor || (seg.secretOnly && !secretVis)) continue;
        for (let i = 0; i < seg.length; i++) {
          const tx = seg.axis === 'x' ? seg.start + i : seg.pos;
          const tz = seg.axis === 'x' ? seg.pos : seg.start + i;
          const zone = getZoneAtTile(tx, tz) || getZoneAtTile(seg.axis === 'x' ? tx : tx - 1, seg.axis === 'x' ? tz - 1 : tz);
          const finish = finishes.segmentWalls[`${seg.id}:${i}`] || (zone ? finishes.zoneWalls[zone] : undefined);
          if (!finish) continue;
          const opening = propsRef.current.furniture.some(item => CATALOG_MAP[item.catalogId]?.placementKind === 'wallOpening' && findExpansionWallAnchor(item.x, item.y, 'wallOpening', secretVis)?.segment.id === seg.id && (seg.axis === 'x' ? item.x - seg.start : item.y - seg.start) === i);
          if (opening) continue;
          const cx = seg.axis === 'x' ? -seg.length / 2 + i + 0.5 : seg.length / 2 - i - 0.5;
          const m = new THREE.Mesh(new THREE.PlaneGeometry(0.985, 2.32), new THREE.MeshLambertMaterial({ map: getExpansionSurfaceTexture(finish.id, finish.color, 1, 2), side: THREE.DoubleSide }));
          m.position.set(cx, 1.48, 0.128);
          layer.add(m);
          if (finish.id === 'NX01-10') {
            const trim = new THREE.MeshLambertMaterial({ color: finish.color });
            for (const dx of [-0.37, 0.37]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.68, 0.035), trim); b.position.set(cx + dx, 1.48, 0.15); layer.add(b); }
            for (const yy of [0.65, 2.31]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.77, 0.025, 0.035), trim); b.position.set(cx, yy, 0.15); layer.add(b); }
          }
        }
      }
    };

    const rebuildWallOpenings = () => {
      const secretVis = isSecretWorldVisible(propsRef.current.secretPhase);
      for (const wall of walls) {
        if (wall.replacementPart) {
          wall.group.remove(wall.replacementPart);
          disposeGroupChildren(wall.replacementPart);
          wall.replacementPart = undefined;
        }
        const seg = wall.segment;
        const placed = propsRef.current.furniture.filter(item => CATALOG_MAP[item.catalogId]?.placementKind === 'wallOpening' && findExpansionWallAnchor(item.x, item.y, 'wallOpening', secretVis)?.segment.id === seg.id);
        if (!placed.length) { wall.fullPart.visible = true; if (wall.stub) wall.stub.visible = true; continue; }
        wall.fullPart.visible = false;
        if (wall.stub) wall.stub.visible = false;
        const replacement = new THREE.Group();
        const solidMat = new THREE.MeshLambertMaterial({ map: getHabboWallTexture(seg.color || '#EAE4D8') });
        const trimMat = new THREE.MeshLambertMaterial({ color: '#F5F2EA' });
        const glassMat = new THREE.MeshLambertMaterial({ color: '#B5D4E2', transparent: true, opacity: 0.3, depthWrite: false });
        const addBlock = (x: number, y: number, w: number, h: number, mat: THREE.Material) => {
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.24), mat);
          mesh.position.set(x, y, 0);
          mesh.castShadow = true;
          replacement.add(mesh);
        };
        for (let i = 0; i < seg.length; i++) {
          const cx = seg.axis === 'x' ? -seg.length / 2 + i + 0.5 : seg.length / 2 - i - 0.5;
          const item = placed.find(p => (seg.axis === 'x' ? p.x - seg.start : p.y - seg.start) === i);
          if (!item) {
            if (seg.kind === 'glass') { addBlock(cx, 1.35, 0.96, 2.48, glassMat); addBlock(cx, 0.08, 1, 0.16, trimMat); }
            else addBlock(cx, 1.34, 1.002, 2.68, solidMat);
          } else if (item.catalogId === 'NX01-04') {
            addBlock(cx, 2.59, 1, 0.18, solidMat);
          } else {
            addBlock(cx, 0.34, 1, 0.68, solidMat);
            addBlock(cx, 2.55, 1, 0.26, solidMat);
          }
        }
        const cap = new THREE.Mesh(new THREE.BoxGeometry(seg.length + 0.06, 0.09, 0.3), trimMat);
        cap.position.y = 2.735;
        replacement.add(cap);
        applyHabboOutlines(replacement, false, 30);
        wall.group.add(replacement);
        wall.replacementPart = replacement;
      }
    };

    let entityHitTargets: THREE.Object3D[] = [];
    let clickHitTargets: THREE.Object3D[] = [];
    const baseFloorPickMeshes = floorPickMeshes.filter((m) => !m.userData.secretOnly);

    // Pre-computed O(1) blocked-tile caches for ultra-fast hover walkability checks
    const blockedTilesClosed = new Set<string>();
    const blockedTilesOpen = new Set<string>();

    const refreshRaycastCaches = () => {
      const npcBoxes = Array.from(npcRigs.values()).map((r) => r.hitBox);
      entityHitTargets = [
        ...furnitureHitBoxes,
        ...(playerRig ? [playerRig.hitBox] : []),
        ...npcBoxes,
      ];
      clickHitTargets = [
        ...(playerRig ? [playerRig.hitBox] : []),
        ...npcBoxes,
        ...furnitureHitBoxes,
      ];
    };

    const rebuildBlockedTileCache = (items: PlacedFurniture[]) => {
      blockedTilesClosed.clear();
      blockedTilesOpen.clear();
      for (const placed of items) {
        const cat = CATALOG_MAP[placed.catalogId];
        if (!cat || cat.walkable) continue;
        const { w, d } = getFurnitureFootprint(cat, placed.rotation);
        for (let gx = placed.x; gx < placed.x + w; gx++) {
          for (let gz = placed.y; gz < placed.y + d; gz++) {
            const k = `${gx},${gz}`;
            blockedTilesClosed.add(k);
            if (placed.catalogId !== 'secret_bookshelf') {
              blockedTilesOpen.add(k);
            }
          }
        }
      }
    };

    const isTileWalkableFast = (tx: number, tz: number, secretPass: boolean): boolean => {
      if (!isTileInCampus(tx, tz, secretPass)) return false;
      const set = secretPass ? blockedTilesOpen : blockedTilesClosed;
      return !set.has(`${tx},${tz}`);
    };

    const rebuildFurniture = () => {
      disposeGroupChildren(furnitureRoot);
      furnitureMeshes.clear();
      furnitureHitBoxes = [];

      const items = propsRef.current.furniture;
      const secretVis = isSecretWorldVisible(propsRef.current.secretPhase);
      rebuildBlockedTileCache(items);

      for (const item of items) {
        const cat = CATALOG_MAP[item.catalogId];
        if (!cat) continue;
        // Hide secret wing furniture completely while locked
        if (!secretVis && item.y >= SECRET_MIN_Z) continue;

        const handle = createFurnitureMesh(item.catalogId, item.toggled, item.colorVariant, item.materialParts, propsRef.current.galleryImages[item.id]);
        const { w, d } = getFurnitureFootprint(cat, item.rotation);

        // Elevation = floor platform elevation + tabletop surface height (if prop on desk/table)
        const tileElevY = getTileElevation(item.x, item.y, true) * ELEVATION_STEP;
        const surfaceY = cat.tabletop
          ? getSurfaceHeightAt(item.x, item.y, items, item.id)
          : 0;

        const baseX = item.x + w / 2;
        const slideOffsetX =
          item.catalogId === 'secret_bookshelf' ? secretSlideRef.current : 0;

        const anchor = cat.placementKind === 'wallOpening' || cat.placementKind === 'wallMounted'
          ? findExpansionWallAnchor(item.x, item.y, cat.placementKind, secretVis) : null;
        handle.group.position.set(anchor?.x ?? baseX + slideOffsetX, tileElevY + surfaceY + (cat.placementKind === 'ceiling' ? 1.78 : cat.placementKind === 'wallMounted' ? 0.55 : 0), anchor?.z ?? item.y + d / 2);
        handle.group.rotation.y = anchor?.rotation ?? directionToYaw(item.rotation);
        handle.hitBox.userData = { kind: 'furniture', furnitureId: item.id };
        furnitureRoot.add(handle.group);
        furnitureMeshes.set(item.id, { item, handle, baseX });
        furnitureHitBoxes.push(handle.hitBox);
      }
      if (sceneHandlesRef.current) {
        sceneHandlesRef.current.furnitureHitBoxes = furnitureHitBoxes;
      }
      refreshRaycastCaches();
      rebuildWallOpenings();
      rebuildSurfaces();
    };

    const rebuildPlayer = () => {
      if (playerRig) {
        avatarRoot.remove(playerRig.group);
        disposeGroupChildren(playerRig.group);
      }
      playerRig = createAvatarRig(propsRef.current.playerConfig, { isMainAvatar: true });
      playerRig.hitBox.userData = { kind: 'player' };
      avatarRoot.add(playerRig.group);
      if (sceneHandlesRef.current) {
        sceneHandlesRef.current.playerRig = playerRig;
      }
      refreshRaycastCaches();
    };

    const rebuildNpcs = () => {
      npcRigs.forEach((rig) => {
        avatarRoot.remove(rig.group);
        disposeGroupChildren(rig.group);
      });
      npcRigs.clear();

      if (!propsRef.current.npcsEnabled) {
        npcsRef.current = [];
        refreshRaycastCaches();
        propsRef.current.onNpcsSnapshot([]);
        return;
      }

      const mode = propsRef.current.mode;
      const activeDefs = NPC_CAST.filter((d) => d.activeModes.includes(mode));
      // Verified walkable spawn points across all expanded v4 wings (including Level 1 lofts!)
      const spawnPoints: Record<string, [number, number]> = {
        npc_marcio: [22, 17],   // Sala de Convivência
        npc_clara: [17, 2],     // Laboratório ORIGO
        npc_henrique: [4, 18],  // Biblioteca & Estudos
        npc_sofia: [4, 4],      // Escritório Loft (Elev 1)
        npc_tomas: [23, 10],    // Hall Central · Café Bay
        npc_leo: [13, 17],      // Platô de Planejamento (Elev 1)
      };

      const nextNpcs: NpcRuntimeState[] = [];
      const now = performance.now();

      for (const def of activeDefs) {
        const prev = npcsRef.current.find((n) => n.def.id === def.id);
        const sp = spawnPoints[def.id] || [DEFAULT_PLAYER_SPAWN.x, DEFAULT_PLAYER_SPAWN.z];
        const prevValid = prev && isTileInCampus(prev.x, prev.y, false);
        const nx = prevValid ? prev.x : sp[0];
        const nz = prevValid ? prev.y : sp[1];
        const initDir = prevValid ? prev.dir : 0;
        const state: NpcRuntimeState = {
          def,
          x: nx,
          y: nz,
          renderX: prevValid ? prev.renderX : nx,
          renderY: prevValid ? prev.renderY : nz,
          dir: initDir,
          facingAngle: prevValid ? prev.facingAngle : directionToYaw(initDir),
          path: prevValid ? prev.path : [],
          walkFrame: 0,
          sittingOnId: prevValid ? prev.sittingOnId : null,
          emote: null,
          emoteUntil: 0,
          nextDecisionAt: now + 18000 + Math.random() * 16000,
          nextTalkAt: now + 30000 + Math.random() * 30000,
        };
        nextNpcs.push(state);
        const rig = createAvatarRig(def.avatar, { isMainAvatar: false });
        rig.hitBox.userData = { kind: 'npc', npcId: def.id };
        const initY = getWorldElevation(state.renderX, state.renderY, false);
        rig.group.position.set(state.renderX + 0.5, initY, state.renderY + 0.5);
        rig.group.rotation.y = state.facingAngle;
        avatarRoot.add(rig.group);
        npcRigs.set(def.id, rig);
      }

      npcsRef.current = nextNpcs;
      refreshRaycastCaches();
      propsRef.current.onNpcsSnapshot(
        nextNpcs.map((n) => ({
          id: n.def.id,
          name: n.def.name,
          x: n.x,
          z: n.y,
          accentColor: n.def.accentColor,
        }))
      );
    };

    const rebuildGhost = () => {
      disposeGroupChildren(ghostRoot);
      ghostRing = null;
      const cid = propsRef.current.placingCatalogId;
      if (!cid || !propsRef.current.builderMode) {
        ghostRoot.visible = false;
        return;
      }
      const handle = createFurnitureMesh(cid, true, propsRef.current.placingColorVariant);
      handle.group.remove(handle.hitBox);
      handle.group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = o as THREE.Mesh;
          m.castShadow = false;
          if (!Array.isArray(m.material)) {
            const cloned = m.material.clone();
            cloned.transparent = true;
            cloned.opacity = 0.65;
            m.material = cloned;
          }
        }
      });
      ghostRoot.add(handle.group);

      const cat = CATALOG_MAP[cid];
      const { w, d } = cat
        ? getFurnitureFootprint(cat, propsRef.current.placingRotation)
        : { w: 1, d: 1 };
      const ring = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.96, d * 0.96),
        new THREE.MeshBasicMaterial({
          color: '#6B8074',
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      ghostRoot.add(ring);
      ghostRing = ring;
      handle.group.rotation.y = directionToYaw(propsRef.current.placingRotation);
      if (sceneHandlesRef.current) sceneHandlesRef.current.ghostRing = ring;
    };

    sceneHandlesRef.current = {
      scene,
      furnitureRoot,
      furnitureMeshes,
      furnitureHitBoxes,
      avatarRoot,
      playerRig,
      npcRigs,
      ghostRoot,
      ghostRing,
      selectionRing,
      hoverTileMesh,
      gridHelper,
      secretGridHelper,
      secretFloorGroup,
      walls,
      rebuildFurniture,
      rebuildSurfaces,
      rebuildPlayer,
      rebuildNpcs,
      rebuildGhost,
    };

    rebuildFurniture();
    rebuildPlayer();
    rebuildNpcs();
    rebuildGhost();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // ==================== INPUT HANDLING (Zero-Reflow, rAF-Coalesced Raycasting, Pan, Zoom) ====================
    const raycaster = new THREE.Raycaster();
    let pointerDown = false;
    let isDraggingPan = false;
    let downX = 0;
    let downY = 0;
    let lastPanX = 0;
    let lastPanY = 0;

    // Coalesced pointer state — pointermove NEVER raycasts or triggers React re-renders!
    let pointerClientX = 0;
    let pointerClientY = 0;
    let pointerOnCanvas = false;
    let pointerDirty = false;
    let lastCursor = 'default';
    let lastTooltipVisible = false;
    let lastTooltipLabel = '';
    let lastTooltipSub = '';

    // Cached canvas rect updated ONLY on mount & resize (zero layout thrashing during pointermove!)
    let canvasRect = renderer.domElement.getBoundingClientRect();
    let viewportW = Math.max(1, container.clientWidth);
    let viewportH = Math.max(1, container.clientHeight);

    const setCanvasCursor = (next: string) => {
      if (lastCursor !== next) {
        lastCursor = next;
        renderer.domElement.style.cursor = next;
      }
    };

    const setTooltipDirect = (
      visible: boolean,
      label = '',
      sub = '',
      x = 0,
      y = 0
    ) => {
      const el = hoverTooltipRef.current;
      if (!el) return;
      if (!visible) {
        if (lastTooltipVisible) {
          el.style.opacity = '0';
          lastTooltipVisible = false;
        }
        return;
      }
      el.style.transform = `translate3d(${x}px, ${y - 14}px, 0) translate(-50%, -100%)`;
      if (!lastTooltipVisible) {
        el.style.opacity = '1';
        lastTooltipVisible = true;
      }
      if (label !== lastTooltipLabel && hoverLabelRef.current) {
        hoverLabelRef.current.textContent = label;
        lastTooltipLabel = label;
      }
      if (sub !== lastTooltipSub && hoverSubRef.current) {
        hoverSubRef.current.textContent = sub ? `· ${sub}` : '';
        hoverSubRef.current.style.display = sub ? 'inline' : 'none';
        lastTooltipSub = sub;
      }
    };

    const setMouseNDCFromClient = (clientX: number, clientY: number) => {
      const w = Math.max(1, canvasRect.width);
      const h = Math.max(1, canvasRect.height);
      _rayMouse.x = ((clientX - canvasRect.left) / w) * 2 - 1;
      _rayMouse.y = -((clientY - canvasRect.top) / h) * 2 + 1;
    };

    // Pinpoint multi-level floor tile picker using pre-partitioned plane arrays (zero allocations!)
    const pickGroundTile = (): { x: number; z: number } | null => {
      raycaster.setFromCamera(_rayMouse, camera);
      const secretPass = isSecretPassable(propsRef.current.secretPhase);
      const activePlanes = secretPass ? floorPickMeshes : baseFloorPickMeshes;
      const hits = raycaster.intersectObjects(activePlanes, false);
      for (const hit of hits) {
        const tx = Math.floor(hit.point.x);
        const tz = Math.floor(hit.point.z);
        if (isTileInCampus(tx, tz, secretPass)) {
          return { x: tx, z: tz };
        }
      }
      return null;
    };

    // Runs at most ONCE per animation frame inside tick() only when pointer actually moved
    const processHoverFrame = () => {
      if (!pointerDirty) return;
      pointerDirty = false;

      if (
        pointerDown ||
        !pointerOnCanvas ||
        propsRef.current.interactionLocked
      ) {
        hoverTileMesh.visible = false;
        ghostRoot.visible = false;
        setTooltipDirect(false);
        return;
      }

      setMouseNDCFromClient(pointerClientX, pointerClientY);
      const cur = propsRef.current;

      // 1. Builder Placement Mode: only pick floor tile and update placement ghost
      if (cur.builderMode && cur.placingCatalogId) {
        const tile = pickGroundTile();
        hoveredTileRef.current = tile;
        const cat = CATALOG_MAP[cur.placingCatalogId];
        if (cat && tile) {
          const secretPass = isSecretPassable(cur.secretPhase);
          const { w, d } = getFurnitureFootprint(cat, cur.placingRotation);
          const valid = canPlaceFurnitureAt(
            cat.id,
            tile.x,
            tile.z,
            cur.placingRotation,
            cur.furniture,
            secretPass
          );
          const tileElevY =
            getTileElevation(tile.x, tile.z, secretPass) * ELEVATION_STEP;
          const surfaceY = cat.tabletop
            ? getSurfaceHeightAt(tile.x, tile.z, cur.furniture)
            : 0;
          ghostRoot.visible = true;
          const wallAnchor = cat.placementKind === 'wallOpening' || cat.placementKind === 'wallMounted'
            ? findExpansionWallAnchor(tile.x, tile.z, cat.placementKind, secretPass) : null;
          ghostRoot.position.set(wallAnchor?.x ?? tile.x + w / 2, tileElevY + surfaceY + (cat.placementKind === 'ceiling' ? 1.78 : cat.placementKind === 'wallMounted' ? 0.55 : 0), wallAnchor?.z ?? tile.z + d / 2);
          if (ghostRoot.children[0]) ghostRoot.children[0].rotation.y = wallAnchor?.rotation ?? directionToYaw(cur.placingRotation);
          if (ghostRing) {
            (ghostRing.material as THREE.MeshBasicMaterial).color.set(
              valid ? '#6B8074' : '#C95B50'
            );
          }
          setCanvasCursor(valid ? 'copy' : 'not-allowed');
          hoverTileMesh.visible = false;
          setTooltipDirect(false);
          return;
        }
        ghostRoot.visible = false;
        hoverTileMesh.visible = false;
        setTooltipDirect(false);
        setCanvasCursor('default');
        return;
      }

      ghostRoot.visible = false;

      // 2. Check cached interactive entity hitboxes FIRST (avoids floor raycast on entity hover!)
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(entityHitTargets, false);

      if (hits.length > 0) {
        const ud = hits[0].object.userData;
        if (ud.kind === 'furniture') {
          const entry = furnitureMeshes.get(ud.furnitureId);
          const cat = entry ? CATALOG_MAP[entry.item.catalogId] : null;
          if (cat && !cat.isRug) {
            setCanvasCursor('pointer');
            setTooltipDirect(
              true,
              cat.name,
              cur.builderMode
                ? 'Clique para editar'
                : cat.sittable
                  ? 'Sentar'
                  : 'Interagir',
              pointerClientX,
              pointerClientY
            );
            hoverTileMesh.visible = false;
            return;
          }
        } else if (ud.kind === 'npc') {
          const npc = npcsRef.current.find((n) => n.def.id === ud.npcId);
          if (npc) {
            setCanvasCursor('pointer');
            setTooltipDirect(true, npc.def.name, npc.def.role, pointerClientX, pointerClientY);
            hoverTileMesh.visible = false;
            return;
          }
        } else if (ud.kind === 'player') {
          setCanvasCursor('pointer');
          setTooltipDirect(true, cur.playerName, 'Seu avatar', pointerClientX, pointerClientY);
          hoverTileMesh.visible = false;
          return;
        }
      }

      setTooltipDirect(false);

      // 3. Floor tile walkability highlight (O(1) lookup via blockedTilesCache!)
      const tile = pickGroundTile();
      hoveredTileRef.current = tile;
      const hoverSecretPass = isSecretPassable(cur.secretPhase);
      if (tile && isTileWalkableFast(tile.x, tile.z, hoverSecretPass)) {
        const hoverElevY = getWorldElevation(tile.x, tile.z, hoverSecretPass);
        hoverTileMesh.visible = true;
        hoverTileMesh.position.set(tile.x + 0.5, hoverElevY + 0.025, tile.z + 0.5);
        setCanvasCursor('pointer');
      } else {
        hoverTileMesh.visible = false;
        setCanvasCursor('default');
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (propsRef.current.interactionLocked || e.target !== renderer.domElement) {
        return;
      }
      if (e.button === 2 || e.button === 1) {
        pointerDown = true;
        isDraggingPan = true;
      } else if (e.button === 0) {
        pointerDown = true;
        isDraggingPan = false;
      }
      downX = e.clientX;
      downY = e.clientY;
      lastPanX = e.clientX;
      lastPanY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (pointerDown) {
        if (propsRef.current.interactionLocked) {
          pointerDown = false;
          isDraggingPan = false;
          setCanvasCursor('default');
          return;
        }
        const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (dist > 6) {
          isDraggingPan = true;
          setTooltipDirect(false);
          hoverTileMesh.visible = false;
        }
        if (isDraggingPan) {
          const dx = e.clientX - lastPanX;
          const dy = e.clientY - lastPanY;
          lastPanX = e.clientX;
          lastPanY = e.clientY;

          const cs = camStateRef.current;
          cs.followActive = false;
          const panScale = cs.frustumSize / (Math.max(300, viewportH) * cs.zoom);
          const a = cs.angle;
          const rightX = Math.cos(a);
          const rightZ = -Math.sin(a);
          const fwdX = -Math.sin(a);
          const fwdZ = -Math.cos(a);
          cs.targetX = THREE.MathUtils.clamp(
            cs.targetX - (dx * rightX - dy * fwdX * 1.35) * panScale,
            -2,
            CAMPUS_WIDTH + 2
          );
          cs.targetZ = THREE.MathUtils.clamp(
            cs.targetZ - (dx * rightZ - dy * fwdZ * 1.35) * panScale,
            -2,
            CAMPUS_BASE_DEPTH + 4
          );
          setCanvasCursor('grabbing');
          return;
        }
      }

      // Ultra-lightweight capture only — actual raycast coalesced into rAF!
      pointerClientX = e.clientX;
      pointerClientY = e.clientY;
      pointerOnCanvas =
        !propsRef.current.interactionLocked && e.target === renderer.domElement;
      pointerDirty = true;

      // Move active tooltip immediately at 120Hz+ with zero raycast/React overhead
      if (lastTooltipVisible && pointerOnCanvas && hoverTooltipRef.current) {
        hoverTooltipRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY - 14}px, 0) translate(-50%, -100%)`;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasCanvasDown = pointerDown;
      const wasPan = isDraggingPan;
      pointerDown = false;
      isDraggingPan = false;
      setCanvasCursor('default');
      if (
        !wasCanvasDown ||
        wasPan ||
        e.button !== 0 ||
        propsRef.current.interactionLocked ||
        e.target !== renderer.domElement
      ) {
        return;
      }

      setMouseNDCFromClient(e.clientX, e.clientY);
      const tile = pickGroundTile();
      const clickSecretPass = isSecretPassable(propsRef.current.secretPhase);

      if (propsRef.current.builderMode && propsRef.current.placingCatalogId) {
        if (!tile) return;
        const ok = canPlaceFurnitureAt(
          propsRef.current.placingCatalogId,
          tile.x,
          tile.z,
          propsRef.current.placingRotation,
          propsRef.current.furniture,
          clickSecretPass
        );
        if (ok) {
          propsRef.current.onPlaceFurniture(tile.x, tile.z);
        } else {
          soundEngine.playRemove();
        }
        return;
      }

      // Raycast cached entity targets (avatars + furniture, zero allocation!)
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(clickHitTargets, false);

      if (hits.length > 0) {
        const ud = hits[0].object.userData;

        if (ud.kind === 'player') {
          propsRef.current.onSelectEntity({ kind: 'player' });
          soundEngine.playClick();
          return;
        }

        if (ud.kind === 'npc') {
          propsRef.current.onSelectEntity({ kind: 'npc', npcId: ud.npcId });
          soundEngine.playClick();
          return;
        }

        if (ud.kind === 'furniture') {
          const entry = furnitureMeshes.get(ud.furnitureId);
          if (entry) {
            const cat = CATALOG_MAP[entry.item.catalogId];
            if (propsRef.current.builderMode) {
              propsRef.current.onSelectEntity({
                kind: 'furniture',
                furnitureId: entry.item.id,
              });
              soundEngine.playClick();
              return;
            }

            if (cat && !cat.isRug) {
              const p = playerRef.current;
              const { w: fw, d: fd } = getFurnitureFootprint(cat, entry.item.rotation);
              const fcx = entry.item.x + (fw - 1) / 2;
              const fcz = entry.item.y + (fd - 1) / 2;
              const preferredTile = cat.sittable
                ? {
                    x: Math.min(
                      entry.item.x + fw - 1,
                      Math.max(entry.item.x, Math.floor(hits[0].point.x))
                    ),
                    y: Math.min(
                      entry.item.y + fd - 1,
                      Math.max(entry.item.y, Math.floor(hits[0].point.z))
                    ),
                  }
                : undefined;
              const approach = findApproachTileForFurniture(
                entry.item,
                p.x,
                p.y,
                propsRef.current.furniture,
                clickSecretPass,
                preferredTile
              );
              if (approach) {
                const path = findCampusPath(
                  p.x,
                  p.y,
                  approach.x,
                  approach.y,
                  propsRef.current.furniture,
                  clickSecretPass
                );
                if (path.length === 0) {
                  if (cat.sittable) {
                    const seatUnderPlayer = getSeatAtTile(
                      p.x,
                      p.y,
                      propsRef.current.furniture
                    );
                    if (seatUnderPlayer && seatUnderPlayer.id === entry.item.id) {
                      p.sittingOnId = entry.item.id;
                      p.dir = entry.item.rotation;
                      p.facingAngle = directionToYaw(entry.item.rotation);
                      soundEngine.playClick();
                    }
                  } else {
                    p.facingAngle = vectorToFacing8Angle(fcx - p.renderX, fcz - p.renderY);
                    propsRef.current.onInteractFurniture(entry.item);
                  }
                } else {
                  p.path = path;
                  p.sittingOnId = null;
                  p.pendingInteraction = !cat.sittable
                    ? {
                        furnitureId: entry.item.id,
                        catalogId: entry.item.catalogId,
                        targetRoom: entry.item.targetRoom,
                      }
                    : null;
                  soundEngine.playClick();
                }
                return;
              } else if (!cat.sittable) {
                p.facingAngle = vectorToFacing8Angle(fcx - p.renderX, fcz - p.renderY);
                propsRef.current.onInteractFurniture(entry.item);
                return;
              }
            }
          }
        }
      }

      // Click walkable floor tile -> A* path across rooms & stairs!
      if (tile) {
        if (propsRef.current.builderMode) {
          propsRef.current.onSelectEntity(null);
          return;
        }
        const p = playerRef.current;
        const path = findCampusPath(
          p.x,
          p.y,
          tile.x,
          tile.z,
          propsRef.current.furniture,
          clickSecretPass
        );
        if (path.length > 0) {
          p.path = path;
          p.sittingOnId = null;
          p.pendingInteraction = null;
          propsRef.current.onSelectEntity(null);
          soundEngine.playClick();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (propsRef.current.interactionLocked) return;
      e.preventDefault();
      const cs = camStateRef.current;
      cs.targetZoom = THREE.MathUtils.clamp(
        cs.targetZoom - Math.sign(e.deltaY) * 0.12,
        0.62,
        2.25
      );
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onKeyDown = (e: KeyboardEvent) => {
      if (propsRef.current.interactionLocked) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (propsRef.current.placingCatalogId) {
          propsRef.current.onCancelPlacing();
        } else {
          propsRef.current.onSelectEntity(null);
        }
        return;
      }

      if ((e.key === 'r' || e.key === 'R') && propsRef.current.placingCatalogId) {
        propsRef.current.onRotatePlacing();
        return;
      }

      if (e.key === 'q' || e.key === 'Q') {
        camStateRef.current.quarter = (camStateRef.current.quarter + 3) % 4;
        camStateRef.current.targetAngle -= Math.PI / 2;
        soundEngine.playRotate();
        return;
      }
      if (e.key === 'e' || e.key === 'E') {
        camStateRef.current.quarter = (camStateRef.current.quarter + 1) % 4;
        camStateRef.current.targetAngle += Math.PI / 2;
        soundEngine.playRotate();
        return;
      }

      let sx = 0;
      let sz = 0;
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') sz = -1;
      else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') sz = 1;
      else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') sx = -1;
      else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') sx = 1;

      if (sx !== 0 || sz !== 0) {
        e.preventDefault();
        const q = camStateRef.current.quarter;
        const rotMap: Array<[number, number]> = [
          [sx, sz],
          [sz, -sx],
          [-sx, -sz],
          [-sz, sx],
        ];
        const [dx, dz] = rotMap[q];
        const p = playerRef.current;
        const nx = Math.round(p.x) + dx;
        const nz = Math.round(p.y) + dz;
        const keySecretPass = isSecretPassable(propsRef.current.secretPhase);
        if (
          !isBlockedByWall(
            Math.round(p.x),
            Math.round(p.y),
            nx,
            nz,
            keySecretPass,
            propsRef.current.furniture
          ) &&
          isTileWalkable(nx, nz, propsRef.current.furniture, keySecretPass)
        ) {
          p.path = [{ x: nx, y: nz }];
          p.sittingOnId = null;
          p.pendingInteraction = null;
          camStateRef.current.followActive = propsRef.current.settings.followAvatar;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);

    const onResize = () => {
      if (!container) return;
      viewportW = Math.max(1, container.clientWidth);
      viewportH = Math.max(1, container.clientHeight);
      const a = viewportW / viewportH;
      const f = camStateRef.current.frustumSize;
      camera.left = (-f * a) / 2;
      camera.right = (f * a) / 2;
      camera.top = f / 2;
      camera.bottom = -f / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(viewportW, viewportH);
      canvasRect = renderer.domElement.getBoundingClientRect();
    };
    window.addEventListener('resize', onResize);

    // ==================== RENDER & SIMULATION LOOP ====================
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let lastZoneReported: ZoneId = 'forum';
    let lastUiProjectTime = 0;
    let lastStepSound = 0;
    let hadBubbles = false;
    let hadZoneLabels = false;
    let lastAnchorX = Number.NaN;
    let lastAnchorY = Number.NaN;
    let hadAnchor = false;
    let lastCameraZoom = camera.zoom;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepAgent(
      agent: {
        x: number;
        y: number;
        renderX: number;
        renderY: number;
        dir: Direction;
        facingAngle: number;
        path: Array<{ x: number; y: number }>;
        walkFrame: number;
        sittingOnId: string | null;
      },
      dt: number,
      speed: number,
      isPlayer: boolean
    ): boolean {
      if (agent.path.length === 0) return false;
      const next = agent.path[0];
      const dx = next.x - agent.renderX;
      const dz = next.y - agent.renderY;
      const dist = Math.hypot(dx, dz);
      const step = speed * dt;
      agent.dir = deltaToDirection(dx, dz);
      agent.facingAngle = vectorToFacing8Angle(dx, dz);
      agent.walkFrame += dt * 11;

      if (isPlayer && performance.now() - lastStepSound > 240) {
        lastStepSound = performance.now();
        soundEngine.playStep();
      }

      if (dist <= step) {
        agent.renderX = next.x;
        agent.renderY = next.y;
        agent.x = next.x;
        agent.y = next.y;
        agent.path.shift();
        if (isPlayer) {
          propsRef.current.onPlayerTileChange({ x: agent.x, z: agent.y });
        }
        if (agent.path.length === 0) {
          const seat = getSeatAtTile(agent.x, agent.y, propsRef.current.furniture);
          if (seat) {
            agent.sittingOnId = seat.id;
            agent.dir = seat.rotation;
            agent.facingAngle = directionToYaw(seat.rotation);
          }
          if (isPlayer) {
            const pr = playerRef.current;
            if (pr.pendingInteraction) {
              const target = propsRef.current.furniture.find(
                (f) => f.id === pr.pendingInteraction!.furnitureId
              );
              pr.pendingInteraction = null;
              if (target) {
                const tCat = CATALOG_MAP[target.catalogId];
                if (tCat) {
                  const { w: tw, d: td } = getFurnitureFootprint(tCat, target.rotation);
                  pr.facingAngle = vectorToFacing8Angle(
                    target.x + (tw - 1) / 2 - pr.renderX,
                    target.y + (td - 1) / 2 - pr.renderY
                  );
                }
                propsRef.current.onInteractFurniture(target);
              }
            }
          }
        }
      } else {
        agent.renderX += (dx / dist) * step;
        agent.renderY += (dz / dist) * step;
      }
      return true;
    }

    const dispatchSecretPhase = (nextPhase: SecretRoomPhase) => {
      if (lastDispatchedPhaseRef.current === nextPhase) return;
      lastDispatchedPhaseRef.current = nextPhase;
      propsRef.current.onSecretPhaseChange(nextPhase);
    };

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const now = performance.now();
      const curProps = propsRef.current;
      const cs = camStateRef.current;

      const secretWorldVis = isSecretWorldVisible(curProps.secretPhase);
      const secretPass = isSecretPassable(curProps.secretPhase);
      const secretMenuVis = isSecretMenuVisible(curProps.secretPhase);

      // 1. Secret wing visibility & mechanical sliding bookshelf animation
      secretFloorGroup.visible = secretWorldVis;

      const targetSlide =
        curProps.secretPhase === 'unlocking' ||
        curProps.secretPhase === 'passage_open' ||
        curProps.secretPhase === 'inside' ||
        curProps.secretPhase === 'exiting'
          ? 2.15
          : 0;
      const slideSpeed = curProps.settings.reducedMotion ? 20 : 2.1;
      if (Math.abs(targetSlide - secretSlideRef.current) > 0.002) {
        const sDir = Math.sign(targetSlide - secretSlideRef.current);
        const nextS = secretSlideRef.current + sDir * slideSpeed * dt;
        if ((sDir > 0 && nextS >= targetSlide) || (sDir < 0 && nextS <= targetSlide)) {
          secretSlideRef.current = targetSlide;
        } else {
          secretSlideRef.current = nextS;
        }
      }

      // Live-update secret bookshelf horizontal slide position
      furnitureMeshes.forEach((entry) => {
        if (entry.item.catalogId === 'secret_bookshelf') {
          entry.handle.group.position.x = entry.baseX + secretSlideRef.current;
        }
      });

      if (curProps.secretPhase === 'unlocking' && secretSlideRef.current >= 2.13) {
        secretSlideRef.current = 2.15;
        dispatchSecretPhase('passage_open');
      } else if (curProps.secretPhase === 'relocking' && secretSlideRef.current <= 0.02) {
        secretSlideRef.current = 0;
        dispatchSecretPhase('locked');
      }

      // 2. Sculpted Grid visibility
      const gMode = curProps.settings.gridVisibility;
      const showGrid = gMode === 'always' || (gMode === 'builder' && curProps.builderMode);
      gridHelper.visible = showGrid;
      secretGridHelper.visible = showGrid && secretWorldVis;

      // 3. Shadow toggle sync
      const wantShadows = !isSoftwareGl && curProps.settings.shadowsEnabled;
      if (renderer.shadowMap.enabled !== wantShadows) {
        renderer.shadowMap.enabled = wantShadows;
        sunLight.castShadow = wantShadows;
      }

      // 4. Live-swap Habbo Window sky between sunny day & starry night!
      const isNightNow = curProps.mode === 'noturno';
      if (isNightNow !== lastWindowNightState) {
        lastWindowNightState = isNightNow;
        const nextWinTex = getHabboWindowTexture(isNightNow);
        for (const wm of windowMaterials) {
          wm.map = nextWinTex;
          wm.emissive.set(isNightNow ? '#1D293B' : '#FFF8E2');
          wm.emissiveIntensity = isNightNow ? 0.35 : 0.22;
          wm.needsUpdate = true;
        }
      }

      // 5. Smooth Lighting & Void Backdrop interpolation
      const preset = MODE_LIGHTING[curProps.mode];
      const lightMult = curProps.lightsOn ? 1.0 : 0.48;
      const dampK = curProps.settings.reducedMotion ? 20 : 4.5;

      _targetSky.set(preset.bg);
      (scene.background as THREE.Color).lerp(_targetSky, 1 - Math.exp(-dampK * dt));

      _targetSun.set(preset.sunColor);
      sunLight.color.lerp(_targetSun, 1 - Math.exp(-dampK * dt));
      sunLight.intensity = THREE.MathUtils.damp(
        sunLight.intensity,
        preset.sunIntensity * (curProps.lightsOn ? 1 : 0.72),
        dampK,
        dt
      );

      _targetHemiSky.set(preset.hemiSky);
      _targetHemiGnd.set(preset.hemiGnd);
      hemiLight.color.lerp(_targetHemiSky, 1 - Math.exp(-dampK * dt));
      hemiLight.groundColor.lerp(_targetHemiGnd, 1 - Math.exp(-dampK * dt));
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        preset.hemiIntensity * lightMult,
        dampK,
        dt
      );

      for (const pl of interiorLamps) {
        pl.intensity = THREE.MathUtils.damp(
          pl.intensity,
          curProps.lightsOn ? preset.lampIntensity : 0.12,
          dampK,
          dt
        );
      }

      // Helper to validate active seat under an avatar and compute cushion-centered world offset
      const resolveSeatedPose = (
        agent: { x: number; y: number; dir: Direction; facingAngle: number; sittingOnId: string | null },
        isWalkingNow: boolean
      ) => {
        if (isWalkingNow || !agent.sittingOnId) {
          return { isSitting: false, seatHeight: 0, seatForward: 0, offsetX: 0, offsetZ: 0 };
        }
        const seatItem = getSeatAtTile(agent.x, agent.y, curProps.furniture);
        if (!seatItem) {
          agent.sittingOnId = null;
          return { isSitting: false, seatHeight: 0, seatForward: 0, offsetX: 0, offsetZ: 0 };
        }
        if (seatItem.id !== agent.sittingOnId) {
          agent.sittingOnId = seatItem.id;
        }
        // Keep seated facing locked to the furniture's orientation (even if rotated in Builder Mode)
        agent.dir = seatItem.rotation;
        agent.facingAngle = directionToYaw(seatItem.rotation);

        const sCat = CATALOG_MAP[seatItem.catalogId];
        const seatHeight = sCat?.seatHeight ?? 0.46;
        const seatForward = sCat?.seatForward ?? 0.06;
        let offsetX = 0;
        let offsetZ = 0;
        const inset = sCat?.seatInset ?? 0;
        if (sCat && inset > 0) {
          const { w: sw, d: sd } = getFurnitureFootprint(sCat, seatItem.rotation);
          if (sw > 1) {
            const dx = seatItem.x + sw / 2 - (agent.x + 0.5);
            if (Math.abs(dx) > 0.1) offsetX = Math.sign(dx) * inset;
          }
          if (sd > 1) {
            const dz = seatItem.y + sd / 2 - (agent.y + 0.5);
            if (Math.abs(dz) > 0.1) offsetZ = Math.sign(dz) * inset;
          }
        }
        return { isSitting: true, seatHeight, seatForward, offsetX, offsetZ };
      };

      // 6. Update Player Movement, Continuous Stair Elevation, 8-Dir Rotation & Pose
      const p = playerRef.current;
      const playerWalking = stepAgent(p, dt, 4.4, true);
      const playerElevY = getWorldElevation(p.renderX, p.renderY, secretWorldVis);
      if (playerRig) {
        const seatPose = resolveSeatedPose(p, playerWalking);
        playerRig.group.position.set(
          p.renderX + 0.5 + seatPose.offsetX,
          playerElevY,
          p.renderY + 0.5 + seatPose.offsetZ
        );
        playerRig.group.rotation.y = dampAngle(
          playerRig.group.rotation.y,
          p.facingAngle,
          curProps.settings.reducedMotion ? 30 : 15,
          dt
        );
        updateAvatarPose(
          playerRig,
          playerWalking,
          p.walkFrame,
          seatPose.isSitting,
          seatPose.seatHeight,
          elapsed,
          Boolean(p.emote && now < p.emoteUntil),
          curProps.activeActivityPose ?? 'idle',
          seatPose.seatForward,
          coffeeStartRef.current ? (now - coffeeStartRef.current) / 14000 : -1
        );
      }

      // Reversible Secret Room Entry / Exit Detection (uses SECRET_MIN_Z dynamically)
      if (
        curProps.secretPhase === 'passage_open' &&
        p.y >= SECRET_MIN_Z &&
        p.renderY >= SECRET_MIN_Z - 0.35
      ) {
        dispatchSecretPhase('inside');
      } else if (
        curProps.secretPhase === 'inside' &&
        p.y <= SECRET_MIN_Z - 1 &&
        p.renderY <= SECRET_MIN_Z - 0.55
      ) {
        dispatchSecretPhase('exiting');
      } else if (curProps.secretPhase === 'exiting') {
        if (p.y >= SECRET_MIN_Z && p.renderY >= SECRET_MIN_Z - 0.35) {
          dispatchSecretPhase('inside');
        } else {
          // Check whether player is clear of the closed secret_bookshelf footprint
          const secretShelf = curProps.furniture.find(
            (f) => f.catalogId === 'secret_bookshelf'
          );
          let standingOnShelf = false;
          if (secretShelf) {
            const sCat = CATALOG_MAP[secretShelf.catalogId];
            if (sCat) {
              const { w: sw, d: sd } = getFurnitureFootprint(sCat, secretShelf.rotation);
              standingOnShelf =
                p.x >= secretShelf.x &&
                p.x < secretShelf.x + sw &&
                p.y >= secretShelf.y &&
                p.y < secretShelf.y + sd;
            }
          }
          const finalDestZ =
            p.path.length > 0 ? p.path[p.path.length - 1].y : p.y;
          if (standingOnShelf && p.path.length === 0) {
            // Gently step 1 tile into Biblioteca so the bookcase closes cleanly behind Matheus
            if (isTileWalkable(p.x, p.y - 1, curProps.furniture, false)) {
              p.path = [{ x: p.x, y: p.y - 1 }];
            }
          } else if (
            !standingOnShelf &&
            p.renderY <= SECRET_MIN_Z - 0.75 &&
            finalDestZ <= SECRET_MIN_Z - 1
          ) {
            soundEngine.playSwitch();
            dispatchSecretPhase('relocking');
          }
        }
      }

      const currZone = getZoneAtTile(p.renderX, p.renderY);
      if (currZone !== lastZoneReported) {
        lastZoneReported = currZone;
        curProps.onActiveZoneChange(currZone);
      }

      // 7. Update NPCs Autonomous Life across multi-level sculpted wings (never entering Secret Room)
      if (curProps.npcsEnabled) {
        for (const npc of npcsRef.current) {
          const walking = stepAgent(npc, dt, 2.5, false);
          const rig = npcRigs.get(npc.def.id);
          const npcElevY = getWorldElevation(npc.renderX, npc.renderY, false);
          if (rig) {
            const npcSeatPose = resolveSeatedPose(npc, walking);
            rig.group.position.set(
              npc.renderX + 0.5 + npcSeatPose.offsetX,
              npcElevY,
              npc.renderY + 0.5 + npcSeatPose.offsetZ
            );
            rig.group.rotation.y = dampAngle(
              rig.group.rotation.y,
              npc.facingAngle,
              curProps.settings.reducedMotion ? 30 : 12,
              dt
            );
            updateAvatarPose(
              rig,
              walking,
              npc.walkFrame,
              npcSeatPose.isSitting,
              npcSeatPose.seatHeight,
              elapsed,
              Boolean(npc.emote && now < npc.emoteUntil),
              'idle',
              npcSeatPose.seatForward
            );
          }

          if (!walking && now > npc.nextDecisionAt) {
            npc.nextDecisionAt = now + 24000 + Math.random() * 26000;
            const validZones = npc.def.homeRooms.filter(
              (r) => r in ZONES && r !== 'secret'
            ) as ZoneId[];
            const targetZoneId =
              validZones[Math.floor(Math.random() * validZones.length)] || 'forum';
            const b = ZONES[targetZoneId].bounds;
            const tx = b.x0 + Math.floor(Math.random() * (b.x1 - b.x0 + 1));
            const tz = b.z0 + Math.floor(Math.random() * (b.z1 - b.z0 + 1));
            if (isTileWalkable(tx, tz, curProps.furniture, false)) {
              const path = findCampusPath(
                npc.x,
                npc.y,
                tx,
                tz,
                curProps.furniture,
                false
              );
              if (path.length > 0 && path.length <= 24) {
                npc.path = path;
                npc.sittingOnId = null;
              }
            }
          }

          if (now > npc.nextTalkAt) {
            npc.nextTalkAt = now + 50000 + Math.random() * 45000;
            if (now - lastNpcSpeechRef.current > 20000 && !bubblesRef.current.some(b => !b.isUser && now - b.createdAt < 7000) && Math.hypot(npc.renderX - p.renderX, npc.renderY - p.renderY) < 9) {
              const z = getZoneAtTile(npc.x, npc.y);
              const lines = npc.def.linesByRoom[z as RoomId] || npc.def.replies;
              if (lines && lines.length > 0) {
                const line = lines[Math.floor(Math.random() * lines.length)];
                pushBubble(
                  npc.def.name,
                  line,
                  false,
                  npc.renderX,
                  npc.renderY,
                  npc.def.accentColor,
                  npc.def.role
                );
                lastNpcSpeechRef.current = now;
              }
            }
          }
        }
      }

      // 8. Live 3D Furniture Animations
      if (!curProps.settings.reducedMotion) {
        furnitureMeshes.forEach(({ handle }) => {
          handle.animate?.(elapsed, curProps.lightsOn);
        });
      }

      // 9. True Classic Habbo 30° Dimetric Orthographic Camera
      if (cs.followActive) {
        cs.targetX = p.renderX + 0.5;
        cs.targetZ = p.renderY + 0.5;
      }
      const camDamp = curProps.settings.reducedMotion ? 30 : 6.5;
      cs.curX = THREE.MathUtils.damp(cs.curX, cs.targetX, camDamp, dt);
      cs.curZ = THREE.MathUtils.damp(cs.curZ, cs.targetZ, camDamp, dt);
      cs.angle = THREE.MathUtils.damp(cs.angle, cs.targetAngle, camDamp, dt);
      cs.zoom = THREE.MathUtils.damp(cs.zoom, cs.targetZoom, camDamp, dt);

      const camDist = 38;
      const camElev = 22.0; // Authentic 30° Habbo dimetric elevation
      const camDirX = Math.sin(cs.angle);
      const camDirZ = Math.cos(cs.angle);
      camera.position.set(
        cs.curX + camDirX * camDist,
        camElev,
        cs.curZ + camDirZ * camDist
      );
      camera.lookAt(cs.curX, 0.55, cs.curZ);
      if (Math.abs(cs.zoom - lastCameraZoom) > 0.0002) {
        camera.zoom = cs.zoom;
        camera.updateProjectionMatrix();
        lastCameraZoom = cs.zoom;
      }

      // Run coalesced hover picking once per frame (after camera matrices settle!)
      processHoverFrame();

      // Dynamic Habbo Back-Wall Cutaway (Back North/West walls stay 100% full in default view!)
      const cutMode = curProps.settings.wallCutaway;
      for (const w of walls) {
        if (w.secretOnly) {
          w.group.visible = secretWorldVis;
          if (!secretWorldVis) continue;
        }
        if (w.kind === 'secret_door' && secretPass) {
          w.group.visible = false;
          continue;
        } else {
          w.group.visible = true;
        }

        // Railings and glass partitions never get cut down
        if (w.kind === 'railing' || w.kind === 'glass') {
          const renderedPart = w.replacementPart || w.fullPart;
          renderedPart.scale.y = 1;
          renderedPart.visible = true;
          if (w.replacementPart) w.fullPart.visible = false;
          continue;
        }

        let shouldCut = false;
        if (cutMode === 'low') {
          shouldCut = true;
        } else if (cutMode === 'full') {
          shouldCut = false;
        } else {
          if (w.exteriorSide === 'south' && camDirZ > 0.15) shouldCut = true;
          else if (w.exteriorSide === 'north' && camDirZ < -0.15) shouldCut = true;
          else if (w.exteriorSide === 'east' && camDirX > 0.15) shouldCut = true;
          else if (w.exteriorSide === 'west' && camDirX < -0.15) shouldCut = true;
        }

        const targetScaleY = shouldCut ? 0.001 : 1;
        const renderedPart = w.replacementPart || w.fullPart;
        renderedPart.scale.y = THREE.MathUtils.damp(renderedPart.scale.y, targetScaleY, 12, dt);
        renderedPart.visible = renderedPart.scale.y > 0.04;
        if (w.replacementPart) w.fullPart.visible = false;
        if (w.finishLayer) w.finishLayer.visible = renderedPart.visible;
      }

      // 10. Elevation-Aware Selection Diamond
      const sel = curProps.selectedEntity;
      if (sel?.kind === 'furniture') {
        const entry = furnitureMeshes.get(sel.furnitureId);
        if (entry) {
          const cat = CATALOG_MAP[entry.item.catalogId];
          const { w, d } = cat
            ? getFurnitureFootprint(cat, entry.item.rotation)
            : { w: 1, d: 1 };
          const selElevY =
            getTileElevation(entry.item.x, entry.item.y, true) * ELEVATION_STEP;
          const slideX =
            entry.item.catalogId === 'secret_bookshelf' ? secretSlideRef.current : 0;
          selectionRing.visible = true;
          selectionRing.position.set(
            entry.item.x + w / 2 + slideX,
            selElevY + 0.032,
            entry.item.y + d / 2
          );
          const s = Math.max(w, d) * 0.96;
          selectionRing.scale.set(s, s, 1);
        } else {
          selectionRing.visible = false;
        }
      } else if (sel?.kind === 'player') {
        selectionRing.visible = true;
        selectionRing.position.set(p.renderX + 0.5, playerElevY + 0.032, p.renderY + 0.5);
        selectionRing.scale.set(0.8, 0.8, 1);
      } else if (sel?.kind === 'npc') {
        const npc = npcsRef.current.find((n) => n.def.id === sel.npcId);
        if (npc) {
          const npcElevY = getWorldElevation(npc.renderX, npc.renderY, false);
          selectionRing.visible = true;
          selectionRing.position.set(npc.renderX + 0.5, npcElevY + 0.032, npc.renderY + 0.5);
          selectionRing.scale.set(0.8, 0.8, 1);
        } else {
          selectionRing.visible = false;
        }
      } else {
        selectionRing.visible = false;
      }

      renderer.render(scene, camera);

      // 11. Project crisp DOM overlays at ~20Hz (ONLY triggers React state when actually non-empty or changed!)
      if (now - lastUiProjectTime > 50 && container) {
        lastUiProjectTime = now;
        const rectW = viewportW;
        const rectH = viewportH;

        bubblesRef.current = bubblesRef.current.filter((b) => now - b.createdAt < 6500);
        if (bubblesRef.current.length > 0) {
          hadBubbles = true;
          const nextBubbles: ProjectedBubble[] = bubblesRef.current.map((b) => {
            const bElev = getWorldElevation(b.worldX, b.worldY, secretWorldVis);
            _projVec.set(b.worldX + 0.5, bElev + 1.9, b.worldY + 0.5).project(camera);
            return {
              id: b.id,
              authorName: b.authorName,
              authorRole: b.authorRole,
              text: b.text,
              isUser: b.isUser,
              accentColor: b.accentColor,
              sx: ((_projVec.x + 1) / 2) * rectW,
              sy: ((-_projVec.y + 1) / 2) * rectH,
            };
          });
          setBubblesUI(nextBubbles);
        } else if (hadBubbles) {
          hadBubbles = false;
          setBubblesUI([]);
        }

        if (sel?.kind === 'furniture') {
          const entry = furnitureMeshes.get(sel.furnitureId);
          if (entry) {
            const cat = CATALOG_MAP[entry.item.catalogId];
            const { w, d } = cat
              ? getFurnitureFootprint(cat, entry.item.rotation)
              : { w: 1, d: 1 };
            const selElevY =
              getTileElevation(entry.item.x, entry.item.y, true) * ELEVATION_STEP;
            const slideX =
              entry.item.catalogId === 'secret_bookshelf' ? secretSlideRef.current : 0;
            _projVec
              .set(
                entry.item.x + w / 2 + slideX,
                selElevY + (cat?.height ?? 1) + 0.35,
                entry.item.y + d / 2
              )
              .project(camera);
            const ax = ((_projVec.x + 1) / 2) * rectW;
            const ay = ((-_projVec.y + 1) / 2) * rectH;
            if (
              !hadAnchor ||
              Math.abs(ax - lastAnchorX) > 0.75 ||
              Math.abs(ay - lastAnchorY) > 0.75
            ) {
              hadAnchor = true;
              lastAnchorX = ax;
              lastAnchorY = ay;
              curProps.onSelectedScreenAnchor({ x: ax, y: ay });
            }
          } else if (hadAnchor) {
            hadAnchor = false;
            curProps.onSelectedScreenAnchor(null);
          }
        } else if (hadAnchor) {
          hadAnchor = false;
          curProps.onSelectedScreenAnchor(null);
        }

        if (curProps.settings.showZoneLabels) {
          hadZoneLabels = true;
          const labels: ProjectedZoneLabel[] = [];
          for (const zId of ZONE_ORDER) {
            const z = ZONES[zId];
            if (z.secretZone && !secretMenuVis) continue;
            const zElev = getTileElevation(z.walkX, z.walkZ, true) * ELEVATION_STEP;
            _projVec.set(z.focusX, zElev + 0.15, z.focusZ).project(camera);
            const sx = ((_projVec.x + 1) / 2) * rectW;
            const sy = ((-_projVec.y + 1) / 2) * rectH;
            if (sx > 40 && sx < rectW - 40 && sy > 56 && sy < rectH - 80) {
              labels.push({
                id: zId,
                name: z.shortName,
                sector: z.sector,
                accentColor: z.accentColor,
                sx,
                sy,
              });
            }
          }
          setZoneLabelsUI(labels);
        } else if (hadZoneLabels) {
          hadZoneLabels = false;
          setZoneLabelsUI([]);
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      renderer.dispose();
    };
  }, []);

  const activePlayerEmote =
    playerRef.current.emote && performance.now() < playerRef.current.emoteUntil
      ? EMOTE_GLYPHS[playerRef.current.emote]
      : null;

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#0B0E10]">
      <div ref={containerRef} className="h-full w-full" />

      {webglLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B0E10] p-6 text-center">
          <div className="max-w-sm rounded-xl border border-[#F4F1EA]/12 bg-[#1A201E] p-6">
            <h2 className="text-base font-semibold text-[#F4F1EA]">
              Contexto gráfico pausado
            </h2>
            <p className="mt-2 text-xs text-[#F4F1EA]/70">
              O navegador suspendeu temporariamente o WebGL. Recarregue a página para restaurar o ambiente do NEXUS.
            </p>
          </div>
        </div>
      )}

      {props.settings.showZoneLabels && !props.settings.zenMode && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {zoneLabelsUI.map((zl) => (
            <div
              key={zl.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
              style={{ left: zl.sx, top: zl.sy }}
            >
              <span className="rounded-md border border-[#F4F1EA]/15 bg-[#121615]/82 px-2 py-0.5 text-[10px] font-medium tracking-wide text-[#F4F1EA]/90">
                {zl.name}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Classic Habbo-inspired crisp white speech bubbles */}
      <div className="pointer-events-none absolute inset-0 z-15 overflow-hidden">
        {bubblesUI.map((b) => (
          <div
            key={b.id}
            className="chat-bubble-animate absolute max-w-[245px] rounded-xl border-2 border-[#1E2422] bg-[#FAF8F4] px-3 py-1.5 text-[#1E2422] shadow-lg"
            style={{
              left: Math.max(130, Math.min(window.innerWidth - 130, b.sx)),
              top: Math.max(76, b.sy - 20),
            }}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold">
              <span style={{ color: b.accentColor }}>{b.authorName}</span>
              {b.authorRole && (
                <span className="font-normal text-[#1E2422]/55">
                  · {b.authorRole.split('·')[0]}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs leading-snug text-[#1E2422]">{b.text}</p>
          </div>
        ))}
      </div>

      {/* Zero-Re-Render Direct-DOM Hover Tooltip */}
      <div
        ref={hoverTooltipRef}
        className="pointer-events-none fixed left-0 top-0 z-20 rounded-lg border border-[#F4F1EA]/18 bg-[#121615]/94 px-2.5 py-1.5 text-xs shadow-lg will-change-transform"
        style={{ opacity: 0, transition: 'opacity 90ms ease-out' }}
      >
        <span ref={hoverLabelRef} className="font-medium text-[#F4F1EA]" />
        <span
          ref={hoverSubRef}
          className="ml-1.5 text-[11px] text-[#A8B8AF]"
          style={{ display: 'none' }}
        />
      </div>

      {activePlayerEmote && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-20 -translate-x-1/2 rounded-lg border border-[#F4F1EA]/18 bg-[#121615]/92 px-3 py-1 text-sm shadow-md">
          {activePlayerEmote}
        </div>
      )}
    </div>
  );
}
