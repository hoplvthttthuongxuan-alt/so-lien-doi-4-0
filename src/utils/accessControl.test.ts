import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  canModifyAccount,
  isBootstrappedAdminEmail,
  isValidEmail,
  mergeUsersAndInvites,
  normalizeEmail,
  resolveOfficialLoginAccess,
} from './accessControl.ts';

test('normalizeEmail & isValidEmail handle whitespace, casing, and invalid inputs', () => {
  assert.equal(normalizeEmail('  GiaoVien.4A@Gmail.COM  '), 'giaovien.4a@gmail.com');
  assert.equal(isValidEmail('leminhhuy242@gmail.com'), true);
  assert.equal(isValidEmail('  HOPLV.THTTTHUONGXUAN@GMAIL.COM '), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('a@b'), false);
});

test('bootstrapped owner admin email is recognized case-insensitively', () => {
  assert.equal(isBootstrappedAdminEmail(BOOTSTRAPPED_ADMIN_EMAIL), true);
  assert.equal(isBootstrappedAdminEmail('  HOPLV.THTTTHUONGXUAN@GMAIL.COM '), true);
  assert.equal(isBootstrappedAdminEmail('other@gmail.com'), false);
});

test('resolveOfficialLoginAccess allows project owner first-time admin bootstrap', () => {
  const res = resolveOfficialLoginAccess({
    email: 'HOPLV.THTTTHUONGXUAN@gmail.com',
    emailVerified: true,
    firebaseDisplayName: 'Chủ dự án',
    existingUser: null,
    invite: null,
  });
  assert.equal(res.allowed, true);
  if (res.allowed) {
    assert.equal(res.source, 'bootstrap_admin');
    assert.equal(res.role, 'admin');
  }
});

test('resolveOfficialLoginAccess blocks unauthorized or unverified Google accounts', () => {
  const unauth = resolveOfficialLoginAccess({
    email: 'stranger@gmail.com',
    emailVerified: true,
    existingUser: null,
    invite: null,
  });
  assert.equal(unauth.allowed, false);
  if (!unauth.allowed) {
    assert.equal(unauth.reason, 'not_authorized');
  }

  const unverified = resolveOfficialLoginAccess({
    email: BOOTSTRAPPED_ADMIN_EMAIL,
    emailVerified: false,
    existingUser: null,
    invite: null,
  });
  assert.equal(unverified.allowed, false);
  if (!unverified.allowed) {
    assert.equal(unverified.reason, 'unverified_email');
  }
});

test('resolveOfficialLoginAccess activates invited teacher with exact role and classes', () => {
  const res = resolveOfficialLoginAccess({
    email: 'gvcn4a@gmail.com',
    emailVerified: true,
    firebaseDisplayName: 'Cô Nguyễn Thị Lan',
    existingUser: null,
    invite: {
      displayName: 'Nguyễn Thị Lan',
      role: 'gvcn',
      assignedClassIds: ['cls_4a', 'cls_4b'],
      active: true,
    },
  });
  assert.equal(res.allowed, true);
  if (res.allowed) {
    assert.equal(res.source, 'invite');
    assert.equal(res.role, 'gvcn');
    assert.deepEqual(res.assignedClassIds, ['cls_4a', 'cls_4b']);
  }
});

test('resolveOfficialLoginAccess rejects locked accounts and locked invites', () => {
  const lockedExisting = resolveOfficialLoginAccess({
    email: 'gvcn4a@gmail.com',
    emailVerified: true,
    existingUser: {
      displayName: 'Cô Lan',
      role: 'gvcn',
      assignedClassIds: ['cls_4a'],
      active: false,
    },
  });
  assert.equal(lockedExisting.allowed, false);
  if (!lockedExisting.allowed) {
    assert.equal(lockedExisting.reason, 'account_locked');
  }

  const lockedInvite = resolveOfficialLoginAccess({
    email: 'gvcn5a@gmail.com',
    emailVerified: true,
    existingUser: null,
    invite: {
      displayName: 'Thầy Nam',
      role: 'gvcn',
      assignedClassIds: ['cls_5a'],
      active: false,
    },
  });
  assert.equal(lockedInvite.allowed, false);
  if (!lockedInvite.allowed) {
    assert.equal(lockedInvite.reason, 'account_locked');
  }
});

test('mergeUsersAndInvites deduplicates claimed invites and tracks pending/locked states', () => {
  const rows = mergeUsersAndInvites(
    [
      {
        uid: 'uid_owner',
        displayName: 'Admin Gốc',
        email: BOOTSTRAPPED_ADMIN_EMAIL,
        role: 'admin',
        assignedClassIds: [],
        active: true,
      },
      {
        uid: 'uid_tpt',
        displayName: 'Lê Minh Huy',
        email: 'leminhhuy242@gmail.com',
        role: 'tpt',
        assignedClassIds: [],
        active: false,
      },
    ],
    [
      {
        email: 'leminhhuy242@gmail.com',
        displayName: 'Lê Minh Huy',
        role: 'tpt',
        assignedClassIds: [],
        active: false,
        claimedUid: 'uid_tpt',
      },
      {
        email: 'gvcn.moi@gmail.com',
        displayName: 'Cô Mai',
        role: 'gvcn',
        assignedClassIds: ['cls_3a'],
        active: true,
        claimedUid: '',
      },
    ]
  );

  assert.equal(rows.length, 3);
  assert.equal(rows[0].isOwnerAdmin, true);
  assert.equal(rows[0].status, 'active');
  assert.equal(rows[1].status, 'locked');
  assert.equal(rows[2].status, 'pending_invite');
  assert.equal(rows[2].inviteEmail, 'gvcn.moi@gmail.com');
});

test('canModifyAccount protects owner admin and self while allowing admin to manage others', () => {
  const ownerRow = {
    key: 'user:uid_owner',
    uid: 'uid_owner',
    displayName: 'Chủ dự án',
    email: BOOTSTRAPPED_ADMIN_EMAIL,
    role: 'admin' as const,
    assignedClassIds: [],
    active: true,
    status: 'active' as const,
    isOwnerAdmin: true,
  };
  const teacherRow = {
    key: 'invite:gv@gmail.com',
    inviteEmail: 'gv@gmail.com',
    displayName: 'Cô Hoa',
    email: 'gv@gmail.com',
    role: 'gvcn' as const,
    assignedClassIds: ['cls_2a'],
    active: true,
    status: 'pending_invite' as const,
    isOwnerAdmin: false,
  };

  assert.equal(
    canModifyAccount({ actorRole: 'admin', actorUid: 'uid_other_admin', target: ownerRow, action: 'toggle_active' }).allowed,
    false
  );
  assert.equal(
    canModifyAccount({ actorRole: 'admin', actorUid: 'uid_owner', target: teacherRow, action: 'toggle_active' }).allowed,
    true
  );
  assert.equal(
    canModifyAccount({ actorRole: 'tpt', actorUid: 'uid_tpt', target: teacherRow, action: 'change_role' }).allowed,
    false
  );
});
