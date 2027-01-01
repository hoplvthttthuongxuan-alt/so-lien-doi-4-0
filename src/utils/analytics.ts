import {
  ActivityEvent,
  AppDatabaseState,
  ClassRoom,
  CompetitionScore,
  Student,
  UserRole,
  WorkPlan,
} from '../types/domain';

export interface DashboardFilters {
  schoolYearId: string;
  semester?: 'all' | '1' | '2';
  month?: 'all' | number;
  weekNumber?: 'all' | number;
  grade?: 'all' | number;
}

export interface DashboardKPIs {
  totalStudents: number;
  totalClasses: number;
  totalTeamMembers: number;
  totalYoungPioneers: number;
  totalUnclassified: number;
  totalBranches: number;
  totalYoungPioneerClasses: number;
  totalStarGroups: number;
  totalSupervisors: number;
  completedActivities: number;
  upcomingActivities: number;
  honoredStudents: number;
  totalDocuments: number;
}

export interface ClassRankingRow {
  rank: number;
  classId: string;
  className: string;
  grade: number;
  homeroomTeacher: string;
  baseScore: number;
  bonusScore: number;
  deductionScore: number;
  totalScore: number;
  entriesCount: number;
  approvedCount: number;
}

export function computeDashboardStats(
  state: AppDatabaseState,
  filters: DashboardFilters
): DashboardKPIs {
  const yearId = filters.schoolYearId;
  const gradeFilter = filters.grade && filters.grade !== 'all' ? Number(filters.grade) : null;

  const yearClasses = state.classes.filter(
    (c) => c.schoolYearId === yearId && (gradeFilter === null || c.grade === gradeFilter)
  );
  const classIds = new Set(yearClasses.map((c) => c.id));

  const activeStudents = state.students.filter(
    (s) =>
      s.schoolYearId === yearId &&
      !s.archived &&
      (gradeFilter === null || s.grade === gradeFilter) &&
      (gradeFilter === null || classIds.has(s.classId))
  );

  const totalTeamMembers = activeStudents.filter((s) => s.memberStatus === 'doi_vien').length;
  const totalYoungPioneers = activeStudents.filter((s) => s.memberStatus === 'nhi_dong').length;
  const totalUnclassified = activeStudents.filter((s) => s.memberStatus === 'chua_xac_dinh').length;

  const totalBranches = yearClasses.filter((c) => c.isTeamBranch).length;
  const totalYoungPioneerClasses = yearClasses.filter((c) => !c.isTeamBranch).length;

  const starGroups = state.teamStructure.filter(
    (t) => t.schoolYearId === yearId && t.recordType === 'sao_nhi_dong'
  ).length;
  const supervisors = state.teamStructure.filter(
    (t) => t.schoolYearId === yearId && t.recordType === 'phu_trach'
  ).length;

  const yearActivities = state.activities.filter((a) => {
    if (a.schoolYearId !== yearId) return false;
    if (filters.month && filters.month !== 'all' && a.month !== Number(filters.month)) return false;
    return true;
  });

  const completedActivities = yearActivities.filter((a) => a.status === 'completed').length;
  const upcomingActivities = yearActivities.filter(
    (a) => a.status === 'upcoming' || a.status === 'ongoing'
  ).length;

  const honoredStudents = state.achievements.filter(
    (a) => a.schoolYearId === yearId && a.approvedForDisplay
  ).length;

  const totalDocuments = state.documents.filter(
    (d) => d.schoolYearId === yearId && !d.trashed
  ).length;

  return {
    totalStudents: activeStudents.length,
    totalClasses: yearClasses.length,
    totalTeamMembers,
    totalYoungPioneers,
    totalUnclassified,
    totalBranches,
    totalYoungPioneerClasses,
    totalStarGroups: starGroups,
    totalSupervisors: supervisors,
    completedActivities,
    upcomingActivities,
    honoredStudents,
    totalDocuments,
  };
}

export function computeGradeChartData(
  classes: ClassRoom[],
  students: Student[],
  schoolYearId: string
) {
  return [1, 2, 3, 4, 5].map((grade) => {
    const gradeStudents = students.filter(
      (s) => s.schoolYearId === schoolYearId && !s.archived && s.grade === grade
    );
    const gradeClasses = classes.filter((c) => c.schoolYearId === schoolYearId && c.grade === grade);
    return {
      gradeLabel: `Khối ${grade}`,
      grade,
      classes: gradeClasses.length,
      total: gradeStudents.length,
      doiVien: gradeStudents.filter((s) => s.memberStatus === 'doi_vien').length,
      nhiDong: gradeStudents.filter((s) => s.memberStatus === 'nhi_dong').length,
    };
  });
}

