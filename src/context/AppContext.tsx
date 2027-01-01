import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  testFirebaseConnection,
} from '../lib/firebase';
import {
  Achievement,
  ActivityEvent,
  AppDatabaseState,
  AuditLog,
  Campus,
  ClassRoom,
  CompetitionCriterion,
  CompetitionScore,
  DocumentItem,
  DutySchedule,
  NotificationItem,
  ReportRecord,
  RouteId,
  SchoolConfig,
  SchoolYear,
  Student,
  TeamStructureItem,
  UserAccount,
  UserInvite,
  UserRole,
  WorkPlan,
} from '../types/domain';
import { createDemoState, createEmptyOfficialState } from '../data/demoSeed';
import {
  isBootstrappedAdminEmail,
  isValidEmail,
  normalizeEmail,
  resolveOfficialLoginAccess,
} from '../utils/accessControl';

export type AppMode = 'unauthenticated' | 'demo' | 'firebase';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

export interface SyncStatusState {
  state: 'idle' | 'live' | 'syncing' | 'error';
  lastSyncedAt: string | null;
  activeListeners: number;
}

interface AppContextValue {
  mode: AppMode;
  authReady: boolean;
  loadingData: boolean;
  authError: string | null;
  clearAuthError: () => void;
  syncStatus: SyncStatusState;
  firebaseStatus: { ok: boolean; message: string };
  aiStatus: { configured: boolean; message: string };
  currentUser: UserAccount | null;
  activeRoute: RouteId;
  setActiveRoute: (route: RouteId) => void;
  activeSchoolYearId: string;
  setActiveSchoolYearId: (id: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  state: AppDatabaseState;
  showSetupWizard: boolean;
  setShowSetupWizard: (v: boolean) => void;
  // Auth & mode controls
  loginWithGoogle: () => Promise<void>;
  enterDemoMode: (role?: UserRole) => void;
  switchDemoRole: (role: UserRole) => void;
  resetDemoData: () => void;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  // UI feedback
  toasts: ToastMessage[];
  notify: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  confirmDialog: ConfirmDialogState | null;
  askConfirm: (dialog: ConfirmDialogState) => void;
  closeConfirm: () => void;
  // CRUD actions
  updateSchoolConfig: (patch: Partial<SchoolConfig>) => Promise<void>;
  upsertSchoolYear: (item: SchoolYear) => Promise<void>;
  upsertCampus: (item: Campus) => Promise<void>;
  deleteCampus: (id: string) => Promise<void>;
  upsertClass: (item: ClassRoom) => Promise<void>;
  deleteClass: (id: string) => Promise<void>;
  upsertStudent: (item: Student) => Promise<void>;
  bulkAddStudents: (items: Student[]) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  upsertTeamStructure: (item: TeamStructureItem) => Promise<void>;
  deleteTeamStructure: (id: string) => Promise<void>;
  upsertCriterion: (item: CompetitionCriterion) => Promise<void>;
  deleteCriterion: (id: string) => Promise<void>;
  upsertCompetitionScore: (item: CompetitionScore) => Promise<void>;
  deleteCompetitionScore: (id: string) => Promise<void>;
  upsertDutySchedule: (item: DutySchedule) => Promise<void>;
  deleteDutySchedule: (id: string) => Promise<void>;
  upsertWorkPlan: (item: WorkPlan) => Promise<void>;
  deleteWorkPlan: (id: string) => Promise<void>;
  upsertActivity: (item: ActivityEvent) => Promise<void>;
  deleteActivity: (id: string) => Promise<void>;
  upsertAchievement: (item: Achievement) => Promise<void>;
  deleteAchievement: (id: string) => Promise<void>;
  upsertDocument: (item: DocumentItem) => Promise<void>;
  deleteDocumentPermanent: (id: string) => Promise<void>;
  upsertReport: (item: ReportRecord) => Promise<void>;
  addNotification: (item: NotificationItem) => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  upsertUserAccount: (item: UserAccount) => Promise<void>;
  deleteUserAccount: (uid: string) => Promise<void>;
  inviteOrUpdateTeacher: (input: {
    displayName: string;
    email: string;
    role: UserRole;
    assignedClassIds: string[];
    active?: boolean;
  }) => Promise<void>;
  updateAccountPermissions: (
    target: { uid?: string; inviteEmail?: string; displayName: string; email: string },
    patch: { role?: UserRole; assignedClassIds?: string[]; active?: boolean }
  ) => Promise<void>;
  revokeAccountAccess: (target: {
    uid?: string;
    inviteEmail?: string;
    displayName: string;
    email: string;
  }) => Promise<void>;
  restoreFullState: (backup: AppDatabaseState) => Promise<void>;
  promoteSchoolYear: (fromYearId: string, toYearId: string) => Promise<{ promoted: number; graduated: number }>;
}

const DEMO_STORAGE_KEY = 'sld40_thuongxuan_demo_v2';
const THEME_STORAGE_KEY = 'sld40_theme_v1';

const AppContext = createContext<AppContextValue | null>(null);

function loadDemoFromStorage(): AppDatabaseState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDatabaseState;
      if (parsed && parsed.school && Array.isArray(parsed.classes)) {
        return { ...parsed, userInvites: Array.isArray(parsed.userInvites) ? parsed.userInvites : [] };
      }
    }
  } catch {
    // Fallback to clean deterministic seed
  }
  return { ...createDemoState(), userInvites: [] };
}

