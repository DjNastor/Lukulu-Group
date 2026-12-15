import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessApplicationRecord,
  createApplicantDigest,
} from '../../api/_lib/applicationSecurity';
import {
  ACADEMY_PATHWAYS,
  deriveAccountRoles,
  filterStoreProducts,
  FLAGSHIP_ACADEMY_PACKAGE,
  PLATFORM_AUDIT_MATRIX,
  STORE_PRODUCTS,
} from './platformData';

test('filterStoreProducts filters by category and search query accurately', () => {
  const beats = filterStoreProducts(STORE_PRODUCTS, 'beats', '');
  assert.equal(beats.length, 4);
  assert.ok(beats.every((item) => item.divisionCategory === 'beats'));

  const searchIndlela = filterStoreProducts(STORE_PRODUCTS, 'all', 'amapiano');
  assert.ok(searchIndlela.some((item) => item.slug === 'indlela'));

  const vst = filterStoreProducts(STORE_PRODUCTS, 'vst', '');
  assert.equal(vst.length, 2);
  assert.ok(vst.every((item) => item.checkoutMode === 'activation_pending'));
});

test('deriveAccountRoles enforces staff verification strictly from server flag', () => {
  const regularStudent = deriveAccountRoles({
    hasSupabaseSession: true,
    hasGoogleSession: true,
    email: 'student@example.co.za',
    hasMemberships: true,
    hasEntitlements: false,
    hasOrders: true,
    hasApplication: true,
    isStaffVerified: false,
  });
  assert.equal(regularStudent.roles.includes('staff'), false);
  assert.equal(regularStudent.roles.includes('student'), true);
  assert.equal(regularStudent.roles.includes('customer'), true);
  assert.equal(regularStudent.roles.includes('artist'), true);

  const verifiedStaff = deriveAccountRoles({
    hasSupabaseSession: true,
    hasGoogleSession: false,
    email: 'staff@lukulu.co.za',
    hasMemberships: false,
    hasEntitlements: false,
    hasOrders: false,
    hasApplication: false,
    isStaffVerified: true,
  });
  assert.equal(verifiedStaff.roles.includes('staff'), true);
  assert.equal(verifiedStaff.primaryLabel, 'Verified Staff / Admin');
});

test('canAccessApplicationRecord isolates student application records to owner or staff', () => {
  assert.equal(
    canAccessApplicationRecord({ email: 'student1@example.com', isStaff: false }, 'student1@example.com'),
    true,
  );
  assert.equal(
    canAccessApplicationRecord({ email: 'student1@example.com', isStaff: false }, 'other@example.com'),
    false,
  );
  assert.equal(
    canAccessApplicationRecord({ email: 'admin@lukulu.co.za', isStaff: true }, 'other@example.com'),
    true,
  );
  assert.equal(createApplicantDigest('Test@Example.com').length, 16);
});

test('academy flagship package and audit matrix uphold transparent status boundaries', () => {
  assert.equal(FLAGSHIP_ACADEMY_PACKAGE.proposedPriceZar, 10000);
  assert.equal(FLAGSHIP_ACADEMY_PACKAGE.includedItems.length, 10);
  assert.equal(ACADEMY_PATHWAYS.length, 2);
  assert.ok(PLATFORM_AUDIT_MATRIX.some((item) => item.status === 'BLOCKED'));
  assert.ok(PLATFORM_AUDIT_MATRIX.some((item) => item.status === 'PROPOSED'));
});