export function computeMemberStructureData(students: Student[], schoolYearId: string) {
  const list = students.filter((s) => s.schoolYearId === schoolYearId && !s.archived);
  return [
    {
      name: 'Đội viên',
      value: list.filter((s) => s.memberStatus === 'doi_vien').length,
      color: '#D71920',
    },
    {
      name: 'Nhi đồng',
      value: list.filter((s) => s.memberStatus === 'nhi_dong').length,
      color: '#F59E0B',
    },
    {
      name: 'Chưa xác định',
      value: list.filter((s) => s.memberStatus === 'chua_xac_dinh').length,
      color: '#94A3B8',
    },
  ];
}

export function computeClassRankings(
  classes: ClassRoom[],
  scores: CompetitionScore[],
  filters: DashboardFilters,
  onlyApproved = false
): ClassRankingRow[] {
  const filteredClasses = classes.filter(
    (c) =>
      c.schoolYearId === filters.schoolYearId &&
      (!filters.grade || filters.grade === 'all' || c.grade === Number(filters.grade))
  );

  const filteredScores = scores.filter((s) => {
    if (s.schoolYearId !== filters.schoolYearId) return false;
    if (onlyApproved && s.status !== 'approved') return false;
    if (filters.semester && filters.semester !== 'all' && s.semester !== Number(filters.semester)) {
      return false;
    }
    if (filters.month && filters.month !== 'all' && s.month !== Number(filters.month)) {
      return false;
    }
    if (
      filters.weekNumber &&
      filters.weekNumber !== 'all' &&
      s.weekNumber !== Number(filters.weekNumber)
    ) {
      return false;
    }
    if (filters.grade && filters.grade !== 'all' && s.grade !== Number(filters.grade)) {
      return false;
    }
    return true;
  });

  const rows: Omit<ClassRankingRow, 'rank'>[] = filteredClasses.map((cls) => {
    const clsScores = filteredScores.filter((s) => s.classId === cls.id);
    const baseScore = clsScores.reduce((sum, s) => sum + s.baseScore, 0);
    const bonusScore = clsScores.reduce((sum, s) => sum + s.bonusScore, 0);
    const deductionScore = clsScores.reduce((sum, s) => sum + s.deductionScore, 0);
    const totalScore = clsScores.reduce((sum, s) => sum + s.totalScore, 0);
    return {
      classId: cls.id,
      className: cls.name,
      grade: cls.grade,
      homeroomTeacher: cls.homeroomTeacher,
      baseScore,
      bonusScore,
      deductionScore,
      totalScore,
      entriesCount: clsScores.length,
      approvedCount: clsScores.filter((s) => s.status === 'approved').length,
    };
  });

  rows.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.bonusScore !== a.bonusScore) return b.bonusScore - a.bonusScore;
    return a.className.localeCompare(b.className, 'vi');
  });

  return rows.map((row, index) => ({
    ...row,
    rank: index + 1,
  }));
}

export function computeWeeklyScoreTrend(scores: CompetitionScore[], schoolYearId: string) {
  const map = new Map<number, { total: number; count: number }>();
  for (const s of scores) {
    if (s.schoolYearId !== schoolYearId) continue;
    const prev = map.get(s.weekNumber) || { total: 0, count: 0 };
    map.set(s.weekNumber, { total: prev.total + s.totalScore, count: prev.count + 1 });
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([week, val]) => ({
      weekLabel: `Tuần ${week}`,
      weekNumber: week,
      avgScore: Number((val.total / Math.max(1, val.count)).toFixed(1)),
      totalScore: val.total,
    }));
}

export function computeGradeCompetitionComparison(
  scores: CompetitionScore[],
  schoolYearId: string
) {
  return [1, 2, 3, 4, 5].map((grade) => {
    const gradeScores = scores.filter(
      (s) => s.schoolYearId === schoolYearId && s.grade === grade
    );
    const avgScore =
      gradeScores.length > 0
        ? Number(
            (gradeScores.reduce((acc, cur) => acc + cur.totalScore, 0) / gradeScores.length).toFixed(1)
          )
        : 0;
    return {
      gradeLabel: `Khối ${grade}`,
      avgScore,
      entries: gradeScores.length,
    };
  });
}

