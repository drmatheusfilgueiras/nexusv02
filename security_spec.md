# NEXUS Firestore Security Specification

## 1. Data Invariants
1. Every document in `/users/{userId}` must belong exclusively to the authenticated, email-verified user (`request.auth.uid == userId && data.ownerId == request.auth.uid`).
2. Subcollections `/users/{userId}/rooms/{roomId}` and `/users/{userId}/collections/{itemId}` cannot exist or be modified unless the parent `/users/{userId}` document exists and its `ownerId` matches `request.auth.uid` (Master Gate).
3. `ownerId` and `createdAt` are strictly immutable after creation; `createdAt` and `updatedAt` must always equal `request.time`.
4. All strings have explicit `.size()` bounds matching `firebase-blueprint.json`; `furniture` arrays are bounded to `<= 60` map entries; no shadow/unknown keys are permitted.
5. `allow list` rules explicitly enforce `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/uid_a` with `auth: null`.
2. **Cross-User Read**: `GET /users/uid_a` as `uid_b`.
3. **Unverified Email Write**: `CREATE /users/uid_a` with `email_verified: false`.
4. **Owner Spoofing**: `CREATE /users/uid_a` with `ownerId: "uid_b"`.
5. **Shadow / Ghost Field Injection**: `CREATE /users/uid_a` including `isAdmin: true`.
6. **Oversized String Poisoning**: `UPDATE /users/uid_a` with `avatarName` of length 500.
7. **ID Poisoning**: `CREATE /users/uid_a/collections/../../invalid$id` with illegal characters.
8. **Orphaned Subcollection Write**: `CREATE /users/uid_a/rooms/forum` when `/users/uid_a` does not exist.
9. **Furniture Array Exhaustion**: `CREATE /users/uid_a/rooms/forum` with 65 furniture items or non-map element `[ "bad" ]`.
10. **Immutable Field Tampering**: `UPDATE /users/uid_a/collections/origo_1` attempting to mutate `createdAt` or `ownerId`.
11. **Client Timestamp Forgery**: `CREATE /users/uid_a/collections/origo_2` with client-supplied `createdAt` != `request.time`.
12. **Blanket List Scraping**: `LIST /users/uid_a/collections` as `uid_b`.
