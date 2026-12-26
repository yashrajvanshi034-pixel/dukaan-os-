# DukaanOS Firestore Security Specification

## 1. Data Invariants
1. Every document under `/shops/{userId}` and its subcollections belongs exclusively to the verified user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. Shop PII (`phone`, `email`, `address`, `gstin`) and customer PII (`customerPhone`, `customerAddress`, `customerGstin`) are never readable by any other authenticated or unauthenticated user.
3. All document IDs (`userId`, `assetId`, `deviceId`, `pendingId`, `billId`, `entryId`) must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.
4. All `ownerId` fields must strictly equal `request.auth.uid` on create and remain immutable on update.
5. `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on create and update.
6. Every string field enforces an explicit `.size()` bound, every number enforces numeric bounds, and `Bill.items` is bounded (`size() >= 1 && size() <= 50`) with map element check (`items[0] is map`).
7. Subcollection documents (`devices`, `pending`, `bills`, `history`, `assets`) require the parent `/shops/{userId}` document to exist (or be created atomically via `existsAfter`).
8. Bills and history entries are append-only (no client `update`), and all `allow list` queries strictly enforce `resource.data.ownerId == request.auth.uid` alongside verified path ownership.

## 2. Dirty Dozen Attack Payloads
1. **Unauthenticated read/write**: Reading `/shops/userA/bills/bill1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-user PII get**: User B reading `/shops/userA` (contains `phone`, `email`, `address`, `gstin`) -> `PERMISSION_DENIED`.
3. **Cross-user list scraping**: User B listing `/shops/userA/bills` -> `PERMISSION_DENIED`.
4. **Unverified email spoof**: User A with `email_verified: false` writing `/shops/userA/devices/d1` -> `PERMISSION_DENIED`.
5. **Owner ID spoofing**: User A creating `/shops/userA/devices/d1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
6. **Shadow/ghost field injection**: User A creating `/shops/userA` with an extra `isAdmin: true` field -> `PERMISSION_DENIED`.
7. **ID poisoning**: User A creating `/shops/userA/devices/${"a".repeat(200)}` -> `PERMISSION_DENIED`.
8. **Value poisoning on update**: User A updating `sellingPrice` on a device to `-100` or `"free"` -> `PERMISSION_DENIED`.
9. **Immutable field tampering**: User A updating `createdAt` or `ownerId` on `/shops/userA/devices/d1` -> `PERMISSION_DENIED`.
10. **Client timestamp forgery**: User A creating `/shops/userA/bills/b1` with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
11. **Unbounded array / invalid bill items**: User A creating `/shops/userA/bills/b1` with `items: []` or 51 items -> `PERMISSION_DENIED`.
12. **Mutating finalized bill or history entry**: User A calling `update` on `/shops/userA/bills/b1` or `/shops/userA/history/h1` -> `PERMISSION_DENIED`.