export function computeMonthlyActivitiesData(activities: ActivityEvent[], schoolYearId: string) {
  const academicMonths = [9, 10, 11, 12, 1, 2, 3, 4, 5];
  return academicMonths.map((month) => {
    const list = activities.filter((a) => a.schoolYearId === schoolYearId && a.month === month);
    return {
      monthLabel: `Th ${month}`,
      month,
      completed: list.filter((a) => a.status === 'completed').length,
      upcoming: list.filter((a) => a.status !== 'completed').length,
      total: list.length,
    };
  });
}

export function computeProgramProgressData(workPlans: WorkPlan[], schoolYearId: string) {
  const groups: { key: WorkPlan['planType']; label: string }[] = [
    { key: 'program_target', label: 'Chỉ tiêu năm học' },
    { key: 'tpt_year', label: 'Kế hoạch năm' },
    { key: 'tpt_semester', label: 'Kế hoạch học kỳ' },
    { key: 'tpt_month', label: 'Kế hoạch tháng' },
    { key: 'tpt_week', label: 'Kế hoạch tuần' },
  ];
  return groups.map((g) => {
    const items = workPlans.filter((w) => w.schoolYearId === schoolYearId && w.planType === g.key);
    const avgProgress =
      items.length > 0
        ? Math.round(items.reduce((sum, i) => sum + i.progress, 0) / items.length)
        : 0;
    return {
      label: g.label,
      progress: avgProgress,
      count: items.length,
    };
  });
}

export type PermissionAction =
  | 'manage_settings'
  | 'manage_users'
  | 'manage_classes'
  | 'manage_students'
  | 'view_students'
  | 'record_scores'
  | 'approve_scores'
  | 'manage_plans'
  | 'manage_activities'
  | 'approve_achievements'
  | 'manage_documents'
  | 'view_reports'
  | 'use_ai';

export function hasPermission(
  role: UserRole,
  action: PermissionAction,
  context?: { classId?: string; assignedClassIds?: string[] }
): boolean {
  if (role === 'admin') return true;
  switch (action) {
    case 'manage_settings':
      return role === 'tpt';
    case 'manage_users':
      return false;
    case 'manage_classes':
      return role === 'tpt' || role === 'bgh';
    case 'view_students':
      if (role === 'tpt' || role === 'bgh') return true;
      if (role === 'gvcn') {
        if (!context?.classId) return true;
        return Boolean(context.assignedClassIds?.includes(context.classId));
      }
      return false;
    case 'manage_students':
      if (role === 'tpt') return true;
      if (role === 'gvcn') {
        if (!context?.classId) return true;
        return Boolean(context.assignedClassIds?.includes(context.classId));
      }
      return false;
    case 'record_scores':
      return role === 'tpt' || role === 'sao_do' || role === 'bch';
    case 'approve_scores':
      return role === 'tpt' || role === 'bgh';
    case 'manage_plans':
      return role === 'tpt' || role === 'bgh';
    case 'manage_activities':
      return role === 'tpt' || role === 'bgh' || role === 'bch';
    case 'approve_achievements':
      return role === 'tpt' || role === 'bgh';
    case 'manage_documents':
      return role === 'tpt' || role === 'bgh' || role === 'bch';
    case 'view_reports':
      return role === 'tpt' || role === 'bgh';
    case 'use_ai':
      return role === 'tpt' || role === 'bgh' || role === 'gvcn' || role === 'bch';
    default:
      return false;
  }
}

export interface ImportValidationRow {
  rowIndex: number;
  raw: Record<string, string>;
  valid: boolean;
  errors: string[];
  isDuplicate: boolean;
}

