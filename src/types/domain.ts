export type UserRole = 'admin' | 'bgh' | 'tpt' | 'gvcn' | 'bch' | 'sao_do';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Quản trị viên',
  bgh: 'Ban Giám hiệu',
  tpt: 'Tổng phụ trách Đội',
  gvcn: 'Giáo viên chủ nhiệm',
  bch: 'Ban Chỉ huy Liên đội',
  sao_do: 'Sao đỏ',
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  admin: 'Quản lý toàn bộ hệ thống, tài khoản, phân quyền, sao lưu và cấu hình nhận diện.',
  bgh: 'Xem thống kê, tra cứu báo cáo, duyệt kế hoạch và kết quả thi đua.',
  tpt: 'Quản lý toàn diện nghiệp vụ công tác Đội, phong trào, hồ sơ và duyệt điểm thi đua.',
  gvcn: 'Xem thông báo chung và cập nhật dữ liệu học sinh, lớp thuộc phạm vi phân công.',
  bch: 'Hỗ trợ tổ chức hoạt động, lịch trực Sao đỏ, kịch bản chào cờ và đề xuất gương tốt.',
  sao_do: 'Ghi nhận điểm nề nếp, thi đua theo ca trực được phân công và gửi TPT duyệt.',
};

export type MemberStatus = 'doi_vien' | 'nhi_dong' | 'chua_xac_dinh';
export type AdmissionStatus = 'none' | 'planned' | 'eligible' | 'admitted';
export type ScoreWorkflowStatus = 'draft' | 'submitted' | 'approved';

export interface GradeOfficialBreakdown {
  grade: 1 | 2 | 3 | 4 | 5;
  classes: number;
  branches: number;
  teamMembers: number;
  youngPioneers: number;
}

export interface OfficialSchoolSummary {
  totalStudents: number;
  totalClasses: number;
  totalBranches: number;
  totalYoungPioneerClasses: number;
  totalTeamMembers: number;
  totalYoungPioneers: number;
  totalExecutiveBoard: number;
  totalBranchExecutiveBoard: number;
  totalStarSupervisors: number;
  gradeBreakdown: GradeOfficialBreakdown[];
}

export interface SchoolConfig {
  id: string;
  name: string;
  teamName: string;
  address: string;
  educationLevel?: string;
  slogan: string;
  tptName: string;
  tptPosition?: string;
  tptQualification?: string;
  tptPhone?: string;
  tptEmail?: string;
  tptDuty?: string;
  principalName: string;
  vicePrincipals?: string;
  totalStaff?: number;
  totalCampuses?: number;
  branchSupervisorsNote?: string;
  pioneerSupervisorsNote?: string;
  overviewText?: string;
  officialSummary?: OfficialSchoolSummary;
  currentSchoolYear: string;
  logoUrl: string;
  bannerUrl: string;
  primaryRed: string;
  primaryNavy: string;
  primaryBlue: string;
  setupCompleted: boolean;
  updatedAt?: string;
}

export interface SchoolYear {
  id: string;
  name: string;
  theme: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'upcoming' | 'archived';
}

export interface Campus {
  id: string;
  name: string;
  address: string;
  inCharge: string;
  isMain: boolean;
}

export interface UserAccount {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: UserRole;
  assignedClassIds: string[];
  active: boolean;
  photoURL?: string;
}

export interface UserInvite {
  email: string;
  displayName: string;
  role: UserRole;
  assignedClassIds: string[];
  active: boolean;
  claimedUid: string;
  createdBy?: string;
  updatedAt?: string;
}

export interface ClassRoom {
  id: string;
  code: string;
  name: string;
  grade: 1 | 2 | 3 | 4 | 5;
  homeroomTeacher: string;
  campusId: string;
  campusName: string;
  schoolYearId: string;
  branchName: string;
  isTeamBranch: boolean;
}

export interface Student {
  id: string;
  studentCode: string;
  fullName: string;
  birthDate: string;
  gender: 'Nam' | 'Nữ';
  classId: string;
  className: string;
  grade: 1 | 2 | 3 | 4 | 5;
  ethnicity: string;
  memberStatus: MemberStatus;
  admissionStatus: AdmissionStatus;
  admissionDate: string;
  teamRole: string;
  starGroupName: string;
  trainingResult: string;
  achievements: string;
  notes: string;
  schoolYearId: string;
  archived?: boolean;
}

export type TeamStructureType = 'chi_doi' | 'sao_nhi_dong' | 'bch_lien_doi' | 'dai_hoi' | 'phu_trach';

