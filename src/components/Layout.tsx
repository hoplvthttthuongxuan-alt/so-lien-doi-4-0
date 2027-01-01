import React, { useMemo, useState } from 'react';
import {
  Award,
  Baby,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  Flag,
  Flame,
  FolderOpen,
  GraduationCap,
  HeartHandshake,
  History,
  Images,
  Landmark,
  LayoutDashboard,
  LogOut,
  MapPin,
  Medal,
  Megaphone,
  Menu,
  Moon,
  NotebookPen,
  PartyPopper,
  ScrollText,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Target,
  Trophy,
  UserPlus,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { findNavMeta, NAV_GROUPS } from '../config/navigation';
import { APP_ASSETS, resolveEmblemUrl } from '../config/assets';
import { ROLE_LABELS, RouteId, UserRole } from '../types/domain';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  BookOpen,
  Building2,
  MapPin,
  GraduationCap,
  Shield,
  UsersRound,
  Landmark,
  Users,
  Flag,
  UserPlus,
  Baby,
  Star,
  ClipboardCheck,
  NotebookPen,
  Trophy,
  Target,
  Flame,
  Medal,
  HeartHandshake,
  CalendarDays,
  PartyPopper,
  Megaphone,
  FolderOpen,
  FileText,
  ScrollText,
  Images,
  BarChart3,
  Award,
  Sparkles,
  FileSpreadsheet,
  History,
  ShieldCheck,
  Settings,
};

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    mode,
    currentUser,
    activeRoute,
    setActiveRoute,
    activeSchoolYearId,
    setActiveSchoolYearId,
    theme,
    toggleTheme,
    state,
    switchDemoRole,
    logout,
    toasts,
    dismissToast,
    confirmDialog,
    closeConfirm,
    loginWithGoogle,
  } = useApp();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    'group-1': true,
    'group-2': true,
    'group-3': true,
    'group-4': true,
    'group-5': false,
    'group-6': false,
    'group-7': false,
    'group-8': true,
    'group-system': true,
  });
  const [globalSearch, setGlobalSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  const navMeta = findNavMeta(activeRoute);
  const activeYear = state.schoolYears.find((y) => y.id === activeSchoolYearId);
  const userRole = currentUser?.role || 'sao_do';

  const visibleGroups = useMemo(() => {
    return NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((item) => !item.allowedRoles || item.allowedRoles.includes(userRole)),
    })).filter((g) => g.items.length > 0);
  }, [userRole]);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const results: { label: string; sub: string; route: RouteId }[] = [];

    for (const g of visibleGroups) {
      for (const item of g.items) {
        if (item.label.toLowerCase().includes(q)) {
          results.push({ label: item.label, sub: g.title, route: item.id });
        }
      }
    }
    for (const cls of state.classes) {
      if (cls.name.toLowerCase().includes(q) || cls.homeroomTeacher.toLowerCase().includes(q)) {
        results.push({ label: `Lớp ${cls.name}`, sub: `GVCN: ${cls.homeroomTeacher}`, route: 'classes' });
      }
    }
    for (const act of state.activities) {
      if (act.title.toLowerCase().includes(q)) {
        results.push({ label: act.title, sub: `Hoạt động · ${act.date}`, route: 'events' });
      }
    }
    for (const doc of state.documents) {
      if (!doc.trashed && (doc.title.toLowerCase().includes(q) || doc.code.toLowerCase().includes(q))) {
        results.push({ label: doc.title, sub: `Văn bản ${doc.code}`, route: 'official-docs' });
      }
    }
    return results.slice(0, 8);
  }, [globalSearch, visibleGroups, state.classes, state.activities, state.documents]);

  const yearNotifications = state.notifications.filter((n) => n.schoolYearId === activeSchoolYearId);
  const logoSrc = resolveEmblemUrl(state.school.logoUrl);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSelectNav = (id: RouteId) => {
    setActiveRoute(id);
    setMobileMenuOpen(false);
  };

  const groupColorPalette = [
    'text-[#123B80] dark:text-blue-300',
    'text-[#D71920] dark:text-red-400',
    'text-[#16A34A] dark:text-emerald-400',
    'text-[#EA580C] dark:text-orange-400',
    'text-[#2563EB] dark:text-sky-400',
    'text-[#7C3AED] dark:text-violet-400',
    'text-[#0D9488] dark:text-teal-400',
    'text-[#B45309] dark:text-amber-400',
    'text-[#123B80] dark:text-indigo-300',
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="h-1 w-full pioneer-ribbon-bar shrink-0" aria-hidden="true" />
      {/* Top School Identity */}
      <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-blue-50/70 via-white to-red-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/50 flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-white p-1 border-2 border-[#FFD54F] shadow-sm shrink-0 flex items-center justify-center">
          <img
            src={logoSrc}
            alt="Huy hiệu Đội TNTP Hồ Chí Minh"
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain"
          />
        </div>
        {!sidebarCollapsed && (
          <div className="min-w-0">
            <div className="text-sm font-extrabold tracking-tight text-[#D71920] truncate">
              SỔ LIÊN ĐỘI 4.0
            </div>
            <div className="text-[11px] font-extrabold text-[#123B80] dark:text-blue-300 truncate">
              TH THƯỜNG XUÂN
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              Năm học {activeYear?.name || state.school.currentSchoolYear}
            </div>
          </div>
        )}
      </div>

      {/* Navigation Accordion */}
      <nav aria-label="Điều hướng chính" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-2.5">
        {visibleGroups.map((group, groupIdx) => {
          const isOpen = sidebarCollapsed ? true : openGroups[group.id] ?? true;
          const groupTitleColor = groupColorPalette[groupIdx % groupColorPalette.length];
          return (
            <div key={group.id}>
              {!sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-extrabold tracking-wide ${groupTitleColor} hover:opacity-80 transition-opacity cursor-pointer`}
                >
                  <span className="truncate">{group.title}</span>
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              )}
              {isOpen && (
                <div className="mt-1 space-y-1">
                  {group.items.map((item) => {
                    const Icon = ICON_MAP[item.icon] || LayoutDashboard;
                    const active = activeRoute === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectNav(item.id)}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                          active
                            ? 'btn-raised-navy text-white'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-blue-50/80 dark:hover:bg-slate-800 hover:text-[#123B80] dark:hover:text-white'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FFD54F]' : 'text-slate-500 dark:text-slate-400'}`} />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom User Footer */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80">
        {!sidebarCollapsed && currentUser && (
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#123B80] to-[#2563EB] text-white flex items-center justify-center font-extrabold text-xs shrink-0 shadow-sm border border-blue-200/40">
              {currentUser.displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {currentUser.displayName}
              </div>
              <div className="text-[11px] font-medium text-[#2563EB] dark:text-blue-300 truncate">
                {ROLE_LABELS[currentUser.role]}
              </div>
            </div>
          </div>
        )}
        <div className="flex items-center gap-2">
          {(['admin', 'tpt'].includes(userRole)) && (
            <button
              type="button"
              onClick={() => handleSelectNav('settings')}
              aria-label="Cài đặt hệ thống"
              className="btn-raised-white flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-[#123B80] dark:text-blue-300" />
              {!sidebarCollapsed && <span>Cài đặt</span>}
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            aria-label="Đăng xuất"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#D71920] bg-white dark:bg-slate-800 border border-red-200 dark:border-red-900/50 shadow-xs hover:bg-red-50 dark:hover:bg-red-950/30 hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {!sidebarCollapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F7FB] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[272px] max-w-[85vw] h-full shadow-xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Đóng menu"
            className="flex-1 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Transparent DEMO notice bar */}
        {mode === 'demo' && (
          <div className="no-print bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/60 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <span className="font-bold">CHẾ ĐỘ DEMO (DỮ LIỆU MINH HỌA)</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="text-[11px] sm:text-xs">Lưu cục bộ trên trình duyệt, tách biệt hoàn toàn với dữ liệu chính thức.</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <label htmlFor="quick-demo-role" className="sr-only">Đổi vai trò DEMO</label>
              <select
                id="quick-demo-role"
                value={userRole}
                onChange={(e) => switchDemoRole(e.target.value as UserRole)}
                className="px-2 py-1 rounded-md border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-slate-100 max-w-full"
              >
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    Vai trò: {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={loginWithGoogle}
                className="btn-raised-navy px-3 py-1.5 rounded-lg font-bold text-xs cursor-pointer whitespace-nowrap"
              >
                Google Chính thức
              </button>
            </div>
          </div>
        )}

        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 1024) setMobileMenuOpen(true);
                else setSidebarCollapsed((c) => !c);
              }}
              aria-label="Đóng mở thanh điều hướng"
              className="btn-raised-white p-2 rounded-xl shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#2563EB] dark:text-blue-400 truncate">
                {navMeta.groupTitle} / {navMeta.label}
              </div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-[#123B80] dark:text-white truncate">
                {navMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Global Search */}
            <div className="relative hidden md:block w-56 lg:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Tìm phân hệ, lớp, văn bản..."
                aria-label="Tìm kiếm toàn hệ thống"
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
              />
              {searchResults.length > 0 && (
                <div className="absolute right-0 mt-1.5 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1.5 z-50">
                  {searchResults.map((res, idx) => (
                    <button
                      key={`${res.route}-${idx}`}
                      type="button"
                      onClick={() => {
                        setActiveRoute(res.route);
                        setGlobalSearch('');
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{res.label}</div>
                      <div className="text-[11px] text-slate-500 truncate">{res.sub}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* School Year Selector */}
            <label htmlFor="header-school-year" className="sr-only">Chọn năm học</label>
            <select
              id="header-school-year"
              value={activeSchoolYearId}
              onChange={(e) => setActiveSchoolYearId(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
            >
              {state.schoolYears.map((y) => (
                <option key={y.id} value={y.id}>
                  NH {y.name}
                </option>
              ))}
            </select>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Thông báo Liên đội"
                className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Bell className="w-4 h-4" />
                {yearNotifications.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#D71920] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {yearNotifications.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-bold">Thông báo Liên đội</span>
                    <button type="button" onClick={() => setNotifOpen(false)} aria-label="Đóng thông báo">
                      <X className="w-4 h-4 text-slate-400" />
                    </button>
                  </div>
                  {yearNotifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">Chưa có thông báo mới.</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {yearNotifications.map((n) => (
                        <div key={n.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{n.message}</p>
                          {n.dueDate && (
                            <div className="text-[10px] text-[#D71920] mt-1 font-medium">Hạn: {n.dueDate}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Light/Dark toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Chuyển sang chế độ tối' : 'Chuyển sang chế độ sáng'}
              className="btn-raised-white p-2 rounded-xl cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4 text-[#123B80]" /> : <Sun className="w-4 h-4 text-[#FFD54F]" />}
            </button>
          </div>
          </div>
          <div className="h-[2px] w-full pioneer-ribbon-bar opacity-80" aria-hidden="true" />
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 pb-24 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Floating AI Assistant Launcher */}
      {activeRoute !== 'ai-assistant' && ['admin', 'bgh', 'tpt', 'gvcn', 'bch'].includes(userRole) && (
        <button
          type="button"
          onClick={() => setActiveRoute('ai-assistant')}
          aria-label="Mở Trợ lý AI Liên đội 4.0"
          className="no-print btn-raised-navy fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-2xl border border-blue-300/40 text-xs font-extrabold cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#FFD54F]" />
          <span className="hidden sm:inline">Trợ lý AI Liên đội 4.0</span>
        </button>
      )}

      {/* Toast Stack */}
      <div className="no-print fixed bottom-5 left-5 z-50 space-y-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center justify-between gap-3 ${
              t.type === 'error'
                ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-900 dark:text-red-100'
                : t.type === 'info'
                ? 'bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-100'
                : 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
            }`}
          >
            <span>{t.text}</span>
            <button type="button" onClick={() => dismissToast(t.id)} aria-label="Đóng thông báo">
              <X className="w-3.5 h-3.5 opacity-70" />
            </button>
          </div>
        ))}
      </div>

      {/* Global Confirmation Dialog */}
      {confirmDialog && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
              {confirmDialog.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">{confirmDialog.message}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeConfirm}
                className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={async () => {
                  await confirmDialog.onConfirm();
                  closeConfirm();
                }}
                className={`px-4 py-2 rounded-xl text-sm font-semibold text-white ${
                  confirmDialog.danger
                    ? 'bg-[#D71920] hover:bg-[#b5141a]'
                    : 'bg-[#123B80] hover:bg-[#0e2e66]'
                }`}
              >
                {confirmDialog.confirmLabel || 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