export function validateImportRows(
  rows: Record<string, string>[],
  kind: 'students' | 'classes' | 'scores',
  existingClassNames: string[],
  existingStudentCodes: string[]
): ImportValidationRow[] {
  const seenCodes = new Set<string>();
  const existingClassSet = new Set(existingClassNames.map((n) => n.trim().toLowerCase()));
  const existingStudentSet = new Set(existingStudentCodes.map((c) => c.trim().toLowerCase()));

  return rows.map((raw, idx) => {
    const errors: string[] = [];
    let isDuplicate = false;

    if (kind === 'classes') {
      const code = (raw['MaLop'] || raw['Mã lớp'] || '').trim();
      const name = (raw['TenLop'] || raw['Tên lớp'] || '').trim();
      const grade = Number(raw['Khoi'] || raw['Khối'] || 0);
      const gvcn = (raw['GVCN'] || raw['Giáo viên chủ nhiệm'] || '').trim();
      if (!code) errors.push('Thiếu Mã lớp');
      if (!name) errors.push('Thiếu Tên lớp');
      if (![1, 2, 3, 4, 5].includes(grade)) errors.push('Khối phải từ 1 đến 5');
      if (!gvcn) errors.push('Thiếu Giáo viên chủ nhiệm');
      if (name && existingClassSet.has(name.toLowerCase())) {
        isDuplicate = true;
        errors.push('Tên lớp đã tồn tại (không tự ghi đè)');
      }
      if (code && seenCodes.has(code.toLowerCase())) {
        isDuplicate = true;
        errors.push('Trùng mã lớp trong tệp');
      }
      if (code) seenCodes.add(code.toLowerCase());
    } else if (kind === 'students') {
      const code = (raw['MaHS'] || raw['Mã học sinh'] || '').trim();
      const fullName = (raw['HoTen'] || raw['Họ và tên'] || '').trim();
      const className = (raw['Lop'] || raw['Lớp'] || '').trim();
      const gender = (raw['GioiTinh'] || raw['Giới tính'] || '').trim();
      if (!code) errors.push('Thiếu Mã học sinh');
      if (!fullName) errors.push('Thiếu Họ và tên');
      if (!className) errors.push('Thiếu Lớp');
      else if (!existingClassSet.has(className.toLowerCase())) {
        errors.push(`Lớp "${className}" chưa có trong hệ thống`);
      }
      if (gender && !['Nam', 'Nữ'].includes(gender)) {
        errors.push('Giới tính chỉ nhận "Nam" hoặc "Nữ"');
      }
      if (code && existingStudentSet.has(code.toLowerCase())) {
        isDuplicate = true;
        errors.push('Mã học sinh đã tồn tại');
      }
      if (code && seenCodes.has(code.toLowerCase())) {
        isDuplicate = true;
        errors.push('Trùng mã học sinh trong tệp');
      }
      if (code) seenCodes.add(code.toLowerCase());
    } else if (kind === 'scores') {
      const className = (raw['Lop'] || raw['Lớp'] || '').trim();
      const week = Number(raw['Tuan'] || raw['Tuần'] || 0);
      const baseScore = Number(raw['DiemChuan'] || raw['Điểm chuẩn'] || 0);
      if (!className) errors.push('Thiếu Lớp');
      else if (!existingClassSet.has(className.toLowerCase())) {
        errors.push(`Lớp "${className}" không tồn tại`);
      }
      if (!Number.isInteger(week) || week < 1 || week > 52) errors.push('Tuần phải từ 1 đến 52');
      if (Number.isNaN(baseScore) || baseScore < 0 || baseScore > 1000) {
        errors.push('Điểm chuẩn không hợp lệ');
      }
    }

    return {
      rowIndex: idx + 1,
      raw,
      valid: errors.length === 0,
      errors,
      isDuplicate,
    };
  });
}

