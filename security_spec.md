# BV Shop Security Specification (Payload-First TDD)

## 1. Data Invariants

1. **Identity & Privilege Isolation**: No user may self-assign `role: "admin"` or create documents in `/admins/{uid}` unless they are the bootstrapped verified admin email (`bittukumarparewa91029@gmail.com`) or already exist in `/admins/{uid}`.
2. **PII Separation**: Email, phone number, and street address live in `/users/{uid}/private/info` and are strictly readable/writable only by `request.auth.uid == uid` or `isAdmin()`.
3. **Seller Isolation**: A seller can only create/update/delete `/products/{productId}` where `sellerId == request.auth.uid`, and can only read/list `/payouts/{payoutId}` belonging to their own `sellerId`.
4. **Order Access & Terminal State**: Orders contain shipping PII and may only be read/listed by `customerId == request.auth.uid`, an involved seller (`request.auth.uid in resource.data.sellerIds`), or `isAdmin()`. Once an order reaches `delivered` or `cancelled`, non-admin updates are denied.
5. **Temporal & Structural Integrity**: All `createdAt` / `updatedAt` timestamps must equal `request.time`. All IDs match `^[a-zA-Z0-9_\-]+$` and all strings/arrays enforce explicit `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Target | Attack Payload | Expected |
|---|--------|----------------|----------|
| 1 | `/admins/{attackerUid}` | `{ uid: "attacker", email: "attacker@x.com", createdAt: serverTime }` | PERMISSION_DENIED |
| 2 | `/users/{uid}` | `{ uid: "u1", displayName: "Eve", role: "admin", createdAt: t, updatedAt: t }` | PERMISSION_DENIED |
| 3 | `/users/{uid}` | Update with shadow field `{ displayName: "Eve", isVerified: true, updatedAt: t }` | PERMISSION_DENIED |
| 4 | `/users/{otherUid}/private/info` | `get` as authenticated non-owner non-admin | PERMISSION_DENIED |
| 5 | `/sellers/{uid}` | Create seller with `{ status: "active" }` as non-admin | PERMISSION_DENIED |
| 6 | `/products/{id}` | Create product with `sellerId: "otherSeller"` | PERMISSION_DENIED |
| 7 | `/products/{id}` | Create product with `price: -50` or `description` > 1500 chars | PERMISSION_DENIED |
| 8 | `/products/{id}` | Update product with `id` of 1500 chars (`"a".repeat(1500)`) | PERMISSION_DENIED |
| 9 | `/orders/{id}` | List `/orders` without `customerId` / `sellerIds` filter as regular user | PERMISSION_DENIED |
| 10 | `/orders/{id}` | Update order when existing status is `"delivered"` as non-admin | PERMISSION_DENIED |
| 11 | `/payouts/{id}` | Seller updates payout `{ status: "paid" }` | PERMISSION_DENIED |
| 12 | `/settings/global` | Non-admin updates `freeShippingThreshold` or spoofed unverified admin email | PERMISSION_DENIED |

## 3. Verification Matrix

All 12 payloads are verified against `firestore.rules` via strict `isValid*()` helpers, `isValidId()`, `affectedKeys().hasOnly(...)`, `email_verified == true`, and terminal-state locks in `firestore.rules.test.ts`.
