/**
 * Verification specification for BV Shop Firestore Security Rules.
 * Covers all 12 Dirty Dozen adversarial payloads from security_spec.md.
 */
export const dirtyDozenCases = [
  { id: 1, path: '/admins/attacker', expect: 'PERMISSION_DENIED', reason: 'Non-admin cannot create admin record' },
  { id: 2, path: '/users/u1', expect: 'PERMISSION_DENIED', reason: 'Self-assigning role=admin blocked' },
  { id: 3, path: '/users/u1', expect: 'PERMISSION_DENIED', reason: 'Shadow field isVerified blocked by hasOnly' },
  { id: 4, path: '/users/other/private/info', expect: 'PERMISSION_DENIED', reason: 'PII isolated to owner or admin' },
  { id: 5, path: '/sellers/u1', expect: 'PERMISSION_DENIED', reason: 'Non-admin cannot self-activate seller store' },
  { id: 6, path: '/products/p1', expect: 'PERMISSION_DENIED', reason: 'Cannot forge another sellerId' },
  { id: 7, path: '/products/p1', expect: 'PERMISSION_DENIED', reason: 'Negative price or oversized description blocked' },
  { id: 8, path: `/products/${'a'.repeat(200)}`, expect: 'PERMISSION_DENIED', reason: 'Oversized path ID blocked by isValidId' },
  { id: 9, path: '/orders', expect: 'PERMISSION_DENIED', reason: 'Unscoped list query rejected by resource.data check' },
  { id: 10, path: '/orders/o1', expect: 'PERMISSION_DENIED', reason: 'Delivered/cancelled orders locked for non-admins' },
  { id: 11, path: '/payouts/pay1', expect: 'PERMISSION_DENIED', reason: 'Sellers cannot mark their own payout as paid' },
  { id: 12, path: '/settings/global', expect: 'PERMISSION_DENIED', reason: 'Unverified/non-admin cannot alter store settings' },
] as const;
