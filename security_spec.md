# OgunGreen Farms — Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unspecified document path defaults to deny for both reads and writes.
2. **Admin Identity Integrity**: Admin access is restricted to verified Firebase Auth accounts whose verified email matches `thomaspascal079@gmail.com` or whose UID exists in `/admins/{uid}` (`request.auth.token.email_verified == true` enforced).
3. **Catalog Write Protection**: Only verified admins can create, update, or delete `/site_config/main`, `/pigs/{pigId}`, `/feeds/{feedId}`, and `/gallery/{photoId}`.
4. **PII Isolation**: `/orders/{orderId}`, `/inquiries/{inquiryId}`, and `/sales_records/{saleId}` contain customer phone numbers, names, and delivery/counterparty details. `get` and `list` are strictly restricted to `isAdmin()`. `/stock_movements/{movementId}` is also admin-only so internal farm inventory flows remain private.
5. **Initial Workflow State Lock**: Public order creation MUST start with `status == 'Pending'` and `createdAt == request.time`. Public inquiry creation MUST start with `status == 'New'`, `createdAt == request.time`, and reference an existing `/pigs/{pigId}` document (`exists(...)`).
6. **Immutable Audit & Identifiers**: Once created, `orderNumber`, `createdAt`, `referenceCode`, `receiptNumber`, `recordedBy`, and `pigId` cannot be mutated. Orders, inquiries, sales records, and stock movements cannot be deleted from client SDKs (`allow delete: if false`) so closed, pending, and completed records remain permanently auditable.
7. **Strict Shape & Size Bounds**: Every document checks `keys().hasAll(...)` + `keys().hasOnly(...)`, regex-guarded document IDs (`^[a-zA-Z0-9_-]+$`), and explicit string `.size()` / bounded list limits (`items.size() <= 20`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Order Create**: Attacker sends valid order + `{ "isPaid": true }` -> Rejected by `keys().hasOnly(...)`.
2. **Order Status Escalation on Create**: Attacker submits new order with `{ "status": "Confirmed" }` -> Rejected because `create` mandates `status == 'Pending'`.
3. **Order Backdated Timestamp**: Attacker submits order with client-forged `createdAt` not equal to `request.time` -> Rejected by temporal integrity rule.
4. **Unverified Admin Email Spoof**: Attacker signs in with `email == "thomaspascal079@gmail.com"` where `email_verified == false` -> Rejected by `request.auth.token.email_verified == true`.
5. **Non-Admin PII Scraping (`orders`)**: Customer calls `get` or `list` on `/orders` -> Rejected because `isAdmin()` is required.
6. **Non-Admin PII Scraping (`inquiries`)**: Customer calls `get` or `list` on `/inquiries` -> Rejected because `isAdmin()` is required.
7. **Orphaned Livestock Inquiry**: Attacker creates inquiry referencing non-existent `pigId: "fake-pig-999"` -> Rejected by `exists(/databases/$(database)/documents/pigs/$(incoming().pigId))`.
8. **ID Poisoning (1.5KB Document ID)**: Attacker attempts `create` at `/orders/<1500-char-id>` or special characters `../admin` -> Rejected by `isValidId()`.
9. **Unbounded Items Array (Denial of Wallet)**: Attacker submits order with 25 line items in `items` -> Rejected by `items.size() >= 1 && items.size() <= 20`.
10. **Self-Assigned Admin Escalation**: Non-admin tries to write `/admins/{theirUid}` -> Rejected (`allow write: if false`).
11. **Public Catalog Tampering**: Non-admin tries to lower a feed bag price on `/feeds/feed-grower-50` -> Rejected (`isAdmin()` required).
12. **Terminal State Rollback / Mutation of Immutable Fields**: Attempt to mutate `orderNumber` or `createdAt` during an order status update -> Rejected by immutability & `affectedKeys().hasOnly(['status'])`.
