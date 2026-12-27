/**
 * Security test specification verifying the Dirty Dozen adversarial payloads
 * against NEXUS Firestore rules.
 */
export interface AdversarialCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read',
    operation: 'get',
    path: '/users/userA',
    authUid: null,
    emailVerified: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User Profile Read',
    operation: 'get',
    path: '/users/userA',
    authUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Profile Create',
    operation: 'create',
    path: '/users/userA',
    authUid: 'userA',
    emailVerified: false,
    payload: { ownerId: 'userA', avatarName: 'Matheus' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity Spoofing in ownerId',
    operation: 'create',
    path: '/users/userA',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userB', avatarName: 'Matheus' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Ghost Field Injection',
    operation: 'create',
    path: '/users/userA',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', avatarName: 'Matheus', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Oversized Avatar Name String',
    operation: 'update',
    path: '/users/userA',
    authUid: 'userA',
    emailVerified: true,
    payload: { avatarName: 'A'.repeat(200) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Invalid Collection Document ID',
    operation: 'create',
    path: '/users/userA/collections/bad$id',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', title: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphaned Room Layout Write Without Parent Profile',
    operation: 'create',
    path: '/users/ghostUser/rooms/forum',
    authUid: 'ghostUser',
    emailVerified: true,
    payload: { ownerId: 'ghostUser', roomId: 'forum', furniture: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Furniture Array Type Poisoning',
    operation: 'create',
    path: '/users/userA/rooms/forum',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', roomId: 'forum', furniture: ['not-a-map'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable createdAt Tampering',
    operation: 'update',
    path: '/users/userA/collections/origo_1',
    authUid: 'userA',
    emailVerified: true,
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery on Create',
    operation: 'create',
    path: '/users/userA/collections/origo_99',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', collectionType: 'origo', title: 'Test', createdAt: 12345 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-User Collection List Scraping',
    operation: 'list',
    path: '/users/userA/collections',
    authUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
];