export function generateFactualReportText(
  reportTitle: string,
  periodLabel: string,
  state: AppDatabaseState,
  schoolYearId: string
): string {
  const kpis = computeDashboardStats(state, { schoolYearId });
  const rankings = computeClassRankings(state.classes, state.competitionScores, { schoolYearId }, true);
  const gradeData = computeGradeChartData(state.classes, state.students, schoolYearId);
  const approvedGoodDeeds = state.achievements.filter(
    (a) => a.schoolYearId === schoolYearId && a.approvedForDisplay
  );
  const completedActs = state.activities.filter(
    (a) => a.schoolYearId === schoolYearId && a.status === 'completed'
  );
  const activePlans = state.workPlans.filter((w) => w.schoolYearId === schoolYearId);
  const avgProgress =
    activePlans.length > 0
      ? Math.round(activePlans.reduce((sum, p) => sum + p.progress, 0) / activePlans.length)
      : 0;

  const yearObj = state.schoolYears.find((y) => y.id === schoolYearId);
  const yearName = yearObj?.name || state.school.currentSchoolYear;

  const topLines =
    rankings.slice(0, 5).length > 0
      ? rankings
          .slice(0, 5)
          .map(
            (r) =>
              `   ${r.rank}. Lớp ${r.className} (Khối ${r.grade}, GVCN: ${r.homeroomTeacher}) – Tổng điểm đã duyệt: ${r.totalScore} điểm`
          )
          .join('\n')
      : '   (Chưa có dữ liệu điểm thi đua được duyệt trong kỳ này)';

  const gradeLines = gradeData
    .map(
      (g) =>
        `   - ${g.gradeLabel}: ${g.classes} lớp | ${g.total} học sinh (${g.doiVien} đội viên, ${g.nhiDong} nhi đồng)`
    )
    .join('\n');

  const actLines =
    completedActs.length > 0
      ? completedActs.slice(0, 8).map((a) => `   - [${a.date}] ${a.title} (${a.location})`).join('\n')
      : '   (Chưa có hoạt động hoàn thành được ghi nhận)';

  const deedLines =
    approvedGoodDeeds.length > 0
      ? approvedGoodDeeds
          .slice(0, 6)
          .map((d) => `   - ${d.recipientName} (${d.className}): ${d.title}`)
          .join('\n')
      : '   (Chưa có gương người tốt, việc tốt được duyệt tuyên dương)';

  const official = state.school.officialSummary;
  const officialBlock = official
    ? [
        `   Quy mô chính thức nhà trường (${yearName}): ${official.totalClasses} lớp (${official.totalBranches} Chi đội khối 4–5, ${official.totalYoungPioneerClasses} lớp Nhi đồng khối 1–3) | ${official.totalStudents.toLocaleString('vi-VN')} học sinh (${official.totalTeamMembers} đội viên, ${official.totalYoungPioneers} nhi đồng) | ${official.totalExecutiveBoard} BCH Liên đội | ${official.totalStarSupervisors} phụ trách Sao | ${state.school.totalStaff || 0} CB-GV-NV | ${state.school.totalCampuses || 0} điểm trường.`,
      ]
    : [];

  return [
    `ĐỘI TNTP HỒ CHÍ MINH`,
    `${state.school.teamName.toUpperCase()}`,
    `Địa chỉ: ${state.school.address}`,
    `------------------------------------------------------------`,
    ``,
    `${reportTitle.toUpperCase()}`,
    `Kỳ báo cáo: ${periodLabel} | Năm học: ${yearName}`,
    ``,
    `I. TÌNH HÌNH TỔ CHỨC LIÊN ĐỘI (SỐ LIỆU TỔNG HỢP TỪ CƠ SỞ DỮ LIỆU)`,
    ...officialBlock,
    `   Số liệu hồ sơ chi tiết đã nhập trên hệ thống:`,
    `   - Tổng số lớp học: ${kpis.totalClasses} lớp (${kpis.totalBranches} chi đội, ${kpis.totalYoungPioneerClasses} lớp nhi đồng)`,
    `   - Tổng số học sinh: ${kpis.totalStudents} học sinh`,
    `   - Tổng số đội viên: ${kpis.totalTeamMembers} đội viên`,
    `   - Tổng số nhi đồng: ${kpis.totalYoungPioneers} nhi đồng`,
    `   - Học sinh chưa phân loại trạng thái: ${kpis.totalUnclassified} học sinh`,
    `   - Tổng số Sao nhi đồng: ${kpis.totalStarGroups} Sao`,
    `   - Số phụ trách Đội / Chi đội: ${kpis.totalSupervisors} phụ trách`,
    ``,
    `   Phân bổ chi tiết theo khối lớp:`,
    gradeLines,
    ``,
    `II. KẾT QUẢ THỰC HIỆN CHƯƠNG TRÌNH CÔNG TÁC ĐỘI & HOẠT ĐỘNG`,
    `   - Tiến độ hoàn thành kế hoạch trung bình: ${avgProgress}% (${activePlans.length} đầu việc)`,
    `   - Số hoạt động đã tổ chức hoàn thành: ${kpis.completedActivities} hoạt động`,
    `   - Số hoạt động đang/sắp triển khai: ${kpis.upcomingActivities} hoạt động`,
    `   - Hồ sơ, văn bản và minh chứng đã lưu trữ: ${kpis.totalDocuments} tài liệu`,
    ``,
    `   Một số hoạt động đã tổ chức:`,
    actLines,
    ``,
    `III. KẾT QUẢ THI ĐUA NỀ NẾP (CHỈ TÍNH ĐIỂM ĐÃ ĐƯỢC TPT/BGH DUYỆT)`,
    `   Top tập thể dẫn đầu:`,
    topLines,
    ``,
    `IV. GƯƠNG NGƯỜI TỐT, VIỆC TỐT & TUYÊN DƯƠNG (${approvedGoodDeeds.length} lượt được duyệt)`,
    deedLines,
    ``,
    `V. XÁC NHẬN CỦA LIÊN ĐỘI & BAN GIÁM HIỆU`,
    `   Tổng phụ trách Đội: ${state.school.tptName || '(Chưa khai báo)'}${state.school.tptPhone ? ` · SĐT: ${state.school.tptPhone}` : ''}`,
    `   Hiệu trưởng nhà trường: ${state.school.principalName || '(Chưa khai báo)'}`,
    ...(state.school.vicePrincipals ? [`   Phó Hiệu trưởng: ${state.school.vicePrincipals}`] : []),
  ].join('\n');
}
