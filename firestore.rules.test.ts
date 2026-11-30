/**
 * Payload-First Security Verification Cases ("Dirty Dozen") for OgunGreen Farms Firestore Rules.
 * Matches invariants enforced in firestore.rules and firebase-blueprint.json.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'create' | 'update' | 'get' | 'list';
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Order Create',
    collectionPath: 'orders/ord-shadow-1',
    operation: 'create',
    payload: {
      id: 'ord-shadow-1',
      orderNumber: 'OGF-9991',
      customerName: 'Test Buyer',
      customerPhone: '+2348011111111',
      deliveryZone: 'Farm Pickup (Abeokuta–Sagamu)',
      deliveryAddress: 'Abeokuta',
      paymentMethod: 'Pay on Delivery',
      transferReference: '',
      receiptImageUrl: '',
      items: [{ feedId: 'feed-grower-50', name: 'Grower', bagWeightKg: 50, quantity: 1, unitPriceNaira: 28900 }],
      deliveryFeeNaira: 0,
      totalNaira: 28900,
      status: 'Pending',
      isPaid: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidFeedOrder: keys().hasOnly(...)',
  },
  {
    id: 2,
    name: 'Order Status Escalation on Create',
    collectionPath: 'orders/ord-status-1',
    operation: 'create',
    payload: { status: 'Confirmed' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'orders allow create: incoming().status == "Pending"',
  },
  {
    id: 3,
    name: 'Client-Forged Timestamp on Create',
    collectionPath: 'orders/ord-time-1',
    operation: 'create',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'orders allow create: incoming().createdAt == request.time',
  },
  {
    id: 4,
    name: 'Unverified Admin Email Spoof',
    collectionPath: 'pigs/pig-spoof-1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isAdmin(): request.auth.token.email_verified == true',
  },
  {
    id: 5,
    name: 'Non-Admin PII Scraping on Orders',
    collectionPath: 'orders',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'orders allow list: isAdmin()',
  },
  {
    id: 6,
    name: 'Non-Admin PII Scraping on Inquiries',
    collectionPath: 'inquiries/inq-1',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'inquiries allow get: isAdmin()',
  },
  {
    id: 7,
    name: 'Orphaned Livestock Inquiry (Missing Pig)',
    collectionPath: 'inquiries/inq-orphan-1',
    operation: 'create',
    payload: { pigId: 'nonexistent-pig-999' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'inquiries allow create: exists(/databases/$(database)/documents/pigs/$(incoming().pigId))',
  },
  {
    id: 8,
    name: 'Path Variable ID Poisoning',
    collectionPath: `orders/${'a'.repeat(200)}`,
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(orderId): id.size() <= 128 && id.matches("^[a-zA-Z0-9_\\\\-]+$")',
  },
  {
    id: 9,
    name: 'Unbounded Order Items Array (>20 items)',
    collectionPath: 'orders/ord-bulk-25',
    operation: 'create',
    payload: { itemsCount: 25 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidFeedOrder: data.items.size() <= 20',
  },
  {
    id: 10,
    name: 'Self-Assigned Admin Escalation',
    collectionPath: 'admins/attacker-uid',
    operation: 'create',
    payload: { email: 'attacker@example.com' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'admins allow write: if false',
  },
  {
    id: 11,
    name: 'Non-Admin Feed Price Tampering',
    collectionPath: 'feeds/feed-grower-50',
    operation: 'update',
    payload: { priceNaira: 1 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'feeds allow update: isAdmin()',
  },
  {
    id: 12,
    name: 'Immutable Field Mutation on Order Update',
    collectionPath: 'orders/ord-1',
    operation: 'update',
    payload: { orderNumber: 'OGF-FORGED', status: 'Confirmed' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'orders allow update: affectedKeys().hasOnly(["status"]) && incoming().orderNumber == existing().orderNumber',
  },
];
