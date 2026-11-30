# AutoCare Pro — Security Specification (Phase 0)

## 1. Data Invariants

1. **Identity & Privilege Escalation**: A customer creating `/users/{userId}` can only assign `role: 'customer'` (except the verified bootstrapped admin email `rabsah404@gmail.com` with `email_verified == true`) and can never mutate `role`, `loyaltyPoints`, or `accountStatus`. Only admins can write `/staffRoles/{userId}`.
2. **PII Isolation**: `/users/{userId}`, `/vehicles/{vehicleId}`, `/bookings/{bookingId}`, `/payments/{paymentId}`, `/notifications/{notificationId}`, `/loyaltyTransactions/{txId}`, `/maintenanceReminders/{reminderId}`, and `/contactMessages/{messageId}` contain PII or private user data and are never readable by unrelated customers.
3. **Scheduling & Double-Booking Integrity**: Public slot availability uses `/slotReservations/{lockKey}` which stores zero PII (`locationId`, `date`, `timeSlot`, `durationMins`, `bayIndex`, `mechanicId`, `status`). Creating a `/bookings/{bookingId}` document requires an atomic write alongside its `/slotReservations/{lockKey}` document (`existsAfter`), and updating/creating a reservation validates `customerId == request.auth.uid`.
4. **Vehicle Ownership**: A vehicle can only be created, read, updated, or deleted by `ownerId == request.auth.uid`, an admin, or a service manager (with mechanic read access for assigned service work).
5. **Verified Service Reviews**: A customer may only create `/reviews/{reviewId}` if they reference an existing `/bookings/{bookingId}` owned by `request.auth.uid` whose status is `Completed`.
6. **Booking Terminal State Locking**: Once a booking reaches `Completed` or `Cancelled`, non-admin/non-staff clients cannot alter status or financial totals; mechanics can only progress assigned jobs through the validated workflow states.
7. **System & Catalog Integrity**: Services, packages, workshop locations, coupons, and settings can only be mutated by admins or service managers.

## 2. The "Dirty Dozen" Attack Payloads

1. **Self-Role Escalation**: `POST /users/{uid}` with `{ role: "admin", loyaltyPoints: 99999 }` by non-admin -> `PERMISSION_DENIED`.
2. **Ghost Field Injection on Profile Update**: `PATCH /users/{uid}` with `{ displayName: "Alex", isAdmin: true }` -> `PERMISSION_DENIED`.
3. **Spoofed Admin Email (Unverified)**: Request with `token.email == "rabsah404@gmail.com"` and `email_verified == false` -> `PERMISSION_DENIED`.
4. **Blanket Booking Scrape**: Unfiltered `list` query on `/bookings` by a customer -> `PERMISSION_DENIED` unless filtered by `customerId == request.auth.uid`.
5. **Cross-Tenant Vehicle Hijack**: Customer B attempting `get` or `update` on Customer A's `/vehicles/{vehicleId}` -> `PERMISSION_DENIED`.
6. **ID Poisoning / Resource Exhaustion**: Writing `/vehicles/a...200chars` or passing a 50KB `notes` string on booking -> `PERMISSION_DENIED`.
7. **Orphan Booking Without Slot Lock**: Creating `/bookings/{bookingId}` without atomically creating `/slotReservations/{lockKey}` -> `PERMISSION_DENIED`.
8. **Fake Verified Review**: Creating `/reviews/{reviewId}` referencing a `Pending` or another user's booking -> `PERMISSION_DENIED`.
9. **Post-Completion Price Tampering**: Customer updating `totalAmount: 0` or changing `paymentStatus: "paid"` on an existing booking -> `PERMISSION_DENIED`.
10. **Unauthorized Mechanic Status Jump**: Customer updating `status: "Completed"` on their own booking -> `PERMISSION_DENIED`.
11. **Contact Inbox Read Leak**: Customer listing `/contactMessages` -> `PERMISSION_DENIED`.
12. **Timestamp Forgery**: Creating a review or booking with a backdated `createdAt` not matching `request.time` -> `PERMISSION_DENIED`.