export interface TeamStructureItem {
  id: string;
  recordType: TeamStructureType;
  title: string;
  subtitle: string;
  classId?: string;
  leaderName: string;
  deputyName: string;
  supervisorName: string;
  schedule: string;
  content: string;
  status: string;
  schoolYearId: string;
}

export interface CompetitionCriterion {
  id: string;
  name: string;
  category: string;
  maxScore: number;
  type: 'standard' | 'bonus' | 'deduction';
  active: boolean;
  schoolYearId: string;
}

export interface CompetitionScore {
  id: string;
  classId: string;
  className: string;
  grade: 1 | 2 | 3 | 4 | 5;
  weekNumber: number;
  month: number;
  semester: 1 | 2;
  date: string;
  baseScore: number;
  bonusScore: number;
  deductionScore: number;
  totalScore: number;
  note: string;
  status: ScoreWorkflowStatus;
  recordedBy: string;
  recorderName: string;
  schoolYearId: string;
}

export interface DutySchedule {
  id: string;
  weekNumber: number;
  shift: string;
  area: string;
  dutyTeam: string;
  targetClasses: string;
  status: 'scheduled' | 'completed';
  schoolYearId: string;
}

export type WorkPlanType = 'tpt_year' | 'tpt_semester' | 'tpt_month' | 'tpt_week' | 'tpt_log' | 'program_target';

export interface WorkPlan {
  id: string;
  planType: WorkPlanType;
  title: string;
  periodLabel: string;
  assignee: string;
  dueDate: string;
  progress: number;
  status: 'planned' | 'in_progress' | 'completed';
  content: string;
  evidenceNote: string;
  schoolYearId: string;
}

export type ActivityType = 'movement' | 'event' | 'flag_salute' | 'calendar' | 'training';

export interface ActivityEvent {
  id: string;
  activityType: ActivityType;
  title: string;
  date: string;
  month: number;
  location: string;
  participants: string;
  organizer: string;
  status: 'upcoming' | 'ongoing' | 'completed';
  summary: string;
  script: string;
  schoolYearId: string;
}

export type AchievementType = 'good_deed' | 'award_individual' | 'award_collective';

export interface Achievement {
  id: string;
  recordType: AchievementType;
  recipientName: string;
  className: string;
  title: string;
  description: string;
  date: string;
  decisionNumber: string;
  awardLevel: string;
  verifiedBy: string;
  approvedForDisplay: boolean;
  schoolYearId: string;
}

export type DocumentType = 'archive' | 'minutes' | 'official_doc' | 'photo_evidence';

export interface DocumentItem {
  id: string;
  docType: DocumentType;
  code: string;
  title: string;
  category: string;
  issuedBy: string;
  date: string;
  fileFormat: string;
  albumName: string;
  imageUrl: string;
  content: string;
  trashed?: boolean;
  schoolYearId: string;
}

export interface ReportRecord {
  id: string;
  reportType: string;
  title: string;
  period: string;
  content: string;
  status: 'draft' | 'approved';
  schoolYearId: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  priority: 'normal' | 'important' | 'urgent';
  dueDate: string;
  schoolYearId: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  module: string;
  detail: string;
  createdAt: string;
}

export interface AppDatabaseState {
  school: SchoolConfig;
  schoolYears: SchoolYear[];
  campuses: Campus[];
  users: UserAccount[];
  userInvites?: UserInvite[];
  classes: ClassRoom[];
  students: Student[];
  teamStructure: TeamStructureItem[];
  competitionCriteria: CompetitionCriterion[];
  competitionScores: CompetitionScore[];
  dutySchedules: DutySchedule[];
  workPlans: WorkPlan[];
  activities: ActivityEvent[];
  achievements: Achievement[];
  documents: DocumentItem[];
  reports: ReportRecord[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
}

export type RouteId =
  | 'dashboard'
  | 'tpt-notebook'
  | 'team-profile'
  | 'campuses'
  | 'classes'
  | 'branches'
  | 'executive-board'
  | 'congress'
  | 'students'
  | 'members'
  | 'admissions'
  | 'children'
  | 'star-groups'
  | 'scoring'
  | 'red-star-log'
  | 'rankings'
  | 'team-program'
  | 'movements'
  | 'member-training'
  | 'good-deeds'
  | 'calendar'
  | 'events'
  | 'flag-salute'
  | 'archive'
  | 'minutes'
  | 'official-docs'
  | 'photo-gallery'
  | 'reports'
  | 'awards'
  | 'ai-assistant'
  | 'excel-tools'
  | 'school-years'
  | 'users-rbac'
  | 'settings';
