import { UserAccount, UserInvite, UserRole } from '../types/domain';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'hoplv.thttthuongxuan@gmail.com';

export const VALID_ROLES: readonly UserRole[] = [
  'admin',
  'bgh',
  'tpt',
  'gvcn',
  'bch',
  'sao_do',
] as const;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  return (
    normalized.length >= 5 &&
    normalized.length <= 200 &&
    /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(normalized)
  );
}

export function isBootstrappedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return normalizeEmail(email) === BOOTSTRAPPED_ADMIN_EMAIL;
}

export type LoginResolution =
  | { allowed: true; source: 'existing_user'; role: UserRole; assignedClassIds: string[]; displayName: string }
  | { allowed: true; source: 'bootstrap_admin'; role: 'admin'; assignedClassIds: string[]; displayName: string }
  | { allowed: true; source: 'invite'; role: UserRole; assignedClassIds: string[]; displayName: string }
  | { allowed: false; reason: 'unverified_email' | 'account_locked' | 'not_authorized'; message: string };

/**
 * Pure zero-trust login resolver used both on the client and in unit tests.
 * Never permits self-selecting admin role in official Firebase mode.
 */
export function resolveOfficialLoginAccess(params: {
  email: string | null | undefined;
  emailVerified: boolean;
  firebaseDisplayName?: string | null;
  existingUser?: {
    displayName: string;
    role: UserRole;
    assignedClassIds?: string[];
    active: boolean;
  } | null;
  invite?: {
    displayName: string;
    role: UserRole;
    assignedClassIds?: string[];
    active: boolean;
  } | null;
}): LoginResolution {
  const email = normalizeEmail(params.email || '');
  if (!email || !params.emailVerified) {
    return {
      allowed: false,
      reason: 'unverified_email',
      message:
        'Tài khoản Google chưa xác minh email. Vui lòng sử dụng tài khoản Google đã xác minh để truy cập dữ liệu chính thức.',
    };
  }

  const isOwnerAdmin = isBootstrappedAdminEmail(email);

  if (params.existingUser) {
    if (!params.existingUser.active && !isOwnerAdmin) {
      return {
        allowed: false,
        reason: 'account_locked',
        message:
          'Tài khoản của bạn hiện đang bị Quản trị viên tạm khóa. Vui lòng liên hệ Quản trị viên hoặc Tổng phụ trách Đội để được mở khóa.',
      };
    }
    return {
      allowed: true,
      source: 'existing_user',
      role: isOwnerAdmin ? 'admin' : params.existingUser.role,
      assignedClassIds: Array.isArray(params.existingUser.assignedClassIds)
        ? params.existingUser.assignedClassIds
        : [],
      displayName: params.existingUser.displayName || params.firebaseDisplayName || 'Người dùng',
    };
  }

  if (isOwnerAdmin) {
    return {
      allowed: true,
      source: 'bootstrap_admin',
      role: 'admin',
      assignedClassIds: [],
      displayName: params.firebaseDisplayName || 'Quản trị viên Liên đội',
    };
  }

  if (params.invite) {
    if (!params.invite.active) {
      return {
        allowed: false,
        reason: 'account_locked',
        message:
          'Email của bạn đã được khai báo nhưng hiện đang bị Quản trị viên tạm khóa. Vui lòng liên hệ Quản trị viên để mở khóa.',
      };
    }
    return {
      allowed: true,
      source: 'invite',
      role: params.invite.role,
      assignedClassIds: Array.isArray(params.invite.assignedClassIds)
        ? params.invite.assignedClassIds
        : [],
      displayName: params.firebaseDisplayName || params.invite.displayName || email.split('@')[0],
    };
  }

  return {
    allowed: false,
    reason: 'not_authorized',
    message:
      `Tài khoản Google (${email}) chưa được Quản trị viên Liên đội cấp quyền truy cập dữ liệu chính thức. Vui lòng liên hệ Quản trị viên để thêm email vào hệ thống hoặc chọn Chế độ DEMO để trải nghiệm.`,
  };
}

