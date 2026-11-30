import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf-8');

describe('Firestore security rules (Two-Role Customer & Employee)', () => {
  it('enforces global default-deny safety net at the root', () => {
    expect(rulesText).toContain('match /{document=**}');
    expect(rulesText).toContain('allow read, write: if false;');
  });

  it('includes public test/connection ping rule', () => {
    expect(rulesText).toContain('match /test/connection');
    expect(rulesText).toContain('allow get: if true;');
  });

  it('isolates PII collections (users, bookings, payments, contactMessages)', () => {
    expect(rulesText).toMatch(/match \/users\/\{userId\}[\s\S]*allow get: if isValidId\(userId\) && \(isOwner\(userId\) \|\| isPlatformOperator\(\)\)/);
    expect(rulesText).toMatch(/match \/payments\/\{paymentId\}[\s\S]*allow get: if isValidId\(paymentId\) && \(/);
    expect(rulesText).toMatch(/match \/contactMessages\/\{messageId\}[\s\S]*allow get, list: if isPlatformOperator\(\)/);
  });

  it('allows only Customer and Employee roles and blocks requires_configuration on booking/payment creation', () => {
    expect(rulesText).toContain("incoming().role == 'customer' || (incoming().role == 'employee' && isPlatformOperator())");
    expect(rulesText).toContain("incoming().paymentStatus == 'pending'");
    expect(rulesText).toContain("incoming().status == 'pending'");
    expect(rulesText).toContain('existsAfter(/databases/$(database)/documents/slotReservations/$(incoming().slotLockKey))');
  });

  it('allows assigned Employees to manage jobs, shifts, and Cash at Workshop settlements', () => {
    expect(rulesText).toContain("existing().mechanicUid == request.auth.uid");
    expect(rulesText).toContain("existing().paymentMethod == 'cash'");
    expect(rulesText).toContain("incoming().diff(existing()).affectedKeys().hasOnly(['available', 'workingDays', 'shiftStart', 'shiftEnd', 'updatedAt'])");
  });

  it('restricts reviews creation strictly to Completed bookings owned by the reviewer', () => {
    expect(rulesText).toContain("get(/databases/$(database)/documents/bookings/$(incoming().bookingId)).data.customerId == request.auth.uid");
    expect(rulesText).toContain("get(/databases/$(database)/documents/bookings/$(incoming().bookingId)).data.status == 'Completed'");
  });

  it('completely disables loyaltyTransactions read/write', () => {
    expect(rulesText).toMatch(/match \/loyaltyTransactions\/\{txId\}[\s\S]*allow read, write: if false;/);
  });
});
