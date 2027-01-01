import { RouteId, UserRole } from '../types/domain';

export interface NavItem {
  id: RouteId;
  label: string;
  icon: string;
  allowedRoles?: UserRole[];
}

export interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'group-1',
    title: '1. Tổng quan & Sổ TPT',
    items: [
      { id: 'dashboard', label: 'Tổng quan', icon: 'LayoutDashboard' },
      { id: 'tpt-notebook', label: 'Sổ công tác TPT Đội', icon: 'BookOpen', allowedRoles: ['admin', 'bgh', 'tpt', 'gvcn', 'bch'] },
    ],
  },
  {
    id: 'group-2',
    title: '2. Tổ chức Liên đội',
    items: [
      { id: 'team-profile', label: 'Hồ sơ Liên đội', icon: 'Building2' },
      { id: 'campuses', label: 'Quản lý điểm trường', icon: 'MapPin' },
      { id: 'classes', label: 'Quản lý lớp học', icon: 'GraduationCap' },
      { id: 'branches', label: 'Quản lý chi đội', icon: 'Shield' },
      { id: 'executive-board', label: 'Ban Chỉ huy Liên đội', icon: 'UsersRound' },
      { id: 'congress', label: 'Đại hội Liên đội', icon: 'Landmark' },
    ],
  },
  {
    id: 'group-3',
    title: '3. Đội viên & Nhi đồng',
    items: [
      { id: 'students', label: 'Quản lý học sinh', icon: 'Users', allowedRoles: ['admin', 'bgh', 'tpt', 'gvcn'] },
      { id: 'members', label: 'Quản lý đội viên', icon: 'Flag', allowedRoles: ['admin', 'bgh', 'tpt', 'gvcn'] },
      { id: 'admissions', label: 'Kết nạp đội viên', icon: 'UserPlus', allowedRoles: ['admin', 'bgh', 'tpt', 'gvcn'] },
      { id: 'children', label: 'Quản lý nhi đồng', icon: 'Baby', allowedRoles: ['admin', 'bgh', 'tpt', 'gvcn'] },
      { id: 'star-groups', label: 'Sao nhi đồng', icon: 'Star' },
    ],
  },
  {
    id: 'group-4',
    title: '4. Thi đua & Nề nếp',
    items: [
      { id: 'scoring', label: 'Chấm điểm thi đua', icon: 'ClipboardCheck' },
      { id: 'red-star-log', label: 'Sổ theo dõi Sao đỏ', icon: 'NotebookPen' },
      { id: 'rankings', label: 'Bảng xếp hạng thi đua', icon: 'Trophy' },
    ],
  },
  {
    id: 'group-5',
    title: '5. Chương trình & Phong trào',
    items: [
      { id: 'team-program', label: 'Chương trình công tác Đội', icon: 'Target' },
      { id: 'movements', label: 'Phong trào thiếu nhi', icon: 'Flame' },
      { id: 'member-training', label: 'Rèn luyện đội viên', icon: 'Medal', allowedRoles: ['admin', 'bgh', 'tpt', 'gvcn', 'bch'] },
      { id: 'good-deeds', label: 'Gương người tốt, việc tốt', icon: 'HeartHandshake' },
    ],
  },
  {
    id: 'group-6',
    title: '6. Hoạt động & Sự kiện',
    items: [
      { id: 'calendar', label: 'Lịch hoạt động Liên đội', icon: 'CalendarDays' },
      { id: 'events', label: 'Quản lý sự kiện', icon: 'PartyPopper' },
      { id: 'flag-salute', label: 'Sinh hoạt dưới cờ', icon: 'Megaphone' },
    ],
  },
  {
    id: 'group-7',
    title: '7. Hồ sơ & Minh chứng',
    items: [
      { id: 'archive', label: 'Kho hồ sơ Liên đội', icon: 'FolderOpen' },
      { id: 'minutes', label: 'Sổ nghị quyết & biên bản', icon: 'FileText' },
      { id: 'official-docs', label: 'Hệ thống văn bản', icon: 'ScrollText' },
      { id: 'photo-gallery', label: 'Thư viện ảnh & minh chứng', icon: 'Images' },
    ],
  },
  {
    id: 'group-8',
    title: '8. Báo cáo & Khen thưởng',
    items: [
      { id: 'reports', label: 'Báo cáo tự động', icon: 'BarChart3', allowedRoles: ['admin', 'bgh', 'tpt'] },
      { id: 'awards', label: 'Khen thưởng & Tuyên dương', icon: 'Award' },
    ],
  },
  {
    id: 'group-system',
    title: 'Công cụ số & Quản trị',
    items: [
      { id: 'ai-assistant', label: 'Trợ lý AI Liên đội 4.0', icon: 'Sparkles', allowedRoles: ['admin', 'bgh', 'tpt', 'gvcn', 'bch'] },
      { id: 'excel-tools', label: 'Nhập / Xuất Excel', icon: 'FileSpreadsheet', allowedRoles: ['admin', 'bgh', 'tpt', 'gvcn'] },
      { id: 'school-years', label: 'Quản lý năm học', icon: 'History', allowedRoles: ['admin', 'bgh', 'tpt'] },
      { id: 'users-rbac', label: 'Tài khoản & Phân quyền', icon: 'ShieldCheck', allowedRoles: ['admin', 'bgh', 'tpt'] },
      { id: 'settings', label: 'Cài đặt & Sao lưu', icon: 'Settings', allowedRoles: ['admin', 'tpt'] },
    ],
  },
];

export function findNavMeta(routeId: RouteId): { groupTitle: string; label: string; allowedRoles?: UserRole[] } {
  for (const group of NAV_GROUPS) {
    const found = group.items.find((i) => i.id === routeId);
    if (found) {
      return { groupTitle: group.title, label: found.label, allowedRoles: found.allowedRoles };
    }
  }
  return { groupTitle: 'Tổng quan', label: 'Tổng quan' };
}
