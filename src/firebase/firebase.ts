import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  CollectionItem,
  PlacedFurniture,
  RoomId,
  UserProfileState,
} from '../types/nexus';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function clampString(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function sanitizeFurnitureList(furniture: PlacedFurniture[]): PlacedFurniture[] {
  return furniture.slice(0, 60).map((item) => {
    const clean: PlacedFurniture = {
      id: clampString(item.id, 64),
      catalogId: clampString(item.catalogId, 64),
      x: Math.max(0, Math.min(30, Math.round(item.x))),
      y: Math.max(0, Math.min(30, Math.round(item.y))),
      rotation: ((item.rotation % 4) + 4) % 4 as 0 | 1 | 2 | 3,
    };
    if (item.targetRoom) clean.targetRoom = item.targetRoom;
    if (item.label) clean.label = clampString(item.label, 48);
    if (typeof item.toggled === 'boolean') clean.toggled = item.toggled;
    if (typeof item.colorVariant === 'string' && item.colorVariant.length <= 16) {
      clean.colorVariant = item.colorVariant;
    }
    return clean;
  });
}

export interface LoadedCloudCampus {
  profile: UserProfileState | null;
  rooms: Partial<Record<RoomId, PlacedFurniture[]>>;
  collections: CollectionItem[];
}

export async function loadCloudCampus(uid: string): Promise<LoadedCloudCampus> {
  const userPath = `users/${uid}`;
  let profile: UserProfileState | null = null;

  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) {
      const data = userSnap.data();
      profile = {
        avatarName: typeof data.avatarName === 'string' ? data.avatarName : 'Matheus',
        avatarMotto: typeof data.avatarMotto === 'string' ? data.avatarMotto : '',
        avatarConfig: data.avatarConfig,
        activeRoomId: data.activeRoomId,
        operatingMode: data.operatingMode,
        secretUnlocked: Boolean(data.secretUnlocked),
        npcsEnabled: typeof data.npcsEnabled === 'boolean' ? data.npcsEnabled : true,
        lightsMap: data.lightsMap,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const rooms: Partial<Record<RoomId, PlacedFurniture[]>> = {};
  const roomsPath = `users/${uid}/rooms`;
  if (profile) {
    try {
      const roomsQuery = query(
        collection(db, 'users', uid, 'rooms'),
        where('ownerId', '==', uid),
        limit(20)
      );
      const roomSnaps = await getDocs(roomsQuery);
      roomSnaps.forEach((snap) => {
        const d = snap.data();
        if (d.roomId && Array.isArray(d.furniture)) {
          rooms[d.roomId as RoomId] = d.furniture as PlacedFurniture[];
        }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, roomsPath);
    }
  }

  const collections: CollectionItem[] = [];
  const collectionsPath = `users/${uid}/collections`;
  if (profile) {
    try {
      const colQuery = query(
        collection(db, 'users', uid, 'collections'),
        where('ownerId', '==', uid),
        limit(100)
      );
      const colSnaps = await getDocs(colQuery);
      colSnaps.forEach((snap) => {
        const d = snap.data();
        collections.push({
          id: snap.id,
          collectionType: d.collectionType,
          title: d.title,
          subtitle: d.subtitle || '',
          description: d.description || '',
          tag: d.tag || '',
          dateLabel: d.dateLabel || '',
          featured: Boolean(d.featured),
        });
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, collectionsPath);
    }
  }

  return { profile, rooms, collections };
}

export async function saveUserProfile(
  uid: string,
  profile: UserProfileState,
  existsInCloud: boolean
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const sanitizedName = clampString(profile.avatarName, 32) || 'Matheus';
  const sanitizedMotto = clampString(profile.avatarMotto, 80);

  const basePayload = {
    avatarName: sanitizedName,
    avatarMotto: sanitizedMotto,
    avatarConfig: {
      skin: clampString(profile.avatarConfig.skin, 16),
      hairStyle: profile.avatarConfig.hairStyle,
      hairColor: clampString(profile.avatarConfig.hairColor, 16),
      outfitStyle: profile.avatarConfig.outfitStyle,
      outfitColor: clampString(profile.avatarConfig.outfitColor, 16),
      pantsColor: clampString(profile.avatarConfig.pantsColor, 16),
      accessory: profile.avatarConfig.accessory,
    },
    activeRoomId: profile.activeRoomId,
    operatingMode: profile.operatingMode,
    secretUnlocked: Boolean(profile.secretUnlocked),
    npcsEnabled: typeof profile.npcsEnabled === 'boolean' ? profile.npcsEnabled : true,
    lightsMap: {
      forum: Boolean(profile.lightsMap.forum),
      lab: Boolean(profile.lightsMap.lab),
      academy: Boolean(profile.lightsMap.academy),
      studio: Boolean(profile.lightsMap.studio),
      living: Boolean(profile.lightsMap.living),
      garden: Boolean(profile.lightsMap.garden),
      observatory: Boolean(profile.lightsMap.observatory),
      secret: Boolean(profile.lightsMap.secret),
    },
    updatedAt: serverTimestamp(),
  };

  try {
    if (!existsInCloud) {
      await setDoc(ref, {
        ownerId: uid,
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, basePayload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existsInCloud ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function saveRoomLayout(
  uid: string,
  roomId: RoomId,
  furniture: PlacedFurniture[]
): Promise<void> {
  const path = `users/${uid}/rooms/${roomId}`;
  const ref = doc(db, 'users', uid, 'rooms', roomId);
  const cleanFurniture = sanitizeFurnitureList(furniture);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        roomId,
        furniture: cleanFurniture,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        furniture: cleanFurniture,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertCollectionItem(
  uid: string,
  item: CollectionItem,
  isNew: boolean
): Promise<void> {
  const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `item_${Date.now()}`;
  const path = `users/${uid}/collections/${safeId}`;
  const ref = doc(db, 'users', uid, 'collections', safeId);

  const payload = {
    collectionType: item.collectionType,
    title: clampString(item.title, 90) || 'Sem título',
    subtitle: clampString(item.subtitle, 90),
    description: clampString(item.description, 500),
    tag: clampString(item.tag, 40),
    dateLabel: clampString(item.dateLabel, 40),
    featured: Boolean(item.featured),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, payload);
      }
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deleteCollectionItem(
  uid: string,
  itemId: string
): Promise<void> {
  const path = `users/${uid}/collections/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'collections', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
