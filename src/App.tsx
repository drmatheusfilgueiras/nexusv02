import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AvatarEditorModal } from './components/AvatarEditorModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingFurnitureBar } from './components/FloatingFurnitureBar';
import { FloatingHud } from './components/FloatingHud';
import { InteractiveModals } from './components/InteractiveModals';
import {
  type CameraCommand,
  Nexus3DViewport,
  type ScreenAnchor,
} from './components/Nexus3DViewport';
import { VisualCatalogDrawer } from './components/VisualCatalogDrawer';
import {
  DEFAULT_CAMPUS_FURNITURE,
  DEFAULT_PLAYER_SPAWN,
  getZoneAtTile,
  mergeCloudRoomsToUnified,
  partitionFurnitureByZone,
  SECRET_MAX_X,
  SECRET_MAX_Z,
  SECRET_MIN_Z,
  ZONE_ORDER,
} from './data/campusFloorplan';
import { CATALOG_MAP } from './data/catalog';
import { NexusWorkspaces, type WorkspaceRequest } from './phase2/NexusWorkspaces';
import { moduleForFurniture } from './phase2/schema';
import { objectConfig } from './phase2/store';
import { setSiteItem } from './siteSync';
import { DEFAULT_COLLECTIONS, DEFAULT_USER_PROFILE } from './data/defaults';
import { canPlaceFurnitureAt } from './engine/campusNav';
import { EMPTY_SURFACES, type ExpansionSurfaceId, type SurfaceFinishes } from './engine/nexus3d/expansionSurfaces';
import { findExpansionWallAnchor } from './engine/nexus3d/expansionPlacement';
import {
  auth,
  deleteCollectionItem,
  loadCloudCampus,
  saveRoomLayout,
  saveUserProfile,
  signInWithGoogle,
  signOutUser,
  upsertCollectionItem,
} from './firebase/firebase';
import type {
  ActiveModal,
  AppSettings,
  AvatarActivityPose,
  AvatarConfig,
  CollectionItem,
  Direction,
  EmoteType,
  OperatingMode,
  PlacedFurniture,
  RoomId,
  SecretRoomPhase,
  SelectedEntity,
  ShelfCollectionId,
  SyncStatus,
  UserProfileState,
  ZoneId,
} from './types/nexus';
import { soundEngine } from './utils/sound';

const LOCAL_STORAGE_KEY = 'nexus_campus_habbo_v4';
const PREV_V3_STORAGE_KEY = 'nexus_campus_habbo_v3';
const PREV_STORAGE_KEY = 'nexus_campus_unified_v2';
const LEGACY_STORAGE_KEY = 'nexus_campus_local_v1';
const AVATAR_POS_STORAGE_KEY = 'nexus_avatar_pos_v1';
const GALLERY_IMAGES_STORAGE_KEY = 'nexus_gallery_local_v1';

function loadSavedAvatarPosition(): {
  tile: { x: number; z: number };
  insideSecret: boolean;
} {
  try {
    const raw = localStorage.getItem(AVATAR_POS_STORAGE_KEY);
    if (!raw) return { tile: { ...DEFAULT_PLAYER_SPAWN }, insideSecret: false };
    const parsed = JSON.parse(raw) as {
      x?: number;
      z?: number;
      insideSecret?: boolean;
    };
    if (
      parsed.insideSecret === true &&
      typeof parsed.x === 'number' &&
      typeof parsed.z === 'number' &&
      parsed.z >= SECRET_MIN_Z &&
      parsed.z <= SECRET_MAX_Z &&
      parsed.x >= 0 &&
      parsed.x <= SECRET_MAX_X
    ) {
      return {
        tile: { x: Math.round(parsed.x), z: Math.round(parsed.z) },
        insideSecret: true,
      };
    }
    return { tile: { ...DEFAULT_PLAYER_SPAWN }, insideSecret: false };
  } catch {
    return { tile: { ...DEFAULT_PLAYER_SPAWN }, insideSecret: false };
  }
}

function zoneToShelfCollection(zoneId: ZoneId): ShelfCollectionId {
  switch (zoneId) {
    case 'lab':
      return 'lab';
    case 'studio':
      return 'studio';
    case 'forum':
      return 'forum';
    case 'living':
      return 'living';
    case 'academy':
    case 'garden':
    case 'secret':
    default:
      return 'academy';
  }
}

const DEFAULT_SETTINGS: AppSettings = {
  wallCutaway: 'auto',
  shadowsEnabled: true,
  gridVisibility: 'builder',
  followAvatar: true,
  showZoneLabels: false,
  reducedMotion: false,
  zenMode: false,
};

interface UnifiedLocalSnapshot {
  profile: UserProfileState;
  campusFurniture: PlacedFurniture[];
  collections: CollectionItem[];
  inventory: string[];
  favorites: string[];
  recents: string[];
  settings: AppSettings;
  surfaceFinishes?: SurfaceFinishes;
}