export interface ManagedAccountRow {
  key: string;
  uid?: string;
  inviteEmail?: string;
  displayName: string;
  email: string;
  role: UserRole;
  assignedClassIds: string[];
  active: boolean;
  status: 'active' | 'pending_invite' | 'locked';
  isOwnerAdmin: boolean;
}

/**
 * Merges active /users profiles and pre-provisioned /userInvites into a single unified list
 * for Admin account management without duplicates.
 */
export function mergeUsersAndInvites(
  users: UserAccount[],
  invites: UserInvite[]
): ManagedAccountRow[] {
  const rows: ManagedAccountRow[] = [];
  const claimedUids = new Set<string>();
  const matchedEmails = new Set<string>();

  const inviteByUid = new Map<string, UserInvite>();
  const inviteByEmail = new Map<string, UserInvite>();
  for (const inv of invites) {
    const norm = normalizeEmail(inv.email);
    inviteByEmail.set(norm, inv);
    if (inv.claimedUid) {
      inviteByUid.set(inv.claimedUid, inv);
    }
  }

  for (const u of users) {
    const matchedInvite =
      inviteByUid.get(u.uid) || (u.email ? inviteByEmail.get(normalizeEmail(u.email)) : undefined);
    const resolvedEmail = normalizeEmail(u.email || matchedInvite?.email || '');
    if (resolvedEmail) matchedEmails.add(resolvedEmail);
    claimedUids.add(u.uid);

    rows.push({
      key: `user:${u.uid}`,
      uid: u.uid,
      inviteEmail: matchedInvite ? normalizeEmail(matchedInvite.email) : resolvedEmail || undefined,
      displayName: u.displayName || matchedInvite?.displayName || 'Người dùng',
      email: resolvedEmail || u.email || '',
      role: u.role,
      assignedClassIds: Array.isArray(u.assignedClassIds) ? u.assignedClassIds : [],
      active: Boolean(u.active),
      status: u.active ? 'active' : 'locked',
      isOwnerAdmin: isBootstrappedAdminEmail(resolvedEmail),
    });
  }

  for (const inv of invites) {
    const norm = normalizeEmail(inv.email);
    if (matchedEmails.has(norm)) continue;
    if (inv.claimedUid && claimedUids.has(inv.claimedUid)) continue;

    rows.push({
      key: `invite:${norm}`,
      inviteEmail: norm,
      displayName: inv.displayName,
      email: norm,
      role: inv.role,
      assignedClassIds: Array.isArray(inv.assignedClassIds) ? inv.assignedClassIds : [],
      active: Boolean(inv.active),
      status: inv.active ? 'pending_invite' : 'locked',
      isOwnerAdmin: isBootstrappedAdminEmail(norm),
    });
  }

  return rows;
}

export function canModifyAccount(params: {
  actorRole: UserRole;
  actorUid: string;
  target: ManagedAccountRow;
  action: 'change_role' | 'change_classes' | 'toggle_active' | 'revoke';
}): { allowed: boolean; reason?: string } {
  if (params.actorRole !== 'admin') {
    return { allowed: false, reason: 'Chỉ Quản trị viên mới có quyền quản lý tài khoản.' };
  }
  const isSelf = Boolean(params.target.uid && params.target.uid === params.actorUid);
  if (params.target.isOwnerAdmin && (params.action === 'toggle_active' || params.action === 'revoke' || params.action === 'change_role')) {
    return { allowed: false, reason: 'Không thể khóa, hạ quyền hoặc thu hồi tài khoản Quản trị viên gốc của chủ dự án.' };
  }
  if (isSelf && (params.action === 'toggle_active' || params.action === 'revoke' || params.action === 'change_role')) {
    return { allowed: false, reason: 'Không thể tự khóa, hạ quyền hoặc thu hồi chính tài khoản đang đăng nhập.' };
  }
  return { allowed: true };
}