function toIsoString(val: unknown): string {
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function normalizeFirestoreDoc<T>(id: string, raw: Record<string, unknown>): T {
  const out: Record<string, unknown> = { id, ...raw };
  if ('createdAt' in raw) {
    out.createdAt = toIsoString(raw.createdAt);
  }
  if ('updatedAt' in raw) {
    out.updatedAt = toIsoString(raw.updatedAt);
  }
  return out as T;
}

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<AppMode>('unauthenticated');
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatusState>({
    state: 'idle',
    lastSyncedAt: null,
    activeListeners: 0,
  });
  const [firebaseStatus, setFirebaseStatus] = useState({ ok: false, message: 'Đang kiểm tra kết nối Firebase...' });
  const [aiStatus, setAiStatus] = useState({ configured: false, message: 'Đang kiểm tra Trợ lý AI...' });
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [activeRoute, setActiveRoute] = useState<RouteId>('dashboard');
  const [state, setState] = useState<AppDatabaseState>(() => ({ ...createEmptyOfficialState(), userInvites: [] }));
  const [activeSchoolYearId, setActiveSchoolYearId] = useState<string>('sy_2026_2027');
  const [showSetupWizard, setShowSetupWizard] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  const unsubsRef = useRef<Unsubscribe[]>([]);
  const roleScopedUnsubsRef = useRef<Unsubscribe[]>([]);
  const currentUserRef = useRef<UserAccount | null>(null);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const clearAllListeners = useCallback(() => {
    for (const u of unsubsRef.current) {
      try {
        u();
      } catch {
        // ignore unsubscribe error
      }
    }
    unsubsRef.current = [];
    for (const u of roleScopedUnsubsRef.current) {
      try {
        u();
      } catch {
        // ignore
      }
    }
    roleScopedUnsubsRef.current = [];
    setSyncStatus({ state: 'idle', lastSyncedAt: null, activeListeners: 0 });
  }, []);

  useEffect(() => {
    return () => clearAllListeners();
  }, [clearAllListeners]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const notify = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const askConfirm = useCallback((dialog: ConfirmDialogState) => {
    setConfirmDialog(dialog);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmDialog(null);
  }, []);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    if (!auth?.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  // Save demo state locally ONLY when strictly in DEMO mode (complete isolation from Firebase)
  useEffect(() => {
    if (mode === 'demo') {
      try {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
      } catch {
        // ignore quota error
      }
    }
  }, [mode, state]);

  // Startup health checks: Firebase connection & AI API status
  useEffect(() => {
    testFirebaseConnection().then(setFirebaseStatus);
    fetch('/api/ai/status')
      .then((r) => r.json())
      .then((data) => {
        setAiStatus({
          configured: Boolean(data?.configured),
          message: String(data?.message || ''),
        });
      })
      .catch(() => {
        setAiStatus({
          configured: false,
          message: 'Không thể kết nối máy chủ API Trợ lý AI.',
        });
      });
  }, []);

  // Helper to attach role-scoped listeners (students, users, userInvites, reports, auditLogs)
  const attachRoleScopedListeners = useCallback(
    (account: UserAccount) => {
      const firestore = db;
      if (!firestore) return;
      for (const u of roleScopedUnsubsRef.current) {
        try {
          u();
        } catch {
          // ignore
        }
      }
      roleScopedUnsubsRef.current = [];

      const markSynced = () => {
        setSyncStatus((prev) => ({
          ...prev,
          state: 'live',
          lastSyncedAt: new Date().toISOString(),
          activeListeners: unsubsRef.current.length + roleScopedUnsubsRef.current.length,
        }));
      };

      const ignorePermDenied = (label: string) => (err: Error) => {
        const msg = err?.message || '';
        if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
          return;
        }
        console.error(`Realtime listener error (${label}):`, msg);
      };

      // 1. Students (strictly role-scoped to match firestore.rules)
      if (['admin', 'bgh', 'tpt'].includes(account.role)) {
        const qStudents = query(collection(firestore, 'students'), where('schoolYearId', '>=', ''), limit(1500));
        roleScopedUnsubsRef.current.push(
          onSnapshot(
            qStudents,
            (snap) => {
              const items = snap.docs.map((d) => normalizeFirestoreDoc<Student>(d.id, d.data()));
              setState((prev) => ({ ...prev, students: items }));
              markSynced();
            },
            ignorePermDenied('students')
          )
        );
      } else if (account.role === 'gvcn' && account.assignedClassIds.length > 0) {
        const qStudents = query(
          collection(firestore, 'students'),
          where('classId', 'in', account.assignedClassIds.slice(0, 10)),
          limit(500)
        );
        roleScopedUnsubsRef.current.push(
          onSnapshot(
            qStudents,
            (snap) => {
              const items = snap.docs.map((d) => normalizeFirestoreDoc<Student>(d.id, d.data()));
              setState((prev) => ({ ...prev, students: items }));
              markSynced();
            },
            ignorePermDenied('students_gvcn')
          )
        );
      } else {
        setState((prev) => ({ ...prev, students: [] }));
      }

      // 2. Leadership-only collections: users, reports, auditLogs
      if (['admin', 'bgh', 'tpt'].includes(account.role)) {
        const qUsers = query(
          collection(firestore, 'users'),
          where('role', 'in', ['admin', 'bgh', 'tpt', 'gvcn', 'bch', 'sao_do']),
          limit(200)
        );
        roleScopedUnsubsRef.current.push(
          onSnapshot(
            qUsers,
            async (snap) => {
              const baseUsers: UserAccount[] = snap.docs.map((d) => {
                const raw = d.data();
                return {
                  uid: d.id,
                  displayName: String(raw.displayName || 'Người dùng'),
                  email: d.id === account.uid ? account.email : '',
                  role: (raw.role as UserRole) || 'sao_do',
                  assignedClassIds: Array.isArray(raw.assignedClassIds) ? raw.assignedClassIds : [],
                  active: Boolean(raw.active ?? true),
                };
              });

              // Admin can enrich users with their PII-isolated private email
              if (account.role === 'admin') {
                const enriched = await Promise.all(
                  baseUsers.map(async (u) => {
                    if (u.email) return u;
                    try {
                      const privSnap = await getDoc(doc(firestore, 'users', u.uid, 'private', 'info'));
                      if (privSnap.exists()) {
                        const p = privSnap.data();
                        return { ...u, email: String(p.email || ''), phone: String(p.phone || '') };
                      }
                    } catch {
                      // ignore if private info absent
                    }
                    return u;
                  })
                );
                setState((prev) => ({ ...prev, users: enriched.length > 0 ? enriched : [account] }));
              } else {
                setState((prev) => ({ ...prev, users: baseUsers.length > 0 ? baseUsers : [account] }));
              }
              markSynced();
            },
            ignorePermDenied('users')
          )
        );

        const qReports = query(collection(firestore, 'reports'), where('schoolYearId', '>=', ''), limit(200));
        roleScopedUnsubsRef.current.push(
          onSnapshot(
            qReports,
            (snap) => {
              const items = snap.docs.map((d) => normalizeFirestoreDoc<ReportRecord>(d.id, d.data()));
              setState((prev) => ({ ...prev, reports: items }));
              markSynced();
            },
            ignorePermDenied('reports')
          )
        );

        const qAudit = query(collection(firestore, 'auditLogs'), where('actorUid', '>=', ''), limit(200));
        roleScopedUnsubsRef.current.push(
          onSnapshot(
            qAudit,
            (snap) => {
              const items = snap.docs
                .map((d) => normalizeFirestoreDoc<AuditLog>(d.id, d.data()))
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
              setState((prev) => ({ ...prev, auditLogs: items }));
              markSynced();
            },
            ignorePermDenied('auditLogs')
          )
        );
      } else {
        setState((prev) => ({ ...prev, users: [account], reports: [], auditLogs: [] }));
      }

      // 3. Admin-only collection: userInvites (pre-provisioned teacher emails)
      if (account.role === 'admin') {
        const qInvites = query(
          collection(firestore, 'userInvites'),
          where('role', 'in', ['admin', 'bgh', 'tpt', 'gvcn', 'bch', 'sao_do']),
          limit(200)
        );
        roleScopedUnsubsRef.current.push(
          onSnapshot(
            qInvites,
            (snap) => {
              const items: UserInvite[] = snap.docs.map((d) => {
                const raw = d.data();
                return {
                  email: String(raw.email || d.id),
                  displayName: String(raw.displayName || d.id),
                  role: (raw.role as UserRole) || 'gvcn',
                  assignedClassIds: Array.isArray(raw.assignedClassIds) ? raw.assignedClassIds : [],
                  active: Boolean(raw.active ?? true),
                  claimedUid: String(raw.claimedUid || ''),
                  createdBy: String(raw.createdBy || ''),
                  updatedAt: toIsoString(raw.updatedAt),
                };
              });
              setState((prev) => ({ ...prev, userInvites: items }));
              markSynced();
            },
            ignorePermDenied('userInvites')
          )
        );
      } else {
        setState((prev) => ({ ...prev, userInvites: [] }));
      }
    },
    []
  );

  // Start real-time Firestore sync for an authorized official user
  const startOfficialRealtimeSync = useCallback(
    (account: UserAccount, fbUser: FirebaseUser) => {
      if (!db) return;
      clearAllListeners();
      setSyncStatus({ state: 'syncing', lastSyncedAt: null, activeListeners: 0 });

      const markSynced = () => {
        setSyncStatus({
          state: 'live',
          lastSyncedAt: new Date().toISOString(),
          activeListeners: unsubsRef.current.length + roleScopedUnsubsRef.current.length,
        });
      };

      const ignorePermDenied = (label: string) => (err: Error) => {
        const msg = err?.message || '';
        if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
          return;
        }
        console.error(`Realtime listener error (${label}):`, msg);
      };

      // 1. Live watcher on current user's own /users/{uid} doc -> instant remote lock / role sync!
      unsubsRef.current.push(
        onSnapshot(
          doc(db, 'users', account.uid),
          async (snap) => {
            if (!snap.exists()) {
              if (!isBootstrappedAdminEmail(fbUser.email)) {
                clearAllListeners();
                const msg = 'Tài khoản của bạn đã bị Quản trị viên thu hồi quyền truy cập.';
                setAuthError(msg);
                notify(msg, 'error');
                if (auth) await signOut(auth);
                setCurrentUser(null);
                setMode('unauthenticated');
              }
              return;
            }
            const raw = snap.data();
            const isOwnerAdmin = isBootstrappedAdminEmail(fbUser.email);
            const isActive = isOwnerAdmin ? true : Boolean(raw.active);
            if (!isActive) {
              clearAllListeners();
              const msg =
                'Tài khoản của bạn đã bị Quản trị viên tạm khóa. Phiên làm việc đã được đóng để bảo vệ dữ liệu nhà trường.';
              setAuthError(msg);
              notify(msg, 'error');
              if (auth) await signOut(auth);
              setCurrentUser(null);
              setMode('unauthenticated');
              return;
            }

            const nextRole = (isOwnerAdmin ? 'admin' : raw.role) as UserRole;
            const nextClasses = Array.isArray(raw.assignedClassIds) ? (raw.assignedClassIds as string[]) : [];
            const prevAcc = currentUserRef.current;
            const updatedAcc: UserAccount = {
              uid: account.uid,
              displayName: String(raw.displayName || account.displayName),
              email: account.email,
              role: nextRole,
              assignedClassIds: nextClasses,
              active: true,
              photoURL: fbUser.photoURL || undefined,
            };

            const roleOrScopeChanged =
              !prevAcc ||
              prevAcc.role !== updatedAcc.role ||
              JSON.stringify(prevAcc.assignedClassIds) !== JSON.stringify(updatedAcc.assignedClassIds);

            setCurrentUser(updatedAcc);
            if (roleOrScopeChanged) {
              attachRoleScopedListeners(updatedAcc);
            }
            markSynced();
          },
          ignorePermDenied('self_user')
        )
      );

      // 2. School config
      unsubsRef.current.push(
        onSnapshot(
          doc(db, 'schools', 'main'),
          (snap) => {
            if (snap.exists()) {
              const data = snap.data() as Partial<SchoolConfig>;
              setState((prev) => ({
                ...prev,
                school: { ...prev.school, ...data, id: 'main' },
              }));
            }
            markSynced();
          },
          ignorePermDenied('schools')
        )
      );

      // 3. Shared operational collections (real-time multi-device sync)
      const bindCollection = <T,>(
        colName: string,
        qRef: ReturnType<typeof query>,
        setter: (items: T[]) => void
      ) => {
        unsubsRef.current.push(
          onSnapshot(
            qRef,
            (snap) => {
              const items = snap.docs.map((d) =>
                normalizeFirestoreDoc<T>(d.id, d.data() as Record<string, unknown>)
              );
              setter(items);
              markSynced();
            },
            ignorePermDenied(colName)
          )
        );
      };

      bindCollection<SchoolYear>(
        'schoolYears',
        query(collection(db, 'schoolYears'), where('status', 'in', ['active', 'upcoming', 'archived']), limit(30)),
        (items) => {
          if (items.length > 0) {
            setState((prev) => ({ ...prev, schoolYears: items }));
          }
        }
      );

      bindCollection<Campus>(
        'campuses',
        query(collection(db, 'campuses'), where('name', '>=', ''), limit(50)),
        (items) => setState((prev) => ({ ...prev, campuses: items }))
      );

      bindCollection<ClassRoom>(
        'classes',
        query(collection(db, 'classes'), where('schoolYearId', '>=', ''), limit(300)),
        (items) => setState((prev) => ({ ...prev, classes: items }))
      );

      bindCollection<TeamStructureItem>(
        'teamStructure',
        query(collection(db, 'teamStructure'), where('schoolYearId', '>=', ''), limit(300)),
        (items) => setState((prev) => ({ ...prev, teamStructure: items }))
      );

      bindCollection<CompetitionCriterion>(
        'competitionCriteria',
        query(collection(db, 'competitionCriteria'), where('schoolYearId', '>=', ''), limit(150)),
        (items) => {
          if (items.length > 0) {
            setState((prev) => ({ ...prev, competitionCriteria: items }));
          }
        }
      );

      bindCollection<CompetitionScore>(
        'competitionScores',
        query(collection(db, 'competitionScores'), where('schoolYearId', '>=', ''), limit(600)),
        (items) => setState((prev) => ({ ...prev, competitionScores: items }))
      );

      bindCollection<DutySchedule>(
        'dutySchedules',
        query(collection(db, 'dutySchedules'), where('schoolYearId', '>=', ''), limit(300)),
        (items) => setState((prev) => ({ ...prev, dutySchedules: items }))
      );

      bindCollection<WorkPlan>(
        'workPlans',
        query(collection(db, 'workPlans'), where('schoolYearId', '>=', ''), limit(300)),
        (items) => setState((prev) => ({ ...prev, workPlans: items }))
      );

      bindCollection<ActivityEvent>(
        'activities',
        query(collection(db, 'activities'), where('schoolYearId', '>=', ''), limit(300)),
        (items) => setState((prev) => ({ ...prev, activities: items }))
      );

      bindCollection<Achievement>(
        'achievements',
        query(collection(db, 'achievements'), where('schoolYearId', '>=', ''), limit(300)),
        (items) => setState((prev) => ({ ...prev, achievements: items }))
      );

      bindCollection<DocumentItem>(
        'documents',
        query(collection(db, 'documents'), where('schoolYearId', '>=', ''), limit(300)),
        (items) => setState((prev) => ({ ...prev, documents: items }))
      );

      bindCollection<NotificationItem>(
        'notifications',
        query(collection(db, 'notifications'), where('schoolYearId', '>=', ''), limit(150)),
        (items) =>
          setState((prev) => ({
            ...prev,
            notifications: items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
          }))
      );

      attachRoleScopedListeners(account);
    },
    [attachRoleScopedListeners, clearAllListeners, notify]
  );

  // Verify Google login against Firestore /users and /userInvites (zero-trust)
  const loadOfficialFirestoreData = useCallback(
    async (fbUser: FirebaseUser) => {
      if (!db || !auth) return;
      setLoadingData(true);
      setAuthError(null);
      try {
        const uid = fbUser.uid;
        const normalizedEmail = normalizeEmail(fbUser.email || '');
        const userRef = doc(db, 'users', uid);

        const userSnap = await getDoc(userRef);
        let inviteData: {
          displayName: string;
          role: UserRole;
          assignedClassIds?: string[];
          active: boolean;
        } | null = null;

        if (!userSnap.exists() && normalizedEmail && isValidEmail(normalizedEmail)) {
          try {
            const inviteSnap = await getDoc(doc(db, 'userInvites', normalizedEmail));
            if (inviteSnap.exists()) {
              const rawInv = inviteSnap.data();
              inviteData = {
                displayName: String(rawInv.displayName || ''),
                role: (rawInv.role as UserRole) || 'gvcn',
                assignedClassIds: Array.isArray(rawInv.assignedClassIds) ? rawInv.assignedClassIds : [],
                active: Boolean(rawInv.active),
              };
            }
          } catch {
            // Non-invited user will safely get permission-denied or not-found
            inviteData = null;
          }
        }

        const existingUser = userSnap.exists()
          ? {
              displayName: String(userSnap.data()?.displayName || ''),
              role: (userSnap.data()?.role as UserRole) || 'sao_do',
              assignedClassIds: Array.isArray(userSnap.data()?.assignedClassIds)
                ? (userSnap.data()?.assignedClassIds as string[])
                : [],
              active: Boolean(userSnap.data()?.active),
            }
          : null;

        const resolution = resolveOfficialLoginAccess({
          email: normalizedEmail,
          emailVerified: fbUser.emailVerified,
          firebaseDisplayName: fbUser.displayName,
          existingUser,
          invite: inviteData,
        });

        if (!resolution.allowed) {
          clearAllListeners();
          setAuthError(resolution.message);
          notify(resolution.message, 'error');
          await signOut(auth);
          setCurrentUser(null);
          setMode('unauthenticated');
          return;
        }

        // First-time bootstrap for Project Owner Admin or Invited Teacher
        if (resolution.source === 'bootstrap_admin' || resolution.source === 'invite') {
          await setDoc(userRef, {
            uid,
            displayName: resolution.displayName,
            role: resolution.role,
            assignedClassIds: resolution.assignedClassIds,
            active: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(
            doc(db, 'users', uid, 'private', 'info'),
            {
              email: normalizedEmail,
              phone: '',
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );

          if (resolution.source === 'invite') {
            try {
              await updateDoc(doc(db, 'userInvites', normalizedEmail), {
                claimedUid: uid,
                updatedAt: serverTimestamp(),
              });
            } catch {
              // Claim update is best-effort if already claimed
            }
          }

          // Initialize default school & schoolYear records ONLY if /schools/main does not exist yet
          if (resolution.source === 'bootstrap_admin') {
            const schoolRef = doc(db, 'schools', 'main');
            const existingSchool = await getDoc(schoolRef).catch(() => null);
            if (!existingSchool || !existingSchool.exists()) {
              const defaults = createEmptyOfficialState();
              const s = defaults.school;
              await setDoc(schoolRef, {
                name: s.name,
                teamName: s.teamName,
                address: s.address,
                educationLevel: s.educationLevel || 'Tiểu học',
                slogan: s.slogan,
                tptName: s.tptName,
                tptPosition: s.tptPosition || '',
                tptQualification: s.tptQualification || '',
                tptPhone: s.tptPhone || '',
                tptEmail: s.tptEmail || '',
                tptDuty: s.tptDuty || '',
                principalName: s.principalName,
                vicePrincipals: s.vicePrincipals || '',
                totalStaff: Number(s.totalStaff ?? 71),
                totalCampuses: Number(s.totalCampuses ?? 3),
                branchSupervisorsNote: s.branchSupervisorsNote || '',
                pioneerSupervisorsNote: s.pioneerSupervisorsNote || '',
                overviewText: s.overviewText || '',
                officialSummary: s.officialSummary,
                currentSchoolYear: s.currentSchoolYear,
                logoUrl: s.logoUrl,
                bannerUrl: s.bannerUrl,
                primaryRed: s.primaryRed,
                primaryNavy: s.primaryNavy,
                primaryBlue: s.primaryBlue,
                setupCompleted: false,
                updatedBy: uid,
                updatedAt: serverTimestamp(),
              });

              const sy = defaults.schoolYears[0];
              if (sy) {
                const syRef = doc(db, 'schoolYears', sy.id);
                const sySnap = await getDoc(syRef).catch(() => null);
                if (!sySnap || !sySnap.exists()) {
                  await setDoc(syRef, {
                    name: sy.name,
                    theme: sy.theme,
                    startDate: sy.startDate,
                    endDate: sy.endDate,
                    status: sy.status,
                    createdBy: uid,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                }
              }
            }
          }
        }

        const account: UserAccount = {
          uid,
          displayName: resolution.displayName,
          email: normalizedEmail,
          role: resolution.role,
          assignedClassIds: resolution.assignedClassIds,
          active: true,
          photoURL: fbUser.photoURL || undefined,
        };

        // Reset to clean official baseline before real-time snapshots stream in (zero DEMO leakage!)
        const officialBaseline: AppDatabaseState = {
          ...createEmptyOfficialState(),
          users: [account],
          userInvites: [],
        };
        setState(officialBaseline);
        setCurrentUser(account);
        setActiveSchoolYearId('sy_2026_2027');
        setMode('firebase');

        // Start real-time Firestore listeners for multi-device collaboration
        startOfficialRealtimeSync(account, fbUser);

        // Non-blocking backend verification handshake
        fbUser
          .getIdToken()
          .then((token) =>
            fetch('/api/auth/verify', {
              headers: { Authorization: `Bearer ${token}` },
            })
          )
          .catch(() => {
            // Non-blocking telemetry-free verification
          });

        notify(
          `Đăng nhập thành công (${account.displayName}) – Đang đồng bộ trực tuyến Firebase Cloud.`,
          'success'
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu Firebase.';
        setAuthError(msg);
        notify(msg, 'error');
      } finally {
        setLoadingData(false);
      }
    },
    [clearAllListeners, notify, startOfficialRealtimeSync]
  );

  // Listen to Firebase Auth state & support ?autostart=1 for automated preview verification
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const demo = loadDemoFromStorage();
      setState(demo);
      setCurrentUser(demo.users[0]);
      setActiveSchoolYearId(demo.schoolYears[0]?.id || 'sy_2026_2027');
      setMode('demo');
      setAuthReady(true);
      return;
    }

    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        loadOfficialFirestoreData(fbUser).finally(() => setAuthReady(true));
      } else {
        clearAllListeners();
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [clearAllListeners, loadOfficialFirestoreData]);

  const loginWithGoogle = useCallback(async () => {
    if (!auth || !isFirebaseConfigured) {
      const msg = 'Chưa cấu hình Firebase. Vui lòng kiểm tra tệp firebase-applet-config.json.';
      setAuthError(msg);
      notify(msg, 'error');
      return;
    }
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đăng nhập Google thất bại.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(`Không thể đăng nhập Google: ${msg}`);
        notify(`Không thể đăng nhập Google: ${msg}`, 'error');
      }
    }
  }, [notify]);

  const enterDemoMode = useCallback(
    (role: UserRole = 'admin') => {
      clearAllListeners();
      setAuthError(null);
      const demo = loadDemoFromStorage();
      setState(demo);
      const chosen = demo.users.find((u) => u.role === role) || demo.users[0];
      setCurrentUser(chosen);
      setActiveSchoolYearId(demo.schoolYears.find((y) => y.status === 'active')?.id || 'sy_2026_2027');
      setMode('demo');
      setActiveRoute('dashboard');
      notify('Đang ở chế độ DEMO (dữ liệu minh họa lưu cục bộ trên trình duyệt, tách biệt hoàn toàn với Firebase).', 'info');
    },
    [clearAllListeners, notify]
  );

  // Strictly DEMO-only! Never permits switching roles in official Firebase mode.
  const switchDemoRole = useCallback(
    (role: UserRole) => {
      if (mode !== 'demo') return;
      const found = state.users.find((u) => u.role === role);
      if (found) {
        setCurrentUser(found);
        notify(`Đã chuyển vai trò trải nghiệm DEMO sang: ${found.displayName}`, 'info');
      }
    },
    [mode, state.users, notify]
  );

  const resetDemoData = useCallback(() => {
    if (mode !== 'demo') return;
    const fresh: AppDatabaseState = { ...createDemoState(), userInvites: [] };
    setState(fresh);
    setCurrentUser(fresh.users[0]);
    setActiveSchoolYearId('sy_2026_2027');
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    notify('Đã khôi phục dữ liệu DEMO mặc định.', 'success');
  }, [mode, notify]);

  const logout = useCallback(async () => {
    clearAllListeners();
    if (mode === 'firebase' && auth) {
      await signOut(auth);
    }
    setCurrentUser(null);
    setMode('unauthenticated');
    setShowSetupWizard(false);
    setActiveRoute('dashboard');
    setState({ ...createEmptyOfficialState(), userInvites: [] });
    notify('Đã đăng xuất khỏi hệ thống.', 'info');
  }, [clearAllListeners, mode, notify]);

  // Append audit log helper
  const recordAudit = useCallback(
    async (action: string, module: string, detail: string) => {
      if (!currentUser) return;
      const logItem: AuditLog = {
        id: makeId('log'),
        actorUid: currentUser.uid,
        actorName: currentUser.displayName,
        actorRole: currentUser.role,
        action,
        module,
        detail: detail.slice(0, 580),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, auditLogs: [logItem, ...prev.auditLogs].slice(0, 200) }));

      if (mode === 'firebase' && db) {
        try {
          await setDoc(doc(db, 'auditLogs', logItem.id), {
            actorUid: logItem.actorUid,
            actorName: logItem.actorName,
            actorRole: logItem.actorRole,
            action: logItem.action,
            module: logItem.module,
            detail: logItem.detail,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }
      }
    },
    [currentUser, mode]
  );

  // Generic Firestore sync helper for collections using createdBy + createdAt + updatedAt
  const persistDoc = useCallback(
    async (colName: string, id: string, payload: Record<string, unknown>, isNew: boolean) => {
      if (mode !== 'firebase' || !db || !currentUser) return;
      const ref = doc(db, colName, id);
      try {
        if (isNew) {
          await setDoc(ref, {
            ...payload,
            createdBy: payload.createdBy ?? currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `${colName}/${id}`);
      }
    },
    [mode, currentUser]
  );

  const removeDoc = useCallback(
    async (colName: string, id: string) => {
      if (mode !== 'firebase' || !db) return;
      try {
        await deleteDoc(doc(db, colName, id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `${colName}/${id}`);
      }
    },
    [mode]
  );

  // ==================== CRUD HANDLERS ====================

  const updateSchoolConfig = useCallback(
    async (patch: Partial<SchoolConfig>) => {
      const merged: SchoolConfig = {
        ...state.school,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, school: merged }));
      if (mode === 'firebase' && db && currentUser) {
        try {
          const schoolPayload: Record<string, unknown> = {
            name: merged.name,
            teamName: merged.teamName,
            address: merged.address,
            educationLevel: merged.educationLevel || 'Tiểu học',
            slogan: merged.slogan,
            tptName: merged.tptName,
            tptPosition: merged.tptPosition || '',
            tptQualification: merged.tptQualification || '',
            tptPhone: merged.tptPhone || '',
            tptEmail: merged.tptEmail || '',
            tptDuty: merged.tptDuty || '',
            principalName: merged.principalName,
            vicePrincipals: merged.vicePrincipals || '',
            totalStaff: Number(merged.totalStaff ?? 0),
            totalCampuses: Number(merged.totalCampuses ?? 0),
            branchSupervisorsNote: merged.branchSupervisorsNote || '',
            pioneerSupervisorsNote: merged.pioneerSupervisorsNote || '',
            overviewText: merged.overviewText || '',
            currentSchoolYear: merged.currentSchoolYear,
            logoUrl: merged.logoUrl,
            bannerUrl: merged.bannerUrl,
            primaryRed: merged.primaryRed,
            primaryNavy: merged.primaryNavy,
            primaryBlue: merged.primaryBlue,
            setupCompleted: merged.setupCompleted,
            updatedBy: currentUser.uid,
            updatedAt: serverTimestamp(),
          };
          if (merged.officialSummary) {
            schoolPayload.officialSummary = merged.officialSummary;
          }
          await setDoc(doc(db, 'schools', 'main'), schoolPayload, { merge: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'schools/main');
        }
      }
      await recordAudit('CẬP NHẬT', 'Cấu hình nhà trường', `Cập nhật nhận diện & thông tin ${merged.teamName}`);
    },
    [state.school, mode, currentUser, recordAudit]
  );

  const upsertSchoolYear = useCallback(
    async (item: SchoolYear) => {
      const exists = state.schoolYears.some((y) => y.id === item.id);
      setState((prev) => ({
        ...prev,
        schoolYears: exists
          ? prev.schoolYears.map((y) => (y.id === item.id ? item : y))
          : [...prev.schoolYears, item],
      }));
      await persistDoc(
        'schoolYears',
        item.id,
        { name: item.name, theme: item.theme, startDate: item.startDate, endDate: item.endDate, status: item.status },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'TẠO MỚI', 'Năm học', `Năm học ${item.name} (${item.status})`);
    },
    [state.schoolYears, persistDoc, recordAudit]
  );

  const upsertCampus = useCallback(
    async (item: Campus) => {
      const exists = state.campuses.some((c) => c.id === item.id);
      setState((prev) => ({
        ...prev,
        campuses: exists ? prev.campuses.map((c) => (c.id === item.id ? item : c)) : [...prev.campuses, item],
      }));
      await persistDoc(
        'campuses',
        item.id,
        { name: item.name, address: item.address, inCharge: item.inCharge, isMain: item.isMain },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'THÊM MỚI', 'Điểm trường', item.name);
    },
    [state.campuses, persistDoc, recordAudit]
  );

  const deleteCampus = useCallback(
    async (id: string) => {
      const target = state.campuses.find((c) => c.id === id);
      setState((prev) => ({ ...prev, campuses: prev.campuses.filter((c) => c.id !== id) }));
      await removeDoc('campuses', id);
      await recordAudit('XÓA', 'Điểm trường', target?.name || id);
    },
    [state.campuses, removeDoc, recordAudit]
  );

  const upsertClass = useCallback(
    async (item: ClassRoom) => {
      const exists = state.classes.some((c) => c.id === item.id);
      setState((prev) => ({
        ...prev,
        classes: exists ? prev.classes.map((c) => (c.id === item.id ? item : c)) : [...prev.classes, item],
      }));
      await persistDoc(
        'classes',
        item.id,
        {
          code: item.code,
          name: item.name,
          grade: item.grade,
          homeroomTeacher: item.homeroomTeacher,
          campusId: item.campusId,
          campusName: item.campusName,
          schoolYearId: item.schoolYearId,
          branchName: item.branchName,
          isTeamBranch: item.isTeamBranch,
        },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'THÊM MỚI', 'Lớp học', `Lớp ${item.name} (Khối ${item.grade})`);
    },
    [state.classes, persistDoc, recordAudit]
  );

  const deleteClass = useCallback(
    async (id: string) => {
      const target = state.classes.find((c) => c.id === id);
      setState((prev) => ({ ...prev, classes: prev.classes.filter((c) => c.id !== id) }));
      await removeDoc('classes', id);
      await recordAudit('XÓA', 'Lớp học', `Lớp ${target?.name || id}`);
    },
    [state.classes, removeDoc, recordAudit]
  );

  const upsertStudent = useCallback(
    async (item: Student) => {
      const exists = state.students.some((s) => s.id === item.id);
      setState((prev) => ({
        ...prev,
        students: exists ? prev.students.map((s) => (s.id === item.id ? item : s)) : [item, ...prev.students],
      }));
      await persistDoc(
        'students',
        item.id,
        {
          studentCode: item.studentCode,
          fullName: item.fullName,
          birthDate: item.birthDate,
          gender: item.gender,
          classId: item.classId,
          className: item.className,
          grade: item.grade,
          ethnicity: item.ethnicity,
          memberStatus: item.memberStatus,
          admissionStatus: item.admissionStatus,
          admissionDate: item.admissionDate,
          teamRole: item.teamRole,
          starGroupName: item.starGroupName,
          trainingResult: item.trainingResult,
          achievements: item.achievements,
          notes: item.notes,
          schoolYearId: item.schoolYearId,
          archived: Boolean(item.archived),
        },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'THÊM MỚI', 'Học sinh', `${item.studentCode} – Lớp ${item.className}`);
    },
    [state.students, persistDoc, recordAudit]
  );

  const bulkAddStudents = useCallback(
    async (items: Student[]) => {
      setState((prev) => ({ ...prev, students: [...items, ...prev.students] }));
      for (const item of items) {
        await persistDoc(
          'students',
          item.id,
          {
            studentCode: item.studentCode,
            fullName: item.fullName,
            birthDate: item.birthDate,
            gender: item.gender,
            classId: item.classId,
            className: item.className,
            grade: item.grade,
            ethnicity: item.ethnicity,
            memberStatus: item.memberStatus,
            admissionStatus: item.admissionStatus,
            admissionDate: item.admissionDate,
            teamRole: item.teamRole,
            starGroupName: item.starGroupName,
            trainingResult: item.trainingResult,
            achievements: item.achievements,
            notes: item.notes,
            schoolYearId: item.schoolYearId,
            archived: false,
          },
          true
        );
      }
      await recordAudit('NHẬP HÀNG LOẠT', 'Học sinh', `Nhập thành công ${items.length} hồ sơ học sinh từ Excel/CSV`);
    },
    [persistDoc, recordAudit]
  );

  const deleteStudent = useCallback(
    async (id: string) => {
      const target = state.students.find((s) => s.id === id);
      setState((prev) => ({ ...prev, students: prev.students.filter((s) => s.id !== id) }));
      await removeDoc('students', id);
      await recordAudit('XÓA', 'Học sinh', `Mã hồ sơ ${target?.studentCode || id}`);
    },
    [state.students, removeDoc, recordAudit]
  );

  const upsertTeamStructure = useCallback(
    async (item: TeamStructureItem) => {
      const exists = state.teamStructure.some((t) => t.id === item.id);
      setState((prev) => ({
        ...prev,
        teamStructure: exists
          ? prev.teamStructure.map((t) => (t.id === item.id ? item : t))
          : [item, ...prev.teamStructure],
      }));
      await persistDoc(
        'teamStructure',
        item.id,
        {
          recordType: item.recordType,
          title: item.title,
          subtitle: item.subtitle,
          classId: item.classId || '',
          leaderName: item.leaderName,
          deputyName: item.deputyName,
          supervisorName: item.supervisorName,
          schedule: item.schedule,
          content: item.content,
          status: item.status,
          schoolYearId: item.schoolYearId,
        },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'THÊM MỚI', 'Tổ chức Đội', item.title);
    },
    [state.teamStructure, persistDoc, recordAudit]
  );

  const deleteTeamStructure = useCallback(
    async (id: string) => {
      setState((prev) => ({ ...prev, teamStructure: prev.teamStructure.filter((t) => t.id !== id) }));
      await removeDoc('teamStructure', id);
      await recordAudit('XÓA', 'Tổ chức Đội', id);
    },
    [removeDoc, recordAudit]
  );

  const upsertCriterion = useCallback(
    async (item: CompetitionCriterion) => {
      const exists = state.competitionCriteria.some((c) => c.id === item.id);
      setState((prev) => ({
        ...prev,
        competitionCriteria: exists
          ? prev.competitionCriteria.map((c) => (c.id === item.id ? item : c))
          : [...prev.competitionCriteria, item],
      }));
      await persistDoc(
        'competitionCriteria',
        item.id,
        {
          name: item.name,
          category: item.category,
          maxScore: item.maxScore,
          type: item.type,
          active: item.active,
          schoolYearId: item.schoolYearId,
        },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'THÊM MỚI', 'Tiêu chí thi đua', item.name);
    },
    [state.competitionCriteria, persistDoc, recordAudit]
  );

  const deleteCriterion = useCallback(
    async (id: string) => {
      setState((prev) => ({ ...prev, competitionCriteria: prev.competitionCriteria.filter((c) => c.id !== id) }));
      await removeDoc('competitionCriteria', id);
      await recordAudit('XÓA', 'Tiêu chí thi đua', id);
    },
    [removeDoc, recordAudit]
  );

  // competitionScores uses recordedBy (NOT createdBy) in firestore.rules
  const upsertCompetitionScore = useCallback(
    async (item: CompetitionScore) => {
      const exists = state.competitionScores.some((s) => s.id === item.id);
      setState((prev) => ({
        ...prev,
        competitionScores: exists
          ? prev.competitionScores.map((s) => (s.id === item.id ? item : s))
          : [item, ...prev.competitionScores],
      }));
      if (mode === 'firebase' && db && currentUser) {
        const ref = doc(db, 'competitionScores', item.id);
        try {
          if (!exists) {
            await setDoc(ref, {
              classId: item.classId,
              className: item.className,
              grade: item.grade,
              weekNumber: item.weekNumber,
              month: item.month,
              semester: item.semester,
              date: item.date,
              baseScore: item.baseScore,
              bonusScore: item.bonusScore,
              deductionScore: item.deductionScore,
              totalScore: item.totalScore,
              note: item.note,
              status: item.status,
              recordedBy: currentUser.uid,
              recorderName: item.recorderName || currentUser.displayName,
              schoolYearId: item.schoolYearId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(ref, {
              baseScore: item.baseScore,
              bonusScore: item.bonusScore,
              deductionScore: item.deductionScore,
              totalScore: item.totalScore,
              note: item.note,
              status: item.status,
              date: item.date,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(
            err,
            exists ? OperationType.UPDATE : OperationType.CREATE,
            `competitionScores/${item.id}`
          );
        }
      }
      await recordAudit(
        exists ? 'CẬP NHẬT' : 'CHẤM ĐIỂM',
        'Thi đua',
        `Lớp ${item.className} – Tuần ${item.weekNumber}: ${item.totalScore} điểm (${item.status})`
      );
    },
    [state.competitionScores, mode, currentUser, recordAudit]
  );

  const deleteCompetitionScore = useCallback(
    async (id: string) => {
      setState((prev) => ({ ...prev, competitionScores: prev.competitionScores.filter((s) => s.id !== id) }));
      await removeDoc('competitionScores', id);
      await recordAudit('XÓA', 'Điểm thi đua', id);
    },
    [removeDoc, recordAudit]
  );

  const upsertDutySchedule = useCallback(
    async (item: DutySchedule) => {
      const exists = state.dutySchedules.some((d) => d.id === item.id);
      setState((prev) => ({
        ...prev,
        dutySchedules: exists ? prev.dutySchedules.map((d) => (d.id === item.id ? item : d)) : [item, ...prev.dutySchedules],
      }));
      await persistDoc(
        'dutySchedules',
        item.id,
        {
          weekNumber: item.weekNumber,
          shift: item.shift,
          area: item.area,
          dutyTeam: item.dutyTeam,
          targetClasses: item.targetClasses,
          status: item.status,
          schoolYearId: item.schoolYearId,
        },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'PHÂN CÔNG', 'Sao đỏ', `Tuần ${item.weekNumber} – ${item.dutyTeam}`);
    },
    [state.dutySchedules, persistDoc, recordAudit]
  );

  const deleteDutySchedule = useCallback(
    async (id: string) => {
      setState((prev) => ({ ...prev, dutySchedules: prev.dutySchedules.filter((d) => d.id !== id) }));
      await removeDoc('dutySchedules', id);
    },
    [removeDoc]
  );

  const upsertWorkPlan = useCallback(
    async (item: WorkPlan) => {
      const exists = state.workPlans.some((w) => w.id === item.id);
      setState((prev) => ({
        ...prev,
        workPlans: exists ? prev.workPlans.map((w) => (w.id === item.id ? item : w)) : [item, ...prev.workPlans],
      }));
      await persistDoc(
        'workPlans',
        item.id,
        {
          planType: item.planType,
          title: item.title,
          periodLabel: item.periodLabel,
          assignee: item.assignee,
          dueDate: item.dueDate,
          progress: item.progress,
          status: item.status,
          content: item.content,
          evidenceNote: item.evidenceNote,
          schoolYearId: item.schoolYearId,
        },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'THÊM MỚI', 'Kế hoạch & Sổ TPT', item.title);
    },
    [state.workPlans, persistDoc, recordAudit]
  );

  const deleteWorkPlan = useCallback(
    async (id: string) => {
      setState((prev) => ({ ...prev, workPlans: prev.workPlans.filter((w) => w.id !== id) }));
      await removeDoc('workPlans', id);
    },
    [removeDoc]
  );

  const upsertActivity = useCallback(
    async (item: ActivityEvent) => {
      const exists = state.activities.some((a) => a.id === item.id);
      setState((prev) => ({
        ...prev,
        activities: exists ? prev.activities.map((a) => (a.id === item.id ? item : a)) : [item, ...prev.activities],
      }));
      await persistDoc(
        'activities',
        item.id,
        {
          activityType: item.activityType,
          title: item.title,
          date: item.date,
          month: item.month,
          location: item.location,
          participants: item.participants,
          organizer: item.organizer,
          status: item.status,
          summary: item.summary,
          script: item.script,
          schoolYearId: item.schoolYearId,
        },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'THÊM MỚI', 'Hoạt động & Sự kiện', item.title);
    },
    [state.activities, persistDoc, recordAudit]
  );

  const deleteActivity = useCallback(
    async (id: string) => {
      setState((prev) => ({ ...prev, activities: prev.activities.filter((a) => a.id !== id) }));
      await removeDoc('activities', id);
    },
    [removeDoc]
  );

  const upsertAchievement = useCallback(
    async (item: Achievement) => {
      const exists = state.achievements.some((a) => a.id === item.id);
      setState((prev) => ({
        ...prev,
        achievements: exists ? prev.achievements.map((a) => (a.id === item.id ? item : a)) : [item, ...prev.achievements],
      }));
      await persistDoc(
        'achievements',
        item.id,
        {
          recordType: item.recordType,
          recipientName: item.recipientName,
          className: item.className,
          title: item.title,
          description: item.description,
          date: item.date,
          decisionNumber: item.decisionNumber,
          awardLevel: item.awardLevel,
          verifiedBy: item.verifiedBy,
          approvedForDisplay: item.approvedForDisplay,
          schoolYearId: item.schoolYearId,
        },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'GHI NHẬN', 'Gương tốt & Khen thưởng', `${item.recipientName} – ${item.title}`);
    },
    [state.achievements, persistDoc, recordAudit]
  );

  const deleteAchievement = useCallback(
    async (id: string) => {
      setState((prev) => ({ ...prev, achievements: prev.achievements.filter((a) => a.id !== id) }));
      await removeDoc('achievements', id);
    },
    [removeDoc]
  );

  const upsertDocument = useCallback(
    async (item: DocumentItem) => {
      const exists = state.documents.some((d) => d.id === item.id);
      setState((prev) => ({
        ...prev,
        documents: exists ? prev.documents.map((d) => (d.id === item.id ? item : d)) : [item, ...prev.documents],
      }));
      await persistDoc(
        'documents',
        item.id,
        {
          docType: item.docType,
          code: item.code,
          title: item.title,
          category: item.category,
          issuedBy: item.issuedBy,
          date: item.date,
          fileFormat: item.fileFormat,
          albumName: item.albumName,
          imageUrl: item.imageUrl,
          content: item.content,
          trashed: Boolean(item.trashed),
          schoolYearId: item.schoolYearId,
        },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'LƯU HỒ SƠ', 'Hồ sơ & Minh chứng', item.title);
    },
    [state.documents, persistDoc, recordAudit]
  );

  const deleteDocumentPermanent = useCallback(
    async (id: string) => {
      setState((prev) => ({ ...prev, documents: prev.documents.filter((d) => d.id !== id) }));
      await removeDoc('documents', id);
      await recordAudit('XÓA VĨNH VIỄN', 'Kho hồ sơ', id);
    },
    [removeDoc, recordAudit]
  );

  const upsertReport = useCallback(
    async (item: ReportRecord) => {
      const exists = state.reports.some((r) => r.id === item.id);
      setState((prev) => ({
        ...prev,
        reports: exists ? prev.reports.map((r) => (r.id === item.id ? item : r)) : [item, ...prev.reports],
      }));
      await persistDoc(
        'reports',
        item.id,
        {
          reportType: item.reportType,
          title: item.title,
          period: item.period,
          content: item.content,
          status: item.status,
          schoolYearId: item.schoolYearId,
        },
        !exists
      );
      await recordAudit(exists ? 'CẬP NHẬT' : 'XUẤT BÁO CÁO', 'Báo cáo tự động', item.title);
    },
    [state.reports, persistDoc, recordAudit]
  );

  // notifications has NO updatedAt field in firestore.rules
  const addNotification = useCallback(
    async (item: NotificationItem) => {
      setState((prev) => ({ ...prev, notifications: [item, ...prev.notifications] }));
      if (mode === 'firebase' && db && currentUser) {
        try {
          await setDoc(doc(db, 'notifications', item.id), {
            title: item.title,
            message: item.message,
            priority: item.priority,
            dueDate: item.dueDate,
            schoolYearId: item.schoolYearId,
            createdBy: currentUser.uid,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `notifications/${item.id}`);
        }
      }
      await recordAudit('ĐĂNG THÔNG BÁO', 'Thông báo', item.title);
    },
    [mode, currentUser, recordAudit]
  );

  const deleteNotification = useCallback(
    async (id: string) => {
      setState((prev) => ({ ...prev, notifications: prev.notifications.filter((n) => n.id !== id) }));
      await removeDoc('notifications', id);
    },
    [removeDoc]
  );

  // ==================== ACCOUNT & EMAIL INVITATION MANAGEMENT ====================

  const inviteOrUpdateTeacher = useCallback(
    async (input: {
      displayName: string;
      email: string;
      role: UserRole;
      assignedClassIds: string[];
      active?: boolean;
    }) => {
      const normalized = normalizeEmail(input.email);
      if (!isValidEmail(normalized)) {
        notify('Địa chỉ Email Google không hợp lệ.', 'error');
        return;
      }
      const cleanClasses = input.role === 'gvcn' ? input.assignedClassIds.slice(0, 20) : [];
      const active = input.active ?? true;

      if (mode === 'demo') {
        const existingUser = state.users.find((u) => normalizeEmail(u.email) === normalized);
        if (existingUser) {
          const updated: UserAccount = {
            ...existingUser,
            displayName: input.displayName.trim(),
            role: input.role,
            assignedClassIds: cleanClasses,
            active,
          };
          setState((prev) => ({
            ...prev,
            users: prev.users.map((u) => (u.uid === existingUser.uid ? updated : u)),
          }));
        } else {
          const newInvite: UserInvite = {
            email: normalized,
            displayName: input.displayName.trim(),
            role: input.role,
            assignedClassIds: cleanClasses,
            active,
            claimedUid: '',
            createdBy: currentUser?.uid || 'demo_admin',
            updatedAt: new Date().toISOString(),
          };
          setState((prev) => {
            const invites = prev.userInvites || [];
            const hasInv = invites.some((i) => normalizeEmail(i.email) === normalized);
            return {
              ...prev,
              userInvites: hasInv
                ? invites.map((i) => (normalizeEmail(i.email) === normalized ? newInvite : i))
                : [newInvite, ...invites],
            };
          });
        }
        await recordAudit(
          'CẤP QUYỀN EMAIL',
          'Quản lý tài khoản',
          `${input.displayName.trim()} (${normalized}) – Vai trò: ${input.role}`
        );
        return;
      }

      if (mode === 'firebase' && db && currentUser) {
        try {
          const inviteRef = doc(db, 'userInvites', normalized);
          const existingInvSnap = await getDoc(inviteRef);
          const existingMatchedUser = state.users.find((u) => normalizeEmail(u.email) === normalized);
          const existingClaimedUid = existingInvSnap.exists()
            ? String(existingInvSnap.data()?.claimedUid || existingMatchedUser?.uid || '')
            : existingMatchedUser?.uid || '';

          if (existingInvSnap.exists()) {
            await updateDoc(inviteRef, {
              displayName: input.displayName.trim(),
              role: input.role,
              assignedClassIds: cleanClasses,
              active,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(inviteRef, {
              email: normalized,
              displayName: input.displayName.trim(),
              role: input.role,
              assignedClassIds: cleanClasses,
              active,
              claimedUid: existingClaimedUid,
              createdBy: currentUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          // If the teacher already signed in before, sync their live /users/{uid} doc immediately!
          if (existingClaimedUid) {
            await updateDoc(doc(db, 'users', existingClaimedUid), {
              displayName: input.displayName.trim(),
              role: input.role,
              assignedClassIds: cleanClasses,
              active,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `userInvites/${normalized}`);
        }
        await recordAudit(
          'CẤP QUYỀN EMAIL',
          'Quản lý tài khoản',
          `${input.displayName.trim()} (${normalized}) – Vai trò: ${input.role}`
        );
      }
    },
    [mode, state.users, currentUser, notify, recordAudit]
  );

  const updateAccountPermissions = useCallback(
    async (
      target: { uid?: string; inviteEmail?: string; displayName: string; email: string },
      patch: { role?: UserRole; assignedClassIds?: string[]; active?: boolean }
    ) => {
      const normalizedEmail = normalizeEmail(target.inviteEmail || target.email || '');
      const nextClasses =
        patch.role && patch.role !== 'gvcn'
          ? []
          : patch.assignedClassIds !== undefined
            ? patch.assignedClassIds.slice(0, 20)
            : undefined;

      // Update local state immediately for snappy UI
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => {
          if (target.uid && u.uid === target.uid) {
            return {
              ...u,
              role: patch.role ?? u.role,
              assignedClassIds: nextClasses ?? u.assignedClassIds,
              active: patch.active ?? u.active,
            };
          }
          return u;
        }),
        userInvites: (prev.userInvites || []).map((inv) => {
          if (normalizedEmail && normalizeEmail(inv.email) === normalizedEmail) {
            return {
              ...inv,
              role: patch.role ?? inv.role,
              assignedClassIds: nextClasses ?? inv.assignedClassIds,
              active: patch.active ?? inv.active,
              updatedAt: new Date().toISOString(),
            };
          }
          return inv;
        }),
      }));

      if (mode === 'firebase' && db) {
        const updatePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.role !== undefined) updatePayload.role = patch.role;
        if (nextClasses !== undefined) updatePayload.assignedClassIds = nextClasses;
        if (patch.active !== undefined) updatePayload.active = patch.active;

        try {
          if (target.uid) {
            await updateDoc(doc(db, 'users', target.uid), updatePayload);
          }
          if (normalizedEmail && isValidEmail(normalizedEmail)) {
            const invRef = doc(db, 'userInvites', normalizedEmail);
            const invSnap = await getDoc(invRef);
            if (invSnap.exists()) {
              await updateDoc(invRef, updatePayload);
            }
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, target.uid ? `users/${target.uid}` : `userInvites/${normalizedEmail}`);
        }
      }

      const changes: string[] = [];
      if (patch.role !== undefined) changes.push(`vai trò → ${patch.role}`);
      if (nextClasses !== undefined) changes.push(`phân công ${nextClasses.length} lớp`);
      if (patch.active !== undefined) changes.push(patch.active ? 'Mở khóa tài khoản' : 'Khóa tài khoản');
      await recordAudit(
        'CẬP NHẬT TÀI KHOẢN',
        'Phân quyền',
        `${target.displayName} (${normalizedEmail || target.uid}): ${changes.join(', ')}`
      );
    },
    [mode, recordAudit]
  );

  const revokeAccountAccess = useCallback(
    async (target: { uid?: string; inviteEmail?: string; displayName: string; email: string }) => {
      const normalizedEmail = normalizeEmail(target.inviteEmail || target.email || '');
      setState((prev) => ({
        ...prev,
        users: target.uid ? prev.users.filter((u) => u.uid !== target.uid) : prev.users,
        userInvites: normalizedEmail
          ? (prev.userInvites || []).filter((inv) => normalizeEmail(inv.email) !== normalizedEmail)
          : prev.userInvites || [],
      }));

      if (mode === 'firebase' && db) {
        try {
          if (target.uid) {
            await deleteDoc(doc(db, 'users', target.uid));
            await deleteDoc(doc(db, 'users', target.uid, 'private', 'info')).catch(() => {});
          }
          if (normalizedEmail && isValidEmail(normalizedEmail)) {
            await deleteDoc(doc(db, 'userInvites', normalizedEmail)).catch(() => {});
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, target.uid ? `users/${target.uid}` : `userInvites/${normalizedEmail}`);
        }
      }
      await recordAudit('THU HỒI QUYỀN', 'Phân quyền', `${target.displayName} (${normalizedEmail || target.uid})`);
    },
    [mode, recordAudit]
  );

  // Legacy wrapper kept for full backward compatibility
  const upsertUserAccount = useCallback(
    async (item: UserAccount) => {
      await inviteOrUpdateTeacher({
        displayName: item.displayName,
        email: item.email,
        role: item.role,
        assignedClassIds: item.assignedClassIds,
        active: item.active,
      });
    },
    [inviteOrUpdateTeacher]
  );

  const deleteUserAccount = useCallback(
    async (uid: string) => {
      const found = state.users.find((u) => u.uid === uid);
      await revokeAccountAccess({
        uid,
        inviteEmail: found?.email,
        displayName: found?.displayName || uid,
        email: found?.email || '',
      });
    },
    [state.users, revokeAccountAccess]
  );

  const restoreFullState = useCallback(
    async (backup: AppDatabaseState) => {
      if (mode === 'firebase') {
        notify(
          'Trong chế độ chính thức Firebase Cloud, vui lòng không ghi đè trực tiếp dữ liệu từ tệp JSON DEMO. Dùng chức năng Nhập Excel cho từng phân hệ để đảm bảo toàn vẹn dữ liệu.',
          'info'
        );
        return;
      }
      setState({ ...backup, userInvites: Array.isArray(backup.userInvites) ? backup.userInvites : [] });
      await recordAudit('KHÔI PHỤC', 'Sao lưu & Khôi phục', 'Khôi phục dữ liệu DEMO từ bản sao lưu JSON');
      notify('Đã khôi phục dữ liệu DEMO từ tệp sao lưu thành công.', 'success');
    },
    [mode, recordAudit, notify]
  );

  const promoteSchoolYear = useCallback(
    async (fromYearId: string, toYearId: string) => {
      const fromClasses = state.classes.filter((c) => c.schoolYearId === fromYearId);
      const fromStudents = state.students.filter((s) => s.schoolYearId === fromYearId && !s.archived);
      const fromCriteria = state.competitionCriteria.filter((c) => c.schoolYearId === fromYearId);

      const newClasses: ClassRoom[] = [];
      const classIdMap = new Map<string, ClassRoom>();

      for (const cls of fromClasses) {
        if (cls.grade < 5) {
          const nextGrade = (cls.grade + 1) as 1 | 2 | 3 | 4 | 5;
          const suffix = cls.name.replace(/^\d+/, '');
          const nextName = `${nextGrade}${suffix}`;
          const newCls: ClassRoom = {
            ...cls,
            id: makeId('cls'),
            code: nextName,
            name: nextName,
            grade: nextGrade,
            schoolYearId: toYearId,
            isTeamBranch: nextGrade >= 3,
            branchName: nextGrade >= 3 ? `Chi đội ${nextName}` : `Lớp Nhi đồng ${nextName}`,
          };
          newClasses.push(newCls);
          classIdMap.set(cls.id, newCls);
        }
      }

      let promoted = 0;
      let graduated = 0;
      const newStudents: Student[] = [];

      for (const st of fromStudents) {
        if (st.grade >= 5) {
          graduated += 1;
        } else {
          const nextCls = classIdMap.get(st.classId);
          if (nextCls) {
            promoted += 1;
            newStudents.push({
              ...st,
              id: makeId('st'),
              classId: nextCls.id,
              className: nextCls.name,
              grade: nextCls.grade,
              schoolYearId: toYearId,
              archived: false,
            });
          }
        }
      }

      const newCriteria: CompetitionCriterion[] = fromCriteria.map((c) => ({
        ...c,
        id: makeId('crit'),
        schoolYearId: toYearId,
      }));

      setState((prev) => ({
        ...prev,
        classes: [...prev.classes, ...newClasses],
        students: [...prev.students, ...newStudents],
        competitionCriteria: [...prev.competitionCriteria, ...newCriteria],
      }));

      if (mode === 'firebase') {
        for (const c of newClasses) {
          await persistDoc(
            'classes',
            c.id,
            {
              code: c.code,
              name: c.name,
              grade: c.grade,
              homeroomTeacher: c.homeroomTeacher,
              campusId: c.campusId,
              campusName: c.campusName,
              schoolYearId: c.schoolYearId,
              branchName: c.branchName,
              isTeamBranch: c.isTeamBranch,
            },
            true
          );
        }
        for (const s of newStudents) {
          await persistDoc(
            'students',
            s.id,
            {
              studentCode: s.studentCode,
              fullName: s.fullName,
              birthDate: s.birthDate,
              gender: s.gender,
              classId: s.classId,
              className: s.className,
              grade: s.grade,
              ethnicity: s.ethnicity,
              memberStatus: s.memberStatus,
              admissionStatus: s.admissionStatus,
              admissionDate: s.admissionDate,
              teamRole: s.teamRole,
              starGroupName: s.starGroupName,
              trainingResult: s.trainingResult,
              achievements: s.achievements,
              notes: s.notes,
              schoolYearId: s.schoolYearId,
              archived: false,
            },
            true
          );
        }
        for (const cr of newCriteria) {
          await persistDoc(
            'competitionCriteria',
            cr.id,
            {
              name: cr.name,
              category: cr.category,
              maxScore: cr.maxScore,
              type: cr.type,
              active: cr.active,
              schoolYearId: cr.schoolYearId,
            },
            true
          );
        }
      }

      await recordAudit(
        'CHUYỂN NĂM HỌC',
        'Quản lý năm học',
        `Lên lớp ${promoted} học sinh, hoàn thành lớp 5: ${graduated} học sinh; sao chép ${newCriteria.length} tiêu chí thi đua.`
      );

      return { promoted, graduated };
    },
    [state.classes, state.students, state.competitionCriteria, mode, persistDoc, recordAudit]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      mode,
      authReady,
      loadingData,
      authError,
      clearAuthError,
      syncStatus,
      firebaseStatus,
      aiStatus,
      currentUser,
      activeRoute,
      setActiveRoute,
      activeSchoolYearId,
      setActiveSchoolYearId,
      theme,
      toggleTheme,
      state,
      showSetupWizard,
      setShowSetupWizard,
      loginWithGoogle,
      enterDemoMode,
      switchDemoRole,
      resetDemoData,
      logout,
      getIdToken,
      toasts,
      notify,
      dismissToast,
      confirmDialog,
      askConfirm,
      closeConfirm,
      updateSchoolConfig,
      upsertSchoolYear,
      upsertCampus,
      deleteCampus,
      upsertClass,
      deleteClass,
      upsertStudent,
      bulkAddStudents,
      deleteStudent,
      upsertTeamStructure,
      deleteTeamStructure,
      upsertCriterion,
      deleteCriterion,
      upsertCompetitionScore,
      deleteCompetitionScore,
      upsertDutySchedule,
      deleteDutySchedule,
      upsertWorkPlan,
      deleteWorkPlan,
      upsertActivity,
      deleteActivity,
      upsertAchievement,
      deleteAchievement,
      upsertDocument,
      deleteDocumentPermanent,
      upsertReport,
      addNotification,
      deleteNotification,
      upsertUserAccount,
      deleteUserAccount,
      inviteOrUpdateTeacher,
      updateAccountPermissions,
      revokeAccountAccess,
      restoreFullState,
      promoteSchoolYear,
    }),
    [
      mode,
      authReady,
      loadingData,
      authError,
      clearAuthError,
      syncStatus,
      firebaseStatus,
      aiStatus,
      currentUser,
      activeRoute,
      activeSchoolYearId,
      theme,
      toggleTheme,
      state,
      showSetupWizard,
      loginWithGoogle,
      enterDemoMode,
      switchDemoRole,
      resetDemoData,
      logout,
      getIdToken,
      toasts,
      notify,
      dismissToast,
      confirmDialog,
      askConfirm,
      closeConfirm,
      updateSchoolConfig,
      upsertSchoolYear,
      upsertCampus,
      deleteCampus,
      upsertClass,
      deleteClass,
      upsertStudent,
      bulkAddStudents,
      deleteStudent,
      upsertTeamStructure,
      deleteTeamStructure,
      upsertCriterion,
      deleteCriterion,
      upsertCompetitionScore,
      deleteCompetitionScore,
      upsertDutySchedule,
      deleteDutySchedule,
      upsertWorkPlan,
      deleteWorkPlan,
      upsertActivity,
      deleteActivity,
      upsertAchievement,
      deleteAchievement,
      upsertDocument,
      deleteDocumentPermanent,
      upsertReport,
      addNotification,
      deleteNotification,
      upsertUserAccount,
      deleteUserAccount,
      inviteOrUpdateTeacher,
      updateAccountPermissions,
      revokeAccountAccess,
      restoreFullState,
      promoteSchoolYear,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp phải được dùng bên trong AppProvider');
  return ctx;
}