function loadLocalSnapshot(): Partial<UnifiedLocalSnapshot> | null {
  try {
    const rawV4 = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (rawV4) {
      return JSON.parse(rawV4) as Partial<UnifiedLocalSnapshot>;
    }
    const rawV3 = localStorage.getItem(PREV_V3_STORAGE_KEY);
    if (rawV3) {
      const prev = JSON.parse(rawV3) as Partial<UnifiedLocalSnapshot>;
      // Preserve profile, collections, inventory, favorites, recents, settings while upgrading to expanded v4 floorplan
      return {
        profile: prev.profile,
        collections: prev.collections,
        inventory: prev.inventory,
        favorites: prev.favorites,
        recents: prev.recents,
        settings: prev.settings,
      };
    }
    const rawV2 = localStorage.getItem(PREV_STORAGE_KEY);
    if (rawV2) {
      const prev = JSON.parse(rawV2) as Partial<UnifiedLocalSnapshot>;
      return {
        profile: prev.profile,
        collections: prev.collections,
        inventory: prev.inventory,
        favorites: prev.favorites,
        recents: prev.recents,
        settings: prev.settings,
      };
    }
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const legacy = JSON.parse(rawV1) as {
        profile?: UserProfileState;
        collections?: CollectionItem[];
      };
      return {
        profile: legacy.profile,
        collections: legacy.collections,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function NexusCampusApp() {
  const localInit = useRef<Partial<UnifiedLocalSnapshot> | null>(
    loadLocalSnapshot()
  );

  // Firebase Auth & Real Cloud Sync Status
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [cloudProfileExists, setCloudProfileExists] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  // Core Campus State
  const [profile, setProfile] = useState<UserProfileState>(() => {
    const saved = localInit.current?.profile;
    if (!saved) return DEFAULT_USER_PROFILE;
    return {
      ...DEFAULT_USER_PROFILE,
      ...saved,
      npcsEnabled: saved.npcsEnabled ?? true,
      lightsMap: {
        ...DEFAULT_USER_PROFILE.lightsMap,
        ...saved.lightsMap,
      },
    };
  });

  const savedPosInit = useRef(loadSavedAvatarPosition());

  const [campusFurniture, setCampusFurniture] = useState<PlacedFurniture[]>(
    () => {
      const saved = localInit.current?.campusFurniture;
      if (Array.isArray(saved) && saved.length > 0) {
        const valid = saved.filter((f) => Boolean(CATALOG_MAP[f.catalogId]));
        if (valid.length > 0) return valid;
      }
      return DEFAULT_CAMPUS_FURNITURE;
    }
  );
  const [surfaceFinishes, setSurfaceFinishes] = useState<SurfaceFinishes>(() => ({
    ...EMPTY_SURFACES,
    ...localInit.current?.surfaceFinishes,
  }));
  const [surfaceScope, setSurfaceScope] = useState<'zone' | 'tile'>('zone');
  const [restoreSurface, setRestoreSurface] = useState(false);
  const [galleryImages, setGalleryImages] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem(GALLERY_IMAGES_STORAGE_KEY) || '{}') as Record<string, string>; }
    catch { return {}; }
  });
  useEffect(() => {
    try { setSiteItem(GALLERY_IMAGES_STORAGE_KEY, JSON.stringify(galleryImages)); } catch { /* local storage quota */ }
  }, [galleryImages]);
  const [undoStack, setUndoStack] = useState<PlacedFurniture[][]>([]);
  const [redoStack, setRedoStack] = useState<PlacedFurniture[][]>([]);

  const [collections, setCollections] = useState<CollectionItem[]>(() => {
    const saved = localInit.current?.collections;
    if (Array.isArray(saved) && saved.length > 0) {
      // Ensure at least one planning item exists if migrating from v1
      const hasPlanning = saved.some(
        (c) =>
          c.collectionType === 'events' &&
          (c.tag === 'Meta' || c.tag === 'Projeto' || c.tag === 'Semana')
      );
      if (!hasPlanning) {
        const starterPlans = DEFAULT_COLLECTIONS.filter(
          (c) => c.tag === 'Meta' || c.tag === 'Projeto' || c.tag === 'Semana'
        );
        return [...saved, ...starterPlans];
      }
      return saved;
    }
    return DEFAULT_COLLECTIONS;
  });

  const [inventory, setInventory] = useState<string[]>(
    () => localInit.current?.inventory || []
  );
  const [favorites, setFavorites] = useState<string[]>(
    () =>
      localInit.current?.favorites || [
        'curved_sofa',
        'office_desk',
        'potted_monstera',
        'floor_lamp',
      ]
  );
  const [recents, setRecents] = useState<string[]>(
    () => localInit.current?.recents || []
  );
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...(localInit.current?.settings || {}),
  }));

  // Reversible Secret Room State Machine (starts 'inside' ONLY if reloaded while inside z>=18)
  const [secretPhase, setSecretPhase] = useState<SecretRoomPhase>(() =>
    savedPosInit.current.insideSecret ? 'inside' : 'locked'
  );
  const secretVisible = secretPhase === 'passage_open' || secretPhase === 'inside';
  const secretPassable =
    secretPhase === 'passage_open' ||
    secretPhase === 'inside' ||
    secretPhase === 'exiting';

  // Spatial Live State from 3D Viewport
  const [activeZoneId, setActiveZoneId] = useState<ZoneId>(() =>
    savedPosInit.current.insideSecret ? 'secret' : 'forum'
  );
  const [playerTile, setPlayerTile] = useState<{ x: number; z: number }>(
    () => savedPosInit.current.tile
  );
  const [npcsSnapshot, setNpcsSnapshot] = useState<
    Array<{ id: string; name: string; x: number; z: number; accentColor: string }>
  >([]);

  // Builder, Selection & Camera Commands
  const [builderMode, setBuilderMode] = useState(false);
  const [catalogTab, setCatalogTab] = useState<
    'catalog' | 'favorites' | 'recents' | 'inventory'
  >('catalog');
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity | null>(
    null
  );
  const [selectedAnchor, setSelectedAnchor] = useState<ScreenAnchor | null>(null);
  const [placingCatalogId, setPlacingCatalogId] = useState<string | null>(null);
  const [placingRotation, setPlacingRotation] = useState<Direction>(0);
  const [placingColorVariant, setPlacingColorVariant] = useState<string>('');
  const [placingFromInventory, setPlacingFromInventory] = useState(false);
  const [movingMeta, setMovingMeta] = useState<{
    original: PlacedFurniture;
  } | null>(null);

  const [cameraCommand, setCameraCommand] = useState<CameraCommand | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal | null>(null);
  const [workspaceRequest, setWorkspaceRequest] = useState<WorkspaceRequest | null>(null);
  const openWorkspace = useCallback((module: WorkspaceRequest['module'], objectId?: string, title?: string) => {
    setWorkspaceRequest({ module, objectId, title, seq: Date.now() + Math.random() });
  }, []);
  const [externalChat, setExternalChat] = useState<{
    text: string;
    seq: number;
  } | null>(null);
  const [externalEmote, setExternalEmote] = useState<{
    type: EmoteType;
    seq: number;
  } | null>(null);
  const [coffeeRequest, setCoffeeRequest] = useState<number>(0);
  const [externalNpcTalk, setExternalNpcTalk] = useState<{
    npcId: string;
    seq: number;
  } | null>(null);
  const [muted, setMuted] = useState(false);

  const profileSaveTimerRef = useRef<number | null>(null);
  const furnitureSaveTimerRef = useRef<number | null>(null);
  const pendingZonesRef = useRef<Set<RoomId>>(new Set());

  const lightsOn = profile.lightsMap[activeZoneId] ?? true;
  const selectedFurnitureId =
    selectedEntity?.kind === 'furniture' ? selectedEntity.furnitureId : null;
  const selectedFurniture = selectedFurnitureId
    ? campusFurniture.find((f) => f.id === selectedFurnitureId) || null
    : null;

  const activeActivityPose: AvatarActivityPose = activeModal
    ? activeModal.type === 'computer' ||
      activeModal.type === 'printer3d' ||
      activeModal.type === 'secret_terminal'
      ? 'typing'
      : activeModal.type === 'bookshelf'
        ? 'reading'
        : activeModal.type === 'microscope' ||
            activeModal.type === 'telescope' ||
            activeModal.type === 'origo' ||
            activeModal.type === 'trajectory'
          ? 'observing'
          : 'idle'
    : 'idle';

  const showToast = useCallback((msg: string) => {
    setToastNotice(msg);
    window.setTimeout(() => {
      setToastNotice((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  // Persist avatar tile & secret-inside flag for exact reload restoration
  useEffect(() => {
    try {
      setSiteItem(
        AVATAR_POS_STORAGE_KEY,
        JSON.stringify({
          x: playerTile.x,
          z: playerTile.z,
          insideSecret: secretPhase === 'inside' && playerTile.z >= SECRET_MIN_Z,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [playerTile, secretPhase]);

  // Persist local snapshot cleanly
  useEffect(() => {
    try {
      const snap: UnifiedLocalSnapshot = {
        profile,
        campusFurniture,
        collections,
        inventory,
        favorites,
        recents,
        settings,
        surfaceFinishes,
      };
      setSiteItem(LOCAL_STORAGE_KEY, JSON.stringify(snap));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    profile,
    campusFurniture,
    collections,
    inventory,
    favorites,
    recents,
    settings,
    surfaceFinishes,
  ]);

  // Global keyboard shortcut 'H' for Zen mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setSettings((prev) => ({ ...prev, zenMode: !prev.zenMode }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Listen to Firebase Auth state & load user's cloud campus
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setCloudProfileExists(false);
        setSyncStatus('local');
        return;
      }

      setSyncStatus('saving');
      try {
        const cloud = await loadCloudCampus(user.uid);
        if (cloud.profile) {
          setCloudProfileExists(true);
          setProfile((prev) => ({
            ...prev,
            ...cloud.profile,
            npcsEnabled: cloud.profile?.npcsEnabled ?? true,
            lightsMap: {
              ...DEFAULT_USER_PROFILE.lightsMap,
              ...cloud.profile?.lightsMap,
            },
          }));
          const unifiedFromCloud = mergeCloudRoomsToUnified(cloud.rooms);
          if (unifiedFromCloud && unifiedFromCloud.length > 0) {
            setCampusFurniture(unifiedFromCloud);
          }
          if (cloud.collections.length > 0) {
            setCollections(cloud.collections);
          }
          setSyncStatus('synced');
          showToast('Campus sincronizado da nuvem');
        } else {
          await saveUserProfile(user.uid, profile, false);
          setCloudProfileExists(true);
          setSyncStatus('synced');
          showToast('Campus conectado e salvo na nuvem');
        }
      } catch (err) {
        console.error('Erro ao carregar campus da nuvem:', err);
        setSyncStatus('error');
        showToast('Modo local ativo (falha ao sincronizar)');
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced cloud sync for profile
  const scheduleProfileSync = useCallback(
    (nextProfile: UserProfileState) => {
      if (!authUser) return;
      setSyncStatus('unsaved');
      if (profileSaveTimerRef.current) {
        window.clearTimeout(profileSaveTimerRef.current);
      }
      profileSaveTimerRef.current = window.setTimeout(async () => {
        setSyncStatus('saving');
        try {
          await saveUserProfile(authUser.uid, nextProfile, cloudProfileExists);
          setCloudProfileExists(true);
          setSyncStatus('synced');
        } catch (err) {
          console.error('Erro ao salvar perfil:', err);
          setSyncStatus('error');
        }
      }, 1000);
    },
    [authUser, cloudProfileExists]
  );

  // Debounced cloud sync for partitioned unified campus zones
  const scheduleFurnitureSync = useCallback(
    (nextFurniture: PlacedFurniture[], touchedZones?: RoomId[]) => {
      if (!authUser) return;
      setSyncStatus('unsaved');
      if (touchedZones && touchedZones.length > 0) {
        touchedZones.forEach((z) => pendingZonesRef.current.add(z));
      } else {
        ZONE_ORDER.forEach((z) => pendingZonesRef.current.add(z));
      }

      if (furnitureSaveTimerRef.current) {
        window.clearTimeout(furnitureSaveTimerRef.current);
      }
      furnitureSaveTimerRef.current = window.setTimeout(async () => {
        const zonesToWrite = Array.from(pendingZonesRef.current);
        pendingZonesRef.current.clear();
        setSyncStatus('saving');
        try {
          if (!cloudProfileExists) {
            await saveUserProfile(authUser.uid, profile, false);
            setCloudProfileExists(true);
          }
          const buckets = partitionFurnitureByZone(nextFurniture);
          await Promise.all(
            zonesToWrite.map((zId) =>
              saveRoomLayout(authUser.uid, zId, (buckets[zId] || []).slice(0, 60))
            )
          );
          setSyncStatus('synced');
        } catch (err) {
          console.error('Erro ao salvar planta na nuvem:', err);
          setSyncStatus('error');
        }
      }, 1200);
    },
    [authUser, cloudProfileExists, profile]
  );

  const handleManualSync = useCallback(async () => {
    if (!authUser) return;
    setSyncStatus('saving');
    try {
      await saveUserProfile(authUser.uid, profile, cloudProfileExists);
      setCloudProfileExists(true);
      const buckets = partitionFurnitureByZone(campusFurniture);
      await Promise.all(
        ZONE_ORDER.map((zId) =>
          saveRoomLayout(authUser.uid, zId, (buckets[zId] || []).slice(0, 60))
        )
      );
      setSyncStatus('synced');
      showToast('Tudo salvo na nuvem!');
    } catch (err) {
      console.error('Erro na sincronização manual:', err);
      setSyncStatus('error');
      showToast('Não foi possível salvar na nuvem agora');
    }
  }, [authUser, campusFurniture, cloudProfileExists, profile, showToast]);

  const updateProfile = useCallback(
    (updater: (prev: UserProfileState) => UserProfileState) => {
      setProfile((prev) => {
        const next = updater(prev);
        scheduleProfileSync(next);
        return next;
      });
    },
    [scheduleProfileSync]
  );

  // Unified furniture updater with Undo/Redo history
  const commitFurnitureChange = useCallback(
    (
      nextFurniture: PlacedFurniture[],
      touchedZones?: RoomId[],
      recordHistory = true
    ) => {
      setCampusFurniture((prev) => {
        if (recordHistory) {
          setUndoStack((stack) => [...stack.slice(-29), prev]);
          setRedoStack([]);
        }
        return nextFurniture;
      });
      scheduleFurnitureSync(nextFurniture, touchedZones);
    },
    [scheduleFurnitureSync]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const previous = stack[stack.length - 1];
      setRedoStack((r) => [...r.slice(-29), campusFurniture]);
      setCampusFurniture(previous);
      scheduleFurnitureSync(previous);
      soundEngine.playRotate();
      return stack.slice(0, -1);
    });
  }, [campusFurniture, scheduleFurnitureSync]);

  const handleRedo = useCallback(() => {
    setRedoStack((stack) => {
      if (stack.length === 0) return stack;
      const next = stack[stack.length - 1];
      setUndoStack((u) => [...u.slice(-29), campusFurniture]);
      setCampusFurniture(next);
      scheduleFurnitureSync(next);
      soundEngine.playRotate();
      return stack.slice(0, -1);
    });
  }, [campusFurniture, scheduleFurnitureSync]);

  // Camera & Spatial Navigation Helpers
  const sendCameraCommand = useCallback(
    (
      kind: CameraCommand['kind'],
      zoneId?: ZoneId
    ) => {
      setCameraCommand({ seq: Date.now() + Math.random(), kind, zoneId });
    },
    []
  );

  const handleFocusZone = useCallback(
    (zoneId: ZoneId) => {
      if (zoneId === 'secret' && !secretVisible) return;
      sendCameraCommand('focus_zone', zoneId);
    },
    [secretVisible, sendCameraCommand]
  );

  const handleWalkToZone = useCallback(
    (zoneId: ZoneId) => {
      if (zoneId === 'secret' && !secretVisible) return;
      soundEngine.playStep();
      sendCameraCommand('walk_to_zone', zoneId);
    },
    [secretVisible, sendCameraCommand]
  );

  const handleModeChange = (mode: OperatingMode) => {
    soundEngine.playSwitch();
    updateProfile((prev) => ({ ...prev, operatingMode: mode }));
  };

  const handleToggleLights = useCallback(() => {
    soundEngine.playSwitch();
    updateProfile((prev) => {
      const nextVal = !(prev.lightsMap[activeZoneId] ?? true);
      const nextMap = { ...prev.lightsMap };
      ZONE_ORDER.forEach((z) => {
        nextMap[z] = nextVal;
      });
      return {
        ...prev,
        lightsMap: nextMap,
      };
    });
  }, [activeZoneId, updateProfile]);

  const handleToggleNpcs = useCallback(() => {
    soundEngine.playSwitch();
    const nextEnabled = !profile.npcsEnabled;
    if (!nextEnabled && selectedEntity?.kind === 'npc') {
      setSelectedEntity(null);
    }
    updateProfile((prev) => ({ ...prev, npcsEnabled: nextEnabled }));
    showToast(
      nextEnabled
        ? 'Visitantes (NPCs) ativados no campus'
        : 'Visitantes (NPCs) desativados'
    );
  }, [profile.npcsEnabled, selectedEntity, updateProfile, showToast]);

  const handleInteractFurniture = useCallback(
    (placed: PlacedFurniture) => {
      const cat = CATALOG_MAP[placed.catalogId];
      if (!cat) return;
      const placedZone = getZoneAtTile(placed.x, placed.y);
      const config = objectConfig(placed.id);

      if (cat.interactiveType === 'totem') {
        setActiveModal({ type: 'totem' });
        return;
      }
      if (placed.catalogId === 'water_mirror' || placed.catalogId === 'wacom_tablet') {
        commitFurnitureChange(campusFurniture.map(f => f.id === placed.id ? {...f, toggled: !f.toggled} : f), [placedZone], false);
        showToast(placed.catalogId === 'water_mirror' ? 'Peixes surgiram no espelho d’água' : 'Digitalização holográfica iniciada');
        return;
      }
      if (cat.interactiveType === 'coffee') {
        setCoffeeRequest(Date.now());
        setExternalEmote({type:'coffee',seq:Date.now()});
        showToast('Café servido · seis goles');
        return;
      }
      if ((config?.launchMode === 'direct' || placed.catalogId === 'imac_prop') && config?.url) {
        setWorkspaceRequest({module:'app',objectId:placed.id,title:config.name || placed.label || cat.name,url:config.url,seq:Date.now()});
        return;
      }

      if (config?.action && config.action !== 'object') {
        openWorkspace(config.action, placed.id, config.name || placed.label || cat.name);
        return;
      }

      if (placed.catalogId === 'wardrobe_cabinet') {
        setActiveModal({ type: 'avatar' });
        return;
      }

      if (!['secret_bookshelf', 'pet', 'coffee', 'toggle_state', 'light_switch'].includes(cat.interactiveType || '')) {
        openWorkspace(moduleForFurniture(cat), placed.id, config?.name || placed.label || cat.name);
        return;
      }

      switch (cat.interactiveType) {
        case 'printer3d':
          setActiveModal({ type: 'printer3d' });
          break;
        case 'origo':
          setActiveModal({ type: 'origo' });
          break;
        case 'trajectory':
          setActiveModal({ type: 'trajectory' });
          break;
        case 'capsule':
          setActiveModal({
            type: 'capsule',
            focusKind: placed.catalogId === 'mm_monogram' ? 'monogram' : 'capsule',
          });
          break;
        case 'events':
          setActiveModal({ type: 'events' });
          break;
        case 'planning':
        case 'meeting':
          setActiveModal({ type: 'planning' });
          break;
        case 'bookshelf':
          setActiveModal({
            type: 'bookshelf',
            shelfId: zoneToShelfCollection(placedZone),
            shelfTitle: placed.label || cat.name,
            furnitureId: placed.id,
          });
          break;
        case 'secret_bookshelf':
          setActiveModal({
            type: 'bookshelf',
            shelfId: 'secret_shelf',
            shelfTitle: placed.label || cat.name,
            furnitureId: placed.id,
          });
          break;
        case 'computer':
          setActiveModal({
            type: 'computer',
            deviceName: placed.label || cat.name,
            zoneId: placedZone,
          });
          break;
        case 'microscope':
          setActiveModal({ type: 'microscope' });
          break;
        case 'tv':
          setActiveModal({ type: 'tv' });
          break;
        case 'storage':
          setActiveModal({
            type: 'storage',
            storageKind:
              placed.catalogId === 'wardrobe_cabinet'
                ? 'wardrobe'
                : placed.catalogId === 'sideboard_cabinet'
                  ? 'sideboard'
                  : 'desk',
            furnitureName: placed.label || cat.name,
            zoneId: placedZone,
          });
          break;
        case 'telescope':
          setActiveModal({ type: 'telescope' });
          break;
        case 'secret_terminal':
          setActiveModal({ type: 'secret_terminal' });
          break;
        case 'light_switch':
          handleToggleLights();
          openWorkspace('lights', placed.id, placed.label || cat.name);
          showToast(
            lightsOn
              ? 'Luminárias reduzidas no campus'
              : 'Iluminação acolhedora acesa'
          );
          break;
        case 'toggle_state': {
          soundEngine.playSwitch();
          const next = campusFurniture.map((f) =>
            f.id === placed.id ? { ...f, toggled: !f.toggled } : f
          );
          commitFurnitureChange(next, [placedZone], false);
          showToast(`${cat.name} alternado`);
          break;
        }
        case 'pet':
          soundEngine.playChat();
          setExternalEmote({ type: 'heart', seq: Date.now() });
          setExternalChat({
            text: 'Miau! O gatinho do NEXUS ronronou no tapete.',
            seq: Date.now(),
          });
          break;
        case 'vinyl':
          soundEngine.playSecretUnlock();
          setExternalEmote({ type: 'heart', seq: Date.now() });
          setExternalChat({
            text: 'Colocando um disco suave para girar na vitrola...',
            seq: Date.now(),
          });
          break;
      }
    },
    [
      campusFurniture,
      commitFurnitureChange,
      handleToggleLights,
      lightsOn,
      showToast,
      openWorkspace,
    ]
  );

  // Builder Placement, Move, Rotate, Color, Duplicate, Stash, Delete
  const handlePlaceFurniture = (x: number, y: number) => {
    if (!placingCatalogId) return;
    const placingProduct = CATALOG_MAP[placingCatalogId];
    const zone = getZoneAtTile(x, y);
    if (placingProduct?.placementKind === 'surfaceFloor' || placingProduct?.placementKind === 'surfaceWall') {
      if (restoreSurface) {
        setSurfaceFinishes(prev => {
          if (placingProduct.placementKind === 'surfaceFloor') {
            if (surfaceScope === 'zone') { const zoneFloors = { ...prev.zoneFloors }; delete zoneFloors[zone]; return { ...prev, zoneFloors }; }
            const tileFloors = { ...prev.tileFloors }; delete tileFloors[`${x},${y}`]; return { ...prev, tileFloors };
          }
          const anchor = findExpansionWallAnchor(x, y, 'surfaceWall', secretVisible);
          if (!anchor) return prev;
          if (surfaceScope === 'zone') { const zoneWalls = { ...prev.zoneWalls }; delete zoneWalls[zone]; return { ...prev, zoneWalls }; }
          const segmentWalls = { ...prev.segmentWalls }; delete segmentWalls[`${anchor.segment.id}:${anchor.along}`]; return { ...prev, segmentWalls };
        });
        showToast('Acabamento original restaurado');
        return;
      }
      const finish = { id: placingCatalogId as ExpansionSurfaceId, color: placingColorVariant || placingProduct.accentColor || '#C4A276' };
      if (placingProduct.placementKind === 'surfaceFloor') {
        setSurfaceFinishes(prev => surfaceScope === 'zone'
          ? { ...prev, zoneFloors: { ...prev.zoneFloors, [zone]: finish } }
          : { ...prev, tileFloors: { ...prev.tileFloors, [`${x},${y}`]: finish } });
      } else {
        const anchor = findExpansionWallAnchor(x, y, 'surfaceWall', secretVisible);
        if (!anchor) { showToast('Selecione um piso junto a uma parede livre'); return; }
        setSurfaceFinishes(prev => surfaceScope === 'zone'
          ? { ...prev, zoneWalls: { ...prev.zoneWalls, [zone]: finish } }
          : { ...prev, segmentWalls: { ...prev.segmentWalls, [`${anchor.segment.id}:${anchor.along}`]: finish } });
      }
      soundEngine.playPlace();
      showToast(`${placingProduct.name} aplicado`);
      return;
    }

    if (movingMeta) {
      const prevZone = getZoneAtTile(movingMeta.original.x, movingMeta.original.y);
      const movedItem: PlacedFurniture = {
        ...movingMeta.original,
        x,
        y,
        rotation: placingRotation,
        colorVariant: placingColorVariant || undefined,
      };
      const next = [...campusFurniture, movedItem];
      commitFurnitureChange(next, [prevZone, zone]);
      setMovingMeta(null);
      setPlacingCatalogId(null);
      setPlacingFromInventory(false);
      setSelectedEntity({ kind: 'furniture', furnitureId: movedItem.id });
      soundEngine.playPlace();
      return;
    }

    const zoneCount = campusFurniture.filter(
      (f) => getZoneAtTile(f.x, f.y) === zone
    ).length;
    if (zoneCount >= 60) {
      showToast('Limite de 60 peças neste ambiente atingido');
      return;
    }

    const newItem: PlacedFurniture = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      catalogId: placingCatalogId,
      x,
      y,
      rotation: placingRotation,
      ...(placingColorVariant ? { colorVariant: placingColorVariant } : {}),
    };
    commitFurnitureChange([...campusFurniture, newItem], [zone]);
    setRecents((prev) => [
      placingCatalogId,
      ...prev.filter((id) => id !== placingCatalogId),
    ].slice(0, 12));

    if (placingFromInventory) {
      setInventory((prev) => {
        const idx = prev.indexOf(placingCatalogId);
        if (idx === -1) return prev;
        const copy = [...prev];
        copy.splice(idx, 1);
        if (!copy.includes(placingCatalogId)) {
          setPlacingCatalogId(null);
          setPlacingFromInventory(false);
        }
        return copy;
      });
    }

    soundEngine.playPlace();
  };

  const handleCancelPlacing = useCallback(() => {
    if (movingMeta) {
      const z = getZoneAtTile(movingMeta.original.x, movingMeta.original.y);
      commitFurnitureChange(
        [...campusFurniture, movingMeta.original],
        [z],
        false
      );
      setMovingMeta(null);
    }
    setPlacingCatalogId(null);
    setPlacingFromInventory(false);
  }, [campusFurniture, commitFurnitureChange, movingMeta]);

  const handleStartMoveSelected = () => {
    if (!selectedFurniture) return;
    setBuilderMode(true);
    setMovingMeta({ original: selectedFurniture });
    setPlacingCatalogId(selectedFurniture.catalogId);
    setPlacingRotation(selectedFurniture.rotation);
    setPlacingColorVariant(selectedFurniture.colorVariant || '');
    setPlacingFromInventory(false);
    setSelectedEntity(null);
    const z = getZoneAtTile(selectedFurniture.x, selectedFurniture.y);
    commitFurnitureChange(
      campusFurniture.filter((f) => f.id !== selectedFurniture.id),
      [z],
      false
    );
  };

  const handleRotateSelected = () => {
    if (!selectedFurniture) return;
    const nextRot = ((selectedFurniture.rotation + 1) % 4) as Direction;
    const z = getZoneAtTile(selectedFurniture.x, selectedFurniture.y);
    const next = campusFurniture.map((f) =>
      f.id === selectedFurniture.id ? { ...f, rotation: nextRot } : f
    );
    commitFurnitureChange(next, [z]);
    soundEngine.playRotate();
  };

  const handleColorSelected = (hex: string) => {
    if (!selectedFurniture) return;
    const z = getZoneAtTile(selectedFurniture.x, selectedFurniture.y);
    const next = campusFurniture.map((f) =>
      f.id === selectedFurniture.id
        ? { ...f, colorVariant: hex || undefined }
        : f
    );
    commitFurnitureChange(next, [z]);
    soundEngine.playSwitch();
  };

  const handlePartSelected = (partId: string, hex: string) => {
    if (!selectedFurniture || !/^#[\da-f]{6}$/i.test(hex)) return;
    const z = getZoneAtTile(selectedFurniture.x, selectedFurniture.y);
    commitFurnitureChange(campusFurniture.map(f => f.id === selectedFurniture.id
      ? { ...f, materialParts: { ...f.materialParts, [partId]: hex } }
      : f), [z]);
  };

  const handleGalleryImage = (file: File) => {
    if (!selectedFurniture || selectedFurniture.catalogId !== 'NX01-29' || !file.type.startsWith('image/')) return;
    const id = selectedFurniture.id;
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 320;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#F1EEE4'; ctx.fillRect(0, 0, 320, 320);
        const scale = Math.min(320 / image.width, 320 / image.height);
        ctx.drawImage(image, (320 - image.width * scale) / 2, (320 - image.height * scale) / 2, image.width * scale, image.height * scale);
        setGalleryImages(prev => ({ ...prev, [id]: canvas.toDataURL('image/jpeg', 0.8) }));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const updateSelectedPartValue = (partId: string, value: string) => {
    if (!selectedFurniture) return;
    const z = getZoneAtTile(selectedFurniture.x, selectedFurniture.y);
    commitFurnitureChange(campusFurniture.map(f => f.id === selectedFurniture.id
      ? { ...f, materialParts: { ...f.materialParts, [partId]: value } }
      : f), [z], false);
  };

  const handleCycleMode = () => {
    const mode = selectedFurniture?.materialParts?.mode || 'off';
    updateSelectedPartValue('mode', mode === 'off' ? 'wash' : mode === 'wash' ? 'cure' : 'off');
  };

  const handleFootrestMove = (dx: number, dz: number) => {
    if (!selectedFurniture) return;
    const x = Math.max(-1.5, Math.min(1.5, Number(selectedFurniture.materialParts?.footrestX || 0) + dx));
    const z = Math.max(-1.5, Math.min(1.5, Number(selectedFurniture.materialParts?.footrestZ || 0) + dz));
    const zone = getZoneAtTile(selectedFurniture.x, selectedFurniture.y);
    commitFurnitureChange(campusFurniture.map(f => f.id === selectedFurniture.id
      ? { ...f, materialParts: { ...f.materialParts, footrestX: String(x), footrestZ: String(z) } }
      : f), [zone], false);
  };

  const handleDuplicateSelected = () => {
    if (!selectedFurniture) return;
    // Try placing adjacent tile first; otherwise enter placement mode with same item
    const offsets = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
    ];
    for (const o of offsets) {
      const tx = selectedFurniture.x + o.dx;
      const ty = selectedFurniture.y + o.dy;
      if (
        canPlaceFurnitureAt(
          selectedFurniture.catalogId,
          tx,
          ty,
          selectedFurniture.rotation,
          campusFurniture,
          secretPassable
        )
      ) {
        const dup: PlacedFurniture = {
          ...selectedFurniture,
          id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          x: tx,
          y: ty,
        };
        commitFurnitureChange([...campusFurniture, dup], [getZoneAtTile(tx, ty)]);
        setSelectedEntity({ kind: 'furniture', furnitureId: dup.id });
        soundEngine.playPlace();
        return;
      }
    }
    setPlacingCatalogId(selectedFurniture.catalogId);
    setPlacingRotation(selectedFurniture.rotation);
    setPlacingColorVariant(selectedFurniture.colorVariant || '');
    setPlacingFromInventory(false);
    setSelectedEntity(null);
    showToast('Escolha um tile livre para a cópia');
  };

  const handleStashSelected = () => {
    if (!selectedFurniture) return;
    const z = getZoneAtTile(selectedFurniture.x, selectedFurniture.y);
    const next = campusFurniture.filter((f) => f.id !== selectedFurniture.id);
    commitFurnitureChange(next, [z]);
    setInventory((prev) => [selectedFurniture.catalogId, ...prev]);
    setSelectedEntity(null);
    soundEngine.playRemove();
    showToast('Peça guardada no inventário');
  };

  const handleDeleteSelected = () => {
    if (!selectedFurniture) return;
    const z = getZoneAtTile(selectedFurniture.x, selectedFurniture.y);
    const next = campusFurniture.filter((f) => f.id !== selectedFurniture.id);
    commitFurnitureChange(next, [z]);
    setSelectedEntity(null);
    soundEngine.playRemove();
  };

  const handleResetCampus = () => {
    setMovingMeta(null);
    setPlacingCatalogId(null);
    setPlacingFromInventory(false);
    setSelectedEntity(null);
    commitFurnitureChange(DEFAULT_CAMPUS_FURNITURE);
    setSurfaceFinishes(EMPTY_SURFACES);
    soundEngine.playPlace();
    showToast('Planta do campus restaurada ao projeto original');
  };

  // Collection CRUD handlers (ORIGO, Trajectory, Capsule, Events, Strategic Planning)
  const handleSaveCollectionItem = async (
    item: CollectionItem,
    isNew: boolean
  ) => {
    setCollections((prev) =>
      isNew ? [item, ...prev] : prev.map((c) => (c.id === item.id ? item : c))
    );
    soundEngine.playPlace();

    if (authUser) {
      setSyncStatus('saving');
      try {
        if (!cloudProfileExists) {
          await saveUserProfile(authUser.uid, profile, false);
          setCloudProfileExists(true);
        }
        await upsertCollectionItem(authUser.uid, item, isNew);
        setSyncStatus('synced');
        showToast('Registro salvo na nuvem');
      } catch (err) {
        console.error('Erro ao salvar acervo:', err);
        setSyncStatus('error');
      }
    }
  };

  const handleDeleteCollectionItem = async (itemId: string) => {
    setCollections((prev) => prev.filter((c) => c.id !== itemId));
    soundEngine.playRemove();
    if (authUser) {
      setSyncStatus('saving');
      try {
        await deleteCollectionItem(authUser.uid, itemId);
        setSyncStatus('synced');
      } catch (err) {
        console.error('Erro ao excluir item:', err);
        setSyncStatus('error');
      }
    }
  };

  const handleSaveAvatar = (
    avatarName: string,
    avatarMotto: string,
    avatarConfig: AvatarConfig
  ) => {
    soundEngine.playPlace();
    updateProfile((prev) => ({
      ...prev,
      avatarName,
      avatarMotto,
      avatarConfig,
    }));
    showToast('Avatar atualizado');
  };

  const handleSecretWordSolved = useCallback(() => {
    setActiveModal(null);
    soundEngine.playSecretUnlock();
    setSecretPhase((curr) =>
      curr === 'locked' || curr === 'relocking' ? 'unlocking' : curr
    );
    showToast('Um mecanismo oculto deslizou a estante...');
  }, [showToast]);

  const handleSecretPhaseChange = useCallback(
    (nextPhase: SecretRoomPhase) => {
      setSecretPhase(nextPhase);
      if (nextPhase === 'relocking') {
        showToast('A estante deslizou de volta para o lugar.');
      }
    },
    [showToast]
  );

  const handleGoogleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Login cancelado ou falhou:', err);
      showToast('Login Google cancelado');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setSyncStatus('local');
    showToast('Sessão encerrada — modo local ativo');
  };

  const handleToggleMuted = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#181E1C] text-[#F4F1EA]">
      {/* Full-Viewport 3D Architectural Orthographic World */}
      <Nexus3DViewport
        furniture={campusFurniture}
        galleryImages={galleryImages}
        surfaceFinishes={surfaceFinishes}
        playerConfig={profile.avatarConfig}
        playerName={profile.avatarName}
        initialPlayerTile={savedPosInit.current.tile}
        activeActivityPose={activeActivityPose}
        mode={profile.operatingMode}
        lightsOn={lightsOn}
        npcsEnabled={profile.npcsEnabled}
        builderMode={builderMode}
        selectedEntity={selectedEntity}
        placingCatalogId={placingCatalogId}
        placingRotation={placingRotation}
        placingColorVariant={placingColorVariant || undefined}
        secretPhase={secretPhase}
        interactionLocked={Boolean(activeModal)}
        settings={settings}
        cameraCommand={cameraCommand}
        externalEmote={externalEmote}
        coffeeRequest={coffeeRequest}
        externalChat={externalChat}
        externalNpcTalk={externalNpcTalk}
        onActiveZoneChange={setActiveZoneId}
        onPlayerTileChange={setPlayerTile}
        onSecretPhaseChange={handleSecretPhaseChange}
        onNpcsSnapshot={setNpcsSnapshot}
        onSelectEntity={(ent) => {
          setSelectedEntity(ent);
          if (!ent) setSelectedAnchor(null);
        }}
        onSelectedScreenAnchor={setSelectedAnchor}
        onPlaceFurniture={handlePlaceFurniture}
        onInteractFurniture={handleInteractFurniture}
        onRotatePlacing={() => {
          setPlacingRotation((r) => ((r + 1) % 4) as Direction);
          soundEngine.playRotate();
        }}
        onCancelPlacing={handleCancelPlacing}
      />

      {/* Minimal Floating Top Bar, Bottom Dock & Popovers */}
      <FloatingHud
        activeZoneId={activeZoneId}
        secretVisible={secretVisible}
        operatingMode={profile.operatingMode}
        lightsOn={lightsOn}
        npcsEnabled={profile.npcsEnabled}
        muted={muted}
        zenMode={settings.zenMode}
        builderMode={builderMode}
        inventoryCount={inventory.length}
        avatarName={profile.avatarName}
        avatarMotto={profile.avatarMotto}
        avatarConfig={profile.avatarConfig}
        syncStatus={syncStatus}
        authUserEmail={authUser?.email || null}
        authUserName={authUser?.displayName || null}
        selectedNpcId={selectedEntity?.kind === 'npc' ? selectedEntity.npcId : null}
        onFocusZone={handleFocusZone}
        onWalkToZone={handleWalkToZone}
        onCameraAction={(kind) => sendCameraCommand(kind)}
        onOpenMap={() => setActiveModal({ type: 'totem' })}
        onOpenSettings={() => setActiveModal({ type: 'settings' })}
        onOpenAvatarEditor={() => setActiveModal({ type: 'avatar' })}
        onToggleBuilder={(openInventory) => {
          if (openInventory) {
            setBuilderMode(true);
            setCatalogTab('inventory');
            return;
          }
          if (builderMode) {
            handleCancelPlacing();
            setSelectedEntity(null);
            setBuilderMode(false);
          } else {
            setBuilderMode(true);
            setCatalogTab('catalog');
          }
        }}
        onModeChange={handleModeChange}
        onToggleLights={handleToggleLights}
        onToggleNpcs={handleToggleNpcs}
        onToggleMuted={handleToggleMuted}
        onToggleZen={() =>
          setSettings((prev) => ({ ...prev, zenMode: !prev.zenMode }))
        }
        onSendChat={(text) => setExternalChat({ text, seq: Date.now() })}
        onTriggerEmote={(em) => setExternalEmote({ type: em, seq: Date.now() })}
        onTalkToNpc={(npcId) => setExternalNpcTalk({ npcId, seq: Date.now() })}
        onCloseNpcCard={() => setSelectedEntity(null)}
        onManualSync={handleManualSync}
        onGoogleLogin={handleGoogleLogin}
        onSignOut={handleSignOut}
      />

      {/* Contextual On-Canvas Floating Action Bar for Selected Furniture */}
      {selectedFurniture && !placingCatalogId && (
        <FloatingFurnitureBar
          furniture={selectedFurniture}
          anchor={selectedAnchor}
          builderMode={builderMode}
          onInteract={handleInteractFurniture}
          onConfigure={() => openWorkspace('object', selectedFurniture.id, selectedFurniture.label || CATALOG_MAP[selectedFurniture.catalogId]?.name)}
          onEnterBuilder={() => setBuilderMode(true)}
          onMove={handleStartMoveSelected}
          onRotate={handleRotateSelected}
          onDuplicate={handleDuplicateSelected}
          onColorChange={handleColorSelected}
          onPartChange={handlePartSelected}
          onGalleryImage={handleGalleryImage}
          onCycleMode={handleCycleMode}
          onLightIntensity={value => updateSelectedPartValue('intensity', value)}
          onFootrestMove={handleFootrestMove}
          onStashToInventory={handleStashSelected}
          onDelete={handleDeleteSelected}
          onClose={() => setSelectedEntity(null)}
        />
      )}

      {/* Visual Builder Catalog Drawer with Real 3D Thumbnails */}
      {builderMode && (
        <VisualCatalogDrawer
          activeTab={catalogTab}
          onTabChange={setCatalogTab}
          totalPlacedCount={campusFurniture.length}
          placingCatalogId={placingCatalogId}
          placingRotation={placingRotation}
          placingColorVariant={placingColorVariant}
          surfaceScope={surfaceScope}
          onSurfaceScopeChange={setSurfaceScope}
          onRestoreSurface={() => setRestoreSurface(s => !s)}
          restoringSurface={restoreSurface}
          secretUnlocked={secretVisible}
          favorites={favorites}
          recents={recents}
          inventory={inventory}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          onSelectCatalogItem={(id, fromInventory) => {
            if (movingMeta) {
              handleCancelPlacing();
            }
            setSelectedEntity(null);
            setPlacingCatalogId(id);
            setRestoreSurface(false);
            setPlacingRotation(0);
            setPlacingFromInventory(Boolean(fromInventory));
          }}
          onToggleFavorite={(id) => {
            setFavorites((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]
            );
          }}
          onChangePlacingColor={setPlacingColorVariant}
          onRotatePlacing={() => {
            setPlacingRotation((r) => ((r + 1) % 4) as Direction);
            soundEngine.playRotate();
          }}
          onCancelPlacing={handleCancelPlacing}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onResetCampus={handleResetCampus}
          onClose={() => {
            handleCancelPlacing();
            setSelectedEntity(null);
            setBuilderMode(false);
          }}
        />
      )}

      {/* Transient Feedback Toast */}
      {toastNotice && (
        <div className="panel-enter fixed bottom-20 left-1/2 z-40 -translate-x-1/2 rounded-xl border border-[#6B8074]/45 bg-[#1A201E]/96 px-4 py-2 text-xs font-medium text-[#F4F1EA] shadow-xl">
          {toastNotice}
        </div>
      )}

      {/* Modals */}
      <NexusWorkspaces request={workspaceRequest} furniture={campusFurniture} onOpenMap={() => setActiveModal({type:'totem'})} />
      {activeModal?.type === 'avatar' && (
        <AvatarEditorModal
          name={profile.avatarName}
          motto={profile.avatarMotto}
          config={profile.avatarConfig}
          onSave={handleSaveAvatar}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal && activeModal.type !== 'avatar' && (
        <InteractiveModals
          modal={activeModal}
          activeZoneId={activeZoneId}
          operatingMode={profile.operatingMode}
          secretVisible={secretVisible}
          collections={collections}
          campusFurniture={campusFurniture}
          playerTile={playerTile}
          npcsSnapshot={npcsSnapshot}
          npcsEnabled={profile.npcsEnabled}
          muted={muted}
          settings={settings}
          syncStatus={syncStatus}
          authUserEmail={authUser?.email || null}
          authUserName={authUser?.displayName || null}
          onClose={() => setActiveModal(null)}
          onSwitchModal={setActiveModal}
          onFocusZone={handleFocusZone}
          onWalkToZone={handleWalkToZone}
          onOverviewCamera={() => sendCameraCommand('overview')}
          onSecretWordSolved={handleSecretWordSolved}
          onSaveCollectionItem={handleSaveCollectionItem}
          onDeleteCollectionItem={handleDeleteCollectionItem}
          onUpdateSettings={(patch) =>
            setSettings((prev) => ({ ...prev, ...patch }))
          }
          onToggleNpcs={handleToggleNpcs}
          onToggleMuted={handleToggleMuted}
          onManualSync={handleManualSync}
          onGoogleLogin={handleGoogleLogin}
          onSignOut={handleSignOut}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NexusCampusApp />
    </ErrorBoundary>
  );
}
